"""Investigación diaria incremental + deduplicación + cruce "Nuevo vs Viejo" (costo ~$0).

Evita analizar duplicados y evita reanalizar fuentes ya procesadas mediante 3 capas:
  1. Deduplicación estricta en Firestore (`politicians/{id}/ingested_sources/{hash}`):
     normaliza URLs (video_id canónico de YouTube, sin parámetros utm_*) y filtra
     titulares repetidos del mismo día.
  2. Extracción SOLO del delta: agrega únicamente las fuentes nuevas al cuaderno de
     NotebookLM del candidato y consulta con `--source-ids <solo_las_nuevas>` (0 tokens Gemini).
  3. Cruce "Nuevo vs Viejo" (State-Delta Merge): compara únicamente los hallazgos nuevos
     contra la ficha actual en Firestore (~2.000 tokens) para:
     - Completar ejes que estaban en "Sin datos".
     - Detectar cambios o matices de postura y crear tarjetas `Archivo vs Presente`.
     - Incorporar promesas nuevas sin duplicar las existentes.

Uso:
  python -m automation.daily_research --dry-run                 # Prueba búsqueda + dedup sin escribir
  python -m automation.daily_research --candidate guillermo-moreno
  python -m automation.daily_research                           # Corre sobre todos los candidatos
"""

from __future__ import annotations

import argparse
import hashlib
import json
import logging
import re
import shutil
import subprocess
import sys
from dataclasses import dataclass
from datetime import datetime, timezone
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any
from urllib.parse import parse_qsl, quote_plus, urlencode, urlparse, urlunparse

from pydantic import BaseModel, Field

from automation.youtube_dedup import (
    TranscriptDedupIndex,
    fetch_youtube_transcript_text,
    prioritize_long_interviews,
)

from automation.candidate_ingest import (
    STANDARD_AXES,
    STANDARD_AXIS_BY_ID,
    VALID_CLARITY,
    VALID_PROMISE_STATUS,
    VALID_SPECIFICITY,
    VALID_VERDICTS,
    _normalize_yyyymmdd,
    _pick_enum,
    _slugify,
    extract_youtube_id,
    is_safe_http_url,
    normalize_text,
)
from automation.config import PipelineConfig
from automation.firestore_client import init_firestore, list_politicians
from automation.notebooklm_bridge import _run_nlm, extract_json_object
from automation.quota_manager import QuotaManager

logger = logging.getLogger("votoclaro.daily_research")

INGESTED_SUBCOL = "ingested_sources"
FOCUS_CANDIDATES = {
    "javier-milei",
    "axel-kicillof",
    "cristina-fernandez-de-kirchner",
    "mauricio-macri",
    "victoria-villarruel",
    "patricia-bullrich",
    "guillermo-moreno",
    "juan-grabois",
    "myriam-bregman",
}
# Cadencia automática de recopilación (días entre corridas): diaria para agenda intensa, semanal para el resto
CANDIDATE_CADENCE_DAYS: dict[str, int] = {
    "javier-milei": 1,
    "axel-kicillof": 1,
    "cristina-fernandez-de-kirchner": 1,
    "patricia-bullrich": 1,
    "victoria-villarruel": 1,
    "mauricio-macri": 7,
    "guillermo-moreno": 7,
    "juan-grabois": 7,
    "myriam-bregman": 7,
}
DEDUP_INDEX_DIR = Path("automation/output/dedup_index")
TRACKING_PARAMS = {
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "fbclid",
    "gclid",
    "ref",
    "si",
    "feature",
    "pp",
}


@dataclass(frozen=True)
class CandidateSourceItem:
    url: str
    canonical_key: str
    doc_hash: str
    title: str
    source_name: str
    published_date: str
    kind: str  # "youtube" | "news"


class DeltaAxisFinding(BaseModel):
    axisId: str
    clarity: str = "Clara"
    summary: str = ""
    quote: str = ""
    context: str = ""
    date: str = ""
    sourceName: str = ""
    sourceUrl: str = ""


class DeltaPromiseFinding(BaseModel):
    axisId: str = "economia"
    title: str
    quote: str = ""
    context: str = ""
    specificity: str = "Intención"
    status: str = "Vigente"
    date: str = ""
    sourceName: str = ""
    sourceUrl: str = ""


class DeltaExtractionModel(BaseModel):
    newAxesFindings: list[DeltaAxisFinding] = Field(default_factory=list)
    newPromises: list[DeltaPromiseFinding] = Field(default_factory=list)


class CrossCheckComparison(BaseModel):
    axisId: str = "institucionalidad"
    topic: str
    verdict: str = "Matizó postura"
    note: str = ""
    beforeQuote: str = ""
    beforeDate: str = ""
    beforeSourceName: str = ""
    beforeSourceUrl: str = ""
    afterQuote: str = ""
    afterDate: str = ""
    afterSourceName: str = ""
    afterSourceUrl: str = ""


