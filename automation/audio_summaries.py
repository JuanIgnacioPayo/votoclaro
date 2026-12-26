"""Generador de resúmenes de audio con calidad broadcast para perfiles y ejes de VotoClaro.

Usa el mismo motor vocal de los videos:
  - Gemini 2.5 Flash TTS (`Charon` masculino ↔ `Kore` femenino en el resumen global; voz documental por eje).
  - Masterización radial broadcast en FFmpeg (highpass 75Hz, EQ cálido 135Hz, limpieza 320Hz,
    presencia 3.2kHz, de-esser 6.8kHz, compresor broadcast, normalización -14 LUFS, MP3 128 kbps).
  - Caché inteligente por SHA-256 del texto: si un eje o resumen global no cambió, NO regenera audio ($0).
  - Guarda los `.mp3` en `public/audio/{slug}/` y actualiza `public/audio/index.json` para servirlos
    directo por Firebase Hosting CDN.
"""

from __future__ import annotations

import hashlib
import json
import logging
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

load_dotenv(".env")

from automation.tts_generator import generate_gemini_tts_and_subtitles

logger = logging.getLogger("votoclaro.audio_summaries")

PUBLIC_AUDIO_DIR = Path("public/audio")
INDEX_JSON_PATH = PUBLIC_AUDIO_DIR / "index.json"

RADIAL_AUDIO_FILTER = (
    "highpass=f=75,"
    "equalizer=f=135:t=q:w=1.1:g=2.8,"
    "equalizer=f=320:t=q:w=1.3:g=-2.0,"
    "equalizer=f=3200:t=q:w=1.2:g=2.6,"
    "equalizer=f=6800:t=q:w=2.0:g=-1.8,"
    "acompressor=threshold=-18dB:ratio=3.2:attack=10:release=140:makeup=2.2,"
    "loudnorm=I=-14:TP=-1.5:LRA=9"
)


def clean_text_for_speech(text: str) -> str:
    """Limpia citas numéricas [1], [2, 3], [cite: 1], URLs y fuentes entre paréntesis para locución radial limpia."""
    s = str(text or "")
    # Quita URLs
    s = re.sub(r"https?://\S+", "", s)
    # Quita citas entre corchetes tipo [1], [1, 2], [1-3], [cite: 1, 2]
    s = re.sub(r"\s*\[(?:cite:\s*)?[\d,\s–\-]+\]", "", s, flags=re.IGNORECASE)
    # Quita referencias numéricas sueltas entre paréntesis tipo (1) o (1, 2)
    s = re.sub(r"\s*\([\d,\s–\-]+\)", "", s)
    # Quita etiquetas de fuente al final de oración o entre paréntesis tipo (Chequeado), (Infobae, 2026), (Fuente: ...)
    s = re.sub(r"\s*\((?:Fuente:[^)]*|[^()]{1,60}(?:Chequeado|Infobae|Clarín|La Nación|Página/12|Perfil|Ámbito|Cronista|Wikipedia|CNN|TN|C5N|Letra P|Cenital|Datulis|Mandatos|INDEC|BCRA|OPC|SIPA|FMI|CEPA|CIFRA)[^()]*)\)", "", s, flags=re.IGNORECASE)
    # Limpia espacios sobrantes y puntuación duplicada
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    s = re.sub(r"\s{2,}", " ", s)
    return s.strip()


def _text_hash(text: str) -> str:
    return hashlib.sha256(" ".join(str(text or "").split()).encode("utf-8")).hexdigest()[:16]


def _probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return round(float(out), 2)


def _master_to_mp3(raw_wav: Path, out_mp3: Path) -> float:
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(raw_wav),
            "-af",
            RADIAL_AUDIO_FILTER,
            "-c:a",
            "libmp3lame",
            "-b:a",
            "128k",
            "-ar",
            "44100",
            str(out_mp3),
        ],
        check=True,
    )
    return _probe_duration(out_mp3)


def _load_index() -> dict[str, Any]:
    if not INDEX_JSON_PATH.is_file():
        return {}
    try:
        data = json.loads(INDEX_JSON_PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save_index(index: dict[str, Any]) -> None:
    INDEX_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    INDEX_JSON_PATH.write_text(json.dumps(index, ensure_ascii=False, indent=2), encoding="utf-8")


def generate_candidate_audio_summaries(
    *,
    slug: str,
    global_chapters: list[str],
    axes_scripts: dict[str, str],
    force: bool = False,
) -> dict[str, Any]:
    """Genera (con caché SHA-256) el audio global a 2 voces + audios por eje para un candidato."""
    index = _load_index()
    entry = index.get(slug) or {"global": None, "axes": {}}
    out_dir = PUBLIC_AUDIO_DIR / slug
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. Resumen global (a dos voces alternadas Charon ↔ Kore)
    cleaned_chapters = [clean_text_for_speech(c) for c in global_chapters if clean_text_for_speech(c)]
    global_text = " ".join(cleaned_chapters)
    if global_text:
        ghash = _text_hash(global_text)
        g_mp3 = out_dir / "global.mp3"
        prev_g = entry.get("global") or {}
        if not force and prev_g.get("hash") == ghash and g_mp3.is_file():
            logger.info("[%s] Audio global sin cambios (caché hit %s).", slug, ghash)
        else:
            with tempfile.TemporaryDirectory(prefix="vc_aud_") as td:
                raw_wav = Path(td) / "global.wav"
                ass_tmp = Path(td) / "global.ass"
                generate_gemini_tts_and_subtitles(
                    text=global_text,
                    audio_path=raw_wav,
                    ass_path=ass_tmp,
                    chapters=cleaned_chapters,
                    alternate_gender=True,
                )
                dur = _master_to_mp3(raw_wav, g_mp3)
            entry["global"] = {
                "url": f"/audio/{slug}/global.mp3",
                "durationSec": dur,
                "hash": ghash,
            }
            logger.info("[%s] Audio global generado y masterizado: %.1fs → %s", slug, dur, g_mp3)

    # 2. Resúmenes por cada eje (alternando Charon / Kore entre ejes para variedad)
    axes_map = entry.get("axes") or {}
    voice_order = ("Charon", "Kore")
    for idx_ax, (axis_id, script_text) in enumerate(axes_scripts.items()):
        clean = clean_text_for_speech(script_text)
        if not clean:
            continue
        ahash = _text_hash(clean)
        a_mp3 = out_dir / f"axis_{axis_id}.mp3"
        prev_a = axes_map.get(axis_id) or {}
        if not force and prev_a.get("hash") == ahash and a_mp3.is_file():
            logger.info("[%s/%s] Audio eje sin cambios (caché hit %s).", slug, axis_id, ahash)
            continue
        voice_name = voice_order[idx_ax % 2]
        with tempfile.TemporaryDirectory(prefix="vc_ax_") as td:
            raw_wav = Path(td) / f"{axis_id}.wav"
            ass_tmp = Path(td) / f"{axis_id}.ass"
            generate_gemini_tts_and_subtitles(
                text=clean,
                audio_path=raw_wav,
                ass_path=ass_tmp,
                chapters=[clean],
                voice_name=voice_name,
                alternate_gender=False,
            )
            dur = _master_to_mp3(raw_wav, a_mp3)
        axes_map[axis_id] = {
            "url": f"/audio/{slug}/axis_{axis_id}.mp3",
            "durationSec": dur,
            "hash": ahash,
            "voice": voice_name,
        }
        logger.info("[%s/%s] Audio eje generado (%s): %.1fs → %s", slug, axis_id, voice_name, dur, a_mp3)

    entry["axes"] = axes_map
    index[slug] = entry
    _save_index(index)
    return entry
