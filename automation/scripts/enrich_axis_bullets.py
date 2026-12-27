"""Extractor ultrarrápido ($0 vía NotebookLM) de `keyMeasures` (punteo visual A favor / En debate / Alerta)
para los 6 ejes de cada candidato en `public/seed/top9-candidates.json`.

Hace solo 1 consulta a NotebookLM por candidato (~40s) y conserva intactos todos los demás campos y audios.
"""

from __future__ import annotations

import argparse
import json
import logging
from pathlib import Path

from automation.scripts.build_top9_candidate import SEED_PATH, _query_nlm_json

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("votoclaro.enrich_bullets")

VALID_SIGNALS = {"favorable", "mixto", "alerta"}


def enrich_candidate(pol: dict) -> bool:
    analysis = pol.get("analysis") or {}
    nb_id = str((analysis.get("notebook") or {}).get("id") or "").strip()
    axes = analysis.get("axes") or []
    if not nb_id or not axes:
        logger.warning("Saltando %s: sin notebook_id o sin ejes.", pol.get("id"))
        return False

    name = pol["name"]
    prompt = f"""Actuá como analista político independiente de VotoClaro.
Con base EXCLUSIVA en las fuentes de este cuaderno sobre {name}, generá una vista rápida en punteo (3 a 4 ítems cortos y concretos por cada uno de los 6 ejes: economia, trabajo, salud, educacion, seguridad, institucionalidad) clasificando cada medida, propuesta o resultado verificable en una de 3 señales objetivas basadas en evidencia:
- "favorable": dato oficial o resultado verificable positivo / avance concreto.
- "mixto": medida o propuesta con trade-offs claros, resultados parciales o fuerte debate técnico.
- "alerta": costo social/económico negativo medido, incumplimiento, contradicción o crítica respaldada en cifras oficiales.

Cada ítem debe ser breve (máximo 16 palabras), directo, con cifra o hecho concreto y SIN corchetes numéricos como [1].
Devolvé SOLO un objeto JSON válido con esta estructura exacta:
{{
  "economia": [{{"signal": "favorable", "text": "..."}}, {{"signal": "alerta", "text": "..."}}],
  "trabajo": [...],
  "salud": [...],
  "educacion": [...],
  "seguridad": [...],
  "institucionalidad": [...]
}}"""

    res = _query_nlm_json(nb_id, prompt, retries=2)
    if not isinstance(res, dict):
        return False

    updated = 0
    for ax in axes:
        ax_id = str(ax.get("id") or ax.get("axisId") or "").strip().lower()
        items = res.get(ax_id)
        if not isinstance(items, list):
            continue
        clean_items = []
        for it in items[:4]:
            if not isinstance(it, dict):
                continue
            txt = str(it.get("text") or "").strip()
            sig = str(it.get("signal") or "mixto").strip().lower()
            if sig not in VALID_SIGNALS:
                sig = "mixto"
            if txt:
                clean_items.append({"signal": sig, "text": txt[:180]})
        if clean_items:
            ax["keyMeasures"] = clean_items
            updated += 1

    logger.info("%s: punteo visual cargado en %d/6 ejes.", name, updated)
    return updated > 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Agrega punteo rápido visual (keyMeasures) por eje ($0).")
    parser.add_argument("--slugs", nargs="*", default=[], help="Slugs específicos (vacío = todos los que faltan).")
    parser.add_argument("--force", action="store_true", help="Reemplaza keyMeasures existentes.")
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    target_slugs = set(args.slugs)
    changed = 0
    for pol in seed.get("politicians", []):
        sid = pol.get("id")
        if target_slugs and sid not in target_slugs:
            continue
        axes = (pol.get("analysis") or {}).get("axes") or []
        already = all(bool(a.get("keyMeasures")) for a in axes) and len(axes) >= 6
        if already and not args.force:
            continue
        try:
            if enrich_candidate(pol):
                changed += 1
                SEED_PATH.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        except Exception as exc:
            logger.warning("Error en %s: %s", sid, exc)

    logger.info("Finalizado: %d candidatos actualizados con punteo visual.", changed)


if __name__ == "__main__":
    main()
