"""Tests unitarios para `automation/daily_research.py` (deduplicación y State-Delta Merge)."""

from __future__ import annotations

import unittest

from automation.daily_research import (
    CandidateSourceItem,
    CrossCheckComparison,
    CrossCheckResultModel,
    DeltaAxisFinding,
    DeltaExtractionModel,
    DeltaPromiseFinding,
    canonicalize_source_url,
    deduplicate_sources,
    merge_delta_into_analysis,
    source_doc_hash,
)


class TestDailyResearchDedup(unittest.TestCase):
    def test_youtube_urls_canonicalize_to_same_key(self) -> None:
        u1 = canonicalize_source_url("https://www.youtube.com/watch?v=yaYar2fTQmw&si=abc")
        u2 = canonicalize_source_url("https://youtu.be/yaYar2fTQmw?t=12")
        u3 = canonicalize_source_url("https://youtube.com/shorts/yaYar2fTQmw")
        self.assertEqual(u1, "yt:yaYar2fTQmw")
        self.assertEqual(u1, u2)
        self.assertEqual(u1, u3)

    def test_web_url_strips_tracking_params(self) -> None:
        u1 = canonicalize_source_url("https://www.infobae.com/politica/nota/?utm_source=x&fbclid=123")
        u2 = canonicalize_source_url("https://infobae.com/politica/nota")
        self.assertEqual(u1, u2)

    def test_deduplicate_skips_known_hashes_and_similar_titles_and_prefers_youtube(self) -> None:
        known_canon = canonicalize_source_url("https://youtu.be/aaaaaaaaaaa")
        known_hash = source_doc_hash(known_canon)

        c_known = CandidateSourceItem(
            url="https://youtube.com/watch?v=aaaaaaaaaaa",
            canonical_key=known_canon,
            doc_hash=known_hash,
            title="Entrevista vieja",
            source_name="YT",
            published_date="2026-12-10",
            kind="youtube",
        )
        c_news_dup = CandidateSourceItem(
            url="https://diario1.com/moreno-dolar",
            canonical_key="https://diario1.com/moreno-dolar",
            doc_hash=source_doc_hash("https://diario1.com/moreno-dolar"),
            title="Moreno habló sobre el dólar y la industria nacional",
            source_name="Diario 1",
            published_date="2026-12-13",
            kind="news",
        )
        c_yt_primary = CandidateSourceItem(
            url="https://youtube.com/watch?v=bbbbbbbbbbb",
            canonical_key="yt:bbbbbbbbbbb",
            doc_hash=source_doc_hash("yt:bbbbbbbbbbb"),
            title="Moreno habló sobre el dólar y la industria nacional hoy",
            source_name="Canal YT",
            published_date="2026-12-13",
            kind="youtube",
        )

        fresh = deduplicate_sources([c_known, c_news_dup, c_yt_primary], {known_hash}, limit=4)
        self.assertEqual(len(fresh), 1)
        self.assertEqual(fresh[0].kind, "youtube")
        self.assertEqual(fresh[0].canonical_key, "yt:bbbbbbbbbbb")


class TestStateDeltaMerge(unittest.TestCase):
    def test_fills_empty_axis_adds_archive_and_dedups_promises(self) -> None:
        current = {
            "notebook": {"sourcesCount": 10},
            "axes": [
                {
                    "axisId": "economia",
                    "label": "Economía",
                    "clarity": "Clara",
                    "summary": "Propone mercado interno fuerte.",
                    "quote": "Hay que defender la industria.",
                    "context": "Entrevista 2024.",
                    "date": "2024-05-01",
                    "sourceName": "Radio 10",
                    "sourceUrl": "https://example.com/1",
                    "statementId": None,
                },
                {
                    "axisId": "educacion",
                    "label": "Educación",
                    "clarity": "Sin datos",
                    "summary": "",
                    "quote": "",
                    "context": "",
                    "date": "",
                    "sourceName": "",
                    "sourceUrl": "",
                    "statementId": None,
                },
            ],
            "archiveComparisons": [],
            "promises": [{"id": "prom-1", "axisId": "economia", "title": "Bajar retenciones al trigo"}],
        }

        delta = DeltaExtractionModel(
            newAxesFindings=[
                DeltaAxisFinding(
                    axisId="educacion",
                    clarity="Clara",
                    summary="Defiende la universidad pública gratuita.",
                    quote="La universidad pública es el motor de ascenso social.",
                    context="Consultado sobre recorte presupuestario universitario.",
                    date="2026-12-12",
                    sourceName="UNSAM",
                    sourceUrl="https://example.com/edu",
                )
            ],
            newPromises=[
                DeltaPromiseFinding(axisId="economia", title="Bajar retenciones al trigo"),  # duplicada
                DeltaPromiseFinding(
                    axisId="educacion",
                    title="Aumentar presupuesto universitario",
                    quote="Vamos a restituir el financiamiento.",
                    context="Acto en universidad.",
                ),
            ],
        )

        cross = CrossCheckResultModel(
            axesUpdates=delta.newAxesFindings,
            newArchiveComparisons=[
                CrossCheckComparison(
                    axisId="economia",
                    topic="Tipo de cambio",
                    verdict="Matizó postura",
                    note="Ajustó su enfoque sobre el cepo cambiario.",
                    beforeQuote="El cepo debe mantenerse.",
                    beforeDate="2024-05-01",
                    afterQuote="Se puede salir del cepo con reservas.",
                    afterDate="2026-12-12",
                )
            ],
            newPromises=delta.newPromises,
        )

        merged, stats = merge_delta_into_analysis(current, delta, cross, added_sources_count=2)
        self.assertEqual(stats["axes_filled"], 1)
        self.assertEqual(stats["new_archive"], 1)
        self.assertEqual(stats["new_promises"], 1)
        self.assertEqual(merged["notebook"]["sourcesCount"], 12)
        edu = next(a for a in merged["axes"] if a["axisId"] == "educacion")
        self.assertEqual(edu["clarity"], "Clara")
        self.assertIn("recorte presupuestario", edu["context"])


if __name__ == "__main__":
    unittest.main()