class KeyPointRevision(BaseModel):
    keyPointId: str
    newPosition: str
    status: str = "Matizado"  # "Matizado" | "Modificado"
    reason: str = ""
    date: str = ""
    sourceName: str = ""
    sourceUrl: str = ""


class CrossCheckResultModel(BaseModel):
    axesUpdates: list[DeltaAxisFinding] = Field(default_factory=list)
    newArchiveComparisons: list[CrossCheckComparison] = Field(default_factory=list)
    newPromises: list[DeltaPromiseFinding] = Field(default_factory=list)
    keyPointRevisions: list[KeyPointRevision] = Field(default_factory=list)
    summaryNote: str = ""


# ─────────────────────── Capa 1: Canonicalización y Deduplicación ───────────────────────


def canonicalize_source_url(url: str) -> str:
    """Devuelve una clave canónica estable para deduplicar URLs de YouTube y prensa."""
    raw = str(url or "").strip()
    if not raw:
        return ""
    yt_id = extract_youtube_id(raw)
    if yt_id:
        return f"yt:{yt_id}"
    try:
        parsed = urlparse(raw)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            return raw.lower()
        host = parsed.netloc.lower().removeprefix("www.")
        path = re.sub(r"/+$", "", parsed.path or "")
        clean_qs = [
            (k, v)
            for k, v in parse_qsl(parsed.query, keep_blank_values=False)
            if k.lower() not in TRACKING_PARAMS and not k.lower().startswith("utm_")
        ]
        clean_qs.sort()
        return urlunparse(("https", host, path, "", urlencode(clean_qs), ""))
    except Exception:
        return raw.lower()


def source_doc_hash(canonical_key: str) -> str:
    return hashlib.sha256(canonical_key.encode("utf-8")).hexdigest()[:24]


def is_similar_title(title_a: str, title_b: str, threshold: float = 0.72) -> bool:
    """Detecta notas duplicadas de distintos portales levantando la misma declaración."""
    na = normalize_text(title_a)
    nb = normalize_text(title_b)
    if not na or not nb:
        return False
    if na == nb:
        return True
    return SequenceMatcher(None, na, nb).ratio() >= threshold


def deduplicate_sources(
    candidates: list[CandidateSourceItem],
    existing_hashes: set[str],
    existing_titles: list[str] | None = None,
    *,
    limit: int = 4,
) -> list[CandidateSourceItem]:
    """Filtra fuentes ya ingeridas, URLs duplicadas y notas repetidas (prioriza YouTube sobre prensa)."""
    # Priorizar fuentes primarias (YouTube) antes que notas secundarias
    ordered = sorted(candidates, key=lambda c: (0 if c.kind == "youtube" else 1, c.published_date), reverse=False)
    seen_hashes = set(existing_hashes)
    seen_titles = list(existing_titles or [])
    fresh: list[CandidateSourceItem] = []

    for item in ordered:
        if not item.canonical_key or item.doc_hash in seen_hashes:
            continue
        if any(is_similar_title(item.title, prev) for prev in seen_titles):
            continue
        seen_hashes.add(item.doc_hash)
        seen_titles.append(item.title)
        fresh.append(item)
        if len(fresh) >= limit:
            break

    return fresh


# ─────────────────────── Descubrimiento gratuito (RSS + YouTube) ───────────────────────


def discover_google_news_sources(candidate_name: str, days: int = 3, max_items: int = 6) -> list[CandidateSourceItem]:
    """Busca notas recientes en Google News RSS Argentina (gratis, sin API key)."""
    import feedparser

    q = quote_plus(f'"{candidate_name}" Argentina when:{max(1, days)}d')
    rss_url = f"https://news.google.com/rss/search?q={q}&hl=es-419&gl=AR&ceid=AR:es-419"
    items: list[CandidateSourceItem] = []
    try:
        feed = feedparser.parse(rss_url)
        for entry in (feed.entries or [])[: max_items * 2]:
            link = str(entry.get("link") or "").strip()
            title = str(entry.get("title") or "").strip()
            if not is_safe_http_url(link) or not title:
                continue
            source_name = ""
            src_obj = entry.get("source")
            if isinstance(src_obj, dict):
                source_name = str(src_obj.get("title") or "").strip()
            pub_date = ""
            if entry.get("published_parsed"):
                try:
                    t = entry.published_parsed
                    pub_date = f"{t.tm_year:04d}-{t.tm_mon:02d}-{t.tm_mday:02d}"
                except Exception:
                    pub_date = ""
            canon = canonicalize_source_url(link)
            items.append(
                CandidateSourceItem(
                    url=link,
                    canonical_key=canon,
                    doc_hash=source_doc_hash(canon),
                    title=title[:180],
                    source_name=source_name[:100] or "Prensa Argentina",
                    published_date=pub_date,
                    kind="news",
                )
            )
            if len(items) >= max_items:
                break
    except Exception as exc:
        logger.warning("No se pudo consultar Google News RSS para '%s': %s", candidate_name, exc)
    return items


