"""Gestión de cupos y dosis diarias/semanales para Gemini Free Tier y YouTube Data API v3.

Persiste el estado en Firestore: `system_config/quota_state`.
- Reseteo diario sincronizado con 00:00 America/Los_Angeles (05:00 ART en horario estándar,
  horario oficial de reinicio de cuotas de Google AI Studio).
- Pre-vuelo con `models.countTokens` + buffer de salida (default 1200 tokens) y margen de
  seguridad del 85% (freno preventivo antes de tocar límites de cuota).
- Post-vuelo registrando `usageMetadata.totalTokenCount` real.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any, Callable

try:
    from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
except ImportError:  # pragma: no cover
    ZoneInfo = None  # type: ignore[assignment]
    ZoneInfoNotFoundError = Exception  # type: ignore[assignment,misc]

from automation.config import PipelineConfig

logger = logging.getLogger(__name__)

QUOTA_COLLECTION = "system_config"
QUOTA_DOC_ID = "quota_state"


def _pacific_tz():
    """Retorna America/Los_Angeles (00:00 PT ≈ 05:00 ART), con fallback seguro a UTC-8."""
    if ZoneInfo is not None:
        try:
            return ZoneInfo("America/Los_Angeles")
        except ZoneInfoNotFoundError:
            pass
    return timezone(timedelta(hours=-8))


def current_reset_keys(now_utc: datetime | None = None) -> tuple[str, str]:
    """Devuelve `(YYYY-MM-DD, YYYY-Www)` en horario Pacific (00:00 PT / 05:00 ART)."""
    now = now_utc or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    pt_now = now.astimezone(_pacific_tz())
    day_key = pt_now.strftime("%Y-%m-%d")
    iso_year, iso_week, _ = pt_now.isocalendar()
    week_key = f"{iso_year}-W{iso_week:02d}"
    return day_key, week_key


@dataclass(frozen=True)
class QuotaCheckResult:
    allowed: bool
    reason: str
    estimated_tokens: int
    tokens_used_today: int
    daily_effective_limit: int
    requests_used_today: int
    daily_rpd_limit: int


class QuotaManager:
    """Administra cupos diarios/semanales de Gemini y cupo diario de subidas a YouTube."""

    def __init__(
        self,
        db: Any,
        config: PipelineConfig,
        now_provider: Callable[[], datetime] | None = None,
    ) -> None:
        self.db = db
        self.config = config
        self._now = now_provider or (lambda: datetime.now(timezone.utc))
        self._doc_ref = db.collection(QUOTA_COLLECTION).document(QUOTA_DOC_ID)

    def _default_state(self, day_key: str, week_key: str) -> dict[str, Any]:
        return {
            "daily_token_limit": self.config.daily_token_limit,
            "weekly_token_limit": self.config.weekly_token_limit,
            "daily_rpd_limit": self.config.daily_rpd_limit,
            "youtube_daily_limit": self.config.youtube_daily_limit,
            "safety_margin": self.config.safety_margin,
            "tokens_used_today": 0,
            "tokens_used_week": 0,
            "requests_used_today": 0,
            "youtube_uploads_today": 0,
            "last_reset_date": day_key,
            "last_weekly_reset_date": week_key,
            "updated_at": self._now().isoformat(),
        }

    def get_state(self, persist: bool = True) -> dict[str, Any]:
        """Lee `system_config/quota_state`, aplica resets diario/semanal si corresponde y persiste."""
        day_key, week_key = current_reset_keys(self._now())
        snap = self._doc_ref.get()
        changed = False

        if not snap.exists:
            state = self._default_state(day_key, week_key)
            changed = True
        else:
            raw = snap.to_dict() or {}
            state = {
                "daily_token_limit": int(raw.get("daily_token_limit") or self.config.daily_token_limit),
                "weekly_token_limit": int(raw.get("weekly_token_limit") or self.config.weekly_token_limit),
                "daily_rpd_limit": int(raw.get("daily_rpd_limit") or self.config.daily_rpd_limit),
                "youtube_daily_limit": int(raw.get("youtube_daily_limit") or self.config.youtube_daily_limit),
                "safety_margin": float(raw.get("safety_margin") or self.config.safety_margin),
                "tokens_used_today": int(raw.get("tokens_used_today") or 0),
                "tokens_used_week": int(raw.get("tokens_used_week") or 0),
                "requests_used_today": int(raw.get("requests_used_today") or 0),
                "youtube_uploads_today": int(raw.get("youtube_uploads_today") or 0),
                "last_reset_date": str(raw.get("last_reset_date") or ""),
                "last_weekly_reset_date": str(raw.get("last_weekly_reset_date") or ""),
                "updated_at": str(raw.get("updated_at") or ""),
            }

            if state["last_reset_date"] != day_key:
                logger.info(
                    "Reseteo diario de cupos ejecutado (%s -> %s, 00:00 PT / 05:00 ART)",
                    state["last_reset_date"] or "inicial",
                    day_key,
                )
                state["tokens_used_today"] = 0
                state["requests_used_today"] = 0
                state["youtube_uploads_today"] = 0
                state["last_reset_date"] = day_key
                changed = True

            if state["last_weekly_reset_date"] != week_key:
                logger.info(
                    "Reseteo semanal de cupos ejecutado (%s -> %s)",
                    state["last_weekly_reset_date"] or "inicial",
                    week_key,
                )
                state["tokens_used_week"] = 0
                state["last_weekly_reset_date"] = week_key
                changed = True

        if changed and persist:
            state["updated_at"] = self._now().isoformat()
            self._doc_ref.set(state, merge=True)

        return state

    def can_consume_gemini(
        self,
        prompt_text: str,
        count_tokens_fn: Callable[[str], int],
        output_buffer: int | None = None,
        persist_reset: bool = True,
    ) -> QuotaCheckResult:
        """Pre-vuelo obligatorio antes de llamar a Gemini.

        Calcula `input_tokens` vía `count_tokens_fn` + buffer de salida (default 1200) y verifica:
        - `requests_used_today < daily_rpd_limit`
        - `tokens_used_today + estimated <= daily_token_limit * safety_margin`
        - `tokens_used_week + estimated <= weekly_token_limit * safety_margin`
        """
        state = self.get_state(persist=persist_reset)
        buffer_tokens = self.config.output_token_buffer if output_buffer is None else output_buffer

        daily_effective = int(state["daily_token_limit"] * state["safety_margin"])
        weekly_effective = int(state["weekly_token_limit"] * state["safety_margin"])

        if state["requests_used_today"] >= state["daily_rpd_limit"]:
            return QuotaCheckResult(
                allowed=False,
                reason="daily_rpd_limit_reached",
                estimated_tokens=0,
                tokens_used_today=state["tokens_used_today"],
                daily_effective_limit=daily_effective,
                requests_used_today=state["requests_used_today"],
                daily_rpd_limit=state["daily_rpd_limit"],
            )

        input_tokens = int(count_tokens_fn(prompt_text))
        estimated = input_tokens + int(buffer_tokens)

        if state["tokens_used_today"] + estimated > daily_effective:
            return QuotaCheckResult(
                allowed=False,
                reason="daily_token_limit_safety_margin",
                estimated_tokens=estimated,
                tokens_used_today=state["tokens_used_today"],
                daily_effective_limit=daily_effective,
                requests_used_today=state["requests_used_today"],
                daily_rpd_limit=state["daily_rpd_limit"],
            )

        if state["tokens_used_week"] + estimated > weekly_effective:
            return QuotaCheckResult(
                allowed=False,
                reason="weekly_token_limit_safety_margin",
                estimated_tokens=estimated,
                tokens_used_today=state["tokens_used_today"],
                daily_effective_limit=daily_effective,
                requests_used_today=state["requests_used_today"],
                daily_rpd_limit=state["daily_rpd_limit"],
            )

        return QuotaCheckResult(
            allowed=True,
            reason="ok",
            estimated_tokens=estimated,
            tokens_used_today=state["tokens_used_today"],
            daily_effective_limit=daily_effective,
            requests_used_today=state["requests_used_today"],
            daily_rpd_limit=state["daily_rpd_limit"],
        )

    def record_gemini_usage(self, total_token_count: int) -> dict[str, Any]:
        """Post-vuelo: suma tokens reales y request consumido en `system_config/quota_state`."""
        state = self.get_state(persist=True)
        tokens = max(0, int(total_token_count or 0))
        state["tokens_used_today"] += tokens
        state["tokens_used_week"] += tokens
        state["requests_used_today"] += 1
        state["updated_at"] = self._now().isoformat()
        self._doc_ref.set(state, merge=True)
        return state

    def can_upload_youtube(self, persist_reset: bool = True) -> tuple[bool, dict[str, Any]]:
        """Verifica si queda cupo diario de subidas a YouTube (default 5 videos/día)."""
        state = self.get_state(persist=persist_reset)
        allowed = state["youtube_uploads_today"] < state["youtube_daily_limit"]
        return allowed, state

    def record_youtube_upload(self) -> dict[str, Any]:
        """Incrementa el contador diario de subidas exitosas a YouTube."""
        state = self.get_state(persist=True)
        state["youtube_uploads_today"] += 1
        state["updated_at"] = self._now().isoformat()
        self._doc_ref.set(state, merge=True)
        return state
