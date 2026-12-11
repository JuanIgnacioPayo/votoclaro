"""Ingesta automática de candidatos políticos a costo $0 (YouTube + transcripciones reales + Gemini → Firestore).

Principios editoriales y técnicos estrictos:
- CERO datos inventados: si no se obtienen transcripciones reales de YouTube, se detiene sin llamar a Gemini.
- CERO costo en cuota de YouTube Data API v3: descubre videos y metadatos vía `yt-dlp` (0 unidades de cuota)
  y obtiene transcripciones reales con timestamps exactos mediante `youtube-transcript-api` (con fallback `yt-dlp`).
- Control estricto de cupo: usa `QuotaManager` (pre-vuelo `countTokens + 3500` con freno al 85% y post-vuelo real).
- Verificación anti-alucinación: descarta cualquier `sourceUrl` que no pertenezca a las fuentes realmente descargadas
  y agrega `?t=<segundos>s` exacto cuando el ítem incluye `startTime`.

Uso:
  python -m automation.candidate_ingest --name "Nombre Apellido" --dry-run
  python -m automation.candidate_ingest --name "Nombre Apellido" --youtube-urls "https://youtu.be/...,https://youtube.com/watch?v=..."
"""

from __future__ import annotations

import argparse
import json
import logging
import re
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable
from urllib.parse import urlparse

from pydantic import BaseModel, Field

from automation.config import PipelineConfig
from automation.firestore_client import _safe_doc_id, init_firestore, list_politicians
from automation.quota_manager import QuotaManager
from automation.radar_coyuntura import normalize_text
from automation.script_gen import QuotaExhaustedError

logger = logging.getLogger("votoclaro.ingest")

SCHEMA_VERSION = "1.0"
INGEST_OUTPUT_TOKEN_BUFFER = 3500
MAX_CHARS_PER_SOURCE = 5500
MAX_TOTAL_TRANSCRIPT_CHARS = 24_000

STANDARD_AXES: tuple[dict[str, str], ...] = (
    {"id": "economia", "label": "Economía", "description": "Inflación, impuestos, gasto público, moneda y producción."},
    {"id": "seguridad", "label": "Seguridad", "description": "Prevención del delito, fuerzas de seguridad y justicia penal."},
    {"id": "educacion", "label": "Educación", "description": "Escuelas públicas y privadas, universidades, docentes y presupuesto."},
    {"id": "salud", "label": "Salud", "description": "Sistema público, obras sociales, prepagas y medicamentos."},
    {"id": "trabajo", "label": "Trabajo", "description": "Empleo, salarios, reforma laboral, sindicatos y jubilaciones."},
    {"id": "institucionalidad", "label": "Institucionalidad", "description": "Transparencia, división de poderes, corrupción y rol del Estado."},
)
STANDARD_AXIS_BY_ID = {a["id"]: a for a in STANDARD_AXES}

VALID_CLARITY = ("Clara", "Ambigua", "En evolución", "Sin datos")
VALID_VERDICTS = ("Consistente", "Matizó postura", "Cambio de postura")
VALID_SPECIFICITY = ("Medible", "Intención")
VALID_PROMISE_STATUS = ("Vigente", "En curso", "Cumplida", "Incumplida", "Contradicha")
VALID_ANGLES = ("Definición clave", "Archivo vs Presente", "Promesa", "Dato verificable")
AUTO_ATTR_COLORS = ("#38bdf8", "#34d399", "#f59e0b", "#a78bfa", "#f43f5e", "#818cf8")

YT_URL_PATTERNS = (
    re.compile(r"youtube\.com/shorts/([\w-]{11})", re.IGNORECASE),
    re.compile(r"youtube\.com/watch\?(?:.*&)?v=([\w-]{11})", re.IGNORECASE),
    re.compile(r"youtube\.com/embed/([\w-]{11})", re.IGNORECASE),
    re.compile(r"youtube\.com/live/([\w-]{11})", re.IGNORECASE),
    re.compile(r"youtu\.be/([\w-]{11})", re.IGNORECASE),
)


class NoSourcesFoundError(RuntimeError):
    """Se dispara cuando no se lograron obtener transcripciones reales (evita inventar datos)."""


@dataclass(frozen=True)
class TranscriptSegment:
    start_sec: float
    text: str


@dataclass(frozen=True)
class FetchedSource:
    video_id: str
    url: str
    title: str
    channel: str
    upload_date: str  # YYYY-MM-DD o ""
    transcript_text: str
    segment_count: int = 0


@dataclass
class IngestResult:
    politician_id: str
    politician_name: str
    sources_used: int
    defined_axes: int
    archive_count: int
    promises_count: int
    output_json_path: Path | None = None
    written_to_firestore: bool = False
    payload: dict[str, Any] = field(default_factory=dict)


# ─────────────────────── Modelos Pydantic (Matriz VotoClaro v1.0) ───────────────────────


class PoliticianInfoModel(BaseModel):
    name: str
    party: str = ""
    role: str = ""
    district: str = ""
    bio: str = ""


class AxisStanceModel(BaseModel):
    axisId: str
    clarity: str = "Sin datos"
    summary: str = ""
    quote: str = ""
    date: str = ""
    sourceName: str = ""
    sourceUrl: str = ""
    startTime: str = ""


