"""Publicador automático en X (hilo con video + link), TikTok e Instagram Reels vía Buffer API (GraphQL + tus).

Compatible con el plan **Buffer Free** (hasta 3 canales conectados: ej. X + TikTok + Instagram).

Flujo oficial de Buffer (https://developers.buffer.com):
1. Obtiene la organización (`account { organizations { id } }`) y canales conectados (`channels`).
2. Sube el `.mp4` a `https://uploads.buffer.com/uploads` (protocolo `tus` — 1 request si <= 95 MB,
   o en partes con `PATCH` si es mayor) y reutiliza el `asset.id` en todos los canales.
3. Crea los posts con la mutación `createPost` en `https://api.buffer.com`:
   - **X (`twitter`)**: hilo de 2 posts (`metadata.twitter.thread`) — Post 1 con video nativo sin link
     + Post 2 (respuesta automática) con el link a la ficha oficial en `aquienvoto.com.ar`.
   - **TikTok (`tiktok`)**: video vertical 9:16 con caption + hashtags + dominio.
   - **Instagram (`instagram`)**: Reel (`type: reel`, `shouldShareToFeed: true`) + primer comentario con fuentes.

Uso de diagnóstico CLI:
    python -m automation.buffer_publisher --check
"""

from __future__ import annotations

import argparse
import base64
import logging
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

import requests

from automation.config import PipelineConfig

logger = logging.getLogger(__name__)

BUFFER_GRAPHQL_URL = "https://api.buffer.com"
BUFFER_UPLOAD_URL = "https://uploads.buffer.com/uploads"
SINGLE_UPLOAD_MAX_BYTES = 95 * 1024 * 1024  # Buffer acepta hasta 100 MB en un solo POST tus
TUS_CHUNK_BYTES = 48 * 1024 * 1024
SUPPORTED_SERVICES = ("twitter", "tiktok", "instagram")
VALID_SHARE_MODES = ("addToQueue", "shareNow", "shareNext")

QUERY_ORGANIZATIONS = """
query GetOrganizations {
  account {
    organizations {
      id
      name
    }
  }
}
"""

QUERY_CHANNELS = """
query GetChannels($organizationId: OrganizationId!) {
  channels(input: { organizationId: $organizationId }) {
    id
    name
    displayName
    service
    isQueuePaused
  }
}
"""

MUTATION_CREATE_POST = """
mutation CreatePost($input: CreatePostInput!) {
  createPost(input: $input) {
    ... on PostActionSuccess {
      post {
        id
        status
        dueAt
      }
    }
    ... on MutationError {
      message
    }
  }
}
"""


@dataclass(frozen=True)
class BufferChannel:
    id: str
    service: str
    name: str
    is_queue_paused: bool = False


@dataclass(frozen=True)
class BufferPostResult:
    channel_id: str
    service: str
    post_id: str
    status: str
    due_at: str = ""


def _b64(value: str) -> str:
    return base64.b64encode(value.encode("utf-8")).decode("ascii")


def _clean_text(text: str) -> str:
    return " ".join(str(text or "").split()).strip()


def build_profile_url(site_url: str, politician_id: str) -> str:
    base = str(site_url or "https://aquienvoto.com.ar/").strip().rstrip("/")
    pid = str(politician_id or "").strip().strip("/")
    return f"{base}/perfiles/{pid}" if pid else base


