"""Subida automática de YouTube Shorts (9:16) vía YouTube Data API v3 con OAuth 2.0.

Usa `google-api-python-client` + `google-auth-oauthlib` (`Credentials` con refresh token).
Default `privacyStatus = "private"` (configurable vía `YOUTUBE_PRIVACY_STATUS`).
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from automation.config import PipelineConfig

logger = logging.getLogger(__name__)

YOUTUBE_UPLOAD_SCOPE = "https://www.googleapis.com/auth/youtube.upload"
GOOGLE_TOKEN_URI = "https://oauth2.googleapis.com/token"


@dataclass(frozen=True)
class UploadResult:
    video_id: str
    url: str
    privacy_status: str


class YouTubeUploader:
    """Sube archivos `.mp4` verticales a YouTube usando OAuth 2.0 refresh token."""

    def __init__(self, config: PipelineConfig, youtube_service: Any | None = None) -> None:
        self.config = config
        self._service = youtube_service

    def _get_service(self) -> Any:
        if self._service is not None:
            return self._service

        if not (
            self.config.youtube_client_id
            and self.config.youtube_client_secret
            and self.config.youtube_refresh_token
        ):
            raise ValueError(
                "Faltan credenciales OAuth de YouTube "
                "(YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN)."
            )

        from google.auth.transport.requests import Request
        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build

        creds = Credentials(
            token=None,
            refresh_token=self.config.youtube_refresh_token,
            token_uri=GOOGLE_TOKEN_URI,
            client_id=self.config.youtube_client_id,
            client_secret=self.config.youtube_client_secret,
            scopes=[YOUTUBE_UPLOAD_SCOPE],
        )
        creds.refresh(Request())
        self._service = build("youtube", "v3", credentials=creds, cache_discovery=False)
        return self._service

    def upload_video(
        self,
        video_path: Path,
        titulo_yt: str,
        descripcion_yt: str,
        tags: list[str] | None = None,
        thumbnail_path: Path | None = None,
        publish_at: str | None = None,
        privacy_status: str | None = None,
    ) -> UploadResult:
        """Sube un video común horizontal (16:9) a YouTube y retorna ID + URL estándar (`watch?v=`)."""
        if not video_path.is_file():
            raise FileNotFoundError(f"No se encontró el archivo de video para subir: {video_path}")

        title = " ".join(str(titulo_yt or "").split()).strip()
        title = title.replace("<", "").replace(">", "")[:100]

        description = str(descripcion_yt or "").strip()
        description = description.replace("<", "").replace(">", "")

        clean_tags = [
            str(t).lstrip("#").strip()
            for t in (tags or [])
            if str(t).strip() and str(t).lstrip("#").strip().lower() != "shorts"
        ][:15]

        effective_privacy = str(privacy_status or self.config.youtube_privacy_status or "private").strip().lower()
        status_block: dict[str, Any] = {
            "privacyStatus": "private" if publish_at else effective_privacy,
            "selfDeclaredMadeForKids": False,
        }
        if publish_at:
            status_block["publishAt"] = publish_at

        body = {
            "snippet": {
                "title": title,
                "description": description[:5000],
                "tags": clean_tags,
                "categoryId": self.config.youtube_category_id,
                "defaultLanguage": "es",
                "defaultAudioLanguage": "es-419",
            },
            "status": status_block,
        }

        service = self._get_service()
        from googleapiclient.http import MediaFileUpload

        media = MediaFileUpload(
            str(video_path),
            mimetype="video/mp4",
            chunksize=4 * 1024 * 1024,
            resumable=True,
        )
        request = service.videos().insert(part="snippet,status", body=body, media_body=media)

        response: dict[str, Any] | None = None
        while response is None:
            status, response = request.next_chunk()
            if status:
                logger.info("Subiendo video a YouTube: %d%%", int(status.progress() * 100))

        video_id = str((response or {}).get("id") or "").strip()
        if not video_id:
            raise RuntimeError(f"YouTube API no devolvió video ID: {response}")

        url = f"https://www.youtube.com/watch?v={video_id}"
        logger.info("Video publicado en YouTube (%s): %s", status_block["privacyStatus"], url)

        if thumbnail_path is not None and Path(thumbnail_path).is_file():
            try:
                thumb_media = MediaFileUpload(str(thumbnail_path), mimetype="image/jpeg")
                service.thumbnails().set(videoId=video_id, media_body=thumb_media).execute()
                logger.info("Portada 16:9 personalizada cargada en YouTube para %s.", video_id)
            except Exception as exc:
                logger.warning(
                    "El video se subió pero YouTube no aceptó la portada personalizada: %s",
                    exc,
                )

        return UploadResult(
            video_id=video_id,
            url=url,
            privacy_status=status_block["privacyStatus"],
        )

    def upload_short(
        self,
        video_path: Path,
        titulo_yt: str,
        descripcion_yt: str,
        tags: list[str] | None = None,
        thumbnail_path: Path | None = None,
    ) -> UploadResult:
        """Sube el video `.mp4` con subida resumable y retorna ID + URL de YouTube Shorts."""
        if not video_path.is_file():
            raise FileNotFoundError(f"No se encontró el archivo de video para subir: {video_path}")

        title = " ".join(str(titulo_yt or "").split()).strip()
        if "#shorts" not in title.lower():
            title = f"{title[:82].rstrip()} #Shorts"
        title = title[:100]

        description = str(descripcion_yt or "").strip()
        if "#shorts" not in description.lower():
            description = f"{description}\n\n#Shorts"

        body = {
            "snippet": {
                "title": title,
                "description": description[:5000],
                "tags": [str(t).lstrip("#").strip() for t in (tags or []) if str(t).strip()][:15],
                "categoryId": self.config.youtube_category_id,
                "defaultLanguage": "es",
                "defaultAudioLanguage": "es-419",
            },
            "status": {
                "privacyStatus": self.config.youtube_privacy_status,
                "selfDeclaredMadeForKids": False,
            },
        }

        service = self._get_service()
        from googleapiclient.http import MediaFileUpload

        media = MediaFileUpload(
            str(video_path),
            mimetype="video/mp4",
            chunksize=4 * 1024 * 1024,
            resumable=True,
        )
        request = service.videos().insert(part="snippet,status", body=body, media_body=media)

        response: dict[str, Any] | None = None
        while response is None:
            status, response = request.next_chunk()
            if status:
                logger.info("Subiendo a YouTube: %d%%", int(status.progress() * 100))

        video_id = str((response or {}).get("id") or "").strip()
        if not video_id:
            raise RuntimeError(f"YouTube API no devolvió video ID: {response}")

        url = f"https://youtube.com/shorts/{video_id}"
        logger.info("Short publicado en YouTube (%s): %s", self.config.youtube_privacy_status, url)

        if thumbnail_path is not None and Path(thumbnail_path).is_file():
            try:
                thumb_media = MediaFileUpload(str(thumbnail_path), mimetype="image/jpeg")
                service.thumbnails().set(videoId=video_id, media_body=thumb_media).execute()
                logger.info("Portada personalizada cargada en YouTube para %s.", video_id)
            except Exception as exc:
                logger.warning(
                    "El video se subió pero YouTube no aceptó la portada personalizada "
                    "(verificá el canal por teléfono para miniaturas): %s",
                    exc,
                )

        return UploadResult(
            video_id=video_id,
            url=url,
            privacy_status=self.config.youtube_privacy_status,
        )