class ArchiveMomentModel(BaseModel):
    quote: str = ""
    date: str = ""
    sourceName: str = ""
    sourceUrl: str = ""
    startTime: str = ""
    endTime: str = ""


class ArchiveComparisonModel(BaseModel):
    axisId: str = "institucionalidad"
    topic: str
    verdict: str = "Cambio de postura"
    note: str = ""
    before: ArchiveMomentModel
    after: ArchiveMomentModel


class PromiseModel(BaseModel):
    axisId: str = "economia"
    title: str
    quote: str = ""
    specificity: str = "Intención"
    status: str = "Vigente"
    date: str = ""
    sourceName: str = ""
    sourceUrl: str = ""
    startTime: str = ""


class DiscourseProfileModel(BaseModel):
    proposalsPct: int = 0
    critiquePct: int = 0
    diagnosisPct: int = 0
    topTopics: list[str] = Field(default_factory=list)
    toneSummary: str = ""
    evidenceStyle: str = ""


class SuggestedClipModel(BaseModel):
    quote: str
    hook: str = ""
    angle: str = "Definición clave"
    axisId: str = "economia"
    attributeIds: list[str] = Field(default_factory=list)
    date: str = ""
    sourceName: str = ""
    sourceUrl: str = ""
    startTime: str = ""
    endTime: str = ""


class CandidateAnalysisModel(BaseModel):
    politician: PoliticianInfoModel
    executiveSummary: str = ""
    trajectory: list[str] = Field(default_factory=list)
    axes: list[AxisStanceModel] = Field(default_factory=list)
    archiveComparisons: list[ArchiveComparisonModel] = Field(default_factory=list)
    promises: list[PromiseModel] = Field(default_factory=list)
    discourseProfile: DiscourseProfileModel = Field(default_factory=DiscourseProfileModel)
    attributeIds: list[str] = Field(default_factory=list)
    suggestedClips: list[SuggestedClipModel] = Field(default_factory=list)


# ─────────────────────── Utilidades de URLs, tiempo y formato ───────────────────────


def extract_youtube_id(url: str) -> str | None:
    value = str(url or "").strip()
    if re.fullmatch(r"[\w-]{11}", value):
        return value
    for pat in YT_URL_PATTERNS:
        m = pat.search(value)
        if m:
            return m.group(1)
    return None


def is_safe_http_url(url: str) -> bool:
    try:
        u = urlparse(str(url or "").strip())
        return u.scheme in ("https", "http") and bool(u.netloc)
    except Exception:
        return False


def format_mmss(seconds: float) -> str:
    secs = max(0, int(round(seconds)))
    m, s = divmod(secs, 60)
    h, m = divmod(m, 60)
    return f"{h:02d}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"


def parse_mmss_to_seconds(value: str) -> int | None:
    raw = str(value or "").strip()
    if not raw:
        return None
    parts = raw.split(":")
    try:
        nums = [int(p) for p in parts]
    except ValueError:
        return None
    if len(nums) == 2 and all(n >= 0 for n in nums):
        return nums[0] * 60 + nums[1]
    if len(nums) == 3 and all(n >= 0 for n in nums):
        return nums[0] * 3600 + nums[1] * 60 + nums[2]
    return None


def _normalize_yyyymmdd(raw: str) -> str:
    s = str(raw or "").strip()
    if re.fullmatch(r"\d{8}", s):
        return f"{s[:4]}-{s[4:6]}-{s[6:8]}"
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", s):
        return s
    return ""


def _pick_enum(val: str, allowed: tuple[str, ...], fallback: str) -> str:
    clean = str(val or "").strip().lower()
    for opt in allowed:
        if opt.lower() == clean:
            return opt
    return fallback


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", normalize_text(text)).strip("-")[:60]


def format_timestamped_transcript(
    segments: list[TranscriptSegment],
    chunk_seconds: float = 20.0,
    max_chars: int = MAX_CHARS_PER_SOURCE,
) -> str:
    """Agrupa segmentos de transcripción con marcas `[mm:ss]` respetando un tope de caracteres."""
    if not segments:
        return ""

    lines: list[str] = []
    bucket_start = segments[0].start_sec
    bucket_words: list[str] = []

    def _flush() -> None:
        if not bucket_words:
            return
        text = " ".join(bucket_words).strip()
        if text:
            lines.append(f"[{format_mmss(bucket_start)}] {text}")
        bucket_words.clear()

    for seg in segments:
        clean = " ".join(str(seg.text or "").split()).strip()
        if not clean:
            continue
        if bucket_words and (seg.start_sec - bucket_start) >= chunk_seconds:
            _flush()
            bucket_start = seg.start_sec
        elif not bucket_words:
            bucket_start = seg.start_sec
        bucket_words.append(clean)
    _flush()

    joined = "\n".join(lines)
    if len(joined) <= max_chars:
        return joined
    return joined[: max_chars - 25].rstrip() + "\n[...transcripción recortada]"


# ─────────────────────── Descubrimiento YouTube + Transcripciones reales ───────────────────────


