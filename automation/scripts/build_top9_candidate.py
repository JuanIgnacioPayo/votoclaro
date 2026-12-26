"""Builder reutilizable para completar un candidato del Top 9 desde su cuaderno de NotebookLM.

Extrae de NotebookLM:
  - Resumen ejecutivo + 6 ejes estándar (economía, trabajo, salud, educación, seguridad, institucionalidad)
  - 5 contrastes Archivo vs. Presente + 6 promesas verificables
  - 4 cruces verificados con otros dirigentes (`crossAccusations`, provistos o extraídos del cuaderno)
Genera sus 7 audios radiales broadcast (`public/audio/{slug}/global.mp3` + 6 ejes) y actualiza
`public/seed/top9-candidates.json`.
"""

from __future__ import annotations

import argparse
import json
import logging
import re
import time
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

load_dotenv(".env")

from automation.audio_summaries import generate_candidate_audio_summaries
from automation.notebooklm_bridge import _run_nlm

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("votoclaro.build_top9")

SEED_PATH = Path("public/seed/top9-candidates.json")

STANDARD_AXES = [
    ("economia", "Economía"),
    ("trabajo", "Trabajo"),
    ("salud", "Salud"),
    ("educacion", "Educación"),
    ("seguridad", "Seguridad"),
    ("institucionalidad", "Institucionalidad"),
]


def _extract_json_clean(raw: str) -> Any:
    """Extrae JSON de una respuesta de NotebookLM tolerando escapes inválidos y cercos markdown."""
    txt = str(raw or "").strip()
    # Si viene envuelto en respuesta JSON de nlm CLI (`{"value": {"answer": "..."}}`)
    try:
        outer = json.loads(txt)
        if isinstance(outer, dict):
            if "value" in outer and isinstance(outer["value"], dict) and "answer" in outer["value"]:
                txt = str(outer["value"]["answer"])
            elif "answer" in outer:
                txt = str(outer["answer"])
    except Exception:
        pass

    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", txt)
    if m:
        txt = m.group(1).strip()

    # Recorta desde el primer objeto `{` o array de objetos `[{` (evita confundir citas `[1]` con arrays JSON)
    m_arr = re.search(r"\[\s*\{", txt)
    first_arr = m_arr.start() if m_arr else -1
    first_obj = txt.find("{")
    starts = [i for i in (first_obj, first_arr) if i >= 0]
    if starts:
        s0 = min(starts)
        end_char = "}" if txt[s0] == "{" else "]"
        e0 = txt.rfind(end_char)
        if e0 > s0:
            txt = txt[s0 : e0 + 1]

    # Limpia escapes inválidos tipo \$ o \%
    txt = re.sub(r'\\([^"\\/bfnrtu])', r"\1", txt)
    return json.loads(txt)


def _strip_inline_cites(val: Any) -> Any:
    """Elimina citas numéricas [1], [2, 3], [cite: 1] de strings/dicts/listas extraídos de NotebookLM."""
    if isinstance(val, str):
        s = re.sub(r"\s*\[(?:cite:\s*)?[\d,\s–\-]+\]", "", val, flags=re.IGNORECASE)
        return re.sub(r"\s+([.,;:!?])", r"\1", s).strip()
    if isinstance(val, list):
        return [_strip_inline_cites(x) for x in val]
    if isinstance(val, dict):
        return {k: _strip_inline_cites(v) for k, v in val.items()}
    return val


def _query_nlm_json(notebook_id: str, prompt: str, retries: int = 3) -> Any:
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            raw = _run_nlm(["notebook", "query", notebook_id, prompt, "--json"], timeout=180)
            if not str(raw or "").strip():
                raise ValueError("Respuesta vacía de nlm CLI")
            return _strip_inline_cites(_extract_json_clean(raw))
        except Exception as exc:
            last_err = exc
            logger.warning("Query NLM intento %d falló (%s); reintentando en %ds...", attempt + 1, exc, 6 * (attempt + 1))
            if attempt < retries:
                time.sleep(6 * (attempt + 1))
    raise RuntimeError(f"No se pudo parsear JSON desde NotebookLM ({notebook_id}): {last_err}")


