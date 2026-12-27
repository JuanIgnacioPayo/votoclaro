"""Sincronización de métricas y acciones de YouTube para el Hub de Redes de VotoClaro.

Uso:
    python -m automation.social_sync

Funciones:
- Importa a `social_posts` los Shorts de YouTube ya registrados en `statements` (sin duplicar).
- Consulta estadísticas reales (vistas, likes, comentarios) y datos del canal vía YouTube Data API v3.
- Procesa solicitudes pendientes en `social_sync_requests` (`sync_youtube_metrics`, `delete_youtube_video`).
"""

from __future__ import annotations

import logging
import re
from datetime import datetime, timezone
from typing import Any

from dotenv import load_dotenv

load_dotenv(".env")

from automation.config import PipelineConfig
from automation.firestore_client import init_firestore

logger = logging.getLogger(__name__)

GOOGLE_TOKEN_URI = "https://oauth2.googleapis.com/token"
YT_ID_RE = re.compile(
    r"(?:youtube\.com/(?:shorts/|watch\?v=|embed/)|youtu\.be/)([A-Za-z0-9_-]{11})"
)


def extract_youtube_id(url: str) -> str:
    match = YT_ID_RE.search(str(url or ""))
    return match.group(1) if match else ""


def _build_youtube_service(config: PipelineConfig) -> Any | None:
    if not (config.youtube_client_id and config.youtube_client_secret and config.youtube_refresh_token):
        return None
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build

    creds = Credentials(
        token=None,
        refresh_token=config.youtube_refresh_token,
        token_uri=GOOGLE_TOKEN_URI,
        client_id=config.youtube_client_id,
        client_secret=config.youtube_client_secret,
    )
    creds.refresh(Request())
    return build("youtube", "v3", credentials=creds, cache_discovery=False)