def discover_youtube_videos(
    candidate_name: str,
    max_results: int = 5,
    extra_terms: str = "discurso entrevista debate Argentina",
) -> list[dict[str, str]]:
    """Busca videos relevantes en YouTube usando `yt-dlp` (0 unidades de cuota YouTube API)."""
    query = f"ytsearch{max(max_results * 2, 8)}:{candidate_name} {extra_terms}".strip()
    cmd = ["yt-dlp", "--flat-playlist", "--dump-single-json", "--no-warnings", query]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=45)
    except Exception as exc:
        logger.warning("yt-dlp search falló: %s", exc)
        return []

    if proc.returncode != 0 or not proc.stdout.strip():
        logger.warning("yt-dlp search no devolvió resultados (%s).", (proc.stderr or "")[:200])
        return []

    try:
        data = json.loads(proc.stdout)
    except json.JSONDecodeError:
        return []

    picked: list[dict[str, str]] = []
    seen: set[str] = set()
    for entry in data.get("entries") or []:
        if not isinstance(entry, dict):
            continue
        vid = str(entry.get("id") or "").strip()
        if not vid or vid in seen or not re.fullmatch(r"[\w-]{11}", vid):
            continue
        duration = entry.get("duration")
        # Evita clips demasiado cortos (< 45s) o transmisiones de > 3 horas
        if isinstance(duration, (int, float)) and (duration < 45 or duration > 10800):
            continue
        seen.add(vid)
        picked.append(
            {
                "video_id": vid,
                "url": f"https://www.youtube.com/watch?v={vid}",
                "title": str(entry.get("title") or "").strip(),
                "channel": str(entry.get("channel") or entry.get("uploader") or "").strip(),
                "upload_date": _normalize_yyyymmdd(str(entry.get("upload_date") or "")),
            }
        )
        if len(picked) >= max_results * 2:
            break
    return picked


def fetch_video_metadata(video_id: str) -> dict[str, str]:
    """Obtiene título, canal y fecha exacta de un video de YouTube vía `yt-dlp`."""
    url = f"https://www.youtube.com/watch?v={video_id}"
    cmd = ["yt-dlp", "--dump-single-json", "--skip-download", "--no-warnings", url]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        if proc.returncode == 0 and proc.stdout.strip():
            data = json.loads(proc.stdout)
            return {
                "video_id": video_id,
                "url": url,
                "title": str(data.get("title") or f"Video {video_id}").strip(),
                "channel": str(data.get("channel") or data.get("uploader") or "YouTube").strip(),
                "upload_date": _normalize_yyyymmdd(str(data.get("upload_date") or "")),
            }
    except Exception as exc:
        logger.debug("No se pudo enriquecer metadata de %s: %s", video_id, exc)
    return {"video_id": video_id, "url": url, "title": f"Video {video_id}", "channel": "YouTube", "upload_date": ""}


def _fetch_transcript_via_api(
    video_id: str,
    languages: tuple[str, ...] = ("es", "es-419", "es-AR", "es-ES", "es-MX"),
) -> list[TranscriptSegment]:
    """Obtiene subtítulos reales en español usando `youtube-transcript-api` (compatible v0.6 y v1.x)."""
    from youtube_transcript_api import YouTubeTranscriptApi

    segments: list[TranscriptSegment] = []
    api = YouTubeTranscriptApi()

    if hasattr(api, "fetch"):
        # youtube-transcript-api >= 1.0
        fetched = api.fetch(video_id, languages=list(languages))
        for item in fetched:
            text = getattr(item, "text", None) if not isinstance(item, dict) else item.get("text")
            start = getattr(item, "start", 0.0) if not isinstance(item, dict) else item.get("start", 0.0)
            if text:
                segments.append(TranscriptSegment(start_sec=float(start or 0.0), text=str(text)))
        return segments

    # Compatibilidad youtube-transcript-api 0.6.x
    raw = YouTubeTranscriptApi.get_transcript(video_id, languages=list(languages))
    for item in raw:
        if item.get("text"):
            segments.append(TranscriptSegment(start_sec=float(item.get("start", 0.0)), text=str(item["text"])))
    return segments


def _fetch_transcript_via_ytdlp(video_id: str) -> list[TranscriptSegment]:
    """Fallback con `yt-dlp` descargando subtítulos `json3` en español sin bajar el video."""
    url = f"https://www.youtube.com/watch?v={video_id}"
    with tempfile.TemporaryDirectory() as tmp:
        out_tpl = str(Path(tmp) / "%(id)s.%(ext)s")
        cmd = [
            "yt-dlp",
            "--skip-download",
            "--write-sub",
            "--write-auto-sub",
            "--sub-langs",
            "es,es-419,es-AR,es-ES",
            "--sub-format",
            "json3",
            "--no-warnings",
            "-o",
            out_tpl,
            url,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=45)
        if proc.returncode != 0:
            return []

        json3_files = sorted(Path(tmp).glob(f"{video_id}*.json3"))
        if not json3_files:
            return []

        data = json.loads(json3_files[0].read_text(encoding="utf-8", errors="ignore"))
        segments: list[TranscriptSegment] = []
        for ev in data.get("events") or []:
            segs = ev.get("segs")
            if not segs:
                continue
            text = "".join(str(s.get("utf8") or "") for s in segs).replace("\n", " ").strip()
            if text:
                start_ms = float(ev.get("tStartMs") or 0)
                segments.append(TranscriptSegment(start_sec=start_ms / 1000.0, text=text))
        return segments


