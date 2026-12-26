"""Pruebas unitarias del pipeline VotoClaro Audio + Video (con mocks de Firestore, Gemini y YouTube)."""

from __future__ import annotations

import copy
import sys
import tempfile
import unittest
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

# Permite importar `automation.*` desde cualquier directorio de trabajo
ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from automation.config import PipelineConfig
from automation.firestore_client import extract_analyses_for_politician, get_manual_boost, get_politician_aliases
from automation.main import run_pipeline
from automation.queue_manager import QueueManager
from automation.quota_manager import QuotaManager
from automation.radar_coyuntura import count_mentions_for_aliases, normalize_text, update_coyuntura_scores
from automation.script_gen import GuionShort, QuotaExhaustedError, ScriptGenerator
from automation.tts_generator import (
    SHORTS_BOTTOM_SAFE_MARGIN_V,
    TTSResult,
    WordTiming,
    build_ass_content,
    group_words_into_blocks,
    restore_punctuation_to_words,
)
from automation.youtube_uploader import UploadResult


# ─────────────────────── Mocks en memoria de Firestore ───────────────────────


class FakeSnapshot:
    def __init__(self, doc_id: str, data: dict[str, Any] | None) -> None:
        self.id = doc_id
        self._data = copy.deepcopy(data) if data is not None else None

    @property
    def exists(self) -> bool:
        return self._data is not None

    def to_dict(self) -> dict[str, Any] | None:
        return copy.deepcopy(self._data) if self._data is not None else None


class FakeTransaction:
    _is_mock = True

    def set(self, doc_ref: "FakeDocumentRef", data: dict[str, Any], merge: bool = False) -> None:
        doc_ref.set(data, merge=merge)


class FakeDocumentRef:
    def __init__(self, store: dict[str, dict[str, Any]], path: str, doc_id: str) -> None:
        self._store = store
        self._path = path
        self.id = doc_id

    def get(self, transaction: Any = None) -> FakeSnapshot:
        return FakeSnapshot(self.id, self._store.get(self._path))

    def set(self, data: dict[str, Any], merge: bool = False) -> None:
        if merge and self._path in self._store:
            merged = copy.deepcopy(self._store[self._path])
            merged.update(copy.deepcopy(data))
            self._store[self._path] = merged
        else:
            self._store[self._path] = copy.deepcopy(data)

    def collection(self, sub_name: str) -> "FakeCollectionRef":
        return FakeCollectionRef(self._store, f"{self._path}/{sub_name}")


class FakeCollectionRef:
    def __init__(self, store: dict[str, dict[str, Any]], prefix: str) -> None:
        self._store = store
        self._prefix = prefix

    def document(self, doc_id: str) -> FakeDocumentRef:
        return FakeDocumentRef(self._store, f"{self._prefix}/{doc_id}", doc_id)

    def stream(self) -> list[FakeSnapshot]:
        snaps: list[FakeSnapshot] = []
        prefix_slash = f"{self._prefix}/"
        for path, data in list(self._store.items()):
            if not path.startswith(prefix_slash):
                continue
            rest = path[len(prefix_slash) :]
            if "/" in rest:
                continue  # excluye subcolecciones anidadas
            snaps.append(FakeSnapshot(rest, data))
        return snaps


class FakeFirestore:
    def __init__(self) -> None:
        self.store: dict[str, dict[str, Any]] = {}

    def collection(self, name: str) -> FakeCollectionRef:
        return FakeCollectionRef(self.store, name)

    def transaction(self) -> FakeTransaction:
        return FakeTransaction()


# ─────────────────────── Mocks de Gemini y YouTube ───────────────────────


@dataclass
class _FakeCountRes:
    total_tokens: int


@dataclass
class _FakeUsage:
    total_token_count: int


@dataclass
class _FakeGenRes:
    parsed: Any
    usage_metadata: _FakeUsage


