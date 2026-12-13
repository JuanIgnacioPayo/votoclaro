"""Worker automático que procesa solicitudes `ingest_requests` creadas desde `/estudio` (Admin).

Uso:
  python -m automation.process_requests --check-only   # Verifica si hay solicitudes pendientes (0 costo)
  python -m automation.process_requests --run          # Investiga candidato + genera primer Short 9:16
"""

from __future__ import annotations

import argparse
import logging
import os
import re
import sys
from datetime import datetime, timezone
from typing import Any

from automation.config import PipelineConfig
from automation.firestore_client import init_firestore

logger = logging.getLogger("votoclaro.requests")


def _write_github_output(key: str, value: str) -> None:
    gh_out = os.getenv("GITHUB_OUTPUT", "").strip()
    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as fp:
            fp.write(f"{key}={value}\n")


def find_pending_requests(db: Any) -> list[dict[str, Any]]:
    """Devuelve solicitudes `ingest_requests` en estado `pendiente`, ordenadas de la más antigua a la más reciente."""
    pending: list[dict[str, Any]] = []
    for snap in db.collection("ingest_requests").stream():
        data = snap.to_dict() or {}
        if str(data.get("status") or "").strip().lower() == "pendiente":
            pending.append({"id": snap.id, **data})
    pending.sort(key=lambda x: str(x.get("createdAt") or ""))
    return pending


def find_pending_video_requests(db: Any) -> list[dict[str, Any]]:
    """Devuelve solicitudes explícitas de `video_requests` en estado `pendiente`."""
    pending: list[dict[str, Any]] = []
    for snap in db.collection("video_requests").stream():
        data = snap.to_dict() or {}
        if str(data.get("status") or "").strip().lower() == "pendiente":
            pending.append({"id": snap.id, **data})
    pending.sort(key=lambda x: str(x.get("createdAt") or ""))
    return pending


def _get_publish_mode(db: Any) -> str:
    try:
        snap = db.collection("system_config").document("publish_settings").get()
        if snap.exists:
            raw = str((snap.to_dict() or {}).get("mode") or "confirm").strip().lower()
            if raw in ("confirm", "turbo"):
                return raw
    except Exception:
        pass
    return "confirm"


def process_next_request(
    config: PipelineConfig,
    *,
    db: Any | None = None,
    max_videos: int = 1,
    dry_run: bool = False,
) -> bool:
    """Procesa la solicitud `pendiente` más antigua: investiga fuentes reales y genera el primer Short."""
    from automation.candidate_ingest import ingest_candidate
    from automation.main import run_pipeline

    firestore_db = db if db is not None else init_firestore(config.firebase_service_account)
    pending = find_pending_requests(firestore_db)
    if not pending:
        logger.info("No hay solicitudes pendientes en ingest_requests.")
        return False

    req = pending[0]
    req_id = req["id"]
    req_ref = firestore_db.collection("ingest_requests").document(req_id)
    candidate_name = str(req.get("candidateName") or "").strip()
    party = str(req.get("party") or "").strip()
    raw_urls = str(req.get("youtubeUrls") or "").strip()
    youtube_urls = [u.strip() for u in re.split(r"[\s,]+", raw_urls) if u.strip()]

    now_iso = datetime.now(timezone.utc).isoformat()
    req_ref.set({"status": "investigando", "startedAt": now_iso, "errorMessage": ""}, merge=True)

    try:
        logger.info("Procesando solicitud %s: investigando a '%s'...", req_id, candidate_name)
        ingest_res = ingest_candidate(
            config,
            candidate_name=candidate_name,
            party=party,
            youtube_urls=youtube_urls or None,
            dry_run=dry_run,
            db=firestore_db,
        )

        published = 0
        publish_mode = _get_publish_mode(firestore_db)
        if not dry_run and max_videos > 0 and publish_mode == "turbo":
            req_ref.set(
                {
                    "status": "generando_videos",
                    "politicianId": ingest_res.politician_id,
                    "definedAxes": ingest_res.defined_axes,
                    "sourcesUsed": ingest_res.sources_used,
                },
                merge=True,
            )
            summary = run_pipeline(config, dry_run=False, max_videos=max_videos, db=firestore_db)
            published = summary.published_jobs

        req_ref.set(
            {
                "status": "completado",
                "politicianId": ingest_res.politician_id,
                "definedAxes": ingest_res.defined_axes,
                "sourcesUsed": ingest_res.sources_used,
                "publishedVideos": published,
                "awaitingVideoTrigger": publish_mode != "turbo",
                "finishedAt": datetime.now(timezone.utc).isoformat(),
            },
            merge=True,
        )
        logger.info(
            "Solicitud %s completada (%s): ejes=%d/6, videos_publicados=%d",
            req_id,
            candidate_name,
            ingest_res.defined_axes,
            published,
        )
        return True
    except Exception as exc:
        logger.exception("Error procesando solicitud %s (%s): %s", req_id, candidate_name, exc)
        req_ref.set(
            {
                "status": "error",
                "errorMessage": str(exc)[:300],
                "finishedAt": datetime.now(timezone.utc).isoformat(),
            },
            merge=True,
        )
        return False