def collect_real_sources(
    candidate_name: str,
    youtube_urls: list[str] | None = None,
    max_sources: int = 5,
    discover_fn: Callable[..., list[dict[str, str]]] | None = None,
    metadata_fn: Callable[[str], dict[str, str]] | None = None,
    transcript_fn: Callable[[str], list[TranscriptSegment]] | None = None,
) -> list[FetchedSource]:
    """Recolecta fuentes reales de YouTube con transcripción en español verificable."""
    discover = discover_fn or discover_youtube_videos
    get_meta = metadata_fn or fetch_video_metadata

    def _default_transcript(vid: str) -> list[TranscriptSegment]:
        try:
            segs = _fetch_transcript_via_api(vid)
            if segs:
                return segs
        except Exception as exc:
            logger.info("youtube-transcript-api sin resultados para %s (%s); probando fallback yt-dlp...", vid, exc)
        try:
            return _fetch_transcript_via_ytdlp(vid)
        except Exception as exc:
            logger.warning("Fallback yt-dlp también falló para %s: %s", vid, exc)
            return []

    get_transcript = transcript_fn or _default_transcript

    candidates: list[dict[str, str]] = []
    seen_ids: set[str] = set()

    for raw_url in youtube_urls or []:
        vid = extract_youtube_id(raw_url)
        if vid and vid not in seen_ids:
            seen_ids.add(vid)
            candidates.append(get_meta(vid))

    if not candidates:
        for item in discover(candidate_name, max_results=max_sources):
            vid = item.get("video_id")
            if vid and vid not in seen_ids:
                seen_ids.add(vid)
                # Enriquecemos fecha/canal si flat-playlist no la trajo
                if not item.get("upload_date"):
                    item = {**item, **get_meta(vid)}
                candidates.append(item)

    fetched: list[FetchedSource] = []
    total_chars = 0
    for item in candidates:
        if len(fetched) >= max_sources or total_chars >= MAX_TOTAL_TRANSCRIPT_CHARS:
            break
        vid = item["video_id"]
        segs = get_transcript(vid)
        if not segs:
            logger.info("Omitiendo %s (%s): sin transcripción en español disponible.", vid, item.get("title", ""))
            continue

        remaining = MAX_TOTAL_TRANSCRIPT_CHARS - total_chars
        formatted = format_timestamped_transcript(segs, max_chars=min(MAX_CHARS_PER_SOURCE, remaining))
        if len(formatted) < 120:
            continue

        total_chars += len(formatted)
        fetched.append(
            FetchedSource(
                video_id=vid,
                url=f"https://www.youtube.com/watch?v={vid}",
                title=item.get("title") or f"Video {vid}",
                channel=item.get("channel") or "YouTube",
                upload_date=item.get("upload_date") or "",
                transcript_text=formatted,
                segment_count=len(segs),
            )
        )
        logger.info("Fuente real recolectada (%d/%d): %s (%s) — %d chars", len(fetched), max_sources, item.get("title"), vid, len(formatted))

    return fetched


# ─────────────────────── Prompt + Análisis con Gemini + Anti-Alucinación ───────────────────────


def build_ingest_prompt(
    candidate_name: str,
    party: str,
    role: str,
    district: str,
    sources: list[FetchedSource],
) -> str:
    axes_block = "\n".join(f'- "{a["id"]}" ({a["label"]}: {a["description"]})' for a in STANDARD_AXES)
    sources_blocks: list[str] = []
    for idx, src in enumerate(sources, start=1):
        sources_blocks.append(
            f"=== FUENTE #{idx} ===\n"
            f"Título: {src.title}\n"
            f"Canal/Medio: {src.channel}\n"
            f"Fecha publicación: {src.upload_date or 'No informada'}\n"
            f"URL exacta: {src.url}\n"
            f"Transcripción con timestamps [mm:ss]:\n{src.transcript_text}"
        )

    return f"""Actuá como un analista editorial estrictamente neutral de VotoClaro (Argentina).
Analizá ÚNICAMENTE las transcripciones reales adjuntas sobre {candidate_name} ({role or 'Figura política'}{f', {party}' if party else ''}{f', {district}' if district else ''}).

REGLAS ANTI-ALUCINACIÓN OBLIGATORIAS:
1. PROHIBIDO inventar citas, fechas, cargos, promesas, contradicciones o URLs que NO aparezcan literalmente en las FUENTES adjuntas.
2. Si un eje temático NO está abordado en estas transcripciones, poné `clarity: "Sin datos"` y dejá `summary`, `quote`, `date`, `sourceName`, `sourceUrl` vacíos (`""`).
3. Toda `quote` debe ser una cita literal (o transcripción fiel limpia de muletillas) de las fuentes adjuntas, acompañada de su `sourceUrl` EXACTA copiada de `URL exacta` y el `startTime` (`mm:ss`) más cercano de la transcripción.
4. En `archiveComparisons`, sólo incluí pares si las fuentes adjuntas realmente muestran dos declaraciones contrastables en distintos momentos; si no hay contraste real en las fuentes, devolvé lista vacía `[]`.
5. Mantené tono 100% descriptivo y neutral, sin adjetivos partidarios.
6. Incluí los 6 ejes obligatorios:
{axes_block}

En `discourseProfile`, estimá `proposalsPct + critiquePct + diagnosisPct = 100` sólo a partir de las transcripciones adjuntas.
En `suggestedClips`, proponé de 1 a 4 recortes reales de 15 a 55 segundos (`startTime`–`endTime`) de las transcripciones adjuntas con `hook` neutral y `sourceUrl` exacta.

FUENTES REALES DESCARGADAS ({len(sources)}):
{chr(10).join(sources_blocks)}
"""


