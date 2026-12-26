"""Orquestador principal del pipeline autogestionado Audio + Video (9:16) de VotoClaro.

Uso:
  python -m automation.main                  # Producción: radar/lock → guion → TTS → render 9:16 → YouTube
  python -m automation.main --dry-run        # Prueba completa hasta .mp4 local sin subir a YouTube
  python -m automation.main --dry-run --max-videos 2
"""

from __future__ import annotations

import argparse
import logging
import shutil
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable
from urllib.parse import urlparse

from automation.collage_renderer import render_collage_video
from automation.config import PipelineConfig
from automation.firestore_client import AnalysisUnit, _safe_doc_id, init_firestore
from automation.queue_manager import QueueManager
from automation.quota_manager import QuotaManager
from automation.radar_coyuntura import update_coyuntura_scores
from automation.script_gen import QuotaExhaustedError, ScriptGenerator
from automation.tactile_assets import generate_youtube_thumbnail
from automation.tts_generator import generate_tts_and_subtitles
from automation.video_renderer import render_vertical_video
from automation.youtube_uploader import YouTubeUploader

logger = logging.getLogger("votoclaro.automation")


@dataclass
class RunSummary:
    active_personaje_id: str | None = None
    active_personaje_name: str | None = None
    processed_jobs: int = 0
    published_jobs: int = 0
    rendered_files: list[Path] = field(default_factory=list)
    skipped_gemini_quota: int = 0
    paused_youtube_quota: bool = False
    failed_jobs: int = 0
    lock_released: bool = False


def _resolve_safe_job_dir(output_dir: Path, analisis_id: str) -> tuple[Path, str]:
    """Construye un subdirectorio seguro dentro de `output_dir` bloqueando path traversal."""
    base_dir = output_dir.resolve()
    safe_name = _safe_doc_id(analisis_id)
    job_dir = (base_dir / safe_name).resolve()
    if job_dir == base_dir or not job_dir.is_relative_to(base_dir):
        raise ValueError(f"Ruta de trabajo insegura para analisis_id='{analisis_id}'.")
    return job_dir, safe_name


def _cleanup_job_files(job_dir: Path, output_dir: Path, keep_mp4: Path | None = None) -> None:
    """Limpia archivos temporales locales tras publicar (verificando confinamiento en `output_dir`)."""
    base_dir = output_dir.resolve()
    resolved_job = job_dir.resolve()
    if resolved_job == base_dir or not resolved_job.is_relative_to(base_dir):
        raise ValueError(f"Se bloqueó limpieza fuera del directorio permitido: {resolved_job}")
    if not resolved_job.exists():
        return
    if keep_mp4 is None:
        shutil.rmtree(resolved_job, ignore_errors=True)
        return
    for item in resolved_job.iterdir():
        if item.resolve() == keep_mp4.resolve():
            continue
        if item.is_dir():
            shutil.rmtree(item, ignore_errors=True)
        else:
            try:
                item.unlink()
            except OSError:
                pass


def _site_host_label(url: str) -> str:
    parsed = urlparse(url)
    return parsed.netloc or "votoclaro.com.ar"


