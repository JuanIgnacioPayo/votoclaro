"""Generación de audio (voz argentina `edge-tts`) y subtítulos `.ass` sincronizados.

- Voz configurable vía `TTS_VOICE` (default `es-AR-TomasNeural`, alternativa `es-AR-ElenaNeural`).
- Captura eventos `WordBoundary` de `edge-tts` para sincronizar bloques cortos (3–5 palabras)
  en formato `.ass` optimizado para 1080x1920, respetando la zona segura inferior de YouTube Shorts
  (por encima de los últimos 320px: `MarginV = 390`).
"""

from __future__ import annotations

import asyncio
import inspect
import logging
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

TICKS_PER_SECOND = 10_000_000  # 100-nanosecond ticks usados por edge-tts
SHORTS_BOTTOM_SAFE_MARGIN_V = 460  # Zona limpia entre tarjeta (y=1225) y pie (y=1562), bien por encima de 320px UI Shorts


@dataclass(frozen=True)
class WordTiming:
    text: str
    start_sec: float
    end_sec: float


@dataclass(frozen=True)
class CaptionBlock:
    text: str
    start_sec: float
    end_sec: float


@dataclass(frozen=True)
class TTSResult:
    audio_path: Path
    ass_path: Path
    duration_sec: float
    word_count: int


def format_ass_time(seconds: float) -> str:
    """Formatea segundos en formato ASS `H:MM:SS.cc`."""
    clamped = max(0.0, float(seconds))
    total_cs = int(round(clamped * 100))
    cs = total_cs % 100
    total_s = total_cs // 100
    s = total_s % 60
    total_m = total_s // 60
    m = total_m % 60
    h = total_m // 60
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def escape_ass_text(text: str) -> str:
    return (
        str(text or "")
        .replace("\\", r"\\")
        .replace("{", r"\{")
        .replace("}", r"\}")
        .replace("\n", r"\N")
    )


def _norm_token(token: str) -> str:
    nfd = unicodedata.normalize("NFD", str(token or ""))
    plain = "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "", plain)


def restore_punctuation_to_words(original_text: str, words: list[WordTiming]) -> list[WordTiming]:
    """Restaura signos de puntuación y mayúsculas del guion original en los eventos WordBoundary de edge-tts."""
    src_tokens = [t for t in str(original_text or "").split() if t.strip()]
    if not src_tokens or not words:
        return words

    src_norms = [_norm_token(t) for t in src_tokens]
    restored: list[WordTiming] = []
    cursor = 0

    for w in words:
        wnorm = _norm_token(w.text)
        matched_text = w.text.strip()
        if wnorm:
            limit = min(len(src_tokens), cursor + 5)
            for idx in range(cursor, limit):
                snorm = src_norms[idx]
                if snorm == wnorm or (len(wnorm) >= 3 and snorm and (snorm.startswith(wnorm) or wnorm.startswith(snorm))):
                    matched_text = src_tokens[idx]
                    cursor = idx + 1
                    break
        restored.append(WordTiming(text=matched_text, start_sec=w.start_sec, end_sec=w.end_sec))
    return restored


def group_words_into_blocks(
    words: list[WordTiming],
    min_words: int = 3,
    max_words: int = 5,
    max_chars: int = 28,
) -> list[CaptionBlock]:
    """Agrupa palabras sincronizadas en bloques legibles de 3–5 palabras respetando cortes de oración."""
    if not words:
        return []

    blocks: list[CaptionBlock] = []
    buf: list[WordTiming] = []

    def _flush() -> None:
        if not buf:
            return
        text = " ".join(w.text.strip() for w in buf if w.text.strip())
        if text:
            start = buf[0].start_sec
            end = max(buf[-1].end_sec, start + 0.25)
            blocks.append(CaptionBlock(text=text, start_sec=start, end_sec=end))
        buf.clear()

    for w in words:
        token = w.text.strip()
        if not token:
            continue
        candidate_len = sum(len(x.text) for x in buf) + len(buf) + len(token)
        if buf and (len(buf) >= max_words or (len(buf) >= min_words and candidate_len > max_chars)):
            _flush()

        buf.append(w)
        # Cierra siempre en fin de oración (.?!) para no mezclar dos frases en un mismo subtítulo
        stripped_end = token.rstrip('"\'”»)')
        if stripped_end and stripped_end[-1] in ".?!":
            _flush()
        elif len(buf) >= min_words and stripped_end and stripped_end[-1] in ";:,":
            _flush()

    _flush()

    # Evita solapamientos entre bloques consecutivos
    normalized: list[CaptionBlock] = []
    for idx, blk in enumerate(blocks):
        end = blk.end_sec
        if idx + 1 < len(blocks):
            next_start = blocks[idx + 1].start_sec
            if end > next_start:
                end = max(blk.start_sec + 0.12, next_start - 0.02)
        normalized.append(CaptionBlock(text=blk.text, start_sec=blk.start_sec, end_sec=end))
    return normalized


def _fallback_timings_from_text(text: str, total_duration: float) -> list[WordTiming]:
    """Fallback proporcional si una voz no emitiera eventos WordBoundary."""
    tokens = [t for t in str(text or "").split() if t]
    if not tokens:
        return []
    duration = max(total_duration, len(tokens) * 0.35)
    weights = [max(2, len(t)) for t in tokens]
    total_weight = sum(weights)
    cursor = 0.0
    timings: list[WordTiming] = []
    for token, weight in zip(tokens, weights):
        slot = duration * (weight / total_weight)
        timings.append(WordTiming(text=token, start_sec=cursor, end_sec=cursor + slot))
        cursor += slot
    return timings