def _ground_url(raw_url: str, start_time: str, allowed_by_vid: dict[str, FetchedSource]) -> str:
    """Garantiza que toda URL guardada corresponda únicamente a una fuente realmente descargada."""
    vid = extract_youtube_id(raw_url)
    if not vid or vid not in allowed_by_vid:
        return ""
    base = allowed_by_vid[vid].url
    secs = parse_mmss_to_seconds(start_time)
    if secs is not None and secs > 0:
        return f"{base}&t={secs}s"
    return base


def ground_and_normalize_analysis(
    model_output: CandidateAnalysisModel,
    sources: list[FetchedSource],
    *,
    candidate_name: str,
    party: str = "",
    role: str = "",
    district: str = "",
    notebook_url: str = "",
    now_utc: datetime | None = None,
) -> dict[str, Any]:
    """Normaliza la salida de Gemini al esquema exacto `politicians/{id}` de VotoClaro sin URLs inventadas."""
    now = now_utc or datetime.now(timezone.utc)
    allowed_by_vid = {s.video_id: s for s in sources}
    today = now.strftime("%Y-%m-%d")

    pol_in = model_output.politician
    final_name = (candidate_name or pol_in.name).strip()

    # Normaliza los 6 ejes estándar (garantizando todos presentes)
    incoming_axes = {_slugify(a.axisId): a for a in model_output.axes if a.axisId}
    axes_out: list[dict[str, Any]] = []
    for std in STANDARD_AXES:
        src_ax = incoming_axes.get(std["id"])
        if not src_ax or (not src_ax.summary.strip() and not src_ax.quote.strip()):
            axes_out.append(
                {
                    "axisId": std["id"],
                    "label": std["label"],
                    "clarity": "Sin datos",
                    "summary": "",
                    "quote": "",
                    "date": "",
                    "sourceName": "",
                    "sourceUrl": "",
                    "statementId": None,
                }
            )
            continue
        clarity = _pick_enum(src_ax.clarity, VALID_CLARITY, "Clara")
        axes_out.append(
            {
                "axisId": std["id"],
                "label": std["label"],
                "clarity": clarity,
                "summary": src_ax.summary.strip()[:420],
                "quote": src_ax.quote.strip()[:600],
                "date": _normalize_yyyymmdd(src_ax.date),
                "sourceName": src_ax.sourceName.strip()[:140],
                "sourceUrl": _ground_url(src_ax.sourceUrl, src_ax.startTime, allowed_by_vid),
                "statementId": None,
            }
        )

    # Archivo vs Presente
    comparisons_out: list[dict[str, Any]] = []
    for idx, cmp_item in enumerate(model_output.archiveComparisons[:12], start=1):
        if not (cmp_item.before.quote.strip() and cmp_item.after.quote.strip()):
            continue
        comparisons_out.append(
            {
                "id": f"cmp-{idx}",
                "axisId": _slugify(cmp_item.axisId) if _slugify(cmp_item.axisId) in STANDARD_AXIS_BY_ID else "institucionalidad",
                "topic": cmp_item.topic.strip()[:120],
                "verdict": _pick_enum(cmp_item.verdict, VALID_VERDICTS, "Cambio de postura"),
                "note": cmp_item.note.strip()[:360],
                "before": {
                    "quote": cmp_item.before.quote.strip()[:600],
                    "date": _normalize_yyyymmdd(cmp_item.before.date),
                    "sourceName": cmp_item.before.sourceName.strip()[:140],
                    "sourceUrl": _ground_url(cmp_item.before.sourceUrl, cmp_item.before.startTime, allowed_by_vid),
                    "videoUrl": "",
                    "startTime": cmp_item.before.startTime.strip()[:16],
                    "endTime": cmp_item.before.endTime.strip()[:16],
                    "statementId": None,
                },
                "after": {
                    "quote": cmp_item.after.quote.strip()[:600],
                    "date": _normalize_yyyymmdd(cmp_item.after.date),
                    "sourceName": cmp_item.after.sourceName.strip()[:140],
                    "sourceUrl": _ground_url(cmp_item.after.sourceUrl, cmp_item.after.startTime, allowed_by_vid),
                    "videoUrl": "",
                    "startTime": cmp_item.after.startTime.strip()[:16],
                    "endTime": cmp_item.after.endTime.strip()[:16],
                    "statementId": None,
                },
            }
        )

    # Promesas
    promises_out: list[dict[str, Any]] = []
    for idx, p in enumerate(model_output.promises[:15], start=1):
        if not (p.quote.strip() or p.title.strip()):
            continue
        promises_out.append(
            {
                "id": f"prom-{idx}",
                "axisId": _slugify(p.axisId) if _slugify(p.axisId) in STANDARD_AXIS_BY_ID else "economia",
                "title": (p.title.strip() or p.quote.strip())[:110],
                "quote": p.quote.strip()[:600],
                "specificity": _pick_enum(p.specificity, VALID_SPECIFICITY, "Intención"),
                "status": _pick_enum(p.status, VALID_PROMISE_STATUS, "Vigente"),
                "date": _normalize_yyyymmdd(p.date),
                "sourceName": p.sourceName.strip()[:140],
                "sourceUrl": _ground_url(p.sourceUrl, p.startTime, allowed_by_vid),
                "statementId": None,
            }
        )

    # Perfil discursivo (normalizado a 100%)
    dp = model_output.discourseProfile
    p_pct = max(0, min(100, int(dp.proposalsPct or 0)))
    c_pct = max(0, min(100, int(dp.critiquePct or 0)))
    d_pct = max(0, min(100, int(dp.diagnosisPct or 0)))
    s_pct = p_pct + c_pct + d_pct
    if s_pct > 0 and s_pct != 100:
        p_pct = round((p_pct / s_pct) * 100)
        c_pct = round((c_pct / s_pct) * 100)
        d_pct = max(0, 100 - p_pct - c_pct)

    discourse_out = {
        "proposalsPct": p_pct,
        "critiquePct": c_pct,
        "diagnosisPct": d_pct,
        "topTopics": [t.strip()[:50] for t in (dp.topTopics or []) if str(t).strip()][:8],
        "toneSummary": dp.toneSummary.strip()[:400],
        "evidenceStyle": dp.evidenceStyle.strip()[:300],
    }

    # Clips sugeridos (manteniendo videoUrl vacío hasta recortar MP4 o usar enlace verificado)
    clips_out: list[dict[str, Any]] = []
    for idx, clip in enumerate(model_output.suggestedClips[:10], start=1):
        if not clip.quote.strip():
            continue
        grounded_src = _ground_url(clip.sourceUrl, clip.startTime, allowed_by_vid)
        clips_out.append(
            {
                "id": f"clip-{idx}",
                "quote": clip.quote.strip()[:1000],
                "hook": clip.hook.strip()[:95],
                "angle": _pick_enum(clip.angle, VALID_ANGLES, "Definición clave"),
                "axisId": _slugify(clip.axisId) if _slugify(clip.axisId) in STANDARD_AXIS_BY_ID else "economia",
                "attributeIds": list(dict.fromkeys(_slugify(a) for a in (clip.attributeIds or []) if _slugify(a))),
                "date": _normalize_yyyymmdd(clip.date),
                "sourceName": clip.sourceName.strip()[:140],
                "sourceUrl": grounded_src,
                "videoUrl": "",
                "startTime": clip.startTime.strip()[:16],
                "endTime": clip.endTime.strip()[:16],
            }
        )

    attr_ids = list(
        dict.fromkeys(
            [
                *(_slugify(a) for a in (model_output.attributeIds or []) if _slugify(a)),
                *(aid for c in clips_out for aid in c["attributeIds"]),
            ]
        )
    )

    channels = ", ".join(dict.fromkeys(s.channel for s in sources if s.channel))[:140]
    safe_nb_url = notebook_url.strip() if is_safe_http_url(notebook_url) else ""

    return {
        "schemaVersion": SCHEMA_VERSION,
        "politician": {
            "name": final_name,
            "party": (party or pol_in.party).strip()[:100],
            "role": (role or pol_in.role).strip()[:100],
            "district": (district or pol_in.district).strip()[:100],
            "bio": pol_in.bio.strip()[:500],
            "attributeIds": attr_ids,
        },
        "analysis": {
            "schemaVersion": SCHEMA_VERSION,
            "notebook": {
                "notebookId": "",
                "notebookUrl": safe_nb_url,
                "sourcesCount": len(sources),
                "sourcesSummary": f"{len(sources)} transcripciones reales de YouTube ({channels})" if channels else f"{len(sources)} transcripciones de YouTube",
                "analyzedAt": today,
            },
            "executiveSummary": model_output.executiveSummary.strip()[:600],
            "trajectory": [t.strip()[:160] for t in (model_output.trajectory or []) if str(t).strip()][:10],
            "axes": axes_out,
            "archiveComparisons": comparisons_out,
            "promises": promises_out,
            "discourseProfile": discourse_out,
            "suggestedClips": clips_out,
        },
    }


