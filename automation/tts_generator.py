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


def _fallback_timings_from_text(text: str, total_duration: float, offset_sec: float = 0.0) -> list[WordTiming]:
    """Fallback proporcional ponderado por sílabas y signos de puntuación."""
    tokens = [t for t in str(text or "").split() if t]
    if not tokens:
        return []
    duration = max(total_duration, 0.4)
    weights: list[float] = []
    for t in tokens:
        base = max(2.2, float(len(re.sub(r"[^a-zA-ZáéíóúñÁÉÍÓÚÑ0-9]", "", t))))
        if t.endswith((".", "?", "!")):
            base += 5.5
        elif t.endswith((",", ";", ":")):
            base += 2.6
        weights.append(base)
    total_weight = sum(weights)
    cursor = float(offset_sec)
    timings: list[WordTiming] = []
    for token, weight in zip(tokens, weights):
        slot = duration * (weight / total_weight)
        timings.append(WordTiming(text=token, start_sec=cursor, end_sec=cursor + slot))
        cursor += slot
    return timings


LANDSCAPE_BOTTOM_SAFE_MARGIN_V = 64


def _build_ass_header(
    font_name: str = "DejaVu Sans",
    margin_v: int | None = None,
    aspect: str = "9:16",
) -> str:
    """Construye el encabezado ASS (resolución y estilos) para 1920x1080 (16:9) o 1080x1920 (9:16)."""
    is_landscape = str(aspect or "9:16").strip() == "16:9"
    play_x = 1920 if is_landscape else 1080
    play_y = 1080 if is_landscape else 1920
    font_size = 56 if is_landscape else 54
    margin_h = 140 if is_landscape else 76
    eff_margin_v = (
        margin_v
        if margin_v is not None
        else (LANDSCAPE_BOTTOM_SAFE_MARGIN_V if is_landscape else SHORTS_BOTTOM_SAFE_MARGIN_V)
    )
    return "\n".join(
        [
            "[Script Info]",
            "Title: VotoClaro Subtitles",
            "ScriptType: v4.00+",
            f"PlayResX: {play_x}",
            f"PlayResY: {play_y}",
            "WrapStyle: 2",
            "ScaledBorderAndShadow: yes",
            "",
            "[V4+ Styles]",
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
            "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, "
            "Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
            # Primary editorial warm-white, thick dark ink outline, crisp shadow, bottom-center (Alignment=2)
            f"Style: Default,{font_name},{font_size},&H00EEF3F5,&H0038BDF8,&H000E1012,&HA805070D,"
            f"-1,0,0,0,100,100,0,0,1,5,3,2,{margin_h},{margin_h},{eff_margin_v},1",
            "",
            "[Events]",
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        ]
    )


def build_ass_content(
    blocks: list[CaptionBlock],
    font_name: str = "DejaVu Sans",
    margin_v: int | None = None,
    aspect: str = "9:16",
) -> str:
    """Construye el archivo ASS completo para 1920x1080 (16:9) o 1080x1920 (9:16)."""
    header = _build_ass_header(font_name=font_name, margin_v=margin_v, aspect=aspect)
    events = [
        f"Dialogue: 0,{format_ass_time(b.start_sec)},{format_ass_time(b.end_sec)},Default,,0,0,0,,{escape_ass_text(b.text)}"
        for b in blocks
    ]
    return f"{header}\n" + "\n".join(events) + "\n"


def adapt_ass_for_aspect(
    source_ass_path: Path,
    target_ass_path: Path,
    aspect: str = "9:16",
    font_name: str = "DejaVu Sans",
    margin_v: int | None = None,
) -> Path:
    """Reescribe un `.ass` existente para otra relación de aspecto (16:9 ↔ 9:16) conservando los tiempos."""
    raw = source_ass_path.read_text(encoding="utf-8") if source_ass_path.is_file() else ""
    dialogues = [line for line in raw.splitlines() if line.startswith("Dialogue:")]
    header = _build_ass_header(font_name=font_name, margin_v=margin_v, aspect=aspect)
    body = "\n".join(dialogues)
    target_ass_path.parent.mkdir(parents=True, exist_ok=True)
    target_ass_path.write_text(f"{header}\n{body}\n" if body else f"{header}\n", encoding="utf-8")
    return target_ass_path