def build_x_thread_texts(
    *,
    personaje_nombre: str,
    titulo: str,
    quote: str,
    profile_url: str,
    tags: list[str] | None = None,
) -> tuple[str, str]:
    """Arma el hilo de 2 posts para X: Post 1 con video (sin link) y Post 2 con el link a fuentes."""
    clean_title = _clean_text(titulo).replace("#Shorts", "").replace("#shorts", "").strip()
    clean_quote = _clean_text(quote)
    cta = "👇 Fuentes oficiales y ficha completa en la respuesta."

    # Post 1 <= 275 chars, sin URLs para evitar penalización de alcance en X
    if clean_title and clean_quote and clean_quote.lower() not in clean_title.lower():
        budget = max(40, 270 - len(clean_title) - len(cta) - 6)
        short_quote = clean_quote[:budget].rstrip(" ,.;:") + ("…" if len(clean_quote) > budget else "")
        post1 = f"{clean_title}\n\n“{short_quote}”\n\n{cta}"
    elif clean_title:
        post1 = f"{clean_title}\n\n{cta}"
    else:
        post1 = f"Análisis verificable de {personaje_nombre}.\n\n{cta}"
    post1 = post1[:278]

    hash_parts = []
    for t in (tags or []):
        clean_t = "".join(ch for ch in str(t).lstrip("#") if ch.isalnum() or ch == "_")
        if clean_t and clean_t.lower() != "shorts" and f"#{clean_t}" not in hash_parts:
            hash_parts.append(f"#{clean_t}")
        if len(hash_parts) >= 2:
            break
    hash_line = (" " + " ".join(hash_parts)) if hash_parts else ""

    post2 = f"🔎 Fuentes oficiales verificables y perfil completo de {personaje_nombre}:{hash_line}\n{profile_url}"
    return post1, post2[:278]


def build_short_caption(
    *,
    personaje_nombre: str,
    titulo: str,
    profile_url: str,
    tags: list[str] | None = None,
    max_len: int = 2000,
) -> str:
    """Arma el caption corto para TikTok e Instagram Reels."""
    clean_title = _clean_text(titulo).replace("#Shorts", "").replace("#shorts", "").strip()
    hashtags = []
    for t in (tags or ["PoliticaArgentina", "DatosOficiales", "AQuienVoto"]):
        clean_t = "".join(ch for ch in str(t).lstrip("#") if ch.isalnum() or ch == "_")
        if clean_t and f"#{clean_t}" not in hashtags:
            hashtags.append(f"#{clean_t}")
        if len(hashtags) >= 5:
            break
    tags_str = " ".join(hashtags)
    body = (
        f"{clean_title or personaje_nombre}\n\n"
        f"🔎 Fuentes oficiales y ficha completa: {profile_url}\n\n"
        f"{tags_str}"
    ).strip()
    return body[:max_len]