def discover_youtube_sources(
    candidate_name: str,
    max_items: int = 4,
    *,
    dedup_index: TranscriptDedupIndex | None = None,
    query_override: str = "",
) -> list[CandidateSourceItem]:
    """Busca entrevistas en YouTube con `yt-dlp`, priorizando entrevistas largas (Capa 2)
    y filtrando recortes/resubidas por huella de transcripción a costo $0 (Capa 3)."""
    search_n = max(max_items * 3, 12)
    query = query_override or f"ytsearch{search_n}:{candidate_name} entrevista completa declaraciones Argentina"
    raw_entries: list[dict[str, Any]] = []
    try:
        proc = subprocess.run(
            [sys.executable, "-m", "yt_dlp", "--dump-json", "--flat-playlist", "--no-warnings", query],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=45,
        )
        if proc.returncode != 0:
            return []
        for line in (proc.stdout or "").splitlines():
            line = line.strip()
            if not line.startswith("{"):
                continue
            try:
                info = json.loads(line)
            except json.JSONDecodeError:
                continue
            if info.get("id") and info.get("title"):
                raw_entries.append(info)
    except Exception as exc:
        logger.debug("yt-dlp búsqueda rápida falló para '%s': %s", candidate_name, exc)
        return []

    # Capa 2: Entrevistas completas (>= 15 min) siempre primero que recortes cortos
    ordered = prioritize_long_interviews(raw_entries)
    items: list[CandidateSourceItem] = []

    for info in ordered:
        vid = str(info.get("id") or "").strip()
        title = str(info.get("title") or "").strip()
        dur = int(info.get("duration") or 0)
        url = f"https://www.youtube.com/watch?v={vid}"
        canon = canonicalize_source_url(url)
        raw_date = str(info.get("upload_date") or "").strip()
        pub_date = f"{raw_date[:4]}-{raw_date[4:6]}-{raw_date[6:8]}" if len(raw_date) == 8 else ""
        channel = str(info.get("channel") or info.get("uploader") or "YouTube")[:100]

        # Capa 3: Deduplicación semántica por huella de transcripción ($0 tokens)
        if dedup_index is not None:
            transcript = fetch_youtube_transcript_text(vid)
            match = dedup_index.check_duplicate(video_id=vid, raw_transcript=transcript, duration_sec=dur)
            if match.is_duplicate:
                logger.info(
                    "Capa 3 bloqueó duplicado (%s, containment=%.2f): '%s' ≈ '%s'",
                    match.reason,
                    match.containment,
                    title[:60],
                    match.matched_title[:60],
                )
                continue
            if transcript:
                dedup_index.register(
                    video_id=vid,
                    title=title,
                    raw_transcript=transcript,
                    duration_sec=dur,
                    upload_date=pub_date,
                    channel=channel,
                )

        items.append(
            CandidateSourceItem(
                url=url,
                canonical_key=canon,
                doc_hash=source_doc_hash(canon),
                title=title[:180],
                source_name=channel,
                published_date=pub_date,
                kind="youtube",
            )
        )
        if len(items) >= max_items:
            break

    return items


# ─────────────────────── Capa 2: NotebookLM Delta (0 tokens API) ───────────────────────


def _ensure_notebook(db: Any, politician: dict[str, Any]) -> str:
    nb_id = str(((politician.get("analysis") or {}).get("notebook") or {}).get("notebookId") or "").strip()
    if nb_id:
        return nb_id
    name = str(politician.get("name") or politician.get("id") or "Candidato").strip()
    out = _run_nlm(["notebook", "create", f"VotoClaro — {name}", "--json"], timeout=90)
    data = extract_json_object(out)
    new_id = str(data.get("id") or data.get("notebook_id") or (data.get("value") or {}).get("id") or "").strip()
    if not new_id:
        raise RuntimeError(f"No se pudo obtener notebook_id al crear cuaderno para {name}.")
    db.collection("politicians").document(politician["id"]).set(
        {"analysis": {"notebook": {"notebookId": new_id, "notebookUrl": f"https://notebooklm.google.com/notebook/{new_id}"}}},
        merge=True,
    )
    return new_id


def _add_sources_to_notebook(notebook_id: str, sources: list[CandidateSourceItem]) -> list[str]:
    """Agrega únicamente las fuentes nuevas accesibles (YouTube / URLs directas) a NotebookLM."""
    added_ids: list[str] = []
    for src in sources:
        # NotebookLM no puede resolver redirects opacos de news.google.com/rss/articles/
        if "news.google.com/rss/articles/" in src.url:
            continue
        try:
            out = _run_nlm(["source", "add", notebook_id, "--url", src.url, "--json"], timeout=90)
            data = extract_json_object(out)
            inner = data.get("value") if isinstance(data.get("value"), dict) else data
            sid = str(inner.get("source_id") or inner.get("id") or "").strip()
            if sid:
                added_ids.append(sid)
        except Exception as exc:
            logger.warning("No se pudo agregar fuente '%s' a NotebookLM: %s", src.url[:80], exc)
    return added_ids