def _pretty_label(attr_id: str) -> str:
    parts = [p for p in attr_id.split("-") if p]
    if not parts:
        return attr_id
    return " ".join([parts[0].capitalize(), *parts[1:]])


def save_analysis_to_firestore(
    db: Any,
    grounded: dict[str, Any],
    *,
    collection_name: str = "politicians",
    politician_id: str = "",
    aliases: list[str] | None = None,
    now_utc: datetime | None = None,
) -> str:
    """Guarda/actualiza `politicians/{id}` preservando aliases, manual_boost, coyuntura y photoUrl existentes."""
    now_iso = (now_utc or datetime.now(timezone.utc)).isoformat()
    pol_data = grounded["politician"]
    target_id = politician_id.strip()

    existing_doc: dict[str, Any] = {}
    if target_id:
        snap = db.collection(collection_name).document(target_id).get()
        if snap.exists:
            existing_doc = snap.to_dict() or {}
    else:
        target_norm = normalize_text(pol_data["name"])
        for p in list_politicians(db, collection_name=collection_name):
            if normalize_text(p.get("name", "")) == target_norm:
                target_id = p["id"]
                existing_doc = p
                break

    if not target_id:
        target_id = _safe_doc_id(_slugify(pol_data["name"]))

    # Crea atributos faltantes sin pisar los ya existentes
    for idx, attr_id in enumerate(pol_data.get("attributeIds") or []):
        ref = db.collection("attributes").document(attr_id)
        if not ref.get().exists:
            ref.set(
                {
                    "label": _pretty_label(attr_id),
                    "description": "Categoría creada durante la ingesta automática.",
                    "color": AUTO_ATTR_COLORS[idx % len(AUTO_ATTR_COLORS)],
                    "updatedAt": now_iso,
                }
            )

    merged_aliases = list(
        dict.fromkeys(
            [
                *(a for a in (existing_doc.get("aliases") or []) if isinstance(a, str) and a.strip()),
                *(a.strip() for a in (aliases or []) if a and a.strip()),
            ]
        )
    )

    doc_payload: dict[str, Any] = {
        "name": pol_data["name"],
        "party": pol_data["party"] or existing_doc.get("party", ""),
        "role": pol_data["role"] or existing_doc.get("role", ""),
        "district": pol_data["district"] or existing_doc.get("district", ""),
        "photoUrl": existing_doc.get("photoUrl", ""),
        "bio": pol_data["bio"] or existing_doc.get("bio", ""),
        "attributeIds": list(dict.fromkeys([*(existing_doc.get("attributeIds") or []), *(pol_data.get("attributeIds") or [])])),
        "analysis": grounded["analysis"],
        "updatedAt": now_iso,
    }
    if merged_aliases:
        doc_payload["aliases"] = merged_aliases
    if not existing_doc:
        doc_payload["createdAt"] = now_iso

    db.collection(collection_name).document(target_id).set(doc_payload, merge=True)
    return target_id