def _build_global_chapters(
    name: str,
    summary: str,
    axes: list[dict[str, Any]],
    crosses: list[dict[str, Any]],
    cross_perspective: dict[str, Any] | None = None,
) -> list[str]:
    chapters: list[str] = [
        f"Expediente VotoClaro: {name}. {summary.strip()}",
    ]
    for ax in axes[:3]:
        stance = str(ax.get("stance") or ax.get("summary") or "").strip()
        if stance:
            chapters.append(f"En {ax.get('label', ax.get('id', 'este eje'))}: {stance}")
    for ax in axes[3:6]:
        stance = str(ax.get("stance") or ax.get("summary") or "").strip()
        if stance:
            chapters.append(f"En {ax.get('label', ax.get('id', 'este eje'))}: {stance}")
    if crosses:
        crit_parts: list[str] = []
        for c in crosses[:3]:
            rival = c.get("fromName", "la oposición")
            topic = c.get("topic", "gestión")
            acc = str(c.get("accusation") or "").strip()
            fc = str(c.get("factCheck") or "").strip()
            if acc and fc:
                crit_parts.append(
                    f"Sobre {topic}, {rival} cuestiona lo siguiente: {acc} "
                    f"Sin embargo, al contrastarlo con datos duros: {fc}"
                )
        if crit_parts:
            chapters.append(f"Ahora, las críticas opositoras más fuertes contra {name} contrastadas con datos duros. " + crit_parts[0])
            for extra in crit_parts[1:]:
                chapters.append(extra)
    cp = cross_perspective or {}
    opp_pos = str(cp.get("oppositionPositive") or "").strip()
    own_neg = str(cp.get("alliesNegative") or "").strip()
    if opp_pos or own_neg:
        closing = f"Para cerrar, dos miradas cruzadas sobre {name}."
        if opp_pos:
            closing += f" Lo positivo que le reconocen sectores de su oposición: {opp_pos}"
        if own_neg:
            closing += f" Y las críticas o puntos negativos que le señalan dentro de su propio espacio: {own_neg}"
        chapters.append(closing)
    return chapters