def _extract_delta_from_notebook(
    notebook_id: str,
    candidate_name: str,
    new_source_ids: list[str],
) -> DeltaExtractionModel:
    """Consulta SOLO las fuentes nuevas en NotebookLM (0 tokens de Gemini API)."""
    axes_list = ", ".join(a["id"] for a in STANDARD_AXES)
    prompt = f"""Analizá EXCLUSIVAMENTE las fuentes seleccionadas sobre {candidate_name} (Argentina).
REGLAS:
1. Extraé únicamente declaraciones concretas y verificables de {candidate_name} presentes en estas fuentes.
2. Para cada cita completá `context` (ante qué pregunta/coyuntura lo dijo, si fue literal vs hipótesis/ironía y qué matices aclaró).
3. `axisId` debe ser uno de: {axes_list}.
4. Devolvé SOLO un JSON válido con este formato:
```json
{{
  "newAxesFindings": [{{"axisId": "economia", "clarity": "Clara | Ambigua | En evolución", "summary": "", "quote": "", "context": "", "date": "YYYY-MM-DD", "sourceName": "", "sourceUrl": ""}}],
  "newPromises": [{{"axisId": "economia", "title": "", "quote": "", "context": "", "specificity": "Medible | Intención", "status": "Vigente", "date": "YYYY-MM-DD", "sourceName": "", "sourceUrl": ""}}]
}}
```"""
    args = ["notebook", "query", notebook_id, prompt, "--new-conversation", "--timeout", "180", "--json"]
    if new_source_ids:
        args.extend(["--source-ids", ",".join(new_source_ids)])
    out = _run_nlm(args, timeout=210)
    wrapper = extract_json_object(out)
    inner = wrapper.get("value") if isinstance(wrapper.get("value"), dict) else wrapper
    answer_text = str(inner.get("answer") or inner.get("response") or inner.get("text") or out)
    raw = extract_json_object(answer_text)
    return DeltaExtractionModel.model_validate(raw)


# ─────────────────────── Capa 3: Cruce "Nuevo vs Viejo" (State-Delta Merge) ───────────────────────


