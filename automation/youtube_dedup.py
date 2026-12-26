"""Motor anti-duplicados de YouTube a costo $0 (Capas 2 y 3 antes de NotebookLM / Gemini).

Resuelve el problema típico del contenido político en YouTube (ej. Guillermo Moreno / Javier Milei):
decenas de canales resuben los mismos recortes de 3-5 minutos sacados de una entrevista de 1 hora,
o cambian el título de una misma nota.

Capas implementadas:
  - Capa 2 (Priorización por duración): ordena primero entrevistas completas (>= 15 min) antes que
    clips cortos (< 8 min) para ingerir primero la "fuente madre" y filtrar sus recortes después.
  - Capa 3 (Huella semántica de transcripción por Containment / k-shingles en Python puro, $0 tokens):
    descarga subtítulos automáticos de YouTube vía `yt-dlp`, normaliza el texto, genera shingles
    de 5 palabras y calcula el índice de contención:
        Containment(nuevo, existente) = |S_nuevo ∩ S_existente| / min(|S_nuevo|, |S_existente|)
    * Si un clip corto tiene >= 42% de sus frases contenidas dentro de una entrevista larga ya
      analizada → se descarta como recorte duplicado.
    * Si un video similar tiene >= 58% de contención (o Jaccard >= 0.48) → se descarta como resubida.
"""

from __future__ import annotations

import hashlib
import json
import logging
import re
import subprocess
import sys
import tempfile
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Any

logger = logging.getLogger("votoclaro.youtube_dedup")

DEFAULT_SHINGLE_K = 5
DEFAULT_MAX_HASHES = 1200  # Huella compacta (~10 KB en JSON) usando muestreo determinista bottom-k / stride
CLIP_CONTAINMENT_THRESHOLD = 0.42
REUPLOAD_CONTAINMENT_THRESHOLD = 0.58
REUPLOAD_JACCARD_THRESHOLD = 0.48
LONG_INTERVIEW_MIN_SEC = 900  # 15 minutos
SHORT_CLIP_MAX_SEC = 480  # 8 minutos

# Stopwords / ruido frecuente en subtítulos automáticos de YouTube
_VTT_TIMESTAMP_RE = re.compile(r"^\d{2}:\d{2}:\d{2}\.\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}\.\d{3}.*$")
_VTT_TAG_RE = re.compile(r"<[^>]+>")
_BRACKET_NOISE_RE = re.compile(r"\[[^\]]+\]|\([^)]+\)")


@dataclass(frozen=True)
class DedupMatch:
    is_duplicate: bool
    reason: str
    matched_video_id: str = ""
    matched_title: str = ""
    containment: float = 0.0
    jaccard: float = 0.0


def normalize_transcript_text(raw_text: str) -> str:
    """Limpia subtítulos VTT o texto crudo a palabras ASCII minúsculas sin tildes ni ruido."""
    if not raw_text:
        return ""
    lines_clean: list[str] = []
    prev_line = ""
    for line in str(raw_text).splitlines():
        s = line.strip()
        if not s:
            continue
        if s.upper().startswith(("WEBVTT", "KIND:", "LANGUAGE:", "NOTE")):
            continue
        if _VTT_TIMESTAMP_RE.match(s) or s.isdigit():
            continue
        s = _VTT_TAG_RE.sub(" ", s)
        s = _BRACKET_NOISE_RE.sub(" ", s)
        s = " ".join(s.split())
        if not s or s == prev_line:
            continue
        lines_clean.append(s)
        prev_line = s

    joined = " ".join(lines_clean)
    nfd = unicodedata.normalize("NFD", joined)
    no_accents = "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn").lower()
    alnum = re.sub(r"[^a-z0-9]+", " ", no_accents)
    return " ".join(alnum.split())


def _hash_shingle(shingle: str) -> int:
    digest = hashlib.blake2b(shingle.encode("utf-8"), digest_size=4).digest()
    return int.from_bytes(digest, "big")