def ingest_candidate(
    config: PipelineConfig,
    *,
    candidate_name: str,
    party: str = "",
    role: str = "",
    district: str = "",
    aliases: list[str] | None = None,
    youtube_urls: list[str] | None = None,
    notebook_url: str = "",
    politician_id: str = "",
    max_sources: int = 5,
    dry_run: bool = False,
    db: Any | None = None,
    quota_manager: QuotaManager | None = None,
    genai_client: Any | None = None,
    sources_override: list[FetchedSource] | None = None,
) -> IngestResult:
    """Ejecuta la ingesta completa de un candidato respetando cupos y anti-alucinación."""
    if not candidate_name or len(candidate_name.strip()) < 2:
        raise ValueError("Debés indicar el nombre completo del candidato (--name).")

    firestore_db = db if db is not None else init_firestore(config.firebase_service_account)
    qm = quota_manager or QuotaManager(firestore_db, config)

    sources = (
        sources_override
        if sources_override is not None
        else collect_real_sources(candidate_name=candidate_name, youtube_urls=youtube_urls, max_sources=max_sources)
    )
    if not sources:
        raise NoSourcesFoundError(
            f"No se encontraron transcripciones reales en español para '{candidate_name}'. "
            "Pasá URLs con subtítulos vía --youtube-urls o usá NotebookLM. No se inventó ningún dato."
        )

    prompt = build_ingest_prompt(candidate_name, party, role, district, sources)

    client = genai_client
    if client is None:
        if not config.gemini_api_key:
            raise ValueError("Falta GEMINI_API_KEY en el entorno.")
        from google import genai

        client = genai.Client(api_key=config.gemini_api_key)

    def _count_tokens(text: str) -> int:
        res = client.models.count_tokens(model=config.gemini_model, contents=text)
        total = getattr(res, "total_tokens", None)
        if total is None and isinstance(res, dict):
            total = res.get("total_tokens", 0)
        return int(total or 0)

    check = qm.can_consume_gemini(prompt, _count_tokens, output_buffer=INGEST_OUTPUT_TOKEN_BUFFER)
    if not check.allowed:
        raise QuotaExhaustedError(
            check.reason,
            f"Cupo Gemini detenido preventivamente al 85% ({check.reason}): "
            f"{check.tokens_used_today}+{check.estimated_tokens} > {check.daily_effective_limit}",
        )

    logger.info(
        "Analizando %d fuentes reales de '%s' con %s (estimado=%d tokens)...",
        len(sources),
        candidate_name,
        config.gemini_model,
        check.estimated_tokens,
    )

    try:
        from google.genai import types

        gen_config: Any = types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=CandidateAnalysisModel,
            temperature=0.2,
        )
    except ImportError:
        gen_config = {
            "response_mime_type": "application/json",
            "response_schema": CandidateAnalysisModel,
            "temperature": 0.2,
        }

    response = client.models.generate_content(
        model=config.gemini_model,
        contents=prompt,
        config=gen_config,
    )

    usage = getattr(response, "usage_metadata", None)
    total_tokens = getattr(usage, "total_token_count", None)
    if total_tokens is None and isinstance(usage, dict):
        total_tokens = usage.get("total_token_count")
    qm.record_gemini_usage(int(total_tokens or check.estimated_tokens))

    parsed = getattr(response, "parsed", None)
    if isinstance(parsed, CandidateAnalysisModel):
        model_out = parsed
    elif isinstance(parsed, dict):
        model_out = CandidateAnalysisModel.model_validate(parsed)
    else:
        model_out = CandidateAnalysisModel.model_validate_json(str(getattr(response, "text", "") or "").strip())

    grounded = ground_and_normalize_analysis(
        model_out,
        sources,
        candidate_name=candidate_name,
        party=party,
        role=role,
        district=district,
        notebook_url=notebook_url,
    )

    # Guarda copia local JSON para auditoría / Artifact de GitHub Actions
    out_dir = config.output_dir / "ingest"
    out_dir.mkdir(parents=True, exist_ok=True)
    slug = _safe_doc_id(_slugify(candidate_name))
    out_json = out_dir / f"{slug}.json"
    out_json.write_text(json.dumps(grounded, ensure_ascii=False, indent=2), encoding="utf-8")

    saved_id = politician_id or slug
    written = False
    if not dry_run:
        saved_id = save_analysis_to_firestore(
            firestore_db,
            grounded,
            collection_name=config.politicians_collection,
            politician_id=politician_id,
            aliases=aliases,
        )
        written = True
        logger.info("✅ Perfil '%s' guardado en Firestore: politicians/%s", candidate_name, saved_id)
    else:
        logger.info("[DRY-RUN] Análisis generado y guardado en %s (sin escribir en Firestore).", out_json)

    axes = grounded["analysis"]["axes"]
    defined_axes = sum(1 for a in axes if a["clarity"] != "Sin datos" and (a["summary"] or a["quote"]))
    return IngestResult(
        politician_id=saved_id,
        politician_name=grounded["politician"]["name"],
        sources_used=len(sources),
        defined_axes=defined_axes,
        archive_count=len(grounded["analysis"]["archiveComparisons"]),
        promises_count=len(grounded["analysis"]["promises"]),
        output_json_path=out_json,
        written_to_firestore=written,
        payload=grounded,
    )


