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

    # Recorta desde el primer { o [ hasta el último } o ]
    first_obj = txt.find("{")
    first_arr = txt.find("[")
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


def _query_nlm_json(notebook_id: str, prompt: str, retries: int = 2) -> Any:
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            raw = _run_nlm(["notebook", "query", notebook_id, prompt, "--json"], timeout=180)
            return _strip_inline_cites(_extract_json_clean(raw))
        except Exception as exc:
            last_err = exc
            logger.warning("Query NLM intento %d falló (%s); reintentando...", attempt + 1, exc)
    raise RuntimeError(f"No se pudo parsear JSON desde NotebookLM ({notebook_id}): {last_err}")


def _build_global_chapters(name: str, summary: str, axes: list[dict[str, Any]], crosses: list[dict[str, Any]]) -> list[str]:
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
        c0 = crosses[0]
        chapters.append(
            f"Cruce destacado con {c0.get('fromName', 'otro dirigente')} sobre {c0.get('topic', 'gestión')}: "
            f"{c0.get('factCheck', '')}"
        )
    return chapters


def main() -> None:
    parser = argparse.ArgumentParser(description="Construye perfil completo + audios de un candidato Top 9.")
    parser.add_argument("--slug", required=True)
    parser.add_argument("--notebook-id", required=True)
    parser.add_argument("--notebook-title", required=True)
    parser.add_argument("--source-count", type=int, default=40)
    parser.add_argument("--cross-json", default="")
    parser.add_argument("--force-audio", action="store_true")
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pol = next((p for p in seed.get("politicians", []) if p.get("id") == args.slug), None)
    if not pol:
        raise SystemExit(f"No existe el candidato '{args.slug}' en {SEED_PATH}")

    name = pol["name"]
    logger.info("Extrayendo análisis de %s desde cuaderno %s...", name, args.notebook_id)

    # 1. Resumen ejecutivo + 6 ejes estándar
    prompt_axes = f"""Actuá como analista político independiente y riguroso de VotoClaro.
Con base EXCLUSIVA en las fuentes de este cuaderno sobre {name}, devolvé SOLO un objeto JSON válido (sin markdown ni texto extra) con esta estructura exacta:
{{
  "executiveSummary": "Resumen neutral, verificable y equilibrado de 3 a 4 oraciones cubriendo gestión/postura actual, datos oficiales clave a favor y críticas verificadas.",
  "axes": [
    {{
      "id": "economia",
      "label": "Economía",
      "clarity": "Definida" | "Parcial" | "Ambigua",
      "specificity": "Alta" | "Media" | "Baja",
      "stance": "Postura concreta en 2-3 oraciones con cifras verificables de las fuentes.",
      "evidence": ["Dato o cita verificable 1 (Fuente)", "Dato o cita verificable 2 (Fuente)", "Dato o cita verificable 3 (Fuente)"]
    }}
  ]
}}
Incluí exactamente estos 6 ejes en orden: economia, trabajo, salud, educacion, seguridad, institucionalidad.
Mantené neutralidad periodística absoluta, citando datos oficiales (INDEC, BCRA, Chequeado, Congreso, fallos) y atribuyendo acusaciones a quien las emite."""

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
                "evidence": [str(x).strip() for x in (a.get("evidence") or []) if str(x).strip()][:4],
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
        prompt_cross = f"""Con base EXCLUSIVA en las fuentes de este cuaderno sobre {name}, devolvé SOLO un array JSON válido (sin markdown) de exactamente 4 cruces o acusaciones concretas entre {name} y otros dirigentes argentinos del Top 9 (Javier Milei, Axel Kicillof, Cristina Fernández de Kirchner, Mauricio Macri, Victoria Villarruel, Patricia Bullrich, Guillermo Moreno, Juan Grabois, Myriam Bregman):
[
  {{
    "topic": "Tema del cruce",
    "fromId": "slug-del-otro-dirigente (ej: javier-milei, cristina-fernandez-de-kirchner, mauricio-macri, axel-kicillof, patricia-bullrich, victoria-villarruel, guillermo-moreno, juan-grabois, myriam-bregman)",
    "fromName": "Nombre completo del otro dirigente",
    "accusation": "Qué acusa o señala el otro dirigente (o {name} hacia él/ella), atribuido con precisión.",
    "accusationSource": "Fuente verificable",
    "response": "Cuál es la respuesta o defensa de la contraparte según las fuentes.",
    "responseSource": "Fuente verificable",
    "factCheck": "Qué muestran los datos oficiales o verificaciones independientes sobre ese cruce.",
    "factSource": "Organismo oficial o medio verificador"
  }}
]"""
        crosses_raw = _query_nlm_json(args.notebook_id, prompt_cross)
        crosses_clean = crosses_raw if isinstance(crosses_raw, list) else (crosses_raw.get("crossAccusations") or [])
        crosses_clean = crosses_clean[:4]

    exec_summary = str(part1.get("executiveSummary") or "").strip()

    # 4. Generar los 7 audios radiales broadcast (global 2 voces + 6 ejes)
    global_chapters = _build_global_chapters(name, exec_summary, axes_clean, crosses_clean)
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
        "archiveComparisons": archive_clean,
        "promises": promises_clean,
        "notebook": {
            "id": args.notebook_id,
            "title": args.notebook_title,
            "sourceCount": args.source_count,
        },
        "crossAccusations": crosses_clean,
        "summaryAudioUrl": (audio_entry.get("global") or {}).get("url", ""),
        "summaryAudioDurationSec": (audio_entry.get("global") or {}).get("durationSec", 0),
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
