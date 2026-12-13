"""Puente local entre NotebookLM real (`nlm` CLI / MCP) y Firestore de VotoClaro (0 tokens de Gemini API).

Permite 3 flujos desde tu PC (requiere haber ejecutado `nlm login` una sola vez):
  1. Crear cuaderno + cargar fuentes de YouTube/web/PDF + analizar + subir a Firestore:
       python -m automation.notebooklm_bridge --name "Nombre Apellido" --youtube-urls "https://youtu.be/..." --share-public
  2. Consultar un cuaderno ya existente en NotebookLM y subir a Firestore:
       python -m automation.notebooklm_bridge --name "Nombre Apellido" --notebook-id <ID>
  3. Importar un archivo JSON generado por NotebookLM / MCP directo a Firestore:
       python -m automation.notebooklm_bridge --import-file ./analisis.json
"""

from __future__ import annotations

import argparse
import json
import logging
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from automation.candidate_ingest import (
    SCHEMA_VERSION,
    STANDARD_AXES,
    STANDARD_AXIS_BY_ID,
    VALID_ANGLES,
    VALID_CLARITY,
    VALID_PROMISE_STATUS,
    VALID_SPECIFICITY,
    VALID_VERDICTS,
    CandidateAnalysisModel,
    _normalize_yyyymmdd,
    _pick_enum,
    _slugify,
    _split_csv_or_lines,
    is_safe_http_url,
    save_analysis_to_firestore,
)
from automation.config import PipelineConfig
from automation.firestore_client import _safe_doc_id, init_firestore

logger = logging.getLogger("votoclaro.nlm_bridge")


def build_notebooklm_master_prompt(
    name: str,
    party: str = "",
    role: str = "",
    district: str = "",
    notebook_url: str = "",
) -> str:
    """Construye el Prompt Maestro de la Matriz VotoClaro para `nlm notebook query`."""
    axes_block = "\n".join(f'- "{a["id"]}" ({a["label"]}: {a["description"]})' for a in STANDARD_AXES)
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return f"""Actuá como un analista editorial estrictamente neutral de VotoClaro. Analizá ÚNICAMENTE las fuentes cargadas en este cuaderno sobre {name} ({role or 'Figura política'}{f', {party}' if party else ''}{f', {district}' if district else ''}).

REGLAS ESTRICTAS:
1. Basate EXCLUSIVAMENTE en las fuentes cargadas. No inventes fechas, cargos, citas ni URLs. Si un eje no aparece en las fuentes, indicá clarity: "Sin datos" y dejá summary/quote vacíos ("").
2. Tono neutral, descriptivo y verificable (sin adjetivos partidarios).
3. BLINDAJE ANTI-FUERA-DE-CONTEXTO: Para cada cita en `axes`, `promises` y `suggestedClips`, completá `context` explicando brevemente ante qué pregunta/coyuntura lo dijo, si fue propuesta literal vs hipótesis/ironía, y qué condiciones o matices aclaró en la misma fuente.
4. Incluí los 6 ejes temáticos obligatorios:
{axes_block}
5. Devolvé ÚNICAMENTE un bloque JSON válido con este esquema exacto:

```json
{{
  "schemaVersion": "{SCHEMA_VERSION}",
  "politician": {{"name": "{name}", "party": "{party}", "role": "{role}", "district": "{district}", "bio": ""}},
  "notebook": {{"notebookUrl": "{notebook_url}", "sourcesCount": 0, "sourcesSummary": "", "analyzedAt": "{today}"}},
  "executiveSummary": "",
  "trajectory": [],
  "axes": [{{"axisId": "economia", "clarity": "Clara | Ambigua | En evolución | Sin datos", "summary": "", "quote": "", "context": "", "date": "YYYY-MM-DD", "sourceName": "", "sourceUrl": "", "startTime": ""}}],
  "archiveComparisons": [{{"axisId": "economia", "topic": "", "verdict": "Consistente | Matizó postura | Cambio de postura", "note": "", "before": {{"quote": "", "date": "YYYY-MM-DD", "sourceName": "", "sourceUrl": "", "startTime": "", "endTime": ""}}, "after": {{"quote": "", "date": "YYYY-MM-DD", "sourceName": "", "sourceUrl": "", "startTime": "", "endTime": ""}}}}],
  "promises": [{{"axisId": "educacion", "title": "", "quote": "", "context": "", "specificity": "Medible | Intención", "status": "Vigente | En curso | Cumplida | Incumplida | Contradicha", "date": "YYYY-MM-DD", "sourceName": "", "sourceUrl": "", "startTime": ""}}],
  "discourseProfile": {{"proposalsPct": 0, "critiquePct": 0, "diagnosisPct": 0, "topTopics": [], "toneSummary": "", "evidenceStyle": ""}},
  "attributeIds": [],
  "suggestedClips": [{{"quote": "", "context": "", "hook": "", "angle": "Definición clave | Archivo vs Presente | Promesa | Dato verificable", "axisId": "economia", "attributeIds": [], "date": "YYYY-MM-DD", "sourceName": "", "sourceUrl": "", "startTime": "", "endTime": ""}}]
}}
```"""