def build_shingle_set(normalized_text: str, k: int = DEFAULT_SHINGLE_K) -> set[int]:
    """Genera el conjunto completo de hashes de k-shingles (5 palabras consecutivas)."""
    tokens = normalized_text.split()
    if len(tokens) < k:
        return set()
    return {_hash_shingle(" ".join(tokens[i : i + k])) for i in range(len(tokens) - k + 1)}


def compress_shingle_signature(shingles: set[int], max_hashes: int = DEFAULT_MAX_HASHES) -> list[int]:
    """Reduce la huella de forma determinista (bottom-k MinHash) para persistencia liviana.

    Propiedad clave: para cualquier par (A, B), los menores k hashes preservan con alta precisión
    tanto Jaccard como Containment sin guardar el texto entero.
    """
    if not shingles:
        return []
    ordered = sorted(shingles)
    if len(ordered) <= max_hashes:
        return ordered
    return ordered[:max_hashes]


def compute_overlap_metrics(shingles_new: set[int], shingles_existing: set[int]) -> tuple[float, float]:
    """Devuelve (containment, jaccard) entre dos conjuntos de shingles.

    Cuando ambos provienen de firmas bottom-k, usamos el umbral máximo común `min(max(A), max(B))`
    para comparar exactamente en la misma ventana de hash y no sesgar la contención.
    """
    if not shingles_new or not shingles_existing:
        return 0.0, 0.0
    max_a = max(shingles_new)
    max_b = max(shingles_existing)
    cutoff = min(max_a, max_b)
    a_win = {h for h in shingles_new if h <= cutoff}
    b_win = {h for h in shingles_existing if h <= cutoff}
    if not a_win or not b_win:
        return 0.0, 0.0
    inter = len(a_win & b_win)
    union = len(a_win | b_win)
    containment = inter / max(1, min(len(a_win), len(b_win)))
    jaccard = inter / max(1, union)
    return containment, jaccard


def fetch_youtube_transcript_text(video_id: str, timeout_sec: int = 35) -> str:
    """Descarga subtítulos de YouTube en español a costo $0 vía `yt-dlp` (sin bajar video)."""
    vid = str(video_id or "").strip()
    if not vid:
        return ""
    url = f"https://www.youtube.com/watch?v={vid}"
    with tempfile.TemporaryDirectory(prefix="vc_sub_") as tmpdir:
        out_tpl = str(Path(tmpdir) / "%(id)s.%(ext)s")
        cmd = [
            sys.executable,
            "-m",
            "yt_dlp",
            "--skip-download",
            "--write-sub",
            "--write-auto-sub",
            "--sub-lang",
            "es,es-419,es-AR,es-ES",
            "--sub-format",
            "vtt",
            "--no-warnings",
            "--quiet",
            "-o",
            out_tpl,
            url,
        ]
        try:
            subprocess.run(cmd, capture_output=True, text=True, timeout=timeout_sec, check=False)
        except Exception as exc:
            logger.debug("No se pudo bajar subtítulo para %s: %s", vid, exc)
            return ""

        vtt_files = sorted(Path(tmpdir).glob("*.vtt"))
        if not vtt_files:
            return ""
        try:
            return vtt_files[0].read_text(encoding="utf-8", errors="ignore")
        except Exception:
            return ""


