"""Pruebas unitarias para el motor Documentary Collage Motion (storyboard, texturas, Foley, HyperFrames HTML)."""

from __future__ import annotations

import sys
import tempfile
import unittest
import wave
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from automation.collage_renderer import (
    build_fallback_beats,
    build_foley_cue_events,
    build_hyperframes_project,
    schedule_beats,
)
from automation.foley_synth import render_foley_track
from automation.script_gen import GuionShort, VisualBeat
from automation.style_grade import apply_look_b, build_look_assets
from automation.tactile_assets import generate_tactile_pack


class TestDocumentaryCollageEngine(unittest.TestCase):
    def test_schedule_beats_prevents_adjacent_archetype_duplicates_and_aligns_timeline(self) -> None:
        raw = [
            {"archetype": "flash_title", "hero_text": "SEGURIDAD CABA", "weight": 1, "sfx": "whoosh"},
            {"archetype": "flash_title", "hero_text": "REPETIDO", "weight": 2, "sfx": "thud"},
            {"archetype": "dossier_highlight", "hero_text": "CITA REAL", "quote_text": "Texto real verificable.", "weight": 3, "sfx": "marker_slash"},
            {"archetype": "stamp_verdict", "hero_text": "FUENTES COMPLETAS", "stamp_text": "VOTOCLARO", "weight": 2, "sfx": "stamp_slam"},
        ]
        scheduled = schedule_beats(raw, total_duration=24.0, snap_fps=10.0)
        self.assertEqual(len(scheduled), 4)
        self.assertEqual(scheduled[0].start_sec, 0.0)
        self.assertEqual(scheduled[-1].end_sec, 24.0)
        for i in range(1, len(scheduled)):
            self.assertNotEqual(
                scheduled[i].archetype,
                scheduled[i - 1].archetype,
                "Nunca debe haber dos beats consecutivos con el mismo archetype",
            )
            self.assertEqual(scheduled[i].start_sec, scheduled[i - 1].end_sec)

    def test_build_hyperframes_project_and_tactile_assets(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            beats_raw = build_fallback_beats(
                personaje_nombre="César Biondini",
                titulo_contexto="Eje: Seguridad",
                guion_locucion="Propone crear una policía judicial especializada en CABA.",
                citas_verificables=[
                    {
                        "texto": "Planteamos la creación de una policía judicial especializada en la investigación de los delitos.",
                        "fuente": "RADIO REALPOLITIK FM",
                    }
                ],
            )
            scheduled = schedule_beats(beats_raw, total_duration=26.0, snap_fps=10.0)
            proj = build_hyperframes_project(
                tmp_dir / "hf_proj",
                beats=scheduled,
                total_duration=26.0,
                personaje_nombre="César Biondini",
                personaje_subtitulo="Dirigente político · Frente Patriota Federal",
                topic="Seguridad",
            )
            self.assertTrue((proj / "index.html").is_file())
            self.assertTrue((proj / "hyperframes.json").is_file())
            self.assertTrue((proj / "assets" / "tex_news_swap_1.jpg").is_file())
            self.assertTrue((proj / "assets" / "tex_news_swap_4.jpg").is_file())
            self.assertTrue((proj / "assets" / "polaroid_subject.png").is_file())
            html_text = (proj / "index.html").read_text(encoding="utf-8")
            self.assertIn('data-motion-blur="on"', html_text)
            self.assertIn('window.__timelines["main"] = tl;', html_text)
            self.assertIn('class="hl-mark"', html_text)

    def test_foley_synth_generates_valid_wav_file(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            wav_path = Path(tmp) / "foley.wav"
            beats = schedule_beats(
                build_fallback_beats(
                    personaje_nombre="César Biondini",
                    titulo_contexto="Eje: Seguridad",
                    guion_locucion="Texto de prueba.",
                    citas_verificables=[{"texto": "Cita real.", "fuente": "Radio Real"}],
                ),
                total_duration=12.0,
            )
            events = build_foley_cue_events(beats)
            self.assertGreaterEqual(len(events), len(beats))
            render_foley_track(12.0, events, wav_path, underscore=True)
            self.assertTrue(wav_path.is_file())
            with wave.open(str(wav_path), "rb") as wf:
                self.assertEqual(wf.getframerate(), 44100)
                self.assertEqual(wf.getnchannels(), 1)
                self.assertAlmostEqual(wf.getnframes() / wf.getframerate(), 12.0, places=1)

    def test_style_grade_look_b_and_masks(self) -> None:
        import numpy as np

        scan_mask, rgb_maps, vig_a, vig_b = build_look_assets(128, 72)
        self.assertEqual(scan_mask.shape, (128, 72, 1))
        self.assertEqual(len(rgb_maps), 3)
        frame = np.full((128, 72, 3), 180, dtype=np.uint8)
        graded = apply_look_b(frame, np.random.default_rng(7), vig_b)
        self.assertEqual(graded.shape, frame.shape)
        self.assertEqual(graded.dtype, np.uint8)

    def test_guion_short_accepts_visual_beats(self) -> None:
        g = GuionShort.model_validate(
            {
                "guion_locucion": "Texto de prueba neutral sobre seguridad.",
                "citas_verificables": [{"texto": "Cita real.", "fuente": "Radio Real"}],
                "visual_beats": [
                    VisualBeat(archetype="flash_title", hero_text="SEGURIDAD CABA", sfx="whoosh").model_dump(),
                    VisualBeat(
                        archetype="dossier_highlight",
                        hero_text="POLICÍA JUDICIAL",
                        quote_text="Planteamos la creación de una policía judicial.",
                        highlight_phrase="policía judicial",
                        source_label="Radio Real",
                        sfx="marker_slash",
                    ).model_dump(),
                ],
                "titulo_yt": "Seguridad en CABA #Shorts",
                "descripcion_yt": "Resumen verificable en https://votoclaro-app.web.app/",
                "tags": ["VotoClaro", "Shorts", "Seguridad"],
            }
        )
        self.assertEqual(len(g.visual_beats), 2)


if __name__ == "__main__":
    unittest.main()