def _split_csv_or_lines(raw: str) -> list[str]:
    return [part.strip() for part in re.split(r"[\n,\s]+", str(raw or "").strip()) if part.strip()]


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Ingesta automática de candidato político a VotoClaro (costo $0).")
    parser.add_argument("--name", required=True, help="Nombre completo del personaje político")
    parser.add_argument("--party", default="", help="Partido o alianza")
    parser.add_argument("--role", default="", help="Cargo actual o candidatura")
    parser.add_argument("--district", default="Argentina", help="Distrito")
    parser.add_argument("--aliases", default="", help="Aliases separados por coma para el radar RSS")
    parser.add_argument("--youtube-urls", default="", help="URLs de YouTube (separadas por coma o espacio); si se omite, busca automáticamente")
    parser.add_argument("--notebook-url", default="", help="URL pública opcional del cuaderno NotebookLM")
    parser.add_argument("--politician-id", default="", help="ID existente en Firestore si querés forzar actualización")
    parser.add_argument("--max-sources", type=int, default=5, help="Máximo de videos con transcripción a analizar (1–8)")
    parser.add_argument("--dry-run", action="store_true", help="Genera el JSON sin escribir en Firestore")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    args = parse_args(argv)
    config = PipelineConfig.from_env()

    if not config.firebase_service_account:
        logger.warning("FIREBASE_SERVICE_ACCOUNT no configurado. Salteando (exit 0).")
        return 0

    try:
        res = ingest_candidate(
            config,
            candidate_name=args.name,
            party=args.party,
            role=args.role,
            district=args.district,
            aliases=[a.strip() for a in args.aliases.split(",") if a.strip()],
            youtube_urls=_split_csv_or_lines(args.youtube_urls),
            notebook_url=args.notebook_url,
            politician_id=args.politician_id,
            max_sources=max(1, min(8, int(args.max_sources))),
            dry_run=args.dry_run,
        )
        logger.info(
            "Resumen ingesta (%s): fuentes=%d, ejes=%d/6, archivo=%d, promesas=%d, firestore=%s, json=%s",
            res.politician_name,
            res.sources_used,
            res.defined_axes,
            res.archive_count,
            res.promises_count,
            res.written_to_firestore,
            res.output_json_path,
        )
        return 0
    except QuotaExhaustedError as exc:
        logger.warning("Ingesta pausada limpiamente por cupo de Gemini: %s", exc)
        return 0
    except NoSourcesFoundError as exc:
        logger.warning("%s", exc)
        return 1


if __name__ == "__main__":
    sys.exit(main())
