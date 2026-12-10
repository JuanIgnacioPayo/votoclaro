"""Cola secuencial con bloqueo estricto por personaje y máquina de estados `video_jobs/{analisisId}`.

Reglas implementadas:
- Documento singleton `pipeline_state/current_lock`:
  `active_personaje_id`, `status` ("idle" | "en_proceso"), `locked_at`, `total_items`, `completed_items`.
- Procesamiento estrictamente secuencial (1 solo personaje a la vez):
  1. Si `active_personaje_id` está en proceso y le quedan análisis no terminales, se IGNORA el radar RSS.
  2. Si se agota el cupo de Gemini o YouTube a mitad del lote, NO se libera el lock.
  3. Sólo cuando TODOS los análisis del personaje activo llegan a `publicado` o `error_manual`,
     se libera el lock, se corre el radar RSS y se adquiere el siguiente personaje con mayor
     `coyuntura_score + manual_boost` mediante una transacción en Firestore.
- Máquina de estados idempotente (`video_jobs/{analisisId}`):
  `pendiente` → `guion_generado` → `audio_generado` → `video_renderizado` → `publicado`
  (o `error_manual` sólo cuando `retry_count >= 3`).
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Callable

from automation.config import PipelineConfig
from automation.firestore_client import (
    AnalysisUnit,
    extract_analyses_for_politician,
    get_politician,
    list_politicians,
)
from automation.radar_coyuntura import compute_priority_score

logger = logging.getLogger(__name__)

LOCK_COLLECTION = "pipeline_state"
LOCK_DOC_ID = "current_lock"
JOBS_COLLECTION = "video_jobs"

VALID_STATES = (
    "pendiente",
    "guion_generado",
    "audio_generado",
    "video_renderizado",
    "publicado",
    "error_manual",
)
TERMINAL_STATES = frozenset({"publicado", "error_manual"})

# Orden de ejecución dentro del lote del personaje activo:
# primero terminar ítems que NO gastan tokens de Gemini, luego `pendiente`.
RESUME_PRIORITY = {
    "video_renderizado": 0,
    "audio_generado": 1,
    "guion_generado": 2,
    "pendiente": 3,
}

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "pendiente": {"guion_generado", "error_manual"},
    "guion_generado": {"audio_generado", "error_manual"},
    "audio_generado": {"video_renderizado", "error_manual"},
    "video_renderizado": {"publicado", "error_manual"},
    "publicado": set(),
    "error_manual": set(),
}


@dataclass
class ActiveBatch:
    """Lote activo bloqueado para un único personaje."""

    politician: dict[str, Any]
    analyses_by_id: dict[str, AnalysisUnit]
    pending_jobs: list[dict[str, Any]]
    total_items: int
    completed_items: int


class QueueManager:
    """Gestiona el lock por personaje y la máquina de estados de `video_jobs`."""

    def __init__(
        self,
        db: Any,
        config: PipelineConfig,
        now_provider: Callable[[], datetime] | None = None,
    ) -> None:
        self.db = db
        self.config = config
        self._now = now_provider or (lambda: datetime.now(timezone.utc))
        self._lock_ref = db.collection(LOCK_COLLECTION).document(LOCK_DOC_ID)

    def get_lock(self) -> dict[str, Any]:
        snap = self._lock_ref.get()
        if not snap.exists:
            return {
                "active_personaje_id": None,
                "status": "idle",
                "locked_at": None,
                "total_items": 0,
                "completed_items": 0,
            }
        data = snap.to_dict() or {}
        return {
            "active_personaje_id": data.get("active_personaje_id"),
            "status": str(data.get("status") or "idle"),
            "locked_at": data.get("locked_at"),
            "total_items": int(data.get("total_items") or 0),
            "completed_items": int(data.get("completed_items") or 0),
        }

    def get_job(self, analisis_id: str) -> dict[str, Any] | None:
        snap = self.db.collection(JOBS_COLLECTION).document(analisis_id).get()
        if not snap.exists:
            return None
        data = snap.to_dict() or {}
        # Siempre usar el ID autoritativo del documento (evita manipulación del campo interno)
        data["analisis_id"] = snap.id
        return data

    def ensure_jobs_for_analyses(
        self,
        analyses: list[AnalysisUnit],
        persist: bool = True,
    ) -> list[dict[str, Any]]:
        """Crea idempotente cada `video_jobs/{analisisId}` si no existe; preserva estados existentes."""
        now_iso = self._now().isoformat()
        jobs: list[dict[str, Any]] = []
        for unit in analyses:
            existing = self.get_job(unit.analisis_id)
            if existing is not None:
                jobs.append(existing)
                continue
            job_doc = {
                "personaje_id": unit.personaje_id,
                "analisis_id": unit.analisis_id,
                "analysis_kind": unit.kind,
                "titulo_contexto": unit.titulo_contexto,
                "status": "pendiente",
                "retry_count": 0,
                "last_error": None,
                "script_data": None,
                "youtube_video_id": None,
                "youtube_url": None,
                "created_at": now_iso,
                "updated_at": now_iso,
            }
            if persist:
                self.db.collection(JOBS_COLLECTION).document(unit.analisis_id).set(job_doc)
            jobs.append(job_doc)
        return jobs

    def _partition_jobs(self, jobs: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], int]:
        completed = sum(1 for j in jobs if j.get("status") in TERMINAL_STATES)
        pending = [j for j in jobs if j.get("status") not in TERMINAL_STATES]
        pending.sort(key=lambda j: (RESUME_PRIORITY.get(str(j.get("status")), 99), str(j.get("analisis_id"))))
        return pending, completed

    def _update_lock_progress(self, pol_id: str, total_items: int, completed_items: int) -> None:
        self._lock_ref.set(
            {
                "active_personaje_id": pol_id,
                "status": "en_proceso",
                "total_items": total_items,
                "completed_items": completed_items,
                "updated_at": self._now().isoformat(),
            },
            merge=True,
        )

    def release_lock(self) -> None:
        """Libera el lock a `idle` únicamente cuando el personaje activo finalizó todo su lote."""
        logger.info("Liberando lock `pipeline_state/current_lock` → idle.")
        self._lock_ref.set(
            {
                "active_personaje_id": None,
                "status": "idle",
                "locked_at": None,
                "total_items": 0,
                "completed_items": 0,
                "updated_at": self._now().isoformat(),
            },
            merge=True,
        )

    def _acquire_lock_transaction(self, pol_id: str, total_items: int, completed_items: int) -> bool:
        """Adquiere `pipeline_state/current_lock` de forma atómica con transacción en Firestore."""
        now_iso = self._now().isoformat()
        lock_payload = {
            "active_personaje_id": pol_id,
            "status": "en_proceso",
            "locked_at": now_iso,
            "total_items": total_items,
            "completed_items": completed_items,
            "updated_at": now_iso,
        }

        def _tx_body(transaction: Any) -> bool:
            snap = self._lock_ref.get(transaction=transaction)
            if snap.exists:
                cur = snap.to_dict() or {}
                if cur.get("status") == "en_proceso" and cur.get("active_personaje_id"):
                    return False
            transaction.set(self._lock_ref, lock_payload)
            return True

        transaction = self.db.transaction()
        try:
            from firebase_admin import firestore as fb_firestore

            if hasattr(fb_firestore, "transactional") and not getattr(transaction, "_is_mock", False):
                wrapped = fb_firestore.transactional(_tx_body)
                return bool(wrapped(transaction))
        except ImportError:
            pass

        # Ruta compatible con mocks / transacciones directas
        return bool(_tx_body(transaction))

    def resolve_active_batch(
        self,
        radar_fn: Callable[[], dict[str, int]],
        dry_run: bool = False,
    ) -> ActiveBatch | None:
        """Resuelve el personaje y lote a procesar respetando el lock secuencial estricto.

        1. Si `current_lock` está `en_proceso` y al personaje activo le quedan ítems no terminales:
           IGNORA el radar RSS y continúa exactamente donde quedó.
        2. Si al personaje activo ya no le quedan ítems pendientes: libera el lock.
        3. Si el lock está `idle`: ejecuta el radar RSS y bloquea por transacción al siguiente
           personaje con mayor `coyuntura_score + manual_boost` que tenga análisis pendientes.
        """
        lock = self.get_lock()
        active_id = lock.get("active_personaje_id")

        if lock.get("status") == "en_proceso" and active_id:
            pol = get_politician(self.db, active_id, collection_name=self.config.politicians_collection)
            if pol is not None:
                analyses = extract_analyses_for_politician(
                    self.db,
                    active_id,
                    pol,
                    granularity=self.config.analysis_granularity,
                    collection_name=self.config.politicians_collection,
                )
                jobs = self.ensure_jobs_for_analyses(analyses, persist=not dry_run)
                pending, completed = self._partition_jobs(jobs)
                if pending:
                    logger.info(
                        "Lock activo mantenido para '%s' (%d/%d completados, %d pendientes). Se omite radar RSS.",
                        pol.get("name", active_id),
                        completed,
                        len(jobs),
                        len(pending),
                    )
                    if not dry_run:
                        self._update_lock_progress(active_id, len(jobs), completed)
                    return ActiveBatch(
                        politician=pol,
                        analyses_by_id={a.analisis_id: a for a in analyses},
                        pending_jobs=pending,
                        total_items=len(jobs),
                        completed_items=completed,
                    )

            logger.info("Todos los análisis de '%s' terminaron (o el perfil ya no existe).", active_id)
            if not dry_run:
                self.release_lock()

        # Lock libre → ejecutar radar de coyuntura (0 tokens) y elegir el siguiente personaje
        logger.info("Lock en estado idle: ejecutando radar de coyuntura RSS...")
        scores = radar_fn() or {}

        politicians = list_politicians(self.db, collection_name=self.config.politicians_collection)
        candidates: list[tuple[int, str, dict[str, Any], list[AnalysisUnit], list[dict[str, Any]]]] = []

        for pol in politicians:
            pol_id = pol["id"]
            if pol_id in scores:
                pol["coyuntura_score"] = scores[pol_id]
            analyses = extract_analyses_for_politician(
                self.db,
                pol_id,
                pol,
                granularity=self.config.analysis_granularity,
                collection_name=self.config.politicians_collection,
            )
            if not analyses:
                continue
            # Inspección sin crear todavía jobs para candidatos no ganadores
            jobs_preview = self.ensure_jobs_for_analyses(analyses, persist=False)
            pending, _ = self._partition_jobs(jobs_preview)
            if not pending:
                continue
            priority = compute_priority_score(pol)
            candidates.append((priority, str(pol.get("name") or pol_id).lower(), pol, analyses, jobs_preview))

        if not candidates:
            logger.info("No hay personajes con análisis pendientes de video.")
            return None

        # Mayor prioridad primero; desempate determinístico por nombre
        candidates.sort(key=lambda c: (-c[0], c[1]))
        top_priority, _, winner, winner_analyses, _ = candidates[0]
        winner_id = winner["id"]

        jobs = self.ensure_jobs_for_analyses(winner_analyses, persist=not dry_run)
        pending, completed = self._partition_jobs(jobs)

        if not dry_run:
            acquired = self._acquire_lock_transaction(winner_id, len(jobs), completed)
            if not acquired:
                logger.warning("Otro proceso adquirió `pipeline_state/current_lock` en paralelo. Abortando corrida.")
                return None

        logger.info(
            "Personaje seleccionado y bloqueado: '%s' (prioridad=%d, lote=%d ítems).",
            winner.get("name", winner_id),
            top_priority,
            len(pending),
        )
        return ActiveBatch(
            politician=winner,
            analyses_by_id={a.analisis_id: a for a in winner_analyses},
            pending_jobs=pending,
            total_items=len(jobs),
            completed_items=completed,
        )

    def advance_job_state(
        self,
        analisis_id: str,
        next_status: str,
        extra_fields: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Avanza el estado de un job validando la transición estricta de la máquina de estados."""
        if next_status not in VALID_STATES:
            raise ValueError(f"Estado inválido: {next_status}")

        job = self.get_job(analisis_id)
        if job is None:
            raise KeyError(f"No existe video_jobs/{analisis_id}")

        cur_status = str(job.get("status") or "pendiente")
        if next_status != cur_status and next_status not in ALLOWED_TRANSITIONS.get(cur_status, set()):
            raise ValueError(f"Transición no permitida en {analisis_id}: {cur_status} -> {next_status}")

        patch: dict[str, Any] = {
            "status": next_status,
            "last_error": None,
            "retry_count": 0,
            "updated_at": self._now().isoformat(),
        }
        if extra_fields:
            patch.update(extra_fields)

        self.db.collection(JOBS_COLLECTION).document(analisis_id).set(patch, merge=True)
        updated = {**job, **patch}
        return updated

    def record_job_failure(self, analisis_id: str, error: Exception | str) -> dict[str, Any]:
        """Registra un fallo técnico e incrementa `retry_count`; pasa a `error_manual` si >= 3."""
        job = self.get_job(analisis_id) or {
            "analisis_id": analisis_id,
            "status": "pendiente",
            "retry_count": 0,
        }
        retries = int(job.get("retry_count") or 0) + 1
        cur_status = str(job.get("status") or "pendiente")
        new_status = "error_manual" if retries >= self.config.max_retries else cur_status

        patch = {
            "status": new_status,
            "retry_count": retries,
            "last_error": str(error)[:500],
            "updated_at": self._now().isoformat(),
        }
        self.db.collection(JOBS_COLLECTION).document(analisis_id).set(patch, merge=True)
        if new_status == "error_manual":
            logger.error("Job %s alcanzó %d fallos consecutivos → marcado como `error_manual`.", analisis_id, retries)
        else:
            logger.warning("Job %s falló (intento %d/%d): %s", analisis_id, retries, self.config.max_retries, error)
        return {**job, **patch}

    def sync_lock_after_batch(self, pol_id: str, analyses: list[AnalysisUnit], dry_run: bool = False) -> bool:
        """Actualiza el progreso del lock; lo libera SÓLO si todos los ítems son terminales.

        Devuelve `True` si se liberó el lock, `False` si sigue bloqueado para el personaje.
        """
        jobs = self.ensure_jobs_for_analyses(analyses, persist=False)
        pending, completed = self._partition_jobs(jobs)
        if not pending:
            if not dry_run:
                self.release_lock()
            return True

        if not dry_run:
            self._update_lock_progress(pol_id, len(jobs), completed)
        return False