class FakeGeminiModels:
    def __init__(self, input_tokens: int = 800, actual_total_tokens: int = 1650) -> None:
        self.input_tokens = input_tokens
        self.actual_total_tokens = actual_total_tokens
        self.count_calls = 0
        self.generate_calls = 0

    def count_tokens(self, model: str, contents: str) -> _FakeCountRes:
        self.count_calls += 1
        return _FakeCountRes(total_tokens=self.input_tokens)

    def generate_content(self, model: str, contents: str, config: Any = None) -> _FakeGenRes:
        self.generate_calls += 1
        guion = GuionShort(
            guion_locucion=(
                "En VotoClaro analizamos las declaraciones verificables registradas en el archivo público. "
                "Según las fuentes cargadas en NotebookLM, el funcionario presentó definiciones concretas "
                "en materia económica y sostuvo su postura en sesiones recientes. Consultá todas las citas "
                "y documentos originales en la plataforma VotoClaro."
            ),
            citas_verificables=[
                {"texto": "Cita verificable registrada en debate oficial.", "fuente": "Debate 2026-05-10"},
                {"texto": "Segunda declaración verificable en conferencia.", "fuente": "Conferencia 2026-06-15"},
            ],
            titulo_yt="Análisis verificable en economía #Shorts",
            descripcion_yt="Resumen objetivo basado en fuentes verificables. https://votoclaro-app.web.app/ #Shorts",
            tags=["VotoClaro", "Politica", "Shorts"],
        )
        return _FakeGenRes(parsed=guion, usage_metadata=_FakeUsage(total_token_count=self.actual_total_tokens))


class FakeGeminiClient:
    def __init__(self, input_tokens: int = 800, actual_total_tokens: int = 1650) -> None:
        self.models = FakeGeminiModels(input_tokens=input_tokens, actual_total_tokens=actual_total_tokens)


class FakeYouTubeUploader:
    def __init__(self) -> None:
        self.calls: list[dict[str, Any]] = []

    def upload_short(self, video_path: Path, titulo_yt: str, descripcion_yt: str, tags: list[str] | None = None) -> UploadResult:
        self.calls.append({"video_path": video_path, "titulo_yt": titulo_yt, "tags": tags})
        vid = f"yt_{len(self.calls):03d}"
        return UploadResult(video_id=vid, url=f"https://youtube.com/shorts/{vid}", privacy_status="private")


def _sample_politician(pol_id: str, name: str, *, with_two_items: bool = True, manual_boost: int = 0) -> dict[str, Any]:
    axes = [
        {
            "axisId": "economia",
            "label": "Economía",
            "clarity": "Clara",
            "summary": "Propone equilibrio fiscal y reducción gradual de retenciones.",
            "quote": "El déficit cero es la base para bajar la inflación.",
            "date": "2026-05-10",
            "sourceName": "Debate Nacional",
        },
        {"axisId": "salud", "label": "Salud", "clarity": "Sin datos", "summary": "", "quote": ""},
    ]
    comparisons = (
        [
            {
                "id": "cmp-1",
                "axisId": "economia",
                "topic": "Impuesto a las Ganancias",
                "verdict": "Cambio de postura",
                "note": "Cambió su posición entre 2023 y 2025.",
                "before": {"quote": "El salario no es ganancia.", "date": "2023-09-12", "sourceName": "Diputados"},
                "after": {"quote": "Restituimos el impuesto por acuerdo fiscal.", "date": "2025-07-01", "sourceName": "Conferencia"},
            }
        ]
        if with_two_items
        else []
    )
    return {
        "name": name,
        "party": "Espacio Político",
        "role": "Diputado Nacional",
        "district": "CABA",
        "manual_boost": manual_boost,
        "analysis": {
            "schemaVersion": "1.0",
            "notebook": {"sourcesCount": 8, "sourcesSummary": "8 discursos", "analyzedAt": "2026-06-01"},
            "executiveSummary": "",
            "axes": axes,
            "archiveComparisons": comparisons,
            "promises": [],
            "discourseProfile": {},
        },
    }


def _make_config(tmp_dir: Path, **overrides: Any) -> PipelineConfig:
    base = dict(
        firebase_service_account="{}",
        gemini_api_key="fake-key",
        daily_token_limit=10_000,
        weekly_token_limit=50_000,
        daily_rpd_limit=10,
        youtube_daily_limit=5,
        safety_margin=0.85,
        output_token_buffer=1200,
        video_formats="16:9",
        output_dir=tmp_dir,
    )
    base.update(overrides)
    return PipelineConfig(**base)


# ─────────────────────── Casos de prueba ───────────────────────


