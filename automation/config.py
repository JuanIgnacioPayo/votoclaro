"""Configuración centralizada desde variables de entorno para el pipeline VotoClaro."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
AUTOMATION_DIR = Path(__file__).resolve().parent


def _load_dotenv_if_present() -> None:
    """Carga .env de la raíz o de /automation sin requerir python-dotenv obligatoriamente."""
    for env_path in (ROOT_DIR / ".env", AUTOMATION_DIR / ".env"):
        if not env_path.is_file():
            continue
        try:
            for raw_line in env_path.read_text(encoding="utf-8").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = val
        except OSError:
            continue


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        return int(raw)
    except ValueError:
        return default


def _env_float(name: str, default: float) -> float:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        return float(raw)
    except ValueError:
        return default


def parse_video_formats(raw: str | None) -> list[str]:
    """Normaliza `VIDEO_FORMATS` (`both` | `16:9` | `9:16`) en una lista ordenada de aspectos."""
    val = str(raw or "both").strip().lower()
    if val in ("both", "all", "ambos", "16:9,9:16", "9:16,16:9"):
        return ["16:9", "9:16"]
    if val in ("16:9", "landscape", "video", "horizontal"):
        return ["16:9"]
    if val in ("9:16", "short", "shorts", "vertical"):
        return ["9:16"]
    return ["16:9", "9:16"]


@dataclass(frozen=True)
class PipelineConfig:
    """Parámetros de ejecución y límites gratuitos del pipeline."""

    # Firebase / Firestore
    firebase_service_account: str
    politicians_collection: str = "politicians"
    analysis_granularity: str = "items"  # "items" (lote por hallazgo) | "summary" (1 por perfil)

    # Gemini
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"

    # Cupos y seguridad (defaults conservadores para Free Tier)
    daily_token_limit: int = 250_000
    weekly_token_limit: int = 1_400_000
    daily_rpd_limit: int = 20
    youtube_daily_limit: int = 5
    safety_margin: float = 0.85
    output_token_buffer: int = 1200

    # Radar RSS
    rss_max_age_hours: int = 48

    # TTS (voz argentina edge-tts)
    tts_voice: str = "es-AR-TomasNeural"
    tts_rate: str = "+0%"

    # Motor visual Documentary Collage Motion (HyperFrames + GSAP + Foley + Grading)
    video_engine: str = "collage"  # "collage" (HyperFrames + GSAP) | "legacy" (Pillow)
    video_look: str = "auto"       # "auto" (B para archivo, A para resto) | "A" (CRT 10fps) | "B" (Pergamino 12fps)
    video_formats: str = "both"    # "both" (16:9 + 9:16 Short) | "16:9" | "9:16"
    foley_enabled: bool = True

    # YouTube Data API v3
    youtube_client_id: str = ""
    youtube_client_secret: str = ""
    youtube_refresh_token: str = ""
    youtube_privacy_status: str = "private"
    youtube_category_id: str = "25"  # News & Politics

    # Buffer API (Free / GraphQL + tus: X hilo + TikTok + Instagram Reels)
    buffer_api_key: str = ""
    buffer_organization_id: str = ""
    buffer_share_mode: str = "addToQueue"  # "addToQueue" | "shareNow" | "shareNext"

    # Sitio y salida local
    public_site_url: str = "https://aquienvoto.com.ar/"
    output_dir: Path = AUTOMATION_DIR / "output"
    max_retries: int = 3

    @classmethod
    def from_env(cls) -> "PipelineConfig":
        _load_dotenv_if_present()
        out_raw = os.getenv("AUTOMATION_OUTPUT_DIR", "").strip()
        output_dir = Path(out_raw) if out_raw else AUTOMATION_DIR / "output"
        return cls(
            firebase_service_account=os.getenv("FIREBASE_SERVICE_ACCOUNT", "").strip(),
            politicians_collection=os.getenv("POLITICIANS_COLLECTION", "politicians").strip() or "politicians",
            analysis_granularity=os.getenv("ANALYSIS_GRANULARITY", "items").strip().lower() or "items",
            gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
            gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite",
            daily_token_limit=_env_int("DAILY_TOKEN_LIMIT", 250_000),
            weekly_token_limit=_env_int("WEEKLY_TOKEN_LIMIT", 1_400_000),
            daily_rpd_limit=_env_int("DAILY_RPD_LIMIT", 20),
            youtube_daily_limit=_env_int("YOUTUBE_DAILY_LIMIT", 5),
            safety_margin=max(0.1, min(1.0, _env_float("SAFETY_MARGIN", 0.85))),
            output_token_buffer=_env_int("OUTPUT_TOKEN_BUFFER", 1200),
            rss_max_age_hours=_env_int("RSS_MAX_AGE_HOURS", 48),
            tts_voice=os.getenv("TTS_VOICE", "es-AR-TomasNeural").strip() or "es-AR-TomasNeural",
            tts_rate=os.getenv("TTS_RATE", "+0%").strip() or "+0%",
            video_engine=os.getenv("VIDEO_ENGINE", "collage").strip().lower() or "collage",
            video_look=os.getenv("VIDEO_LOOK", "auto").strip() or "auto",
            video_formats=os.getenv("VIDEO_FORMATS", "both").strip().lower() or "both",
            foley_enabled=os.getenv("FOLEY_ENABLED", "true").strip().lower() not in ("0", "false", "no"),
            youtube_client_id=os.getenv("YOUTUBE_CLIENT_ID", "").strip(),
            youtube_client_secret=os.getenv("YOUTUBE_CLIENT_SECRET", "").strip(),
            youtube_refresh_token=os.getenv("YOUTUBE_REFRESH_TOKEN", "").strip(),
            youtube_privacy_status=os.getenv("YOUTUBE_PRIVACY_STATUS", "private").strip() or "private",
            youtube_category_id=os.getenv("YOUTUBE_CATEGORY_ID", "25").strip() or "25",
            buffer_api_key=os.getenv("BUFFER_API_KEY", "").strip(),
            buffer_organization_id=os.getenv("BUFFER_ORGANIZATION_ID", "").strip(),
            buffer_share_mode=os.getenv("BUFFER_SHARE_MODE", "addToQueue").strip() or "addToQueue",
            public_site_url=os.getenv("PUBLIC_SITE_URL", "https://aquienvoto.com.ar/").strip()
            or "https://aquienvoto.com.ar/",
            output_dir=output_dir,
            max_retries=_env_int("MAX_JOB_RETRIES", 3),
        )