def extract_json_object(raw_text: str) -> dict[str, Any]:
    """Extrae un objeto JSON desde texto libre o bloque markdown ```json ... ```."""
    text = str(raw_text or "").strip()
    # 1. Intentar parseo directo primero (evita que regex capture ```json escapado dentro de un wrapper JSON)
    try:
        direct = json.loads(text)
        if isinstance(direct, dict):
            return direct
    except json.JSONDecodeError:
        pass

    fenced = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fenced:
        text = fenced.group(1).strip()
    else:
        first = text.find("{")
        last = text.rfind("}")
        if first != -1 and last > first:
            text = text[first : last + 1]
    parsed = json.loads(text)
    if not isinstance(parsed, dict):
        raise ValueError("La respuesta de NotebookLM no es un objeto JSON.")
    return parsed


def normalize_notebooklm_json(
    raw_obj: dict[str, Any],
    *,
    fallback_name: str = "",
    party: str = "",
    role: str = "",
    district: str = "",
    notebook_id: str = "",
    notebook_url: str = "",
    sources_count_hint: int = 0,
) -> dict[str, Any]:
    """Valida y normaliza un JSON de NotebookLM al esquema exacto `politicians/{id}`."""
    # Si el archivo ya fue normalizado antes (`{"politician": ..., "analysis": {...}}`), aplanarlo antes de validar
    if isinstance(raw_obj, dict) and isinstance(raw_obj.get("analysis"), dict) and "axes" not in raw_obj:
        raw_obj = {**raw_obj, **raw_obj["analysis"]}

    # Normaliza `trajectory` si NotebookLM devolvió objetos `{period, role/description}` en vez de strings
    if isinstance(raw_obj, dict) and isinstance(raw_obj.get("trajectory"), list):
        flat_traj: list[str] = []
        for item in raw_obj["trajectory"]:
            if isinstance(item, dict):
                parts = [str(v).strip() for v in item.values() if str(v or "").strip()]
                if parts:
                    flat_traj.append(" — ".join(parts))
            elif str(item or "").strip():
                flat_traj.append(str(item).strip())
        raw_obj = {**raw_obj, "trajectory": flat_traj}

    model = CandidateAnalysisModel.model_validate(raw_obj)
    nb_in = raw_obj.get("notebook") if isinstance(raw_obj.get("notebook"), dict) else {}
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    pol_in = model.politician
    final_name = (pol_in.name or fallback_name).strip()
    if len(final_name) < 2:
        raise ValueError("Falta `politician.name` en el JSON de NotebookLM.")

    incoming_axes = {_slugify(a.axisId): a for a in model.axes if a.axisId}
    axes_out: list[dict[str, Any]] = []
    for std in STANDARD_AXES:
        src = incoming_axes.get(std["id"])
        if not src or (not src.summary.strip() and not src.quote.strip()):
            axes_out.append(
                {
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
            )
            continue
        axes_out.append(
            {
                "axisId": std["id"],
                "label": std["label"],
                "clarity": _pick_enum(src.clarity, VALID_CLARITY, "Clara"),
                "summary": src.summary.strip()[:420],
                "quote": src.quote.strip()[:600],
                "context": src.context.strip()[:360],
                "date": _normalize_yyyymmdd(src.date),
                "sourceName": src.sourceName.strip()[:140],
                "sourceUrl": src.sourceUrl.strip() if is_safe_http_url(src.sourceUrl) else "",
                "statementId": None,
            }
        )

    comparisons_out: list[dict[str, Any]] = []
    for idx, c in enumerate(model.archiveComparisons[:15], start=1):
        if not (c.before.quote.strip() or c.after.quote.strip()):
            continue
        comparisons_out.append(
            {
                "id": f"cmp-{idx}",
                "axisId": _slugify(c.axisId) if _slugify(c.axisId) in STANDARD_AXIS_BY_ID else "institucionalidad",
                "topic": c.topic.strip()[:120],
                "verdict": _pick_enum(c.verdict, VALID_VERDICTS, "Cambio de postura"),
                "note": c.note.strip()[:360],
                "before": {
                    "quote": c.before.quote.strip()[:600],
                    "date": _normalize_yyyymmdd(c.before.date),
                    "sourceName": c.before.sourceName.strip()[:140],
                    "sourceUrl": c.before.sourceUrl.strip() if is_safe_http_url(c.before.sourceUrl) else "",
                    "videoUrl": "",
                    "startTime": c.before.startTime.strip()[:16],
                    "endTime": c.before.endTime.strip()[:16],
                    "statementId": None,
                },
                "after": {
                    "quote": c.after.quote.strip()[:600],
                    "date": _normalize_yyyymmdd(c.after.date),
                    "sourceName": c.after.sourceName.strip()[:140],
                    "sourceUrl": c.after.sourceUrl.strip() if is_safe_http_url(c.after.sourceUrl) else "",
                    "videoUrl": "",
                    "startTime": c.after.startTime.strip()[:16],
                    "endTime": c.after.endTime.strip()[:16],
                    "statementId": None,
                },
            }
        )

    promises_out: list[dict[str, Any]] = []
    for idx, p in enumerate(model.promises[:20], start=1):
        if not (p.quote.strip() or p.title.strip()):
            continue
        promises_out.append(
            {
                "id": f"prom-{idx}",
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

    dp = model.discourseProfile
    p_pct = max(0, min(100, int(dp.proposalsPct or 0)))
    c_pct = max(0, min(100, int(dp.critiquePct or 0)))
    d_pct = max(0, min(100, int(dp.diagnosisPct or 0)))
    s_pct = p_pct + c_pct + d_pct
    if s_pct > 0 and s_pct != 100:
        p_pct = round((p_pct / s_pct) * 100)
        c_pct = round((c_pct / s_pct) * 100)
        d_pct = max(0, 100 - p_pct - c_pct)

    clips_out: list[dict[str, Any]] = []
    for idx, clip in enumerate(model.suggestedClips[:15], start=1):
        if not clip.quote.strip():
            continue
        clips_out.append(
            {
                "id": f"clip-{idx}",
                "quote": clip.quote.strip()[:1000],
                "context": clip.context.strip()[:360],
                "hook": clip.hook.strip()[:95],
                "angle": _pick_enum(clip.angle, VALID_ANGLES, "Definición clave"),
                "axisId": _slugify(clip.axisId) if _slugify(clip.axisId) in STANDARD_AXIS_BY_ID else "economia",
                "attributeIds": list(dict.fromkeys(_slugify(a) for a in (clip.attributeIds or []) if _slugify(a))),
                "date": _normalize_yyyymmdd(clip.date),
                "sourceName": clip.sourceName.strip()[:140],
                "sourceUrl": clip.sourceUrl.strip() if is_safe_http_url(clip.sourceUrl) else "",
                "videoUrl": "",
                "startTime": clip.startTime.strip()[:16],
                "endTime": clip.endTime.strip()[:16],
            }
        )

    attr_ids = list(
        dict.fromkeys(
            [
                *(_slugify(a) for a in (model.attributeIds or []) if _slugify(a)),
                *(aid for c in clips_out for aid in c["attributeIds"]),
            ]
        )
    )

    final_nb_id = (notebook_id or str(nb_in.get("notebookId") or "")).strip()
    raw_nb_url = (notebook_url or str(nb_in.get("notebookUrl") or "")).strip()
    if not raw_nb_url and final_nb_id:
        raw_nb_url = f"https://notebooklm.google.com/notebook/{final_nb_id}"
    final_nb_url = raw_nb_url if is_safe_http_url(raw_nb_url) else ""
    final_sources_count = int(nb_in.get("sourcesCount") or sources_count_hint or 0)

    return {
        "schemaVersion": SCHEMA_VERSION,
        "politician": {
            "name": final_name,
            "party": (pol_in.party or party).strip()[:100],
            "role": (pol_in.role or role).strip()[:100],
            "district": (pol_in.district or district).strip()[:100],
            "bio": pol_in.bio.strip()[:500],
            "attributeIds": attr_ids,
        },
        "analysis": {
            "schemaVersion": SCHEMA_VERSION,
            "notebook": {
                "notebookId": final_nb_id,
                "notebookUrl": final_nb_url,
                "sourcesCount": max(0, final_sources_count),
                "sourcesSummary": str(nb_in.get("sourcesSummary") or "").strip()[:240],
                "analyzedAt": _normalize_yyyymmdd(str(nb_in.get("analyzedAt") or "")) or today,
            },
            "executiveSummary": model.executiveSummary.strip()[:600],
            "trajectory": [t.strip()[:160] for t in (model.trajectory or []) if str(t).strip()][:10],
            "axes": axes_out,
            "archiveComparisons": comparisons_out,
            "promises": promises_out,
            "discourseProfile": {
                "proposalsPct": p_pct,
                "critiquePct": c_pct,
                "diagnosisPct": d_pct,
                "topTopics": [t.strip()[:50] for t in (dp.topTopics or []) if str(t).strip()][:8],
                "toneSummary": dp.toneSummary.strip()[:400],
                "evidenceStyle": dp.evidenceStyle.strip()[:300],
            },
            "suggestedClips": clips_out,
        },
    }


def _run_nlm(args: list[str], timeout: int = 240) -> str:
    """Ejecuta `nlm` de forma segura (lista de argumentos, sin shell=True)."""
    cmd = ["nlm", *args]
    logger.info("Ejecutando: %s", " ".join(cmd[:4]))
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
    if proc.returncode != 0:
        err = (proc.stderr or proc.stdout or "").strip()
        if "login" in err.lower() or "auth" in err.lower():
            raise RuntimeError("Tu sesión de NotebookLM no está activa. Ejecutá `nlm login` primero y reintentá.")
        raise RuntimeError(f"nlm falló (exit {proc.returncode}): {err[:400]}")
    return proc.stdout


def run_nlm_workflow(
    *,
    name: str,
    party: str = "",
    role: str = "",
    district: str = "",
    notebook_id: str = "",
    youtube_urls: list[str] | None = None,
    web_urls: list[str] | None = None,
    files: list[str] | None = None,
    share_public: bool = False,
    profile: str = "",
) -> tuple[dict[str, Any], str, str, int]:
    """Crea/actualiza el cuaderno en NotebookLM, agrega fuentes, consulta Prompt Maestro y retorna JSON."""
    prof_args = ["--profile", profile] if profile else []
    nb_id = notebook_id.strip()

    if not nb_id:
        out = _run_nlm(["notebook", "create", f"VotoClaro — {name}", "--json", *prof_args], timeout=60)
        created = extract_json_object(out)
        nb_id = str(created.get("id") or created.get("notebook_id") or "").strip()
        if not nb_id:
            raise RuntimeError(f"No se pudo obtener el notebook_id de `nlm notebook create`: {out[:200]}")
        logger.info("Cuaderno creado en NotebookLM: %s", nb_id)

    yt_list = [u for u in (youtube_urls or []) if is_safe_http_url(u)]
    web_list = [u for u in (web_urls or []) if is_safe_http_url(u)]
    file_list = [f for f in (files or []) if Path(f).is_file()]
    added_count = len(yt_list) + len(web_list) + len(file_list)

    if added_count > 0:
        add_args = ["source", "add", nb_id, "--wait", "--json", *prof_args]
        for u in yt_list:
            add_args.extend(["--youtube", u])
        for u in web_list:
            add_args.extend(["--url", u])
        for f in file_list:
            add_args.extend(["--file", f])
        _run_nlm(add_args, timeout=600)
        logger.info("Se cargaron %d fuentes en el cuaderno %s.", added_count, nb_id)

    nb_url = ""
    if share_public:
        _run_nlm(["share", "public", nb_id, *prof_args], timeout=60)
        nb_url = f"https://notebooklm.google.com/notebook/{nb_id}"
        logger.info("Cuaderno compartido en modo público de lectura: %s", nb_url)

    prompt = build_notebooklm_master_prompt(
        name=name,
        party=party,
        role=role,
        district=district,
        notebook_url=nb_url,
    )
    query_out = _run_nlm(
        ["notebook", "query", nb_id, prompt, "--new-conversation", "--timeout", "180", "--json", *prof_args],
        timeout=210,
    )
    wrapper = extract_json_object(query_out)
    inner = wrapper.get("value") if isinstance(wrapper.get("value"), dict) else wrapper
    answer_text = str(inner.get("answer") or inner.get("response") or inner.get("text") or query_out)
    raw_analysis = extract_json_object(answer_text)
    return raw_analysis, nb_id, nb_url, added_count


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Puente local NotebookLM (nlm) → Firestore de VotoClaro.")
    parser.add_argument("--name", default="", help="Nombre del candidato (requerido si no usás --import-file)")
    parser.add_argument("--party", default="", help="Partido o alianza")
    parser.add_argument("--role", default="", help="Cargo o candidatura")
    parser.add_argument("--district", default="Argentina", help="Distrito")
    parser.add_argument("--aliases", default="", help="Aliases separados por coma para el radar RSS")
    parser.add_argument("--notebook-id", default="", help="ID de un cuaderno existente en NotebookLM")
    parser.add_argument("--youtube-urls", default="", help="URLs de YouTube (separadas por coma o espacio)")
    parser.add_argument("--web-urls", default="", help="URLs web de artículos/plataformas (separadas por coma o espacio)")
    parser.add_argument("--files", default="", help="Rutas a archivos PDF/TXT locales (separadas por coma)")
    parser.add_argument("--share-public", action="store_true", help="Habilita enlace público de sólo lectura del cuaderno")
    parser.add_argument("--nlm-profile", default="", help="Perfil guardado en `nlm` (opcional)")
    parser.add_argument("--import-file", default="", help="Importa directamente un JSON ya exportado de NotebookLM")
    parser.add_argument("--politician-id", default="", help="ID existente en Firestore si querés forzar actualización")
    parser.add_argument("--dry-run", action="store_true", help="Valida y guarda JSON local sin escribir en Firestore")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    args = parse_args(argv)
    config = PipelineConfig.from_env()

    if args.import_file:
        raw_text = Path(args.import_file).read_text(encoding="utf-8")
        raw_obj = extract_json_object(raw_text)
        nb_id = args.notebook_id
        nb_url = ""
        added = 0
    else:
        if not args.name or len(args.name.strip()) < 2:
            logger.error("Indicá --name 'Nombre del Candidato' o --import-file ruta.json")
            return 1
        raw_obj, nb_id, nb_url, added = run_nlm_workflow(
            name=args.name.strip(),
            party=args.party,
            role=args.role,
            district=args.district,
            notebook_id=args.notebook_id,
            youtube_urls=_split_csv_or_lines(args.youtube_urls),
            web_urls=_split_csv_or_lines(args.web_urls),
            files=[f.strip() for f in args.files.split(",") if f.strip()],
            share_public=args.share_public,
            profile=args.nlm_profile,
        )

    normalized = normalize_notebooklm_json(
        raw_obj,
        fallback_name=args.name,
        party=args.party,
        role=args.role,
        district=args.district,
        notebook_id=nb_id,
        notebook_url=nb_url,
        sources_count_hint=added,
    )

    out_dir = config.output_dir / "notebooklm"
    out_dir.mkdir(parents=True, exist_ok=True)
    slug = _safe_doc_id(_slugify(normalized["politician"]["name"]))
    out_path = out_dir / f"{slug}.json"
    out_path.write_text(json.dumps(normalized, ensure_ascii=False, indent=2), encoding="utf-8")
    logger.info("JSON validado guardado en %s", out_path)

    if args.dry_run:
        logger.info("[DRY-RUN] Sin escritura en Firestore.")
        return 0

    db = init_firestore(config.firebase_service_account)
    pol_id = save_analysis_to_firestore(
        db,
        normalized,
        collection_name=config.politicians_collection,
        politician_id=args.politician_id,
        aliases=[a.strip() for a in args.aliases.split(",") if a.strip()],
    )
    logger.info("🎉 Perfil sincronizado desde NotebookLM → %s/perfiles/%s", config.public_site_url.rstrip("/"), pol_id)
    return 0


if __name__ == "__main__":
    sys.exit(main())