class TestQuotaManager(unittest.TestCase):
    def test_brakes_at_85_percent_and_does_not_call_gemini(self) -> None:
        """Verifica freno automático al 85% (countTokens + 1200 buffer) sin invocar generate_content."""
        db = FakeFirestore()
        now = datetime(2026, 6, 15, 14, 0, tzinfo=timezone.utc)
        cfg = _make_config(Path(tempfile.mkdtemp()), daily_token_limit=10_000, safety_margin=0.85, output_token_buffer=1200)
        qm = QuotaManager(db, cfg, now_provider=lambda: now)

        # Deja el contador en 7.000 tokens (límite efectivo 85% = 8.500)
        qm.get_state()
        qm.record_gemini_usage(7_000)

        # count_tokens=500 + buffer=1200 -> estimado 1.700; 7.000 + 1.700 = 8.700 > 8.500 → DEBE BLOQUEAR
        fake_gemini = FakeGeminiClient(input_tokens=500)
        scripter = ScriptGenerator(cfg, qm, genai_client=fake_gemini)
        db.collection("politicians").document("pol-a").set(_sample_politician("pol-a", "Ana Gómez", with_two_items=False))
        unit = extract_analyses_for_politician(db, "pol-a", db.collection("politicians").document("pol-a").get().to_dict())[0]

        with self.assertRaises(QuotaExhaustedError) as ctx:
            scripter.generate(unit)

        self.assertEqual(ctx.exception.reason, "daily_token_limit_safety_margin")
        self.assertEqual(fake_gemini.models.count_calls, 1)
        self.assertEqual(fake_gemini.models.generate_calls, 0, "NO debe llamar a generate_content al superar el 85%")

    def test_daily_reset_at_midnight_pacific_05_art(self) -> None:
        """Verifica el reseteo automático tras cruzar 00:00 America/Los_Angeles (05:00 ART)."""
        db = FakeFirestore()
        # 2026-01-15 07:30 UTC = 04:30 ART = 2026-01-14 23:30 PST (antes del reset)
        clock = [datetime(2026, 1, 15, 7, 30, tzinfo=timezone.utc)]
        cfg = _make_config(Path(tempfile.mkdtemp()))
        qm = QuotaManager(db, cfg, now_provider=lambda: clock[0])

        qm.record_gemini_usage(5000)
        qm.record_youtube_upload()
        before = qm.get_state()
        self.assertEqual(before["tokens_used_today"], 5000)
        self.assertEqual(before["youtube_uploads_today"], 1)

        # 2026-01-15 08:05 UTC = 05:05 ART = 2026-01-15 00:05 PST (después del reset)
        clock[0] = datetime(2026, 1, 15, 8, 5, tzinfo=timezone.utc)
        after = qm.get_state()
        self.assertEqual(after["tokens_used_today"], 0)
        self.assertEqual(after["requests_used_today"], 0)
        self.assertEqual(after["youtube_uploads_today"], 0)
        self.assertEqual(after["tokens_used_week"], 5000, "El acumulado semanal no debe resetearse en mitad de semana")