def build_ass_content(
    blocks: list[CaptionBlock],
    font_name: str = "DejaVu Sans",
    margin_v: int = SHORTS_BOTTOM_SAFE_MARGIN_V,
) -> str:
    """Construye el archivo ASS completo para 1080x1920 con subtítulos de alto contraste."""
    header = "\n".join(
        [
            "[Script Info]",
            "Title: VotoClaro Subtitles",
            "ScriptType: v4.00+",
            "PlayResX: 1080",
            "PlayResY: 1920",
            "WrapStyle: 2",
            "ScaledBorderAndShadow: yes",
            "",
            "[V4+ Styles]",
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
            "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, "
            "Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
            # Primary editorial warm-white, thick dark ink outline, crisp shadow, bottom-center (Alignment=2)
            f"Style: Default,{font_name},54,&H00EEF3F5,&H0038BDF8,&H000E1012,&HA805070D,"
            f"-1,0,0,0,100,100,0,0,1,5,3,2,76,76,{margin_v},1",
            "",
            "[Events]",
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        ]
    )

    events = [
        f"Dialogue: 0,{format_ass_time(b.start_sec)},{format_ass_time(b.end_sec)},Default,,0,0,0,,{escape_ass_text(b.text)}"
        for b in blocks
    ]
    return f"{header}\n" + "\n".join(events) + "\n"


async def _synthesize_async(
    text: str,
    audio_path: Path,
    ass_path: Path,
    voice: str,
    rate: str,
) -> TTSResult:
    import edge_tts

    audio_path.parent.mkdir(parents=True, exist_ok=True)
    ass_path.parent.mkdir(parents=True, exist_ok=True)

    kwargs: dict[str, Any] = {"voice": voice, "rate": rate}
    # edge-tts >= 7.0 requiere boundary="WordBoundary" para recibir tiempos por palabra
    sig = inspect.signature(edge_tts.Communicate.__init__)
    if "boundary" in sig.parameters:
        kwargs["boundary"] = "WordBoundary"

    communicator = edge_tts.Communicate(text, **kwargs)
    word_timings: list[WordTiming] = []
    sentence_timings: list[WordTiming] = []

    with audio_path.open("wb") as audio_file:
        async for chunk in communicator.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                audio_file.write(chunk["data"])
            elif ctype == "WordBoundary":
                start = float(chunk.get("offset", 0)) / TICKS_PER_SECOND
                dur = float(chunk.get("duration", 0)) / TICKS_PER_SECOND
                token = str(chunk.get("text") or "").strip()
                if token:
                    word_timings.append(WordTiming(text=token, start_sec=start, end_sec=start + max(dur, 0.05)))
            elif ctype == "SentenceBoundary":
                start = float(chunk.get("offset", 0)) / TICKS_PER_SECOND
                dur = float(chunk.get("duration", 0)) / TICKS_PER_SECOND
                sent = str(chunk.get("text") or "").strip()
                if sent:
                    sentence_timings.append(WordTiming(text=sent, start_sec=start, end_sec=start + max(dur, 0.2)))

    if word_timings:
        word_timings = restore_punctuation_to_words(text, word_timings)
        duration_sec = max(w.end_sec for w in word_timings)
        blocks = group_words_into_blocks(word_timings)
    elif sentence_timings:
        # Subdivide frases proporcionalmente si la voz sólo devolvió SentenceBoundary
        expanded: list[WordTiming] = []
        for s in sentence_timings:
            tokens = [t for t in s.text.split() if t]
            if not tokens:
                continue
            slot = max(0.1, (s.end_sec - s.start_sec) / len(tokens))
            for i, tok in enumerate(tokens):
                expanded.append(WordTiming(text=tok, start_sec=s.start_sec + i * slot, end_sec=s.start_sec + (i + 1) * slot))
        duration_sec = max(s.end_sec for s in sentence_timings)
        blocks = group_words_into_blocks(expanded)
        word_timings = expanded
    else:
        est_duration = max(5.0, len(text.split()) * 0.42)
        word_timings = _fallback_timings_from_text(text, est_duration)
        duration_sec = est_duration
        blocks = group_words_into_blocks(word_timings)

    ass_content = build_ass_content(blocks)
    ass_path.write_text(ass_content, encoding="utf-8")

    logger.info(
        "TTS generado (%s): %.1fs, %d palabras, %d bloques .ass → %s",
        voice,
        duration_sec,
        len(word_timings),
        len(blocks),
        audio_path.name,
    )
    return TTSResult(
        audio_path=audio_path,
        ass_path=ass_path,
        duration_sec=duration_sec,
        word_count=len(word_timings),
    )


def generate_tts_and_subtitles(
    text: str,
    audio_path: Path,
    ass_path: Path,
    voice: str = "es-AR-TomasNeural",
    rate: str = "+0%",
) -> TTSResult:
    """Punto de entrada sincrónico para generar `.mp3` y `.ass` con `edge-tts`."""
    return asyncio.run(_synthesize_async(text=text, audio_path=audio_path, ass_path=ass_path, voice=voice, rate=rate))