def merge_delta_into_analysis(
    current_analysis: dict[str, Any],
    delta: DeltaExtractionModel,
    cross_check: CrossCheckResultModel | None = None,
    *,
    added_sources_count: int = 0,
) -> tuple[dict[str, Any], dict[str, int]]:
    """Fusiona hallazgos nuevos contra el estado vigente sin reanalizar lo viejo ni duplicar."""
    analysis = json.loads(json.dumps(current_analysis or {}))
    axes_list = list(analysis.get("axes") or [])
    axes_by_id = {a.get("axisId"): a for a in axes_list if isinstance(a, dict) and a.get("axisId")}

    # Asegurar los 6 ejes estándar
    for std in STANDARD_AXES:
        if std["id"] not in axes_by_id:
            axes_by_id[std["id"]] = {
                "axisId": std["id"],
                "label": std["label"],
                "clarity": "Sin datos",
                "summary": "",
                "quote": "",
                "context": "",
                "date": "",
                "sourceName": "",
                "sourceUrl": "",
                "statementId": None,
            }

    stats = {"axes_filled": 0, "axes_updated": 0, "new_archive": 0, "new_promises": 0}

    # 1. Aplicar actualizaciones de ejes (del cross-check o directamente del delta si el eje estaba vacío)
    updates_source = cross_check.axesUpdates if cross_check and cross_check.axesUpdates else delta.newAxesFindings
    for upd in updates_source:
        aid = _slugify(upd.axisId)
        if aid not in STANDARD_AXIS_BY_ID:
            continue
        if not (upd.summary.strip() or upd.quote.strip()):
            continue
        existing = axes_by_id[aid]
        was_empty = existing.get("clarity") == "Sin datos" or not (existing.get("summary") or existing.get("quote"))
        # Si ya tenía datos y no hubo cross-check explícito, solo completamos si la cita es nueva y distinta
        if not was_empty and cross_check is None:
            if is_similar_title(existing.get("quote", ""), upd.quote, threshold=0.65):
                continue
        existing["clarity"] = _pick_enum(upd.clarity, VALID_CLARITY, "Clara")
        existing["summary"] = upd.summary.strip()[:420]
        existing["quote"] = upd.quote.strip()[:600]
        existing["context"] = upd.context.strip()[:360]
        existing["date"] = _normalize_yyyymmdd(upd.date) or existing.get("date", "")
        existing["sourceName"] = upd.sourceName.strip()[:140] or existing.get("sourceName", "")
        if is_safe_http_url(upd.sourceUrl):
            existing["sourceUrl"] = upd.sourceUrl.strip()
        if was_empty:
            stats["axes_filled"] += 1
        else:
            stats["axes_updated"] += 1

    analysis["axes"] = [axes_by_id[std["id"]] for std in STANDARD_AXES]

    # 2. Agregar nuevas comparaciones Archivo vs Presente detectadas por el cruce
    existing_comps = list(analysis.get("archiveComparisons") or [])
    existing_topics = [str(c.get("topic") or "") for c in existing_comps]
    if cross_check:
        for cmp_item in cross_check.newArchiveComparisons:
            if not (cmp_item.beforeQuote.strip() and cmp_item.afterQuote.strip()):
                continue
            if any(is_similar_title(cmp_item.topic, t, threshold=0.75) for t in existing_topics):
                continue
            existing_comps.append(
                {
                    "id": f"cmp-{len(existing_comps) + 1}",
                    "axisId": _slugify(cmp_item.axisId)
                    if _slugify(cmp_item.axisId) in STANDARD_AXIS_BY_ID
                    else "institucionalidad",
                    "topic": cmp_item.topic.strip()[:120],
                    "verdict": _pick_enum(cmp_item.verdict, VALID_VERDICTS, "Matizó postura"),
                    "note": cmp_item.note.strip()[:360],
                    "before": {
                        "quote": cmp_item.beforeQuote.strip()[:600],
                        "date": _normalize_yyyymmdd(cmp_item.beforeDate),
                        "sourceName": cmp_item.beforeSourceName.strip()[:140],
                        "sourceUrl": cmp_item.beforeSourceUrl.strip() if is_safe_http_url(cmp_item.beforeSourceUrl) else "",
                        "videoUrl": "",
                        "startTime": "",
                        "endTime": "",
                        "statementId": None,
                    },
                    "after": {
                        "quote": cmp_item.afterQuote.strip()[:600],
                        "date": _normalize_yyyymmdd(cmp_item.afterDate),
                        "sourceName": cmp_item.afterSourceName.strip()[:140],
                        "sourceUrl": cmp_item.afterSourceUrl.strip() if is_safe_http_url(cmp_item.afterSourceUrl) else "",
                        "videoUrl": "",
                        "startTime": "",
                        "endTime": "",
                        "statementId": None,
                    },
                }
            )
            existing_topics.append(cmp_item.topic)
            stats["new_archive"] += 1
    analysis["archiveComparisons"] = existing_comps[:15]

    # 3. Agregar promesas nuevas sin duplicar las existentes
    existing_promises = list(analysis.get("promises") or [])
    existing_prom_titles = [str(p.get("title") or p.get("quote") or "") for p in existing_promises]
    prom_candidates = cross_check.newPromises if cross_check and cross_check.newPromises else delta.newPromises
    for p in prom_candidates:
        if not (p.title.strip() or p.quote.strip()):
            continue
        if any(is_similar_title(p.title or p.quote, t, threshold=0.7) for t in existing_prom_titles):
            continue
        existing_promises.append(
            {
                "id": f"prom-{len(existing_promises) + 1}",
                "axisId": _slugify(p.axisId) if _slugify(p.axisId) in STANDARD_AXIS_BY_ID else "economia",
                "title": (p.title.strip() or p.quote.strip())[:110],
                "quote": p.quote.strip()[:600],
                "context": p.context.strip()[:360],
                "specificity": _pick_enum(p.specificity, VALID_SPECIFICITY, "Intención"),
                "status": _pick_enum(p.status, VALID_PROMISE_STATUS, "Vigente"),
                "date": _normalize_yyyymmdd(p.date),
                "sourceName": p.sourceName.strip()[:140],
                "sourceUrl": p.sourceUrl.strip() if is_safe_http_url(p.sourceUrl) else "",
                "statementId": None,
            }
        )
        existing_prom_titles.append(p.title or p.quote)
        stats["new_promises"] += 1
    analysis["promises"] = existing_promises[:20]

    # 4. Arquetipo persistente (`keyPoints`) + Línea de tiempo cronológica (`timeline`)
    today_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    existing_kp = [dict(k) for k in (analysis.get("keyPoints") or []) if isinstance(k, dict)]
    if not existing_kp:
        # Inicializa los 6 puntos clave estructurales desde los ejes actuales
        for ax in analysis.get("axes") or []:
            ax_id = _slugify(ax.get("axisId") or ax.get("id") or "")
            pos = str(ax.get("stance") or ax.get("summary") or "").strip()
            if ax_id and pos:
                existing_kp.append(
                    {
                        "id": ax_id,
                        "label": str(ax.get("label") or STANDARD_AXIS_BY_ID.get(ax_id, {}).get("label") or ax_id),
                        "position": pos[:420],
                        "status": "Estable",
                        "lastReviewedAt": today_iso,
                        "history": [],
                    }
                )
    kp_by_id = {str(k.get("id") or ""): k for k in existing_kp}

    # Aplicar revisiones explícitas de puntos clave cuando una declaración modifica el arquetipo
    revised_kp_ids: set[str] = set()
    if cross_check and cross_check.keyPointRevisions:
        for rev in cross_check.keyPointRevisions:
            kid = _slugify(rev.keyPointId)
            if not kid or not rev.newPosition.strip():
                continue
            target_kp = kp_by_id.get(kid)
            if target_kp:
                prev_pos = str(target_kp.get("position") or "").strip()
                if prev_pos and prev_pos != rev.newPosition.strip():
                    hist = list(target_kp.get("history") or [])
                    hist.insert(
                        0,
                        {
                            "previousPosition": prev_pos,
                            "changedAt": _normalize_yyyymmdd(rev.date) or today_iso,
                            "reason": rev.reason.strip()[:260],
                            "sourceName": rev.sourceName.strip()[:120],
                            "sourceUrl": rev.sourceUrl.strip() if is_safe_http_url(rev.sourceUrl) else "",
                        },
                    )
                    target_kp["history"] = hist[:8]
                target_kp["position"] = rev.newPosition.strip()[:420]
                target_kp["status"] = "Modificado" if "modif" in rev.status.lower() else "Matizado"
                target_kp["lastReviewedAt"] = _normalize_yyyymmdd(rev.date) or today_iso
                revised_kp_ids.add(kid)
                stats["revised_key_points"] = stats.get("revised_key_points", 0) + 1

    # Si hubo un contraste real en Archivo vs Presente sobre un eje, también marcar revisión del arquetipo
    if cross_check and cross_check.newArchiveComparisons:
        for cmp_item in cross_check.newArchiveComparisons:
            kid = _slugify(cmp_item.axisId)
            if kid in kp_by_id and kid not in revised_kp_ids and cmp_item.afterQuote.strip():
                target_kp = kp_by_id[kid]
                verdict_low = (cmp_item.verdict or "").lower()
                new_status = "Modificado" if ("camb" in verdict_low or "contrad" in verdict_low) else "Matizado"
                hist = list(target_kp.get("history") or [])
                hist.insert(
                    0,
                    {
                        "previousPosition": str(target_kp.get("position") or "")[:300],
                        "changedAt": _normalize_yyyymmdd(cmp_item.afterDate) or today_iso,
                        "reason": (cmp_item.note or cmp_item.topic).strip()[:260],
                        "sourceName": cmp_item.afterSourceName.strip()[:120],
                        "sourceUrl": cmp_item.afterSourceUrl.strip() if is_safe_http_url(cmp_item.afterSourceUrl) else "",
                    },
                )
                target_kp["history"] = hist[:8]
                target_kp["status"] = new_status
                target_kp["lastReviewedAt"] = _normalize_yyyymmdd(cmp_item.afterDate) or today_iso
                revised_kp_ids.add(kid)

    analysis["keyPoints"] = existing_kp

    # Construir / actualizar línea de tiempo cronológica (más reciente primero)
    existing_tl = [dict(t) for t in (analysis.get("timeline") or []) if isinstance(t, dict)]
    existing_tl_keys = {
        f"{t.get('date', '')}|{str(t.get('title') or t.get('quote') or '').strip().lower()[:80]}"
        for t in existing_tl
    }
    for f in delta.newAxesFindings:
        ev_date = _normalize_yyyymmdd(f.date) or today_iso
        ax_id = _slugify(f.axisId) or "institucionalidad"
        title = (f.context or f.summary or f.quote or "").strip()[:120]
        if not title:
            continue
        dedup_k = f"{ev_date}|{title.lower()[:80]}"
        if dedup_k in existing_tl_keys:
            continue
        impact = "Modifica punto clave" if ax_id in revised_kp_ids else "Confirma arquetipo"
        existing_tl.append(
            {
                "id": f"tl-{hashlib.sha1(dedup_k.encode('utf-8')).hexdigest()[:10]}",
                "date": ev_date,
                "axisId": ax_id,
                "title": title,
                "summary": (f.summary or f.context or "").strip()[:360],
                "quote": f.quote.strip()[:420],
                "sourceName": f.sourceName.strip()[:140],
                "sourceUrl": f.sourceUrl.strip() if is_safe_http_url(f.sourceUrl) else "",
                "impact": impact,
                "relatedKeyPointId": ax_id if ax_id in kp_by_id else "",
            }
        )
        existing_tl_keys.add(dedup_k)
        stats["new_timeline"] = stats.get("new_timeline", 0) + 1

    existing_tl.sort(key=lambda item: str(item.get("date") or ""), reverse=True)
    analysis["timeline"] = existing_tl[:40]

    # 5. Actualizar contador de fuentes y fecha
    nb = dict(analysis.get("notebook") or {})
    nb["sourcesCount"] = int(nb.get("sourcesCount") or 0) + max(0, added_sources_count)
    nb["analyzedAt"] = today_iso
    analysis["notebook"] = nb

    return analysis, stats