class TestQueueManagerAndLock(unittest.TestCase):
    def test_lock_does_not_switch_politician_while_pending_analyses_remain(self) -> None:
        """Verifica que el lock NO cambia de personaje ni corre el radar RSS mientras queden análisis pendientes."""
        db = FakeFirestore()
        cfg = _make_config(Path(tempfile.mkdtemp()))
        db.collection("politicians").document("pol-a").set(_sample_politician("pol-a", "Ana Gómez", with_two_items=True))
        db.collection("politicians").document("pol-b").set(
            _sample_politician("pol-b", "Carlos Pérez", with_two_items=True, manual_boost=999)
        )

        # Lock ya activo sobre pol-a con 1 de 2 ítems publicado
        db.collection("pipeline_state").document("current_lock").set(
            {
                "active_personaje_id": "pol-a",
                "status": "en_proceso",
                "locked_at": "2026-06-15T10:00:00+00:00",
                "total_items": 2,
                "completed_items": 1,
            }
        )
        db.collection("video_jobs").document("pol-a__archivo__cmp-1").set(
            {
                "personaje_id": "pol-a",
                "analisis_id": "pol-a__archivo__cmp-1",
                "status": "publicado",
                "retry_count": 0,
            }
        )

        radar_calls = 0

        def fake_radar() -> dict[str, int]:
            nonlocal radar_calls
            radar_calls += 1
            return {"pol-a": 0, "pol-b": 500}

        qm = QueueManager(db, cfg)
        batch = qm.resolve_active_batch(radar_fn=fake_radar)

        self.assertIsNotNone(batch)
        assert batch is not None
        self.assertEqual(batch.politician["id"], "pol-a", "Debe mantener a pol-a aunque pol-b tenga mayor prioridad")
        self.assertEqual(radar_calls, 0, "Debe ignorar el radar RSS mientras haya un lock activo con pendientes")
        self.assertEqual(len(batch.pending_jobs), 1)
        self.assertEqual(batch.pending_jobs[0]["analisis_id"], "pol-a__eje__economia")

    def test_lock_releases_and_picks_highest_priority_only_after_all_terminal(self) -> None:
        """Al completarse todos los ítems de pol-a (publicado/error_manual), libera el lock y elige pol-b por coyuntura."""
        db = FakeFirestore()
        cfg = _make_config(Path(tempfile.mkdtemp()))
        db.collection("politicians").document("pol-a").set(_sample_politician("pol-a", "Ana Gómez", with_two_items=True))
        db.collection("politicians").document("pol-b").set(
            _sample_politician("pol-b", "Carlos Pérez", with_two_items=False, manual_boost=5)
        )
        db.collection("pipeline_state").document("current_lock").set(
            {"active_personaje_id": "pol-a", "status": "en_proceso", "total_items": 2, "completed_items": 2}
        )
        db.collection("video_jobs").document("pol-a__archivo__cmp-1").set(
            {"personaje_id": "pol-a", "analisis_id": "pol-a__archivo__cmp-1", "status": "publicado", "retry_count": 0}
        )
        db.collection("video_jobs").document("pol-a__eje__economia").set(
            {"personaje_id": "pol-a", "analisis_id": "pol-a__eje__economia", "status": "error_manual", "retry_count": 3}
        )

        radar_calls = 0

        def fake_radar() -> dict[str, int]:
            nonlocal radar_calls
            radar_calls += 1
            return {"pol-a": 100, "pol-b": 12}

        qm = QueueManager(db, cfg)
        batch = qm.resolve_active_batch(radar_fn=fake_radar)

        self.assertEqual(radar_calls, 1)
        self.assertIsNotNone(batch)
        assert batch is not None
        self.assertEqual(batch.politician["id"], "pol-b")
        lock = qm.get_lock()
        self.assertEqual(lock["status"], "en_proceso")
        self.assertEqual(lock["active_personaje_id"], "pol-b")

    def test_three_consecutive_failures_mark_error_manual(self) -> None:
        db = FakeFirestore()
        cfg = _make_config(Path(tempfile.mkdtemp()), max_retries=3)
        qm = QueueManager(db, cfg)
        db.collection("video_jobs").document("job-1").set(
            {"personaje_id": "pol-a", "analisis_id": "job-1", "status": "audio_generado", "retry_count": 0}
        )

        r1 = qm.record_job_failure("job-1", "timeout 1")
        r2 = qm.record_job_failure("job-1", "timeout 2")
        r3 = qm.record_job_failure("job-1", "timeout 3")

        self.assertEqual(r1["status"], "audio_generado")
        self.assertEqual(r2["status"], "audio_generado")
        self.assertEqual(r3["status"], "error_manual")
        self.assertEqual(r3["retry_count"], 3)