def run_pipeline(
    config: PipelineConfig,
    dry_run: bool = False,
    max_videos: int | None = None,
    keep_artifacts: bool = False,
    *,
    db: Any | None = None,
    quota_manager: QuotaManager | None = None,
    queue_manager: QueueManager | None = None,
    script_generator: ScriptGenerator | None = None,
    tts_fn: Callable[..., Any] | None = None,
    render_fn: Callable[..., Path] | None = None,
    uploader: YouTubeUploader | None = None,
    radar_fn: Callable[[], dict[str, int]] | None = None,
) -> RunSummary:
    """Ejecuta una corrida completa respetando dosis de Gemini/YouTube y lock secuencial."""
    summary = RunSummary()
    firestore_db = db if db is not None else init_firestore(config.firebase_service_account)
    qm = quota_manager or QuotaManager(firestore_db, config)
    queue = queue_manager or QueueManager(firestore_db, config)
    scripter = script_generator or ScriptGenerator(config, qm)
    yt = uploader or YouTubeUploader(config)
    tts_runner = tts_fn or generate_tts_and_subtitles
    renderer = render_fn or render_vertical_video
    radar_runner = radar_fn or (
        lambda: update_coyuntura_scores(
            firestore_db,
            collection_name=config.politicians_collection,
            max_age_hours=config.rss_max_age_hours,
            dry_run=dry_run,
        )
    )

    # En --dry-run limitamos a 1 video por defecto si no se pasó --max-videos para cuidar tokens
    effective_max = max_videos if max_videos is not None else (1 if dry_run else 0)

    batch = queue.resolve_active_batch(radar_fn=radar_runner, dry_run=dry_run)
    if batch is None:
        logger.info("Sin lote activo ni personajes con análisis pendientes. Finalizando cleanly (exit 0).")
        return summary

    pol_id = batch.politician["id"]
    pol_name = str(batch.politician.get("name") or pol_id)
    pol_photo = str(batch.politician.get("photoUrl") or "").strip()
    pol_subtitle = " · ".join(
        p for p in (str(batch.politician.get("role") or "").strip(), str(batch.politician.get("party") or "").strip()) if p
    )
    summary.active_personaje_id = pol_id
    summary.active_personaje_name = pol_name

    site_label = _site_host_label(config.public_site_url)
    gemini_exhausted = False
    youtube_exhausted = False

    for job in batch.pending_jobs:
        if effective_max > 0 and summary.processed_jobs >= effective_max:
            logger.info("Se alcanzó el límite de la corrida (--max-videos=%d).", effective_max)
            break

        analisis_id = str(job["analisis_id"])
        unit: AnalysisUnit | None = batch.analyses_by_id.get(analisis_id)
        if unit is None:
            logger.warning("El análisis %s ya no existe en el personaje %s; se omite.", analisis_id, pol_id)
            continue

        status = str(job.get("status") or "pendiente")
        script_data: dict[str, Any] | None = job.get("script_data")

        # Si ya sabemos que no hay cupo de Gemini hoy, saltear ítems `pendiente`
        # pero permitir que ítems en `guion_generado` / `audio_generado` / `video_renderizado` sigan avanzando.
        if status == "pendiente" and gemini_exhausted:
            summary.skipped_gemini_quota += 1
            logger.info("Salteando %s (pendiente): cupo de Gemini agotado por hoy.", analisis_id)
            continue

        # Si ya no hay cupo de YouTube hoy y el ítem ya está listo para subir, pausar sin gastar nada.
        if not dry_run and youtube_exhausted and status == "video_renderizado":
            logger.info("Pausando %s (video_renderizado): cupo diario de YouTube agotado.", analisis_id)
            break

        job_dir, safe_name = _resolve_safe_job_dir(config.output_dir, analisis_id)
        audio_path = job_dir / f"{safe_name}.mp3"
        ass_path = job_dir / f"{safe_name}.ass"
        mp4_path = job_dir / f"{safe_name}.mp4"
        duration_hint = 60.0

        try:
            # ─── Paso 1: pendiente → guion_generado (ÚNICO paso que consume tokens de Gemini) ───
            if status == "pendiente":
                try:
                    script_data = scripter.generate(unit)
                except QuotaExhaustedError as qerr:
                    gemini_exhausted = True
                    summary.skipped_gemini_quota += 1
                    logger.warning("Cupo de Gemini alcanzado en %s (%s). Se mantiene lock.", analisis_id, qerr.reason)
                    continue

                if not dry_run:
                    job = queue.advance_job_state(analisis_id, "guion_generado", {"script_data": script_data})
                status = "guion_generado"

            if not script_data or not script_data.get("guion_locucion"):
                raise ValueError(f"El job {analisis_id} en estado '{status}' no tiene script_data válido.")

            # Si YouTube ya está agotado en esta corrida, no tiene sentido renderizar más videos en un runner efímero
            # cuando el guion ya quedó persistido en Firestore (`guion_generado`).
            if not dry_run:
                yt_ok, yt_state = qm.can_upload_youtube()
                if not yt_ok:
                    youtube_exhausted = True
                    summary.paused_youtube_quota = True
                    logger.warning(
                        "Cupo diario de YouTube alcanzado (%d/%d). Pausando antes de subir %s; "
                        "el estado '%s' queda guardado sin reprocesar guion mañana.",
                        yt_state["youtube_uploads_today"],
                        yt_state["youtube_daily_limit"],
                        analisis_id,
                        status,
                    )
                    break

            # ─── Paso 2: guion_generado → audio_generado (0 tokens Gemini) ───
            # También regenera audio/subs si un runner efímero retoma un job en estado posterior sin archivos locales.
            need_tts = status == "guion_generado" or (
                status in ("audio_generado", "video_renderizado") and not (audio_path.is_file() and ass_path.is_file())
            )
            if need_tts:
                tts_res = tts_runner(
                    text=script_data["guion_locucion"],
                    audio_path=audio_path,
                    ass_path=ass_path,
                    voice=config.tts_voice,
                    rate=config.tts_rate,
                )
                duration_hint = float(getattr(tts_res, "duration_sec", 60.0) or 60.0)
                if status == "guion_generado":
                    if not dry_run:
                        job = queue.advance_job_state(analisis_id, "audio_generado")
                    status = "audio_generado"

            # ─── Paso 3: audio_generado → video_renderizado (0 tokens Gemini) ───
            need_render = status == "audio_generado" or (status == "video_renderizado" and not mp4_path.is_file())
            if need_render:
                if render_fn is not None or config.video_engine == "legacy":
                    rendered_mp4 = renderer(
                        audio_path=audio_path,
                        ass_path=ass_path,
                        output_mp4=mp4_path,
                        personaje_nombre=pol_name,
                        personaje_subtitulo=pol_subtitle,
                        citas_verificables=script_data.get("citas_verificables") or [],
                        duration_hint_sec=duration_hint,
                        site_label=site_label,
                        work_dir=job_dir / "slides",
                    )
                else:
                    chosen_look = config.video_look.upper()
                    if chosen_look not in ("A", "B"):
                        chosen_look = "B" if unit.kind == "archivo" else "A"
                    rendered_mp4 = render_collage_video(
                        audio_path=audio_path,
                        ass_path=ass_path,
                        output_mp4=mp4_path,
                        personaje_nombre=pol_name,
                        personaje_subtitulo=pol_subtitle,
                        citas_verificables=script_data.get("citas_verificables") or [],
                        visual_beats=script_data.get("visual_beats") or [],
                        guion_locucion=str(script_data.get("guion_locucion") or ""),
                        titulo_contexto=unit.titulo_contexto,
                        photo_url=pol_photo,
                        duration_hint_sec=duration_hint,
                        site_label=site_label,
                        look=chosen_look,
                        foley_enabled=config.foley_enabled,
                        work_dir=job_dir / "collage",
                    )
                mp4_path = Path(rendered_mp4)
                if status == "audio_generado":
                    if not dry_run:
                        job = queue.advance_job_state(analisis_id, "video_renderizado")
                    status = "video_renderizado"

            summary.rendered_files.append(mp4_path)
            summary.processed_jobs += 1

            # ─── Portada YouTube 1280x720 (mejores prácticas CTR) ───
            thumb_path = job_dir / f"{safe_name}_thumb.jpg"
            try:
                accent_map = {
                    "archivo_vs_presente": (239, 68, 68),
                    "archivo": (239, 68, 68),
                    "promesa": (250, 204, 21),
                }
                badge_map = {
                    "archivo_vs_presente": "ARCHIVO VS PRESENTE",
                    "archivo": "ARCHIVO VS PRESENTE",
                    "promesa": "VERIFICÓMETRO",
                }
                generate_youtube_thumbnail(
                    thumb_path,
                    personaje_nombre=pol_name,
                    headline=str(script_data.get("titulo_yt") or unit.titulo_contexto),
                    badge=badge_map.get(unit.kind, "ARCHIVO VERIFICABLE"),
                    photo_url=pol_photo,
                    accent_rgb=accent_map.get(unit.kind, (56, 189, 248)),
                )
            except Exception as thumb_exc:
                logger.warning("No se pudo generar portada para %s: %s", analisis_id, thumb_exc)
                thumb_path = None

            # ─── Modo --dry-run: frena antes de YouTube y conserva el .mp4 para previsualizar ───
            if dry_run:
                logger.info("[DRY-RUN] Video 9:16 listo en %s (se omite subida a YouTube).", mp4_path)
                _cleanup_job_files(job_dir, config.output_dir, keep_mp4=mp4_path)
                continue

            # ─── Control de Confirmación vs Modo Turbo (system_config/publish_settings) ───
            publish_mode = "confirm"
            try:
                ps_snap = firestore_db.collection("system_config").document("publish_settings").get()
                if ps_snap.exists:
                    raw_mode = str((ps_snap.to_dict() or {}).get("mode") or "confirm").strip().lower()
                    if raw_mode in ("confirm", "turbo"):
                        publish_mode = raw_mode
            except Exception:
                publish_mode = "confirm"

            if publish_mode != "turbo" and not bool(job.get("approved_for_youtube")):
                logger.info(
                    "Modo confirmación activo: %s queda listo esperando aprobación en /estudio antes de subir a YouTube.",
                    analisis_id,
                )
                try:
                    firestore_db.collection("video_jobs").document(_safe_doc_id(analisis_id)).set(
                        {
                            "pending_youtube_approval": True,
                            "personaje_nombre": pol_name,
                            "titulo_yt": str(script_data.get("titulo_yt") or unit.titulo_contexto)[:100],
                            "descripcion_yt": str(script_data.get("descripcion_yt") or "")[:400],
                            "has_thumbnail": bool(thumb_path and thumb_path.is_file()),
                        },
                        merge=True,
                    )
                except Exception as pend_exc:
                    logger.warning("No se pudo marcar pendiente de aprobación %s: %s", analisis_id, pend_exc)
                continue

            # ─── Paso 4: video_renderizado → publicado (YouTube Data API v3) ───
            yt_ok, yt_state = qm.can_upload_youtube()
            if not yt_ok:
                youtube_exhausted = True
                summary.paused_youtube_quota = True
                logger.warning(
                    "Cupo diario de YouTube alcanzado (%d/%d) antes de subir %s. Lock mantenido.",
                    yt_state["youtube_uploads_today"],
                    yt_state["youtube_daily_limit"],
                    analisis_id,
                )
                break

            upload_fn = getattr(yt, "upload_video", None) or yt.upload_short
            upload_kwargs: dict[str, Any] = {
                "video_path": mp4_path,
                "titulo_yt": script_data["titulo_yt"],
                "descripcion_yt": script_data["descripcion_yt"],
                "tags": script_data.get("tags") or [],
            }
            if thumb_path is not None and thumb_path.is_file():
                import inspect

                if "thumbnail_path" in inspect.signature(upload_fn).parameters:
                    upload_kwargs["thumbnail_path"] = thumb_path

            upload_res = upload_fn(**upload_kwargs)
            qm.record_youtube_upload()
            queue.advance_job_state(
                analisis_id,
                "publicado",
                {
                    "youtube_video_id": upload_res.video_id,
                    "youtube_url": upload_res.url,
                    "pending_youtube_approval": False,
                },
            )
            # Registra también el Short en la colección pública `statements` para que aparezca en /videos y /perfiles/:id
            try:
                from datetime import datetime, timezone

                first_cita = (script_data.get("citas_verificables") or [{}])[0]
                stmt_quote = str(
                    first_cita.get("texto")
                    or unit.payload.get("quote")
                    or unit.payload.get("summary")
                    or unit.titulo_contexto
                    or ""
                ).strip()[:980]
                stmt_source = str(
                    unit.payload.get("sourceName") or first_cita.get("fuente") or ""
                ).strip()[:120]
                stmt_source_url = str(unit.payload.get("sourceUrl") or "").strip()[:480]
                firestore_db.collection("statements").document(_safe_doc_id(analisis_id)).set(
                    {
                        "politicianId": pol_id,
                        "quote": stmt_quote or unit.titulo_contexto,
                        "videoUrl": upload_res.url,
                        "youtubeId": upload_res.video_id,
                        "videoType": "youtube",
                        "sourceName": stmt_source,
                        "sourceUrl": stmt_source_url if stmt_source_url.startswith(("http://", "https://")) else "",
                        "date": str(unit.payload.get("date") or datetime.now(timezone.utc).strftime("%Y-%m-%d")),
                        "axisId": str(unit.payload.get("axisId") or ""),
                        "angle": unit.titulo_contexto[:80],
                        "attributeIds": [],
                        "createdAt": datetime.now(timezone.utc).isoformat(),
                    },
                    merge=True,
                )
            except Exception as sync_exc:
                logger.warning("No se pudo sincronizar %s en colección statements: %s", analisis_id, sync_exc)
            summary.published_jobs += 1

            if not keep_artifacts:
                _cleanup_job_files(job_dir, config.output_dir, keep_mp4=None)

        except Exception as exc:
            summary.failed_jobs += 1
            logger.exception("Error procesando job %s: %s", analisis_id, exc)
            if not dry_run:
                queue.record_job_failure(analisis_id, exc)

    # Sincroniza progreso del lock; lo libera SÓLO si TODOS los ítems del personaje terminaron
    summary.lock_released = queue.sync_lock_after_batch(
        pol_id,
        list(batch.analyses_by_id.values()),
        dry_run=dry_run,
    )
    logger.info(
        "Resumen corrida (%s): procesados=%d, publicados=%d, omitidos_gemini=%d, "
        "pausa_yt=%s, fallos=%d, lock_liberado=%s",
        pol_name,
        summary.processed_jobs,
        summary.published_jobs,
        summary.skipped_gemini_quota,
        summary.paused_youtube_quota,
        summary.failed_jobs,
        summary.lock_released,
    )
    return summary


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="VotoClaro: pipeline autogestionado de Audio + Video 9:16 para YouTube Shorts."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Ejecuta radar, lock, estimación de tokens, guion, audio y render .mp4 local sin subir a YouTube.",
    )
    parser.add_argument(
        "--max-videos",
        type=int,
        default=None,
        help="Máximo de videos a procesar en esta corrida (en --dry-run por defecto es 1).",
    )
    parser.add_argument(
        "--keep-artifacts",
        action="store_true",
        help="Conserva los archivos locales generados tras publicar en YouTube.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )
    args = parse_args(argv)
    config = PipelineConfig.from_env()

    if not config.firebase_service_account:
        logger.warning(
            "FIREBASE_SERVICE_ACCOUNT no está configurado. Salteando ejecución limpiamente (exit 0)."
        )
        return 0

    run_pipeline(
        config=config,
        dry_run=args.dry_run,
        max_videos=args.max_videos,
        keep_artifacts=args.keep_artifacts,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