def main() -> None:
    parser = argparse.ArgumentParser(description="Construye perfil completo + audios de un candidato Top 9.")
    parser.add_argument("--slug", required=True)
    parser.add_argument("--notebook-id", required=True)
    parser.add_argument("--notebook-title", required=True)
    parser.add_argument("--source-count", type=int, default=40)
    parser.add_argument("--cross-json", default="")
    parser.add_argument("--force-audio", action="store_true")
    parser.add_argument("--skip-audio", action="store_true", help="Actualiza solo el análisis escrito ($0 en NotebookLM) sin regenerar audios TTS.")
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pol = next((p for p in seed.get("politicians", []) if p.get("id") == args.slug), None)
    if not pol:
        raise SystemExit(f"No existe el candidato '{args.slug}' en {SEED_PATH}")

    name = pol["name"]
    logger.info("Extrayendo análisis de %s desde cuaderno %s...", name, args.notebook_id)

    # 1. Resumen ejecutivo + 6 ejes estándar (con desarrollo extenso `deepAnalysis` extensible)
    prompt_axes = f"""Actuá como analista político independiente y extremadamente riguroso de VotoClaro.
Con base EXCLUSIVA en las fuentes de este cuaderno sobre {name} (cubriendo TODA su trayectoria relevante, incluyendo cargos ejecutivos o presidencias previas si los tuvo), devolvé SOLO un objeto JSON válido (sin markdown, sin texto extra y SIN corchetes numéricos de cita como [1] o [2, 3]) con esta estructura exacta:
{{
  "executiveSummary": "Resumen crítico, incisivo y verificable de 4 a 5 oraciones: trayectoria completa (incluyendo presidencias o gestiones clave), los resultados verificables que reivindica, y las críticas más duras de sus opositores contrastadas con datos oficiales.",
  "crossPerspective": {{
    "oppositionPositive": "Síntesis breve y concreta (2-3 oraciones) de lo positivo que suelen reconocerle dirigentes o analistas de su oposición según las fuentes.",
    "alliesNegative": "Síntesis breve y concreta (2-3 oraciones) de las críticas internas, tensiones o puntos negativos que le señalan dentro de su propio espacio político o aliados según las fuentes."
  }},
  "axes": [
    {{
      "id": "economia",
      "label": "Economía",
      "clarity": "Definida" | "Parcial" | "Ambigua",
      "specificity": "Alta" | "Media" | "Baja",
      "stance": "Resumen corto de 2 a 3 oraciones claras y directas con cifras verificables.",
      "deepAnalysis": "Desarrollo extenso en 2 a 3 párrafos detallados (120-200 palabras) para el lector que quiere profundizar: contexto completo, metodología de los indicadores, qué muestra el oficialismo vs. qué muestran las auditorías y cifras oficiales, y qué impacto real tuvo.",
      "evidence": ["Dato duro verificable 1", "Dato duro verificable 2", "Dato duro verificable 3", "Dato duro verificable 4"]
    }}
  ]
}}
Incluí exactamente estos 6 ejes en orden: economia, trabajo, salud, educacion, seguridad, institucionalidad.
NO suavices críticas ni omitas hechos incómodos; atribuí siempre cada crítica al sector opositor que la formula y contrarrestala con cifras oficiales (INDEC, BCRA, OPC, SIPA, FMI, fallos judiciales, presupuestos ejecutados, Chequeado)."""

    part1 = _query_nlm_json(args.notebook_id, prompt_axes)
    axes_raw = part1.get("axes") or []
    axes_by_id = {str(a.get("id", "")).strip().lower(): a for a in axes_raw if isinstance(a, dict)}
    axes_clean: list[dict[str, Any]] = []
    for ax_id, ax_label in STANDARD_AXES:
        a = axes_by_id.get(ax_id) or {}
        axes_clean.append(
            {
                "id": ax_id,
                "label": ax_label,
                "clarity": a.get("clarity") if a.get("clarity") in ("Definida", "Parcial", "Ambigua", "Sin datos") else "Definida",
                "specificity": a.get("specificity") if a.get("specificity") in ("Alta", "Media", "Baja") else "Alta",
                "stance": str(a.get("stance") or "").strip(),
                "deepAnalysis": str(a.get("deepAnalysis") or "").strip(),
                "evidence": [str(x).strip() for x in (a.get("evidence") or []) if str(x).strip()][:5],
            }
        )

    # 2. 5 Archivo vs. Presente + 6 Promesas verificables
    prompt_archive = f"""Con base EXCLUSIVA en las fuentes de este cuaderno sobre {name}, devolvé SOLO un objeto JSON válido (sin markdown ni texto extra) con:
{{
  "archiveComparisons": [
    {{
      "topic": "Tema concreto",
      "pastDate": "YYYY o Mes YYYY",
      "pastQuote": "Qué dijo o hizo antes según las fuentes.",
      "presentDate": "YYYY o Mes YYYY",
      "presentQuote": "Qué dice o hace hoy según las fuentes.",
      "verdict": "Consistente" | "Matizó" | "Contradicción",
      "source": "Nombre de fuentes verificables"
    }}
  ],
  "promises": [
    {{
      "title": "Promesa o compromiso concreto",
      "status": "Cumplida" | "En curso" | "Parcial" | "Incumplida" | "Sin datos",
      "detail": "Balance verificable con datos concretos de las fuentes.",
      "source": "Fuente oficial o periodística"
    }}
  ]
}}
Generá exactamente 5 elementos en archiveComparisons y 6 elementos en promises. Sé neutral, preciso y verificable."""

    part2 = _query_nlm_json(args.notebook_id, prompt_archive)
    archive_clean = (part2.get("archiveComparisons") or [])[:5]
    promises_clean = (part2.get("promises") or [])[:6]

    # 3. Cruces con otros dirigentes (`crossAccusations`)
    if args.cross_json and Path(args.cross_json).is_file():
        crosses_clean = json.loads(Path(args.cross_json).read_text(encoding="utf-8"))
    else:
        prompt_cross = f"""Con base EXCLUSIVA en las fuentes de este cuaderno sobre {name}, devolvé SOLO un objeto JSON válido (sin markdown y SIN corchetes numéricos como [1]) con clave "crossAccusations" conteniendo 5 críticas opositoras fuertes contra {name} formuladas por otros dirigentes del Top 9, contrastadas con datos duros:
{{
  "crossAccusations": [
    {{
      "topic": "Tema central de la crítica opositora",
      "fromId": "slug-del-opositor (ej: cristina-fernandez-de-kirchner, mauricio-macri, axel-kicillof, guillermo-moreno, patricia-bullrich, victoria-villarruel, juan-grabois, myriam-bregman)",
      "fromName": "Nombre completo del dirigente que formula la crítica",
      "accusation": "Explicación clara y directa de la crítica o acusación opositora contra {name}, atribuida con precisión.",
      "accusationSource": "Fuente verificable",
      "response": "Respuesta, defensa o argumento de {name} o su espacio frente a esa crítica.",
      "responseSource": "Fuente verificable",
      "factCheck": "Contraste con información y datos duros indicando qué se confirma, qué es parcial y qué se desmiente.",
      "factSource": "Organismo oficial o verificador independiente"
    }}
  ]
}}"""
        try:
            crosses_raw = _query_nlm_json(args.notebook_id, prompt_cross, retries=2)
            crosses_clean = crosses_raw if isinstance(crosses_raw, list) else (crosses_raw.get("crossAccusations") or [])
            crosses_clean = crosses_clean[:5]
        except Exception as exc:
            logger.warning("[%s] No se pudieron renovar cruces (%s); conservando los existentes.", args.slug, exc)
            crosses_clean = list((pol.get("analysis") or {}).get("crossAccusations") or [])

    # 3b. Falacias y afirmaciones engañosas desmontadas con datos duros (SIN límite artificial, acumulables)
    prompt_fallacies = f"""Actuá como verificador de datos riguroso de VotoClaro.
Con base EXCLUSIVA en las fuentes de este cuaderno sobre {name}, identificá TODAS las afirmaciones engañosas, medias verdades, falacias discursivas, recortes estadísticos o contradicciones relevantes y verificables en el discurso o gestión de {name} (apuntá a extraer entre 8 y 12 o más si las fuentes lo respaldan; no omitas ninguna relevante) y desmontá cada una con datos duros oficiales y explicación didáctica.
Devolvé SOLO un objeto JSON válido (sin markdown ni corchetes numéricos como [1]) con clave "fallacies":
{{
  "fallacies": [
    {{
      "title": "Título breve y directo de la falacia o mito a desmontar",
      "fallacyType": "Dato incompleto" | "Afirmación falsa" | "Contexto omitido" | "Contradicción" | "Engañoso",
      "claim": "La frase, afirmación o relato que sostiene {name} o su espacio.",
      "shortDebunk": "Desmentida o aclaración rápida en 2 oraciones claras con el dato central.",
      "deepAnalysis": "Explicación extensa y didáctica (120-200 palabras) para quien quiera profundizar: cómo funciona la maniobra o recorte estadístico, qué dice la metodología oficial (INDEC, FMI, OPC, BCRA, SIPA, Justicia) y cuál es la película completa.",
      "dataPoints": ["Dato oficial 1 con cifra y período", "Dato oficial 2 con cifra y período", "Dato oficial 3 con cifra y período"],
      "source": "Organismos oficiales y medios verificadores citados"
    }}
  ]
}}"""
    fallacies_raw = _query_nlm_json(args.notebook_id, prompt_fallacies)
    new_fallacies = fallacies_raw if isinstance(fallacies_raw, list) else (fallacies_raw.get("fallacies") or [])
    # Acumula sin pisar falacias previas ya verificadas (dedup por título normalizado)
    prev_fallacies = [f for f in ((pol.get("analysis") or {}).get("fallacies") or []) if isinstance(f, dict)]
    seen_titles = {str(f.get("title") or "").strip().lower() for f in new_fallacies if isinstance(f, dict)}
    fallacies_clean = [f for f in new_fallacies if isinstance(f, dict)]
    for pf in prev_fallacies:
        t = str(pf.get("title") or "").strip().lower()
        if t and t not in seen_titles:
            fallacies_clean.append(pf)
            seen_titles.add(t)

    exec_summary = str(part1.get("executiveSummary") or "").strip()
    cross_perspective = part1.get("crossPerspective") if isinstance(part1.get("crossPerspective"), dict) else {}

    # 4. Generar audios radiales broadcast SOLO si no se pasó --skip-audio (si se omite, conserva los audios existentes)
    prev_analysis = pol.get("analysis") or {}
    if args.skip_audio:
        audio_index_path = Path("public/audio/index.json")
        idx_data = json.loads(audio_index_path.read_text(encoding="utf-8")) if audio_index_path.is_file() else {}
        audio_entry = idx_data.get(args.slug) or {}
        logger.info("[%s] --skip-audio activo: conservando audios existentes sin consumir cuota TTS.", args.slug)
    else:
        global_chapters = _build_global_chapters(name, exec_summary, axes_clean, crosses_clean, cross_perspective)
        axes_scripts = {}
        for ax in axes_clean:
            ev = " ".join(ax["evidence"][:2])
            axes_scripts[ax["id"]] = f"{name} en {ax['label']}. {ax['stance']} Datos clave: {ev}".strip()

        audio_entry = generate_candidate_audio_summaries(
            slug=args.slug,
            global_chapters=global_chapters,
            axes_scripts=axes_scripts,
            force=args.force_audio,
        )

    # Adjuntar URLs de audio a los ejes
    for ax in axes_clean:
        a_info = (audio_entry.get("axes") or {}).get(ax["id"]) or {}
        if a_info.get("url"):
            ax["audioUrl"] = a_info["url"]
            ax["audioDurationSec"] = a_info.get("durationSec")

    pol["preserveExistingAnalysis"] = False
    pol["analysis"] = {
        "executiveSummary": exec_summary,
        "axes": axes_clean,
        "fallacies": fallacies_clean,
        "archiveComparisons": archive_clean,
        "promises": promises_clean,
        "notebook": {
            "id": args.notebook_id,
            "title": args.notebook_title,
            "sourceCount": args.source_count,
        },
        "crossAccusations": crosses_clean,
        "crossPerspective": cross_perspective,
        "summaryAudioUrl": (audio_entry.get("global") or {}).get("url") or prev_analysis.get("summaryAudioUrl", ""),
        "summaryAudioDurationSec": (audio_entry.get("global") or {}).get("durationSec") or prev_analysis.get("summaryAudioDurationSec", 0),
    }

    SEED_PATH.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    logger.info(
        "%s COMPLETO OK: %d ejes | %d archivo | %d promesas | %d cruces | audios: %d + global",
        name.upper(),
        len(axes_clean),
        len(archive_clean),
        len(promises_clean),
        len(crosses_clean),
        len(audio_entry.get("axes") or {}),
    )


if __name__ == "__main__":
    main()