class TestPipelineResumeAndQuotaInteraction(unittest.TestCase):
    def test_guion_generado_advances_without_calling_gemini_even_when_gemini_quota_exhausted(self) -> None:
        """Un ítem en `guion_generado` avanza hasta `publicado` con 0 llamadas a Gemini; el `pendiente` se saltea y el lock queda activo."""
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            db = FakeFirestore()
            cfg = _make_config(tmp_path, daily_token_limit=10_000, safety_margin=0.85, output_token_buffer=1200)

            db.collection("politicians").document("pol-a").set(_sample_politician("pol-a", "Ana Gómez", with_two_items=True))
            db.collection("pipeline_state").document("current_lock").set(
                {"active_personaje_id": "pol-a", "status": "en_proceso", "total_items": 2, "completed_items": 0}
            )
            # Ítem 1 ya tiene guion generado (NO debe llamar a Gemini)
            db.collection("video_jobs").document("pol-a__archivo__cmp-1").set(
                {
                    "personaje_id": "pol-a",
                    "analisis_id": "pol-a__archivo__cmp-1",
                    "status": "guion_generado",
                    "retry_count": 0,
                    "script_data": {
                        "guion_locucion": "Texto ya generado ayer listo para locutar en español argentino.",
                        "citas_verificables": [{"texto": "El salario no es ganancia.", "fuente": "Diputados 2023"}],
                        "titulo_yt": "Ana Gómez: archivo sobre Ganancias #Shorts",
                        "descripcion_yt": "Resumen verificable en https://votoclaro-app.web.app/ #Shorts",
                        "tags": ["VotoClaro", "Shorts"],
                    },
                }
            )
            # Ítem 2 está pendiente (requiere Gemini, pero agotamos el cupo diario al 90%)
            db.collection("video_jobs").document("pol-a__eje__economia").set(
                {
                    "personaje_id": "pol-a",
                    "analisis_id": "pol-a__eje__economia",
                    "status": "pendiente",
                    "retry_count": 0,
                    "script_data": None,
                }
            )

            qm = QuotaManager(db, cfg)
            qm.record_gemini_usage(9_000)  # > 8.500 (85% de 10.000)

            fake_gemini = FakeGeminiClient(input_tokens=600)
            fake_yt = FakeYouTubeUploader()

            def fake_tts(text: str, audio_path: Path, ass_path: Path, voice: str, rate: str) -> TTSResult:
                audio_path.parent.mkdir(parents=True, exist_ok=True)
                audio_path.write_bytes(b"FAKE_MP3")
                ass_path.write_text("[Events]\n", encoding="utf-8")
                return TTSResult(audio_path=audio_path, ass_path=ass_path, duration_sec=45.0, word_count=10)

            def fake_render(audio_path: Path, ass_path: Path, output_mp4: Path, **kwargs: Any) -> Path:
                output_mp4.parent.mkdir(parents=True, exist_ok=True)
                output_mp4.write_bytes(b"FAKE_MP4")
                return output_mp4

            db.collection("system_config").document("publish_settings").set({"mode": "turbo"})
            summary = run_pipeline(
                config=cfg,
                dry_run=False,
                db=db,
                quota_manager=qm,
                script_generator=ScriptGenerator(cfg, qm, genai_client=fake_gemini),
                tts_fn=fake_tts,
                render_fn=fake_render,
                uploader=fake_yt,
            )

            # 1) El ítem en `guion_generado` se publicó sin llamar a Gemini
            self.assertEqual(summary.published_jobs, 1)
            self.assertEqual(fake_gemini.models.generate_calls, 0, "NO debe invocar generate_content")
            self.assertEqual(len(fake_yt.calls), 1)
            job1 = db.collection("video_jobs").document("pol-a__archivo__cmp-1").get().to_dict()
            self.assertEqual(job1["status"], "publicado")
            self.assertEqual(job1["youtube_video_id"], "yt_001")

            # 2) El ítem `pendiente` fue salteado por cupo sin incrementar retry_count
            self.assertEqual(summary.skipped_gemini_quota, 1)
            job2 = db.collection("video_jobs").document("pol-a__eje__economia").get().to_dict()
            self.assertEqual(job2["status"], "pendiente")
            self.assertEqual(job2["retry_count"], 0)

            # 3) El lock sigue activo para pol-a porque todavía falta job2
            self.assertFalse(summary.lock_released)
            lock = db.collection("pipeline_state").document("current_lock").get().to_dict()
            self.assertEqual(lock["status"], "en_proceso")
            self.assertEqual(lock["active_personaje_id"], "pol-a")

    def test_youtube_daily_limit_pauses_without_calling_youtube_or_gemini_again(self) -> None:
        """Al alcanzar el límite diario de YouTube (5/5), frena antes de subir y mantiene lock y guion guardado."""
        with tempfile.TemporaryDirectory() as tmp:
            db = FakeFirestore()
            cfg = _make_config(Path(tmp), youtube_daily_limit=5)
            db.collection("politicians").document("pol-a").set(_sample_politician("pol-a", "Ana Gómez", with_two_items=False))
            db.collection("pipeline_state").document("current_lock").set(
                {"active_personaje_id": "pol-a", "status": "en_proceso", "total_items": 1, "completed_items": 0}
            )
            db.collection("video_jobs").document("pol-a__eje__economia").set(
                {
                    "personaje_id": "pol-a",
                    "analisis_id": "pol-a__eje__economia",
                    "status": "guion_generado",
                    "retry_count": 0,
                    "script_data": {
                        "guion_locucion": "Guion ya guardado previamente.",
                        "citas_verificables": [{"texto": "Dato", "fuente": "Fuente"}],
                        "titulo_yt": "Ana Gómez en economía #Shorts",
                        "descripcion_yt": "https://votoclaro-app.web.app/ #Shorts",
                        "tags": ["VotoClaro", "Shorts"],
                    },
                }
            )

            qm = QuotaManager(db, cfg)
            for _ in range(5):
                qm.record_youtube_upload()

            fake_gemini = FakeGeminiClient()
            fake_yt = FakeYouTubeUploader()

            db.collection("system_config").document("publish_settings").set({"mode": "turbo"})
            summary = run_pipeline(
                config=cfg,
                dry_run=False,
                db=db,
                quota_manager=qm,
                script_generator=ScriptGenerator(cfg, qm, genai_client=fake_gemini),
                uploader=fake_yt,
            )

            self.assertTrue(summary.paused_youtube_quota)
            self.assertEqual(summary.published_jobs, 0)
            self.assertEqual(len(fake_yt.calls), 0)
            self.assertEqual(fake_gemini.models.generate_calls, 0)
            self.assertFalse(summary.lock_released)
            job = db.collection("video_jobs").document("pol-a__eje__economia").get().to_dict()
            self.assertEqual(job["status"], "guion_generado")

    def test_dry_run_renders_mp4_without_uploading_to_youtube(self) -> None:
        """En --dry-run genera guion, audio y .mp4 local sin subir a YouTube ni marcar publicado."""
        with tempfile.TemporaryDirectory() as tmp:
            db = FakeFirestore()
            cfg = _make_config(Path(tmp))
            db.collection("politicians").document("pol-a").set(_sample_politician("pol-a", "Ana Gómez", with_two_items=False))

            fake_gemini = FakeGeminiClient(input_tokens=400, actual_total_tokens=1100)
            fake_yt = FakeYouTubeUploader()

            def fake_tts(text: str, audio_path: Path, ass_path: Path, voice: str, rate: str) -> TTSResult:
                audio_path.parent.mkdir(parents=True, exist_ok=True)
                audio_path.write_bytes(b"FAKE_MP3")
                ass_path.write_text("[Events]\n", encoding="utf-8")
                return TTSResult(audio_path=audio_path, ass_path=ass_path, duration_sec=50.0, word_count=12)

            def fake_render(audio_path: Path, ass_path: Path, output_mp4: Path, **kwargs: Any) -> Path:
                output_mp4.parent.mkdir(parents=True, exist_ok=True)
                output_mp4.write_bytes(b"FAKE_MP4_DRY_RUN")
                return output_mp4

            db.collection("system_config").document("publish_settings").set({"mode": "turbo"})
            summary = run_pipeline(
                config=cfg,
                dry_run=True,
                db=db,
                script_generator=ScriptGenerator(cfg, QuotaManager(db, cfg), genai_client=fake_gemini),
                tts_fn=fake_tts,
                render_fn=fake_render,
                uploader=fake_yt,
                radar_fn=lambda: {"pol-a": 7},
            )

            self.assertEqual(summary.processed_jobs, 1)
            self.assertEqual(summary.published_jobs, 0)
            self.assertEqual(len(fake_yt.calls), 0, "Dry-run NO debe subir a YouTube")
            self.assertEqual(len(summary.rendered_files), 1)
            self.assertTrue(summary.rendered_files[0].is_file(), "Dry-run debe conservar el .mp4 para previsualización")
            self.assertEqual(fake_gemini.models.generate_calls, 1)

    def test_dual_format_renders_and_uploads_video_and_short(self) -> None:
        """En modo `both` (default de producción) renderiza 16:9 + Short 9:16 y sube ambos a YouTube."""
        with tempfile.TemporaryDirectory() as tmp:
            db = FakeFirestore()
            cfg = _make_config(Path(tmp), video_formats="both", youtube_daily_limit=5)
            db.collection("politicians").document("pol-a").set(_sample_politician("pol-a", "Ana Gómez", with_two_items=False))

            fake_gemini = FakeGeminiClient(input_tokens=400, actual_total_tokens=1100)

            class DualYouTubeUploader:
                def __init__(self) -> None:
                    self.video_calls: list[dict[str, Any]] = []
                    self.short_calls: list[dict[str, Any]] = []

                def upload_video(
                    self,
                    video_path: Path,
                    titulo_yt: str,
                    descripcion_yt: str,
                    tags: list[str] | None = None,
                    thumbnail_path: Path | None = None,
                ) -> UploadResult:
                    self.video_calls.append({"video_path": video_path, "titulo_yt": titulo_yt, "tags": tags})
                    return UploadResult(video_id="vid_16x9", url="https://www.youtube.com/watch?v=vid_16x9", privacy_status="private")

                def upload_short(
                    self,
                    video_path: Path,
                    titulo_yt: str,
                    descripcion_yt: str,
                    tags: list[str] | None = None,
                ) -> UploadResult:
                    self.short_calls.append({"video_path": video_path, "titulo_yt": titulo_yt, "tags": tags})
                    return UploadResult(video_id="shr_9x16", url="https://youtube.com/shorts/shr_9x16", privacy_status="private")

            dual_yt = DualYouTubeUploader()
            rendered_aspects: list[tuple[str, str]] = []

            def fake_tts(text: str, audio_path: Path, ass_path: Path, voice: str, rate: str, aspect: str = "16:9") -> TTSResult:
                audio_path.parent.mkdir(parents=True, exist_ok=True)
                audio_path.write_bytes(b"FAKE_MP3")
                ass_path.write_text(
                    "[Script Info]\nPlayResX: 1920\nPlayResY: 1080\n[Events]\nDialogue: 0,0:00:00.00,0:00:02.00,Default,,0,0,0,,Hola mundo\n",
                    encoding="utf-8",
                )
                return TTSResult(audio_path=audio_path, ass_path=ass_path, duration_sec=50.0, word_count=12)

            def fake_render(audio_path: Path, ass_path: Path, output_mp4: Path, **kwargs: Any) -> Path:
                aspect = str(kwargs.get("aspect") or "")
                ass_text = ass_path.read_text(encoding="utf-8") if ass_path.is_file() else ""
                rendered_aspects.append((aspect, ass_text))
                output_mp4.parent.mkdir(parents=True, exist_ok=True)
                output_mp4.write_bytes(f"FAKE_MP4_{aspect}".encode("utf-8"))
                return output_mp4

            db.collection("system_config").document("publish_settings").set({"mode": "turbo"})
            qm = QuotaManager(db, cfg)
            summary = run_pipeline(
                config=cfg,
                dry_run=False,
                db=db,
                quota_manager=qm,
                script_generator=ScriptGenerator(cfg, qm, genai_client=fake_gemini),
                tts_fn=fake_tts,
                render_fn=fake_render,
                uploader=dual_yt,
                radar_fn=lambda: {"pol-a": 7},
            )

            self.assertEqual(summary.processed_jobs, 1)
            self.assertEqual(summary.published_jobs, 1)
            self.assertEqual(len(summary.rendered_files), 2)
            self.assertEqual([a for a, _ in rendered_aspects], ["16:9", "9:16"])
            self.assertIn("PlayResX: 1080", rendered_aspects[1][1])
            self.assertIn("PlayResY: 1920", rendered_aspects[1][1])
            self.assertIn("Dialogue: 0,0:00:00.00,0:00:02.00", rendered_aspects[1][1])
            self.assertEqual(len(dual_yt.video_calls), 1)
            self.assertEqual(len(dual_yt.short_calls), 1)
            self.assertEqual(qm.get_state()["youtube_uploads_today"], 2)

            job = db.collection("video_jobs").document("pol-a__eje__economia").get().to_dict()
            self.assertEqual(job["youtube_video_id"], "vid_16x9")
            self.assertEqual(job["youtube_short_id"], "shr_9x16")
            self.assertEqual(job["youtube_short_url"], "https://youtube.com/shorts/shr_9x16")

            stmt = db.collection("statements").document("pol-a__eje__economia").get().to_dict()
            self.assertEqual(stmt["videoUrl"], "https://www.youtube.com/watch?v=vid_16x9")
            self.assertEqual(stmt["shortUrl"], "https://youtube.com/shorts/shr_9x16")
            self.assertEqual(stmt["shortYoutubeId"], "shr_9x16")