async def _synthesize_async(
    text: str,
    audio_path: Path,
    ass_path: Path,
    voice: str,
    rate: str,
    aspect: str = "16:9",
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

    ass_content = build_ass_content(blocks, aspect=aspect)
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


def _split_into_tts_chunks(text: str, target_words: int = 75) -> list[str]:
    """Divide un guion largo en bloques narrativos coherentes respetando fin de oración."""
    sentences = [s.strip() for s in re.split(r"(?<=[.?!])\s+", str(text or "").strip()) if s.strip()]
    if not sentences:
        return [str(text or "").strip()] if str(text or "").strip() else []
    chunks: list[str] = []
    buf: list[str] = []
    wc = 0
    for sent in sentences:
        sw = len(sent.split())
        if buf and wc + sw > target_words:
            chunks.append(" ".join(buf))
            buf = [sent]
            wc = sw
        else:
            buf.append(sent)
            wc += sw
    if buf:
        chunks.append(" ".join(buf))
    return chunks


def _trim_pcm_silence(pcm_bytes: bytes, sample_rate: int = 24000, threshold: int = 320, pad_sec: float = 0.06) -> bytes:
    """Recorta silencios muertos al inicio y final de un bloque PCM 16-bit mono."""
    import numpy as np

    if not pcm_bytes:
        return pcm_bytes
    samples = np.frombuffer(pcm_bytes, dtype=np.int16)
    active = np.flatnonzero(np.abs(samples) > threshold)
    if len(active) == 0:
        return pcm_bytes
    pad = int(sample_rate * pad_sec)
    i0 = max(0, int(active[0]) - pad)
    i1 = min(len(samples), int(active[-1]) + pad)
    return samples[i0:i1].tobytes()


def generate_gemini_tts_and_subtitles(
    text: str,
    audio_path: Path,
    ass_path: Path,
    *,
    api_key: str | None = None,
    model: str = "gemini-2.5-flash-preview-tts",
    voice_name: str = "Charon",
    voices: list[str] | None = None,
    alternate_gender: bool = True,
    style_prompt: str = (
        "Lee el siguiente guion en español rioplatense auténtico de Argentina (Buenos Aires, voseo natural, "
        "cero acento mexicano ni de España), con tono de locutor de documental periodístico serio, cálido, claro "
        "y con énfasis natural en las cifras. Cuando leas la dirección web, pronunciala de corrido como "
        "'triple doble ve, punto aquienvoto, punto com, punto ar' (diciendo 'ar' como una sola sílaba, nunca 'a erre'):"
    ),
    chapters: list[str] | None = None,
    pause_between_chapters_sec: float = 0.28,
    aspect: str = "16:9",
) -> TTSResult:
    """Genera locución documental de alta expresividad con Gemini TTS (`v1beta`) y subtítulos `.ass` sincronizados.

    Si `alternate_gender=True` (default) y hay múltiples bloques/capítulos, alterna automáticamente
    entre voz masculina (`Charon`) y voz femenina (`Kore`) — o la lista provista en `voices` —
    para dar ritmo de documental a dos voces.
    """
    import os
    import time
    import wave

    from google import genai
    from google.genai import types

    key = api_key or os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("Falta GEMINI_API_KEY para usar Gemini TTS.")

    audio_path.parent.mkdir(parents=True, exist_ok=True)
    ass_path.parent.mkdir(parents=True, exist_ok=True)

    chunks = [c.strip() for c in (chapters or _split_into_tts_chunks(text)) if c.strip()]
    voice_cycle = (
        [v.strip() for v in voices if v and v.strip()]
        if voices
        else ([voice_name, "Kore"] if alternate_gender and len(chunks) > 1 else [voice_name])
    )
    client = genai.Client(api_key=key, http_options=types.HttpOptions(api_version="v1beta"))

    sample_rate = 24000
    pause_bytes = b"\x00\x00" * int(sample_rate * max(0.0, pause_between_chapters_sec))
    combined_pcm = bytearray()
    all_words: list[WordTiming] = []
    cursor_sec = 0.0

    for idx, chunk_text in enumerate(chunks):
        active_voice = voice_cycle[idx % len(voice_cycle)]
        prompt = f"{style_prompt}\n\n{chunk_text}"
        pcm_data = b""
        last_err: Exception | None = None
        for attempt in range(3):
            try:
                resp = client.models.generate_content(
                    model=model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_modalities=["AUDIO"],
                        speech_config=types.SpeechConfig(
                            voice_config=types.VoiceConfig(
                                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=active_voice)
                            )
                        ),
                    ),
                )
                pcm_data = resp.candidates[0].content.parts[0].inline_data.data
                if pcm_data:
                    break
            except Exception as exc:
                last_err = exc
                wait_s = 4 * (attempt + 1)
                logger.warning("Gemini TTS bloque %d (%s) intento %d falló (%s); reintentando en %ds...", idx + 1, active_voice, attempt + 1, exc, wait_s)
                time.sleep(wait_s)
        if not pcm_data:
            raise RuntimeError(f"Gemini TTS no devolvió audio en bloque {idx + 1}: {last_err}")

        pcm_data = _trim_pcm_silence(pcm_data, sample_rate=sample_rate)
        chunk_dur = len(pcm_data) / (2.0 * sample_rate)
        all_words.extend(_fallback_timings_from_text(chunk_text, chunk_dur, offset_sec=cursor_sec))
        combined_pcm.extend(pcm_data)
        cursor_sec += chunk_dur

        if idx + 1 < len(chunks) and pause_bytes:
            combined_pcm.extend(pause_bytes)
            cursor_sec += pause_between_chapters_sec

    # Guardamos siempre como WAV limpio (ffmpeg acepta .wav o .mp3 indistintamente)
    wav_out = audio_path if audio_path.suffix.lower() == ".wav" else audio_path.with_suffix(".wav")
    with wave.open(str(wav_out), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(bytes(combined_pcm))

    blocks = group_words_into_blocks(all_words)
    ass_path.write_text(build_ass_content(blocks, aspect=aspect), encoding="utf-8")

    logger.info(
        "Gemini TTS generado (%s / %s): %.1fs, %d bloques narrativos, %d palabras → %s",
        model,
        ",".join(voice_cycle),
        cursor_sec,
        len(chunks),
        len(all_words),
        wav_out.name,
    )
    return TTSResult(
        audio_path=wav_out,
        ass_path=ass_path,
        duration_sec=cursor_sec,
        word_count=len(all_words),
    )


def _normalize_spoken_urls(text: str) -> str:
    """Convierte URLs como aquienvoto.com.ar en texto fonético claro para TTS (evita que deletree 'a erre')."""
    s = re.sub(
        r"(?:https?://)?(?:www\.)?aquienvoto\.com\.ar",
        "la página web triple doble ve, punto aquienvoto, punto com, punto ar",
        str(text or ""),
        flags=re.IGNORECASE,
    )
    return s


def generate_tts_and_subtitles(
    text: str,
    audio_path: Path,
    ass_path: Path,
    voice: str = "es-AR-TomasNeural",
    rate: str = "+0%",
    provider: str = "edge",
    chapters: list[str] | None = None,
    alternate_gender: bool = True,
    aspect: str = "16:9",
) -> TTSResult:
    """Punto de entrada sincrónico para generar locución + `.ass` (`edge` o `gemini` con fallback a `edge`)."""
    spoken_text = _normalize_spoken_urls(text)
    spoken_chapters = [_normalize_spoken_urls(c) for c in chapters] if chapters else None
    if provider == "gemini":
        try:
            return generate_gemini_tts_and_subtitles(
                text=spoken_text,
                audio_path=audio_path,
                ass_path=ass_path,
                chapters=spoken_chapters,
                alternate_gender=alternate_gender,
                aspect=aspect,
            )
        except Exception as exc:
            logger.warning("Gemini TTS falló (%s); usando fallback edge-tts (%s).", exc, voice)
    return asyncio.run(
        _synthesize_async(
            text=spoken_text,
            audio_path=audio_path,
            ass_path=ass_path,
            voice=voice,
            rate=rate,
            aspect=aspect,
        )
    )