def process_next_video_request(
    config: PipelineConfig,
    *,
    db: Any | None = None,
    dry_run: bool = False,
) -> bool:
    """Procesa una solicitud explícita de `video_requests` (disparada por el admin en /estudio)."""
    from automation.main import run_pipeline

    firestore_db = db if db is not None else init_firestore(config.firebase_service_account)
    pending = find_pending_video_requests(firestore_db)
    if not pending:
        return False

    req = pending[0]
    req_id = req["id"]
    req_ref = firestore_db.collection("video_requests").document(req_id)
    pol_id = str(req.get("politicianId") or "").strip()
    pol_name = str(req.get("politicianName") or pol_id).strip()

    req_ref.set(
        {"status": "generando", "startedAt": datetime.now(timezone.utc).isoformat(), "errorMessage": ""},
        merge=True,
    )
    try:
        # Si el admin pidió un candidato puntual, le damos manual_boost alto temporalmente para priorizarlo
        if pol_id:
            firestore_db.collection(config.politicians_collection).document(pol_id).set(
                {"manual_boost": 500}, merge=True
            )
        summary = run_pipeline(config, dry_run=dry_run, max_videos=1, db=firestore_db)
        next_status = "publicado" if summary.published_jobs > 0 else "listo_para_aprobar"
        req_ref.set(
            {
                "status": next_status,
                "processedJobs": summary.processed_jobs,
                "publishedJobs": summary.published_jobs,
                "finishedAt": datetime.now(timezone.utc).isoformat(),
            },
            merge=True,
        )
        logger.info("Solicitud de video %s (%s) finalizada → %s", req_id, pol_name, next_status)
        return True
    except Exception as exc:
        logger.exception("Error procesando video_request %s (%s): %s", req_id, pol_name, exc)
        req_ref.set(
            {
                "status": "error",
                "errorMessage": str(exc)[:300],
                "finishedAt": datetime.now(timezone.utc).isoformat(),
            },
            merge=True,
        )
        return False


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    parser = argparse.ArgumentParser(description="Procesador automático de solicitudes de candidatos VotoClaro.")
    parser.add_argument("--check-only", action="store_true", help="Sólo verifica si existen solicitudes pendientes.")
    parser.add_argument("--run", action="store_true", help="Procesa la siguiente solicitud pendiente.")
    parser.add_argument("--max-videos", type=int, default=1, help="Máximo de videos a generar tras la ingesta.")
    parser.add_argument("--dry-run", action="store_true", help="Simula sin escribir en Firestore ni subir a YouTube.")
    args = parser.parse_args(argv)

    config = PipelineConfig.from_env()
    if not config.firebase_service_account:
        logger.warning("Falta FIREBASE_SERVICE_ACCOUNT; saliendo limpiamente.")
        _write_github_output("has_pending", "false")
        return 0

    if args.check_only:
        db = init_firestore(config.firebase_service_account)
        pending_ing = find_pending_requests(db)
        pending_vid = find_pending_video_requests(db)
        total = len(pending_ing) + len(pending_vid)
        has_pending = "true" if total > 0 else "false"
        print(f"has_pending={has_pending} ingest={len(pending_ing)} video={len(pending_vid)}")
        _write_github_output("has_pending", has_pending)
        return 0

    if args.run:
        db = init_firestore(config.firebase_service_account)
        did_ingest = process_next_request(config, db=db, max_videos=args.max_videos, dry_run=args.dry_run)
        if not did_ingest:
            process_next_video_request(config, db=db, dry_run=args.dry_run)
        return 0

    parser.print_help()
    return 0


if __name__ == "__main__":
    sys.exit(main())