class TestRadarAndSubtitles(unittest.TestCase):
    def test_alias_fallback_and_rss_scoring(self) -> None:
        pol = {"name": "María Eugenia Vidal"}
        aliases = get_politician_aliases(pol)
        self.assertIn("María Eugenia Vidal", aliases)
        self.assertIn("Vidal", aliases)
        self.assertEqual(get_manual_boost(pol), 0)

        articles = [
            {"text_norm": normalize_text("Vidal criticó el presupuesto en Diputados")},
            {"text_norm": normalize_text("Agenda legislativa de la semana")},
            {"text_norm": normalize_text("Entrevista con María Eugenia Vidal sobre educación")},
        ]
        self.assertEqual(count_mentions_for_aliases(articles, aliases), 2)

        # Verifica actualización en Firestore con mock de feedparser
        db = FakeFirestore()
        db.collection("politicians").document("vidal-1").set(pol)
        now = datetime(2026, 6, 15, 12, 0, tzinfo=timezone.utc)
        recent_tuple = (now - timedelta(hours=2)).timetuple()
        old_tuple = (now - timedelta(hours=72)).timetuple()

        def fake_feed_parser(url: str, **kwargs: Any) -> dict[str, Any]:
            return {
                "entries": [
                    {"title": "Vidal presentó proyecto educativo", "summary": "", "published_parsed": recent_tuple},
                    {"title": "Nota vieja sobre Vidal", "summary": "", "published_parsed": old_tuple},
                ]
            }

        scores = update_coyuntura_scores(
            db,
            feeds=[("Feed Test", "https://example.invalid/rss")],
            max_age_hours=48,
            now_utc=now,
            feed_parser_fn=fake_feed_parser,
        )
        self.assertEqual(scores["vidal-1"], 1)
        stored = db.collection("politicians").document("vidal-1").get().to_dict()
        self.assertEqual(stored["coyuntura_score"], 1)
        self.assertTrue(stored["coyuntura_updated_at"])

    def test_ass_subtitle_chunking_and_safe_margin(self) -> None:
        words = [
            WordTiming(text=w, start_sec=i * 0.4, end_sec=(i + 1) * 0.4)
            for i, w in enumerate(["En", "VotoClaro", "analizamos", "las", "fuentes", "oficiales", "del", "archivo."])
        ]
        blocks = group_words_into_blocks(words, min_words=3, max_words=5)
        self.assertGreaterEqual(len(blocks), 2)
        for b in blocks:
            self.assertLessEqual(len(b.text.split()), 5)
        ass = build_ass_content(blocks)
        self.assertIn("PlayResX: 1080", ass)
        self.assertIn("PlayResY: 1920", ass)
        self.assertIn(f",{SHORTS_BOTTOM_SAFE_MARGIN_V},1", ass)
        self.assertGreater(SHORTS_BOTTOM_SAFE_MARGIN_V, 320)

    def test_restore_punctuation_and_split_sentences_cleanly(self) -> None:
        original = "Trabajar por el bien común. Este análisis revisa sus fuentes."
        # edge-tts WordBoundary suele entregar palabras sin signos de puntuación
        raw_words = [
            WordTiming(text=w, start_sec=i * 0.3, end_sec=(i + 1) * 0.3)
            for i, w in enumerate(["Trabajar", "por", "el", "bien", "común", "Este", "análisis", "revisa", "sus", "fuentes"])
        ]
        restored = restore_punctuation_to_words(original, raw_words)
        self.assertEqual(restored[4].text, "común.")
        self.assertEqual(restored[-1].text, "fuentes.")

        blocks = group_words_into_blocks(restored, min_words=3, max_words=5)
        self.assertFalse(
            any("común. Este" in b.text for b in blocks),
            f"No debe mezclar dos oraciones en el mismo subtítulo: {[b.text for b in blocks]}",
        )
        self.assertTrue(any(b.text.endswith("común.") for b in blocks))

    def test_single_verifiable_quote_allowed_without_filler(self) -> None:
        model = GuionShort.model_validate(
            {
                "guion_locucion": "Texto de prueba neutral.",
                "citas_verificables": [{"texto": "Cita literal única.", "fuente": "Canal Real, 2026"}],
                "titulo_yt": "Postura sobre economía #Shorts",
                "descripcion_yt": "Resumen verificable en https://votoclaro-app.web.app/",
                "tags": ["VotoClaro", "Shorts", "Argentina"],
            }
        )
        self.assertEqual(len(model.citas_verificables), 1)


if __name__ == "__main__":
    unittest.main()
