"""Generador semanal automático de «Punto Ciego Argentino» ($0 usando NotebookLM + Firestore).

Investiga la coyuntura política y económica de la semana en Argentina vía NotebookLM,
detecta 2–3 hechos relevantes cubiertos fuertemente por un polo y omitidos por el otro
(siempre balanceados entre oficialismo y oposición), los contrasta con el dato oficial
verificable y los publica en Firestore (`blindspot_items/{id}`).

Uso:
    python -m automation.blindspot_weekly
    python -m automation.blindspot_weekly --dry-run
"""

from __future__ import annotations

import argparse
import json
import logging
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

from automation.config import PipelineConfig
from automation.notebooklm_client import NotebookLMClient

logger = logging.getLogger(__name__)
ROOT = Path(__file__).resolve().parent.parent
BLINDSPOT_NOTEBOOK_TITLE = "VotoClaro · Punto Ciego Argentino (Coyuntura Semanal)"


def _slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower())
    return s.strip("-")[:72] or "punto-ciego"


def _extract_json_object(raw: str) -> dict[str, Any]:
    text = (raw or "").strip()
    m = re.search(r"\{[\s\S]*\}", text)
    if not m:
        raise ValueError(f"No se encontró JSON en la respuesta de NotebookLM: {text[:240]}")
    return json.loads(m.group(0))


def _get_firestore_db(cfg: PipelineConfig):
    import firebase_admin
    from firebase_admin import credentials, firestore

    if not firebase_admin._apps:
        sa_path = cfg.firebase_service_account_path
        if not sa_path or not Path(sa_path).exists():
            raise RuntimeError(f"No se encontró FIREBASE_SERVICE_ACCOUNT_PATH: {sa_path}")
        firebase_admin.initialize_app(credentials.Certificate(str(sa_path)))
    return firestore.client()


def run_blindspot_weekly(dry_run: bool = False) -> list[dict[str, Any]]:
    load_dotenv(ROOT / ".env")
    cfg = PipelineConfig.from_env()
    nlm = NotebookLMClient(cfg)

    now = datetime.now(timezone.utc)
    week_tag = now.strftime("%Y-%m-%d")
    month_es = [
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
    ][now.month - 1]
    date_label = f"{now.day} de {month_es} de {now.year}"

    nb_id = nlm.find_or_create_notebook(BLINDSPOT_NOTEBOOK_TITLE)
    logger.info("Usando cuaderno Punto Ciego: %s", nb_id)

    # Ingesta rápida de fuentes recientes de coyuntura argentina ($0)
    try:
        query_research = (
            f"Argentina economía política Congreso INDEC BCRA noticias relevantes {month_es} {now.year} "
            "superávit inflación salarios reservas leyes"
        )
        nlm.research_and_import(nb_id, query_research, mode="fast")
    except Exception as exc:
        logger.warning("Research web en NotebookLM falló (se continúa con fuentes existentes): %s", exc)

    prompt = f"""Actuá como editor de periodismo de datos 100% independiente en Argentina (sin sesgo partidario).
A partir de las fuentes cargadas en este cuaderno sobre la coyuntura reciente ({date_label}), identificá EXACTAMENTE 2 hechos relevantes de la semana que funcionen como "Punto Ciego":
- 1 hecho ampliamente cubierto por medios críticos/oposición pero minimizado u omitido por el polo oficialista ("blindspotSide": "oficialismo").
- 1 hecho ampliamente cubierto por medios oficialistas/liberales pero minimizado u omitido por el polo opositor ("blindspotSide": "oposicion").

Respondé ÚNICAMENTE con un objeto JSON válido (sin markdown ni texto extra) con este esquema exacto:
{{
  "items": [
    {{
      "blindspotSide": "oficialismo",
      "category": "Cuentas públicas | Inflación | Trabajo | Congreso | Sector externo",
      "title": "Titular claro y neutral (máx 110 caracteres)",
      "coverage": {{ "oposicion": 70, "centro": 20, "oficialismo": 10 }},
      "whatOneSideSays": "Qué destaca quien lo cubre (2-3 líneas, sin adjetivos partidarios)",
      "whatOtherSideOmits": "Qué omite o minimiza el otro polo (2-3 líneas)",
      "officialFact": "El dato oficial verificable con cifras concretas (sin números de citas [1])",
      "source": "Organismos y fuentes (ej. INDEC · BCRA · OPC · Boletín Oficial)"
    }}
  ]
}}"""

    answer = nlm.query(nb_id, prompt)
    parsed = _extract_json_object(answer)
    raw_items = parsed.get("items") or []
    if not isinstance(raw_items, list) or not raw_items:
        raise RuntimeError("NotebookLM no devolvió ítems válidos para Punto Ciego.")

    clean_items: list[dict[str, Any]] = []
    for raw in raw_items[:3]:
        title = str(raw.get("title") or "").strip()
        official_fact = re.sub(r"\[\d+(?:\s*,\s*\d+)*\]", "", str(raw.get("officialFact") or "")).strip()
        if not title or not official_fact:
            continue
        side = "oposicion" if str(raw.get("blindspotSide")).lower() == "oposicion" else "oficialismo"
        cov = raw.get("coverage") or {}
        op = max(5, min(85, int(cov.get("oposicion", 70 if side == "oficialismo" else 10))))
        of = max(5, min(85, int(cov.get("oficialismo", 10 if side == "oficialismo" else 70))))
        ce = max(5, 100 - op - of)
        doc_id = f"{week_tag}-{_slugify(title)}"
        clean_items.append({
            "id": doc_id,
            "blindspotSide": side,
            "category": str(raw.get("category") or "Coyuntura").strip()[:50],
            "dateLabel": date_label,
            "publishedIso": now.isoformat(),
            "title": title[:160],
            "coverage": {"oposicion": op, "centro": ce, "oficialismo": of},
            "whatOneSideSays": re.sub(r"\[\d+(?:\s*,\s*\d+)*\]", "", str(raw.get("whatOneSideSays") or "")).strip()[:600],
            "whatOtherSideOmits": re.sub(r"\[\d+(?:\s*,\s*\d+)*\]", "", str(raw.get("whatOtherSideOmits") or "")).strip()[:600],
            "officialFact": official_fact[:800],
            "source": str(raw.get("source") or "Fuentes oficiales").strip()[:160],
        })

    if dry_run:
        print(json.dumps(clean_items, ensure_ascii=False, indent=2))
        return clean_items

    db = _get_firestore_db(cfg)
    for item in clean_items:
        doc_id = item["id"]
        db.collection("blindspot_items").document(doc_id).set(item, merge=True)
        logger.info("Publicado Punto Ciego en Firestore: %s (%s)", doc_id, item["blindspotSide"])

    return clean_items


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    parser = argparse.ArgumentParser(description="Generador semanal automático de Punto Ciego Argentino ($0).")
    parser.add_argument("--dry-run", action="store_true", help="Imprime el JSON sin escribir en Firestore.")
    args = parser.parse_args(argv)
    items = run_blindspot_weekly(dry_run=args.dry_run)
    logger.info("Punto Ciego semanal completado: %d ítems.", len(items))
    return 0


if __name__ == "__main__":
    sys.exit(main())