def sync_social_hub() -> dict[str, Any]:
    config = PipelineConfig.from_env()
    db = init_firestore(config.firebase_service_account)
    now = datetime.now(timezone.utc)

    summary: dict[str, Any] = {
        "imported_from_statements": 0,
        "metrics_updated": 0,
        "deleted_remote": 0,
        "channel_synced": False,
        "errors": [],
    }

    # 1. Mapa de políticos para enriquecer nombres
    pol_names: dict[str, str] = {}
    for snap in db.collection("politicians").stream():
        data = snap.to_dict() or {}
        pol_names[snap.id] = str(data.get("name") or snap.id)

    # 2. Indexar social_posts existentes por externalId
    existing_by_ext: dict[str, tuple[str, dict[str, Any]]] = {}
    for snap in db.collection("social_posts").stream():
        data = snap.to_dict() or {}
        ext = str(data.get("externalId") or "").strip()
        if ext:
            existing_by_ext[ext] = (snap.id, data)

    # 3. Importar Shorts de `statements` que aún no estén en `social_posts` + mapear yt_id -> statement_ids
    stmt_ids_by_yt: dict[str, list[str]] = {}
    for snap in db.collection("statements").stream():
        st = snap.to_dict() or {}
        url = str(st.get("videoUrl") or "").strip()
        yt_id = extract_youtube_id(url)
        if not yt_id:
            continue
        stmt_ids_by_yt.setdefault(yt_id, []).append(snap.id)
        if yt_id in existing_by_ext:
            continue
        pol_id = str(st.get("politicianId") or "")
        doc_ref = db.collection("social_posts").document(f"yt_{yt_id}")
        payload = {
            "platform": "youtube",
            "externalId": yt_id,
            "postUrl": url,
            "title": str(st.get("title") or st.get("quote") or f"Short {yt_id}")[:100],
            "politicianId": pol_id,
            "politicianName": pol_names.get(pol_id, pol_id),
            "caption": str(st.get("quote") or ""),
            "status": "published",
            "views": 0,
            "likes": 0,
            "comments": 0,
            "createdAt": st.get("createdAt") or now,
            "publishedAt": st.get("createdAt") or now,
            "lastMetricsAt": now,
        }
        doc_ref.set(payload, merge=True)
        existing_by_ext[yt_id] = (doc_ref.id, payload)
        summary["imported_from_statements"] += 1

    # 4. Conectar YouTube Data API v3 si hay credenciales
    yt = None
    try:
        yt = _build_youtube_service(config)
    except Exception as exc:
        logger.warning("No se pudo autenticar YouTube API: %s", exc)
        summary["errors"].append(f"auth: {exc}")

    if yt is not None:
        # 4a. Datos del canal
        try:
            ch_resp = yt.channels().list(part="snippet,statistics", mine=True).execute()
            items = ch_resp.get("items") or []
            if items:
                ch = items[0]
                snippet = ch.get("snippet") or {}
                stats = ch.get("statistics") or {}
                custom_url = str(snippet.get("customUrl") or "").strip()
                handle = custom_url if custom_url.startswith("@") else (f"@{custom_url}" if custom_url else snippet.get("title", ""))
                profile_url = (
                    f"https://www.youtube.com/{handle}"
                    if handle.startswith("@")
                    else f"https://www.youtube.com/channel/{ch.get('id', '')}"
                )
                db.collection("social_accounts").document("youtube").set(
                    {
                        "platform": "youtube",
                        "status": "connected",
                        "apiConnected": True,
                        "channelId": ch.get("id", ""),
                        "handle": handle,
                        "profileUrl": profile_url,
                        "followers": int(stats.get("subscriberCount") or 0),
                        "totalViews": int(stats.get("viewCount") or 0),
                        "videoCount": int(stats.get("videoCount") or 0),
                        "lastSyncedAt": now,
                        "updatedAt": now,
                    },
                    merge=True,
                )
                summary["channel_synced"] = True
        except Exception as exc:
            logger.warning("No se pudo leer canal de YouTube (puede requerir scope youtube.readonly): %s", exc)
            summary["errors"].append(f"channel: {exc}")

        # 4b. Procesar pedidos de borrado pendientes
        for req_snap in db.collection("social_sync_requests").where("status", "==", "pending").stream():
            req = req_snap.to_dict() or {}
            action = str(req.get("action") or "")
            if action == "delete_youtube_video":
                ext_id = str(req.get("externalId") or "").strip()
                if ext_id:
                    try:
                        yt.videos().delete(id=ext_id).execute()
                        req_snap.reference.set({"status": "completed", "completedAt": now}, merge=True)
                        summary["deleted_remote"] += 1
                    except Exception as exc:
                        req_snap.reference.set({"status": "error", "error": str(exc)[:300], "completedAt": now}, merge=True)
                        summary["errors"].append(f"delete {ext_id}: {exc}")
            elif action == "sync_youtube_metrics":
                req_snap.reference.set({"status": "completed", "completedAt": now}, merge=True)

        # 4c. Actualizar métricas de todos los videos YouTube en social_posts
        yt_ids = list(existing_by_ext.keys())
        for i in range(0, len(yt_ids), 40):
            batch_ids = yt_ids[i : i + 40]
            try:
                vresp = yt.videos().list(part="snippet,statistics,status", id=",".join(batch_ids)).execute()
                for item in vresp.get("items") or []:
                    vid = item.get("id", "")
                    if vid not in existing_by_ext:
                        continue
                    doc_id, _ = existing_by_ext[vid]
                    stats = item.get("statistics") or {}
                    snippet = item.get("snippet") or {}
                    views_n = int(stats.get("viewCount") or 0)
                    likes_n = int(stats.get("likeCount") or 0)
                    comments_n = int(stats.get("commentCount") or 0)
                    db.collection("social_posts").document(doc_id).set(
                        {
                            "title": snippet.get("title") or existing_by_ext[vid][1].get("title"),
                            "views": views_n,
                            "likes": likes_n,
                            "comments": comments_n,
                            "privacyStatus": (item.get("status") or {}).get("privacyStatus", ""),
                            "lastMetricsAt": now,
                        },
                        merge=True,
                    )
                    # También sincroniza vistas/likes en `statements` para mostrarlas en la web pública
                    for st_doc_id in stmt_ids_by_yt.get(vid, []):
                        db.collection("statements").document(st_doc_id).set(
                            {
                                "views": views_n,
                                "likes": likes_n,
                                "comments": comments_n,
                                "lastMetricsAt": now,
                            },
                            merge=True,
                        )
                    summary["metrics_updated"] += 1
            except Exception as exc:
                logger.warning("Error consultando métricas de videos YouTube: %s", exc)
                summary["errors"].append(f"videos: {exc}")

    logger.info("Social sync finalizado: %s", summary)
    return summary


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
    print(sync_social_hub())