class BufferPublisher:
    """Cliente minimalista para subir videos (`tus`) y programar posts en Buffer GraphQL API."""

    def __init__(
        self,
        api_key: str,
        *,
        organization_id: str = "",
        share_mode: str = "addToQueue",
        enabled_services: tuple[str, ...] = SUPPORTED_SERVICES,
        session: Any | None = None,
        timeout_sec: int = 120,
    ) -> None:
        self.api_key = str(api_key or "").strip()
        self.organization_id = str(organization_id or "").strip()
        mode = str(share_mode or "addToQueue").strip()
        self.share_mode = mode if mode in VALID_SHARE_MODES else "addToQueue"
        self.enabled_services = tuple(s.strip().lower() for s in enabled_services if s.strip())
        self.http = session or requests.Session()
        self.timeout_sec = timeout_sec
        self._cached_org_id: str | None = self.organization_id or None
        self._cached_channels: list[BufferChannel] | None = None

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)

    def _headers(self) -> dict[str, str]:
        if not self.api_key:
            raise RuntimeError("Falta configurar BUFFER_API_KEY.")
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    def _graphql(self, query: str, variables: dict[str, Any] | None = None) -> dict[str, Any]:
        payload: dict[str, Any] = {"query": query}
        if variables is not None:
            payload["variables"] = variables
        resp = self.http.post(
            BUFFER_GRAPHQL_URL,
            headers=self._headers(),
            json=payload,
            timeout=self.timeout_sec,
        )
        if resp.status_code >= 400:
            raise RuntimeError(f"Buffer GraphQL HTTP {resp.status_code}: {resp.text[:300]}")
        body = resp.json()
        if body.get("errors"):
            first = body["errors"][0]
            msg = first.get("message") if isinstance(first, dict) else str(first)
            raise RuntimeError(f"Buffer GraphQL error: {msg}")
        return body.get("data") or {}

    def get_organization_id(self) -> str:
        if self._cached_org_id:
            return self._cached_org_id
        data = self._graphql(QUERY_ORGANIZATIONS)
        orgs = ((data.get("account") or {}).get("organizations") or [])
        if not orgs:
            raise RuntimeError("No se encontró ninguna organización en la cuenta de Buffer.")
        self._cached_org_id = str(orgs[0]["id"])
        return self._cached_org_id

    def get_channels(self, *, refresh: bool = False) -> list[BufferChannel]:
        if self._cached_channels is not None and not refresh:
            return list(self._cached_channels)
        org_id = self.get_organization_id()
        data = self._graphql(QUERY_CHANNELS, {"organizationId": org_id})
        channels: list[BufferChannel] = []
        for raw in data.get("channels") or []:
            service = str(raw.get("service") or "").strip().lower()
            cid = str(raw.get("id") or "").strip()
            if not cid or not service:
                continue
            channels.append(
                BufferChannel(
                    id=cid,
                    service=service,
                    name=str(raw.get("displayName") or raw.get("name") or service),
                    is_queue_paused=bool(raw.get("isQueuePaused", False)),
                )
            )
        self._cached_channels = channels
        return list(channels)

    def upload_video_asset(self, video_path: Path) -> str:
        """Sube un archivo `.mp4` a Buffer (`uploads.buffer.com`) vía protocolo tus y retorna `asset.id`."""
        path = Path(video_path)
        if not path.is_file():
            raise FileNotFoundError(f"No existe el video a subir a Buffer: {path}")

        org_id = self.get_organization_id()
        file_size = path.stat().st_size
        if file_size <= 0:
            raise ValueError(f"El archivo de video está vacío: {path}")

        metadata = f"filename {_b64(path.name)},organizationId {_b64(org_id)}"
        base_headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Tus-Resumable": "1.0.0",
        }

        # Subida en un solo request (<= 95 MB)
        if file_size <= SINGLE_UPLOAD_MAX_BYTES:
            headers = {
                **base_headers,
                "Content-Type": "application/offset+octet-stream",
                "Upload-Length": str(file_size),
                "Upload-Metadata": metadata,
            }
            with path.open("rb") as fh:
                resp = self.http.post(
                    BUFFER_UPLOAD_URL,
                    headers=headers,
                    data=fh.read(),
                    timeout=max(self.timeout_sec, 180),
                )
            if resp.status_code not in (200, 201):
                raise RuntimeError(f"Buffer upload falló (HTTP {resp.status_code}): {resp.text[:300]}")
            data = resp.json()
            asset_id = str(data.get("id") or "").strip()
            if not asset_id:
                raise RuntimeError(f"Buffer upload no devolvió asset.id: {data}")
            logger.info("Video subido a Buffer (%s, %.1f MB) → asset_id=%s", path.name, file_size / 1e6, asset_id)
            return asset_id

        # Subida en partes tus (> 95 MB)
        create_resp = self.http.post(
            BUFFER_UPLOAD_URL,
            headers={
                **base_headers,
                "Upload-Length": str(file_size),
                "Upload-Metadata": metadata,
            },
            timeout=self.timeout_sec,
        )
        if create_resp.status_code != 201:
            raise RuntimeError(f"Buffer tus init falló (HTTP {create_resp.status_code}): {create_resp.text[:300]}")
        location = create_resp.headers.get("Location") or create_resp.headers.get("location")
        if not location:
            raise RuntimeError("Buffer tus init no devolvió header Location.")
        upload_url = urljoin(BUFFER_UPLOAD_URL, location)

        offset = 0
        last_body: dict[str, Any] = {}
        with path.open("rb") as fh:
            while offset < file_size:
                chunk = fh.read(TUS_CHUNK_BYTES)
                if not chunk:
                    break
                patch_resp = self.http.patch(
                    upload_url,
                    headers={
                        **base_headers,
                        "Content-Type": "application/offset+octet-stream",
                        "Upload-Offset": str(offset),
                    },
                    data=chunk,
                    timeout=max(self.timeout_sec, 180),
                )
                if patch_resp.status_code not in (200, 204):
                    raise RuntimeError(f"Buffer tus patch falló (HTTP {patch_resp.status_code}): {patch_resp.text[:300]}")
                offset += len(chunk)
                if patch_resp.status_code == 200 and patch_resp.text:
                    last_body = patch_resp.json()

        asset_id = str(last_body.get("id") or "").strip()
        if not asset_id:
            raise RuntimeError(f"Buffer tus final no devolvió asset.id: {last_body}")
        logger.info("Video grande subido a Buffer (%s, %.1f MB) → asset_id=%s", path.name, file_size / 1e6, asset_id)
        return asset_id

    def _create_post(self, post_input: dict[str, Any], channel: BufferChannel) -> BufferPostResult:
        data = self._graphql(MUTATION_CREATE_POST, {"input": post_input})
        res = data.get("createPost") or {}
        if "message" in res and "post" not in res:
            raise RuntimeError(f"Buffer createPost ({channel.service}) rechazado: {res['message']}")
        post = res.get("post") or {}
        post_id = str(post.get("id") or "").strip()
        if not post_id:
            raise RuntimeError(f"Buffer createPost ({channel.service}) no devolvió post.id: {res}")
        return BufferPostResult(
            channel_id=channel.id,
            service=channel.service,
            post_id=post_id,
            status=str(post.get("status") or "scheduled"),
            due_at=str(post.get("dueAt") or ""),
        )

    def publish_to_connected_channels(
        self,
        *,
        short_mp4: Path | None,
        landscape_mp4: Path | None,
        personaje_nombre: str,
        politician_id: str,
        titulo: str,
        quote: str,
        site_url: str,
        tags: list[str] | None = None,
    ) -> dict[str, Any]:
        """Publica el video en los canales conectados de Buffer (X hilo, TikTok, Instagram Reels)."""
        if not self.is_configured:
            return {}

        channels = [c for c in self.get_channels() if c.service in self.enabled_services]
        if not channels:
            logger.info("Buffer configurado pero sin canales activos en %s.", self.enabled_services)
            return {}

        profile_url = build_profile_url(site_url, politician_id)
        uploaded_assets: dict[Path, str] = {}

        def _ensure_asset(path: Path | None) -> str | None:
            if path is None or not Path(path).is_file():
                return None
            resolved = Path(path).resolve()
            if resolved not in uploaded_assets:
                uploaded_assets[resolved] = self.upload_video_asset(resolved)
            return uploaded_assets[resolved]

        results: dict[str, Any] = {}
        for ch in channels:
            try:
                if ch.service == "twitter":
                    # X acepta tanto 9:16 como 16:9; priorizamos el Short vertical si existe, sino el 16:9
                    video_choice = short_mp4 if (short_mp4 and Path(short_mp4).is_file()) else landscape_mp4
                    asset_id = _ensure_asset(video_choice)
                    if not asset_id:
                        continue
                    post1, post2 = build_x_thread_texts(
                        personaje_nombre=personaje_nombre,
                        titulo=titulo,
                        quote=quote,
                        profile_url=profile_url,
                        tags=tags,
                    )
                    video_assets = [{"video": {"id": asset_id}}]
                    post_input: dict[str, Any] = {
                        "channelId": ch.id,
                        "text": post1,
                        "schedulingType": "automatic",
                        "mode": self.share_mode,
                        "assets": video_assets,
                        "metadata": {
                            "twitter": {
                                "thread": [
                                    {"text": post1, "assets": video_assets},
                                    {"text": post2, "assets": []},
                                ]
                            }
                        },
                    }
                    res = self._create_post(post_input, ch)
                    results["twitter"] = {
                        "post_id": res.post_id,
                        "channel_id": res.channel_id,
                        "status": res.status,
                        "due_at": res.due_at,
                    }
                    logger.info("Hilo de X enviado a Buffer (%s): post_id=%s", ch.name, res.post_id)

                elif ch.service == "tiktok":
                    asset_id = _ensure_asset(short_mp4)
                    if not asset_id:
                        logger.info("Saltando TikTok en Buffer: no hay archivo 9:16 disponible.")
                        continue
                    caption = build_short_caption(
                        personaje_nombre=personaje_nombre,
                        titulo=titulo,
                        profile_url=profile_url,
                        tags=tags,
                    )
                    post_input = {
                        "channelId": ch.id,
                        "text": caption,
                        "schedulingType": "automatic",
                        "mode": self.share_mode,
                        "assets": [{"video": {"id": asset_id, "metadata": {"thumbnailOffset": 2000}}}],
                    }
                    res = self._create_post(post_input, ch)
                    results["tiktok"] = {
                        "post_id": res.post_id,
                        "channel_id": res.channel_id,
                        "status": res.status,
                        "due_at": res.due_at,
                    }
                    logger.info("Short de TikTok enviado a Buffer (%s): post_id=%s", ch.name, res.post_id)

                elif ch.service == "instagram":
                    asset_id = _ensure_asset(short_mp4)
                    if not asset_id:
                        logger.info("Saltando Instagram Reels en Buffer: no hay archivo 9:16 disponible.")
                        continue
                    caption = build_short_caption(
                        personaje_nombre=personaje_nombre,
                        titulo=titulo,
                        profile_url=profile_url,
                        tags=tags,
                    )
                    post_input = {
                        "channelId": ch.id,
                        "text": caption,
                        "schedulingType": "automatic",
                        "mode": self.share_mode,
                        "assets": [{"video": {"id": asset_id, "metadata": {"thumbnailOffset": 2000}}}],
                        "metadata": {
                            "instagram": {
                                "type": "reel",
                                "shouldShareToFeed": True,
                                "firstComment": f"🔎 Fuentes oficiales y ficha completa: {profile_url}",
                            }
                        },
                    }
                    res = self._create_post(post_input, ch)
                    results["instagram"] = {
                        "post_id": res.post_id,
                        "channel_id": res.channel_id,
                        "status": res.status,
                        "due_at": res.due_at,
                    }
                    logger.info("Reel de Instagram enviado a Buffer (%s): post_id=%s", ch.name, res.post_id)

            except Exception as exc:
                logger.warning("No se pudo publicar en Buffer (%s / %s): %s", ch.service, ch.name, exc)
                results[ch.service] = {"error": str(exc)[:300]}

        return results


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    parser = argparse.ArgumentParser(description="Diagnóstico de conexión con Buffer GraphQL API.")
    parser.add_argument("--check", action="store_true", help="Verifica BUFFER_API_KEY y lista canales conectados.")
    args = parser.parse_args(argv)

    cfg = PipelineConfig.from_env()
    if not cfg.buffer_api_key:
        logger.error("BUFFER_API_KEY no está configurada.")
        return 1

    pub = BufferPublisher(
        cfg.buffer_api_key,
        organization_id=cfg.buffer_organization_id,
        share_mode=cfg.buffer_share_mode,
    )
    if args.check:
        org_id = pub.get_organization_id()
        channels = pub.get_channels(refresh=True)
        print(f"Organización Buffer: {org_id}")
        for ch in channels:
            mark = "✓" if ch.service in SUPPORTED_SERVICES else "·"
            print(f"  {mark} [{ch.service}] {ch.name} (id={ch.id}, paused={ch.is_queue_paused})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