def cross_check_delta_with_gemini(
    config: PipelineConfig,
    db: Any,
    candidate_name: str,
    current_analysis: dict[str, Any],
    delta: DeltaExtractionModel,
) -> CrossCheckResultModel | None:
    """Cruza hallazgos nuevos contra la ficha vigente en 1 llamada liviana (~2.000 tokens)."""
    if not config.gemini_api_key or (not delta.newAxesFindings and not delta.newPromises):
        return None
    try:
        from google import genai
        from google.genai import types

        compact_current = {
            "keyPoints": [
                {"id": k.get("id"), "label": k.get("label"), "position": k.get("position", "")}
                for k in (current_analysis.get("keyPoints") or [])
            ],
            "axes": [
                {
                    "axisId": a.get("axisId") or a.get("id"),
                    "clarity": a.get("clarity"),
                    "summary": a.get("summary") or a.get("stance") or "",
                    "quote": a.get("quote", ""),
                    "date": a.get("date", ""),
                    "sourceName": a.get("sourceName", ""),
                    "sourceUrl": a.get("sourceUrl", ""),
                }
                for a in (current_analysis.get("axes") or [])
            ],
            "promises": [p.get("title", "") for p in (current_analysis.get("promises") or [])],
        }
        prompt = f"""Sos editor verificador de VotoClaro. Compará los HALLAZGOS NUEVOS de {candidate_name} contra su ARQUETIPO (puntos clave persistentes) y su FICHA VIGENTE.
REGLAS:
1. En `axesUpdates`: incluí SOLO ejes que estaban "Sin datos" y ahora tienen datos nuevos, O ejes donde el hallazgo nuevo actualiza/supera claramente la postura anterior. Si repite lo mismo que ya estaba, dejalo afuera.
2. En `newArchiveComparisons`: creá una comparación Antes vs Después ÚNICAMENTE si el hallazgo nuevo contradice o matiza de forma real y verificable una cita previa de la ficha vigente. Si no hay contraste real, devolvé lista vacía `[]`.
3. En `keyPointRevisions`: si alguna declaración nueva MODIFICA o MATIZA uno de los `keyPoints` persistentes del arquetipo del dirigente, incluí la revisión actualizada (`keyPointId`, `newPosition`, `status`="Matizado"|"Modificado", `reason`, `date`, `sourceName`, `sourceUrl`). Si el arquetipo no cambió, devolvé `[]`.
4. En `newPromises`: incluí solo promesas que NO estén ya repetidas en la ficha vigente.
5. Conservá intactos `context`, fechas y URLs reales (no inventes nada).

FICHA VIGENTE:
{json.dumps(compact_current, ensure_ascii=False)}

HALLAZGOS NUEVOS DE HOY:
{delta.model_dump_json()}
"""
        qm = QuotaManager(db, config)
        check = qm.can_consume_gemini(estimated_input_tokens=max(400, len(prompt) // 4))
        if not check.allowed:
            logger.info("Cupo Gemini justo (%s); aplicando merge determinístico sin cruce IA.", check.reason)
            return None

        client = genai.Client(api_key=config.gemini_api_key)
        resp = client.models.generate_content(
            model=config.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=CrossCheckResultModel,
                temperature=0.1,
            ),
        )
        usage = getattr(resp, "usage_metadata", None)
        used = getattr(usage, "total_token_count", None) or check.estimated_tokens
        qm.record_gemini_usage(int(used))

        parsed = getattr(resp, "parsed", None)
        if isinstance(parsed, CrossCheckResultModel):
            return parsed
        return CrossCheckResultModel.model_validate_json(str(getattr(resp, "text", "") or "").strip())
    except Exception as exc:
        logger.warning("Cruce Gemini falló (%s); usando merge determinístico seguro.", exc)
        return None


# ─────────────────────── Orquestador por candidato ───────────────────────


def run_daily_research_for_candidate(
    config: PipelineConfig,
    db: Any,
    politician: dict[str, Any],
    *,
    days: int = 3,
    max_sources: int = 4,
    dry_run: bool = False,
) -> dict[str, Any]:
    pol_id = politician["id"]
    pol_name = str(politician.get("name") or pol_id).strip()
    logger.info("=== Investigación incremental diaria: %s (%s) ===", pol_name, pol_id)

    # 1. Leer registro de fuentes ya ingeridas (dedup persistente)
    existing_hashes: set[str] = set()
    existing_titles: list[str] = []
    for snap in db.collection("politicians").document(pol_id).collection(INGESTED_SUBCOL).stream():
        existing_hashes.add(snap.id)
        t = str((snap.to_dict() or {}).get("title") or "").strip()
        if t:
            existing_titles.append(t)

    # 2. Descubrir fuentes nuevas gratis (YouTube con Capas 2+3 anti-duplicados + Google News RSS)
    dedup_index = TranscriptDedupIndex(DEDUP_INDEX_DIR / f"{pol_id}.json")
    discovered = [
        *discover_youtube_sources(pol_name, max_items=max_sources, dedup_index=dedup_index),
        *discover_google_news_sources(pol_name, days=days, max_items=max_sources + 2),
    ]
    if not dry_run:
        dedup_index.save()
    fresh = deduplicate_sources(discovered, existing_hashes, existing_titles, limit=max_sources)
    logger.info(
        "%s: %d descubiertas → %d nuevas tras deduplicación (ya conocidas=%d).",
        pol_name,
        len(discovered),
        len(fresh),
        len(existing_hashes),
    )

    if not fresh or dry_run:
        return {
            "politicianId": pol_id,
            "discovered": len(discovered),
            "fresh": len(fresh),
            "dryRun": dry_run,
            "freshUrls": [s.url for s in fresh],
        }

    # 3. Cargar SOLO las fuentes nuevas en NotebookLM y extraer SOLO el delta
    nb_id = _ensure_notebook(db, politician)
    new_source_ids = _add_sources_to_notebook(nb_id, fresh)
    if not new_source_ids:
        logger.info("%s: ninguna fuente nueva pudo cargarse en NotebookLM; se omite reanálisis.", pol_name)
        return {"politicianId": pol_id, "discovered": len(discovered), "fresh": len(fresh), "addedToNotebook": 0}
    delta = _extract_delta_from_notebook(nb_id, pol_name, new_source_ids)

    # 4. Cruzar delta contra ficha vigente (State-Delta Merge)
    current_analysis = politician.get("analysis") or {}
    cross_res = cross_check_delta_with_gemini(config, db, pol_name, current_analysis, delta)
    merged_analysis, stats = merge_delta_into_analysis(
        current_analysis,
        delta,
        cross_res,
        added_sources_count=len(new_source_ids) or len(fresh),
    )

    now_iso = datetime.now(timezone.utc).isoformat()
    db.collection("politicians").document(pol_id).set(
        {"analysis": merged_analysis, "updatedAt": now_iso, "lastResearchAt": now_iso},
        merge=True,
    )

    # 5. Marcar cada fuente nueva en `ingested_sources` para nunca reanalizarla
    for idx, src in enumerate(fresh):
        db.collection("politicians").document(pol_id).collection(INGESTED_SUBCOL).document(src.doc_hash).set(
            {
                "url": src.url,
                "canonicalKey": src.canonical_key,
                "title": src.title,
                "sourceName": src.source_name,
                "publishedDate": src.published_date,
                "kind": src.kind,
                "notebookSourceId": new_source_ids[idx] if idx < len(new_source_ids) else "",
                "ingestedAt": now_iso,
            }
        )

    logger.info("%s actualizado: %s", pol_name, stats)
    return {"politicianId": pol_id, "discovered": len(discovered), "fresh": len(fresh), **stats}


def _should_run_by_cadence(politician: dict[str, Any], *, force: bool = False) -> bool:
    """Respeta cadencia diaria (1 día) o semanal (7 días) por dirigente salvo `--force-cadence`."""
    if force:
        return True
    pol_id = str(politician.get("id") or "")
    cadence_days = CANDIDATE_CADENCE_DAYS.get(pol_id, 7)
    if cadence_days <= 1:
        return True
    last_raw = str(politician.get("lastResearchAt") or "").strip()
    if not last_raw:
        return True
    try:
        last_dt = datetime.fromisoformat(last_raw.replace("Z", "+00:00"))
        elapsed_days = (datetime.now(timezone.utc) - last_dt).total_seconds() / 86400.0
        if elapsed_days < cadence_days:
            logger.info(
                "Omitiendo %s por cadencia semanal (última corrida hace %.1f días < %d).",
                pol_id,
                elapsed_days,
                cadence_days,
            )
            return False
    except Exception:
        return True
    return True


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    parser = argparse.ArgumentParser(description="Investigación diaria incremental de candidatos VotoClaro.")
    parser.add_argument("--candidate", default="", help="ID puntual de candidato (vacío = Top 9).")
    parser.add_argument("--all-candidates", action="store_true", help="Investiga todos los candidatos.")
    parser.add_argument("--days", type=int, default=3, help="Ventana de días para Google News RSS (default: 3).")
    parser.add_argument("--max-sources", type=int, default=4, help="Máximo de fuentes nuevas por candidato (default: 4).")
    parser.add_argument("--dry-run", action="store_true", help="Solo descubre y deduplica sin modificar NotebookLM/Firestore.")
    parser.add_argument("--force-cadence", action="store_true", help="Ignora cadencia semanal y corre sobre todos.")
    args = parser.parse_args(argv)

    config = PipelineConfig.from_env()
    db = init_firestore(config.firebase_service_account)
    politicians = list_politicians(db, collection_name=config.politicians_collection)
    if args.candidate:
        politicians = [p for p in politicians if p["id"] == args.candidate.strip()]
    elif not args.all_candidates:
        focused = [p for p in politicians if p["id"] in FOCUS_CANDIDATES]
        if focused:
            politicians = focused

    results = []
    for pol in politicians:
        if not args.candidate and not _should_run_by_cadence(pol, force=args.force_cadence):
            continue
        try:
            pol_days = max(args.days, CANDIDATE_CADENCE_DAYS.get(pol["id"], 3))
            res = run_daily_research_for_candidate(
                config,
                db,
                pol,
                days=pol_days,
                max_sources=args.max_sources,
                dry_run=args.dry_run,
            )
            results.append(res)
        except Exception as exc:
            logger.exception("Error en investigación diaria para %s: %s", pol.get("id"), exc)

    print(json.dumps(results, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
