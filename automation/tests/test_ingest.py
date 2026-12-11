"""Pruebas unitarias para la ingesta híbrida (`candidate_ingest.py` y `notebooklm_bridge.py`)."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from automation.candidate_ingest import (
    CandidateAnalysisModel,
    FetchedSource,
    MAX_NATIVE_YOUTUBE_VIDEOS,
    NoSourcesFoundError,
    TranscriptSegment,
    build_gemini_contents,
    collect_real_sources,
    format_timestamped_transcript,
    ground_and_normalize_analysis,
    ingest_candidate,
    rank_and_filter_discovered_videos,
)
from automation.config import PipelineConfig
from automation.notebooklm_bridge import extract_json_object, normalize_notebooklm_json
from automation.quota_manager import QuotaManager
from automation.script_gen import QuotaExhaustedError
from automation.tests.test_pipeline import FakeFirestore


@dataclass
class _CountRes:
    total_tokens: int


@dataclass
class _Usage:
    total_token_count: int


@dataclass
class _GenRes:
    parsed: Any
    usage_metadata: _Usage


class FakeIngestGeminiClient:
    def __init__(self, input_tokens: int = 1500, total_tokens: int = 3200) -> None:
        self.models = self
        self.input_tokens = input_tokens
        self.total_tokens = total_tokens
        self.generate_calls = 0

    def count_tokens(self, model: str, contents: str) -> _CountRes:
        return _CountRes(total_tokens=self.input_tokens)

    def generate_content(self, model: str, contents: str, config: Any = None) -> _GenRes:
        self.generate_calls += 1
        parsed = CandidateAnalysisModel.model_validate(
            {
                "politician": {
                    "name": "Nombre Real Test",
                    "party": "Partido Test",
                    "role": "Diputado",
                    "district": "Argentina",
                    "bio": "Resumen basado únicamente en las transcripciones.",
                },
                "executiveSummary": "Se enfoca en equilibrio fiscal según las entrevistas analizadas.",
                "trajectory": ["2023-actualidad: Diputado Nacional"],
                "axes": [
                    {
                        "axisId": "economia",
                        "clarity": "Clara",
                        "summary": "Propone bajar el gasto público.",
                        "quote": "Vamos a reducir el déficit fiscal desde el primer mes.",
                        "date": "2026-04-10",
                        "sourceName": "Entrevista Canal Real",
                        "sourceUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                        "startTime": "01:30",
                    },
                    {
                        "axisId": "seguridad",
                        "clarity": "Clara",
                        "summary": "Cita con URL inventada que debe ser filtrada.",
                        "quote": "Más patrullaje.",
                        "date": "2026-04-10",
                        "sourceName": "Medio",
                        "sourceUrl": "https://sitio-inventado.example/fake",
                        "startTime": "00:10",
                    },
                ],
                "archiveComparisons": [],
                "promises": [
                    {
                        "axisId": "economia",
                        "title": "Reducir déficit fiscal",
                        "quote": "Vamos a reducir el déficit fiscal desde el primer mes.",
                        "specificity": "Medible",
                        "status": "Vigente",
                        "date": "2026-04-10",
                        "sourceName": "Entrevista Canal Real",
                        "sourceUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                        "startTime": "01:30",
                    }
                ],
                "discourseProfile": {
                    "proposalsPct": 50,
                    "critiquePct": 30,
                    "diagnosisPct": 20,
                    "topTopics": ["Economía"],
                    "toneSummary": "Directo",
                    "evidenceStyle": "Datos fiscales",
                },
                "attributeIds": ["economia", "promesa"],
                "suggestedClips": [],
            }
        )
        return _GenRes(parsed=parsed, usage_metadata=_Usage(total_token_count=self.total_tokens))


def _real_source() -> FetchedSource:
    return FetchedSource(
        video_id="dQw4w9WgXcQ",
        url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        title="Entrevista completa",
        channel="Canal Real",
        upload_date="2026-04-10",
        transcript_text="[01:30] Vamos a reducir el déficit fiscal desde el primer mes.",
        segment_count=10,
    )


class TestCandidateIngest(unittest.TestCase):
    def test_timestamped_transcript_formatting(self) -> None:
        segs = [
            TranscriptSegment(start_sec=0.0, text="Hola a todos"),
            TranscriptSegment(start_sec=5.0, text="en esta entrevista."),
            TranscriptSegment(start_sec=25.0, text="Hablamos de economía y presupuesto."),
        ]
        out = format_timestamped_transcript(segs, chunk_seconds=20.0)
        self.assertIn("[00:00] Hola a todos en esta entrevista.", out)
        self.assertIn("[00:25] Hablamos de economía y presupuesto.", out)

    def test_zero_sources_aborts_without_calling_gemini(self) -> None:
        """Si no hay transcripciones reales, debe abortar sin inventar datos ni gastar tokens."""
        with tempfile.TemporaryDirectory() as tmp:
            db = FakeFirestore()
            cfg = PipelineConfig(firebase_service_account="{}", gemini_api_key="k", output_dir=Path(tmp))
            fake_gemini = FakeIngestGeminiClient()

            with self.assertRaises(NoSourcesFoundError):
                ingest_candidate(
                    cfg,
                    candidate_name="Candidato Sin Fuentes",
                    db=db,
                    genai_client=fake_gemini,
                    sources_override=[],
                )
            self.assertEqual(fake_gemini.generate_calls, 0)

    def test_anti_hallucination_url_grounding_and_upsert_preserves_fields(self) -> None:
        """Conserva URLs reales con ?t=90s, elimina URLs inventadas y preserva aliases/manual_boost previos."""
        with tempfile.TemporaryDirectory() as tmp:
            db = FakeFirestore()
            db.collection("politicians").document("pol-existente").set(
                {
                    "name": "Nombre Real Test",
                    "aliases": ["Nombre Real", "Apodo"],
                    "manual_boost": 7,
                    "coyuntura_score": 14,
                    "photoUrl": "https://cdn.example.org/foto.jpg",
                }
            )
            cfg = PipelineConfig(firebase_service_account="{}", gemini_api_key="k", output_dir=Path(tmp))
            qm = QuotaManager(db, cfg)
            fake_gemini = FakeIngestGeminiClient()

            res = ingest_candidate(
                cfg,
                candidate_name="Nombre Real Test",
                aliases=["Nuevo Alias"],
                db=db,
                quota_manager=qm,
                genai_client=fake_gemini,
                sources_override=[_real_source()],
                dry_run=False,
            )

            self.assertTrue(res.written_to_firestore)
            self.assertEqual(res.politician_id, "pol-existente")

            stored = db.collection("politicians").document("pol-existente").get().to_dict()
            self.assertEqual(stored["manual_boost"], 7)
            self.assertEqual(stored["coyuntura_score"], 14)
            self.assertEqual(stored["photoUrl"], "https://cdn.example.org/foto.jpg")
            self.assertIn("Apodo", stored["aliases"])
            self.assertIn("Nuevo Alias", stored["aliases"])

            axes_by_id = {a["axisId"]: a for a in stored["analysis"]["axes"]}
            self.assertEqual(len(axes_by_id), 6, "Debe garantizar los 6 ejes estándar")
            # URL real debe llevar timestamp &t=90s (01:30)
            self.assertEqual(axes_by_id["economia"]["sourceUrl"], "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=90s")
            # URL inventada debe haberse limpiado a ""
            self.assertEqual(axes_by_id["seguridad"]["sourceUrl"], "")
            # Eje no abordado queda vacío ("Sin datos")
            self.assertEqual(axes_by_id["salud"]["clarity"], "Sin datos")

    def test_ingest_respects_85_percent_quota_brake(self) -> None:
        """La ingesta automática también frena al 85% sin invocar generate_content."""
        with tempfile.TemporaryDirectory() as tmp:
            db = FakeFirestore()
            cfg = PipelineConfig(
                firebase_service_account="{}",
                gemini_api_key="k",
                daily_token_limit=10_000,
                safety_margin=0.85,
                output_dir=Path(tmp),
            )
            qm = QuotaManager(db, cfg)
            qm.record_gemini_usage(6_000)  # 6000 + 1500 + 3500 = 11000 > 8500

            fake_gemini = FakeIngestGeminiClient(input_tokens=1500)
            with self.assertRaises(QuotaExhaustedError):
                ingest_candidate(
                    cfg,
                    candidate_name="Nombre Real Test",
                    db=db,
                    quota_manager=qm,
                    genai_client=fake_gemini,
                    sources_override=[_real_source()],
                )
            self.assertEqual(fake_gemini.generate_calls, 0)

    def test_dry_run_saves_json_without_writing_firestore(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            db = FakeFirestore()
            cfg = PipelineConfig(firebase_service_account="{}", gemini_api_key="k", output_dir=Path(tmp))
            res = ingest_candidate(
                cfg,
                candidate_name="Nombre Real Test",
                db=db,
                genai_client=FakeIngestGeminiClient(),
                sources_override=[_real_source()],
                dry_run=True,
            )
            self.assertFalse(res.written_to_firestore)
            self.assertIsNotNone(res.output_json_path)
            assert res.output_json_path is not None
            self.assertTrue(res.output_json_path.is_file())
            self.assertFalse(db.collection("politicians").document(res.politician_id).get().exists)

    def test_native_youtube_fallback_when_transcripts_blocked(self) -> None:
        """Si YouTube bloquea subtítulos (ej. IP de GitHub Actions), activa modo nativo Gemini y preserva título/canal reales."""
        fake_discovered = [
            {"video_id": f"vid0000000{i}", "title": f"Entrevista real {i}", "channel": f"Canal {i}", "duration_sec": 600}
            for i in range(5)
        ]

        sources = collect_real_sources(
            candidate_name="Candidato Test",
            max_sources=5,
            discover_fn=lambda name, max_results=5: fake_discovered,
            metadata_fn=lambda vid: {"video_id": vid, "title": f"Video {vid}", "channel": "YouTube", "upload_date": ""},
            transcript_fn=lambda vid: [],  # Simula IpBlocked en GitHub Actions
        )

        self.assertEqual(len(sources), MAX_NATIVE_YOUTUBE_VIDEOS)
        self.assertTrue(all(s.mode == "youtube_native" for s in sources))
        self.assertEqual(sources[0].title, "Entrevista real 0", "No debe pisar título real con placeholder")
        self.assertEqual(sources[0].channel, "Canal 0", "No debe pisar canal real con placeholder")

        contents = build_gemini_contents("Prompt de prueba", sources)
        self.assertIsInstance(contents, list)
        self.assertEqual(len(contents), 1)

    def test_rank_and_filter_excludes_homonyms_and_prioritizes_full_name_solo(self) -> None:
        entries = [
            {"id": "homonym0001", "title": "Alejandro Biondini en A24: discurso completo", "channel": "A24", "duration": 900},
            {"id": "multi000002", "title": "Interviews with Horacio Rodríguez Larreta and César Biondini", "channel": "Canal", "duration": 1200},
            {"id": "solo0000003", "title": "Entrevista a César Biondini sobre economía y seguridad", "channel": "Canal Politica", "duration": 1500},
            {"id": "noise000004", "title": "Debate político en Argentina hoy", "channel": "Noticias", "duration": 800},
        ]
        ranked = rank_and_filter_discovered_videos(entries, "César Biondini", max_results=5)
        ids = [r["video_id"] for r in ranked]
        self.assertNotIn("homonym0001", ids, "Debe descartar videos de homónimo con otro nombre de pila")
        self.assertNotIn("noise000004", ids, "Debe descartar videos que no nombran al candidato")
        self.assertEqual(ids[0], "solo0000003", "Debe priorizar entrevista individual con nombre completo")


class TestNotebookLMBridge(unittest.TestCase):
    def test_extract_and_normalize_fenced_json(self) -> None:
        raw = """Aquí tenés el análisis:
```json
{
  "politician": {"name": "Candidato NLM", "party": "Frente X"},
  "notebook": {"sourcesCount": 4, "sourcesSummary": "4 discursos"},
  "executiveSummary": "Resumen neutral.",
  "axes": [
    {"axisId": "educacion", "clarity": "Clara", "summary": "Aumentar presupuesto.", "quote": "Cita real.", "sourceUrl": "javascript:alert(1)"}
  ]
}
```"""
        obj = extract_json_object(raw)
        norm = normalize_notebooklm_json(obj, notebook_id="nb-123")
        self.assertEqual(norm["politician"]["name"], "Candidato NLM")
        self.assertEqual(norm["analysis"]["notebook"]["notebookUrl"], "https://notebooklm.google.com/notebook/nb-123")
        axes = {a["axisId"]: a for a in norm["analysis"]["axes"]}
        self.assertEqual(len(axes), 6)
        self.assertEqual(axes["educacion"]["sourceUrl"], "", "Debe rechazar esquemas javascript:")
        self.assertEqual(axes["economia"]["clarity"], "Sin datos")


if __name__ == "__main__":
    unittest.main()