def prioritize_long_interviews(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Capa 2: ordena entrevistas completas (>= 15 min) primero, medianas después, clips cortos al final."""

    def _sort_key(item: dict[str, Any]) -> tuple[int, int]:
        dur = int(item.get("duration") or 0)
        if dur >= LONG_INTERVIEW_MIN_SEC:
            tier = 0  # Entrevista / charla completa (fuente madre)
        elif dur > SHORT_CLIP_MAX_SEC:
            tier = 1  # Bloque mediano (8-15 min)
        elif dur > 0:
            tier = 2  # Recorte / Short (< 8 min)
        else:
            tier = 1  # Duración desconocida
        return (tier, -dur)

    return sorted(items, key=_sort_key)


class TranscriptDedupIndex:
    """Índice persistente de huellas de transcripción por candidato (JSON local liviano)."""

    def __init__(self, index_path: Path) -> None:
        self.index_path = index_path
        self.entries: dict[str, dict[str, Any]] = {}
        self._load()

    def _load(self) -> None:
        if not self.index_path.is_file():
            return
        try:
            data = json.loads(self.index_path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                self.entries = data
        except Exception as exc:
            logger.warning("No se pudo leer índice dedup %s: %s", self.index_path, exc)

    def save(self) -> None:
        self.index_path.parent.mkdir(parents=True, exist_ok=True)
        self.index_path.write_text(
            json.dumps(self.entries, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

    def check_duplicate(
        self,
        *,
        video_id: str,
        raw_transcript: str,
        duration_sec: int = 0,
        clip_threshold: float = CLIP_CONTAINMENT_THRESHOLD,
        reupload_threshold: float = REUPLOAD_CONTAINMENT_THRESHOLD,
    ) -> DedupMatch:
        """Verifica si una transcripción nueva es recorte o resubida de algún video ya indexado."""
        if video_id and video_id in self.entries:
            prev = self.entries[video_id]
            return DedupMatch(
                is_duplicate=True,
                reason="video_id_ya_indexado",
                matched_video_id=video_id,
                matched_title=str(prev.get("title") or ""),
                containment=1.0,
                jaccard=1.0,
            )

        norm = normalize_transcript_text(raw_transcript)
        shingles_new = build_shingle_set(norm)
        if len(shingles_new) < 18:
            return DedupMatch(is_duplicate=False, reason="transcripcion_corta_o_vacia")

        sig_new = set(compress_shingle_signature(shingles_new))
        best_match = DedupMatch(is_duplicate=False, reason="unico")

        for existing_vid, meta in self.entries.items():
            sig_existing = set(meta.get("shingles") or [])
            if not sig_existing:
                continue
            containment, jaccard = compute_overlap_metrics(sig_new, sig_existing)
            existing_dur = int(meta.get("duration") or 0)
            is_clip_of_longer = (
                duration_sec > 0
                and existing_dur > 0
                and duration_sec <= SHORT_CLIP_MAX_SEC
                and existing_dur >= duration_sec * 1.6
            )

            if containment >= reupload_threshold or jaccard >= REUPLOAD_JACCARD_THRESHOLD:
                return DedupMatch(
                    is_duplicate=True,
                    reason="resubida_mismo_contenido",
                    matched_video_id=existing_vid,
                    matched_title=str(meta.get("title") or ""),
                    containment=round(containment, 3),
                    jaccard=round(jaccard, 3),
                )
            if is_clip_of_longer and containment >= clip_threshold:
                return DedupMatch(
                    is_duplicate=True,
                    reason="recorte_de_entrevista_ya_analizada",
                    matched_video_id=existing_vid,
                    matched_title=str(meta.get("title") or ""),
                    containment=round(containment, 3),
                    jaccard=round(jaccard, 3),
                )
            if containment > best_match.containment:
                best_match = DedupMatch(
                    is_duplicate=False,
                    reason="unico",
                    matched_video_id=existing_vid,
                    matched_title=str(meta.get("title") or ""),
                    containment=round(containment, 3),
                    jaccard=round(jaccard, 3),
                )

        return best_match

    def register(
        self,
        *,
        video_id: str,
        title: str,
        raw_transcript: str,
        duration_sec: int = 0,
        upload_date: str = "",
        channel: str = "",
    ) -> int:
        """Indexa la huella compacta de un video ya aprobado y devuelve cuántos hashes guardó."""
        norm = normalize_transcript_text(raw_transcript)
        sig = compress_shingle_signature(build_shingle_set(norm))
        self.entries[video_id] = {
            "title": str(title or "")[:160],
            "duration": int(duration_sec or 0),
            "upload_date": str(upload_date or ""),
            "channel": str(channel or "")[:80],
            "word_count": len(norm.split()),
            "shingles": sig,
        }
        return len(sig)
