"""Tests unitarios para el motor anti-duplicados de YouTube a costo $0 (Capas 2 y 3)."""

from pathlib import Path

from automation.youtube_dedup import (
    TranscriptDedupIndex,
    build_shingle_set,
    compress_shingle_signature,
    compute_overlap_metrics,
    normalize_transcript_text,
    prioritize_long_interviews,
)


LONG_INTERVIEW_TRANSCRIPT = """
WEBVTT
Kind: captions
Language: es

00:00:01.000 --> 00:00:06.000
En esta entrevista completa vamos a analizar el plan económico de Javier Milei desde dos mil veintitrés hasta hoy.

00:00:06.000 --> 00:00:12.000
Guillermo Moreno sostiene que el ancla cambiaria y la caída del consumo interno generan una recesión prolongada.

00:00:12.000 --> 00:00:18.000
Cuando mirás los números del INDEC y de la industria manufacturera ves que la capacidad instalada cayó fuerte.

00:00:18.000 --> 00:00:24.000
Además el precio de los alimentos y las tarifas de luz gas y transporte absorben una parte creciente del salario real.

00:00:24.000 --> 00:00:30.000
Por eso planteamos que sin mercado interno ni reindustrialización no hay salida sostenible para las pymes argentinas.

00:00:30.000 --> 00:00:36.000
[Música] En el segundo bloque discutimos el balance del Banco Central y las reservas netas acumuladas.

00:00:36.000 --> 00:00:42.000
Si vos tomás deuda para sostener el tipo de cambio artificialmente tarde o temprano el mercado te pide corrección.

00:00:42.000 --> 00:00:48.000
Las exportaciones primarias de energía y minería no generan el volumen de empleo que necesita el conurbano bonaerense.

00:00:48.000 --> 00:00:54.000
Por último repasamos las diferencias entre el esquema peronista de administración del comercio y la apertura irrestricta.
"""

CLIP_OF_SAME_INTERVIEW = """
00:00:00.000 --> 00:00:05.000
Guillermo Moreno sostiene que el ancla cambiaria y la caída del consumo interno generan una recesión prolongada.
00:00:05.000 --> 00:00:10.000
Cuando mirás los números del INDEC y de la industria manufacturera ves que la capacidad instalada cayó fuerte.
00:00:10.000 --> 00:00:15.000
Además el precio de los alimentos y las tarifas de luz gas y transporte absorben una parte creciente del salario real.
"""

DIFFERENT_INTERVIEW_TRANSCRIPT = """
Hoy hablamos en Córdoba sobre política exterior, el acuerdo con el Mercosur y la geopolítica del Atlántico Sur.
También analizamos la reforma educativa en las escuelas técnicas provinciales y el presupuesto universitario nacional.
La infraestructura ferroviaria de cargas hacia los puertos del Paraná necesita inversión pública y privada coordinada.
Finalmente debatimos sobre seguridad ciudadana, reforma del código procesal penal y autonomía de los municipios del interior.
"""


def test_normalize_removes_vtt_noise_and_accents():
    norm = normalize_transcript_text(LONG_INTERVIEW_TRANSCRIPT)
    assert "webvtt" not in norm
    assert "musica" not in norm
    assert "00:00" not in norm
    assert "economico" in norm
    assert "inflacion" not in norm


def test_prioritize_long_interviews_puts_full_interviews_first():
    items = [
        {"id": "short1", "duration": 180},
        {"id": "long1", "duration": 3600},
        {"id": "mid1", "duration": 600},
        {"id": "long2", "duration": 1800},
    ]
    ordered = prioritize_long_interviews(items)
    assert [x["id"] for x in ordered] == ["long1", "long2", "mid1", "short1"]


def test_clip_from_ingested_long_interview_is_detected_as_duplicate(tmp_path: Path):
    idx = TranscriptDedupIndex(tmp_path / "moreno.json")
    n_hashes = idx.register(
        video_id="long_interview_01",
        title="Guillermo Moreno entrevista completa 1 hora",
        raw_transcript=LONG_INTERVIEW_TRANSCRIPT,
        duration_sec=3600,
    )
    assert n_hashes > 30
    idx.save()

    # Recargamos desde disco para verificar persistencia
    idx2 = TranscriptDedupIndex(tmp_path / "moreno.json")
    res_clip = idx2.check_duplicate(
        video_id="clip_reupload_99",
        raw_transcript=CLIP_OF_SAME_INTERVIEW,
        duration_sec=180,
    )
    assert res_clip.is_duplicate is True
    assert res_clip.matched_video_id == "long_interview_01"
    assert res_clip.containment >= 0.70

    # Una entrevista realmente distinta debe pasar como única
    res_new = idx2.check_duplicate(
        video_id="new_interview_02",
        raw_transcript=DIFFERENT_INTERVIEW_TRANSCRIPT,
        duration_sec=2400,
    )
    assert res_new.is_duplicate is False
    assert res_new.containment < 0.10


def test_reupload_on_another_channel_with_same_duration_is_blocked(tmp_path: Path):
    idx = TranscriptDedupIndex(tmp_path / "moreno.json")
    idx.register(
        video_id="orig_01",
        title="Moreno en C5N",
        raw_transcript=LONG_INTERVIEW_TRANSCRIPT,
        duration_sec=2100,
    )
    res = idx.check_duplicate(
        video_id="reupload_canal_b",
        raw_transcript=LONG_INTERVIEW_TRANSCRIPT + "\nSuscribite al canal para más videos.",
        duration_sec=2120,
    )
    assert res.is_duplicate is True
    assert res.reason == "resubida_mismo_contenido"


def test_overlap_metrics_handles_compressed_signatures():
    s1 = set(compress_shingle_signature(build_shingle_set(normalize_transcript_text(LONG_INTERVIEW_TRANSCRIPT))))
    s2 = set(compress_shingle_signature(build_shingle_set(normalize_transcript_text(CLIP_OF_SAME_INTERVIEW))))
    containment, jaccard = compute_overlap_metrics(s2, s1)
    assert containment >= 0.85
    assert 0.0 < jaccard < containment
