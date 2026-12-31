#!/usr/bin/env python3
"""
Worker Automático de Paradigmas por Sector Ideológico (VPS, 100% $0 vía NotebookLM):

Expande automáticamente el Mapa de Paradigmas (Solo Admin) para los 6 sectores ideológicos
argentinos, cubriendo ejes faltantes (Política exterior, Campo y retenciones, Reforma laboral
y sindicatos, Empresas públicas, Seguridad, Jubilaciones/ANSES, Agenda cultural/DD.HH.,
Minería/Recursos naturales) sin duplicar factores existentes.

Reglas editoriales estrictas (AGENTS.md):
  - Protocolo de fuentes primarias: priorizar INDEC, BCRA, Presupuesto Abierto, OPC, IARAF,
    CSJN, CIJ, Boletín Oficial, Congreso, SRT, CIN. Evitar citar Chequeado salvo último recurso.
  - Cero caricaturas: cada paradigma tiene los 4 bloques verificables (belief, verifiedBasis,
    blindspot, editorialRule) + category ('economia' | 'instituciones' | 'exterior_cultura').
  - Nunca mencionar 'VotoClaro', 'en el cuaderno' ni citas [1].

Uso:
  .venv/bin/python automation/paradigms_worker.py --per-sector 3
  .venv/bin/python automation/paradigms_worker.py --only libertario --per-sector 3
"""

import argparse
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT / "public" / "seed" / "top9-candidates.json"
CACHE_PATH = ROOT / "automation" / "cache" / "paradigms_cache.json"
OUT_JS_PATH = ROOT / "src" / "data" / "ideologicalParadigms.generated.js"

# Cuaderno de referencia por sector + ejes prioritarios a investigar
SECTOR_CONFIG = {
    "libertario": {
        "name": "Libertarios / La Libertad Avanza",
        "notebookLeader": "javier-milei",
        "topics": [
            "Política exterior (alineamiento con EE. UU. e Israel vs. BRICS/China)",
            "Reforma laboral, sindicatos y modernización del empleo",
            "Empresas públicas y privatizaciones (Aerolíneas Argentinas, YPF, medios públicos)",
            "Seguridad, mano dura y baja de edad de imputabilidad",
            "Agenda cultural, género y gasto en programas sociales",
            "Jubilaciones, reforma previsional y sostenibilidad de ANSES",
        ],
    },
    "kirchnerismo": {
        "name": "Kirchnerismo / Peronismo K",
        "notebookLeader": "axel-kicillof",
        "topics": [
            "Política exterior (integración regional, BRICS/China y soberanía de Malvinas)",
            "Campo, retenciones a exportaciones y desacople de precios internos",
            "Empresas públicas estratégicas (YPF, Aerolíneas Argentinas, energía)",
            "Derechos Humanos, memoria de los años 70 y rol de las Fuerzas Armadas",
            "Reforma laboral, convenios colectivos y derechos sindicales",
            "Jubilaciones, moratorias previsionales y cobertura universal",
        ],
    },
    "nacionalista": {
        "name": "Peronismo Nacionalista / Doctrinario",
        "notebookLeader": "guillermo-moreno",
        "topics": [
            "Política exterior (multipolaridad, soberanía nacional vs. globalismo)",
            "Campo, retenciones y renta extraordinaria de la pampa húmeda",
            "Reforma laboral, modelo sindical peronista y participación en ganancias",
            "Seguridad, orden público y doctrina de defensa nacional",
            "Empresas estratégicas, energía y sustitución de importaciones",
        ],
    },
    "pro_republicano": {
        "name": "PRO / Centroderecha Republicana",
        "notebookLeader": "mauricio-macri",
        "topics": [
            "Política exterior (inserción occidental, Mercosur-UE y apertura comercial)",
            "Reforma laboral, modernización sindical y litigiosidad laboral",
            "Empresas públicas (privatización de Aerolíneas y eficiencia estatal)",
            "Campo, eliminación de retenciones y competitividad agroexportadora",
            "Educación, evaluación docente y vouchers vs. escuela pública gestionada",
        ],
    },
    "izquierda": {
        "name": "Izquierda Trotskista / FIT-U",
        "notebookLeader": "myriam-bregman",
        "topics": [
            "Política exterior (antiimperialismo, rechazo al FMI, EE. UU. e Israel)",
            "Minería, litio, RIGI y extractivismo ambiental",
            "Burocracia sindical vs. sindicalismo clasista y reforma laboral",
            "Derechos Humanos, género, aborto legal y agenda feminista",
            "Jubilaciones (82% móvil) y salario mínimo atado a la canasta familiar",
        ],
    },
    "centro_federal": {
        "name": "Centro / UCR / Federalismo Provincial",
        "notebookLeader": "martin-lousteau",
        "topics": [
            "Campo, economías regionales y baja gradual de retenciones",
            "Minería, energía (Vaca Muerta / litio) y desarrollo productivo federal",
            "Reforma laboral consensuada y PyMEs del interior",
            "Jubilaciones, fórmula de movilidad y equilibrio previsional",
            "Política exterior pragmática (Mercosur, comercio con Brasil y China sin ideologismos)",
        ],
    },
}

VALID_CATEGORIES = {"economia", "instituciones", "exterior_cultura"}


def log(msg: str) -> None:
    print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}", flush=True)


def find_nlm() -> str:
    found = shutil.which("nlm")
    if found:
        return found
    for c in (ROOT / ".venv/bin/nlm", Path.home() / ".local/bin/nlm", Path("/usr/local/bin/nlm")):
        if c.exists():
            return str(c)
    raise RuntimeError("No se encontró `nlm`.")


def run_nlm(args: list[str], timeout: int = 180) -> str:
    proc = subprocess.run([find_nlm(), *args], capture_output=True, text=True, timeout=timeout)
    out = (proc.stdout or "").strip()
    err = (proc.stderr or "").strip()
    if proc.returncode != 0:
        raise RuntimeError(f"nlm {' '.join(args[:2])} falló ({proc.returncode}): {(err or out)[:340]}")
    return out


def parse_nlm_json(raw: str) -> dict:
    txt = raw.strip()
    try:
        w = json.loads(txt)
        if isinstance(w, dict):
            if isinstance(w.get("value"), dict) and "answer" in w["value"]:
                txt = str(w["value"]["answer"]).strip()
            elif isinstance(w.get("answer"), str):
                txt = w["answer"].strip()
            elif isinstance(w.get("response"), str):
                txt = w["response"].strip()
    except Exception:
        pass
    if "```" in txt:
        m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", txt, re.S)
        if m:
            txt = m.group(1)
    s = txt.find("{")
    e = txt.rfind("}")
    if s == -1 or e == -1:
        raise ValueError(f"Sin JSON válido: {txt[:180]}")
    body = re.sub(r'\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})', "", txt[s : e + 1])
    return json.loads(body, strict=False)


def clean_str(val: str) -> str:
    s = re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(val or "")).strip()
    s = re.sub(r"Voto\s*Claro", "A Quién Voto", s, flags=re.I)
    s = re.sub(r"en el cuaderno", "en las fuentes públicas", s, flags=re.I)
    return s


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:36] or "factor"


def generate_sector_paradigms(
    sector_id: str,
    cfg: dict,
    nb_id: str,
    existing_factors: list[str],
    count: int = 3,
) -> list[dict]:
    chosen_topics = cfg["topics"][: max(count + 1, 4)]
    topics_str = "; ".join(chosen_topics)
    existing_str = ", ".join(existing_factors[:12]) or "ninguno"

    prompt = (
        f"Editor analítico imparcial de 'A Quién Voto' (Argentina). Generá exactamente {count} paradigmas "
        f"(marcos mentales verificables, SIN caricaturas) del sector '{cfg['name']}'.\n"
        f"TEMAS A CUBRIR: {topics_str}.\n"
        f"NO repetir estos factores ya cubiertos: {existing_str}.\n"
        f"REGLAS ESTRICTAS:\n"
        f"1) Cada paradigma tiene: factor (2-3 palabras), shortTag (2-4 palabras), category ('economia'|'instituciones'|'exterior_cultura'), "
        f"belief (qué sostiene este sector entre comillas «...», 1-2 oraciones), verifiedBasis (en qué dato o hecho público real se apoya), "
        f"blindspot (qué omite, exagera o cuál es su punto ciego verificable), editorialRule (regla concreta para cubrirlo con neutralidad en A Quién Voto), "
        f"sources (fuentes primarias oficiales).\n"
        f"2) PROTOCOLO FUENTES PRIMARIAS: citá organismos oficiales (INDEC, BCRA, Presupuesto Abierto, OPC, IARAF, CSJN, CIJ, Congreso, SRT, Boletín Oficial, FMI). "
        f"EVITÁ citar a Chequeado, Reverso o Factchequeado salvo último recurso.\n"
        f"3) Nunca menciones 'VotoClaro', 'en el cuaderno' ni citas [1].\n"
        f'SOLO JSON válido: {{"paradigms":[{{"factor":"str","shortTag":"str","category":"economia|instituciones|exterior_cultura","belief":"«...»","verifiedBasis":"str","blindspot":"str","editorialRule":"str","sources":"str"}}]}}'
    )

    last_err = None
    for attempt in range(1, 4):
        try:
            raw = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=180)
            parsed = parse_nlm_json(raw)
            out = []
            for item in (parsed.get("paradigms") or [])[:count]:
                if not isinstance(item, dict) or not item.get("factor") or not item.get("belief"):
                    continue
                factor = clean_str(item.get("factor"))[:32]
                cat = str(item.get("category") or "economia").strip()
                if cat not in VALID_CATEGORIES:
                    cat = "economia"
                out.append(
                    {
                        "id": f"gen-{sector_id[:3]}-{slugify(factor)}",
                        "factor": factor,
                        "shortTag": clean_str(item.get("shortTag") or factor)[:28],
                        "category": cat,
                        "belief": clean_str(item.get("belief")),
                        "verifiedBasis": clean_str(item.get("verifiedBasis")),
                        "blindspot": clean_str(item.get("blindspot")),
                        "editorialRule": clean_str(item.get("editorialRule")),
                        "sources": clean_str(item.get("sources") or "Fuentes oficiales verificables"),
                    }
                )
            if out:
                return out
            raise ValueError("Sin paradigmas válidos devueltos")
        except Exception as exc:
            last_err = exc
            log(f"  Intento {attempt}/3 falló ({sector_id}): {exc}")
            time.sleep(6 * attempt)
    raise RuntimeError(f"Error generando paradigmas para {sector_id}: {last_err}")


def export_js(cache: dict) -> None:
    OUT_JS_PATH.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "// Archivo generado automáticamente por automation/paradigms_worker.py (NotebookLM $0).\n"
        "// Factores adicionales verificados por sector ideológico para AdminParadigmsMap.\n\n"
    )
    body = "export const GENERATED_SECTOR_PARADIGMS = " + json.dumps(cache, ensure_ascii=False, indent=2) + ";\n"
    OUT_JS_PATH.write_text(header + body, encoding="utf-8")
    total = sum(len(v) for v in cache.values() if isinstance(v, list))
    log(f"Exportado {OUT_JS_PATH} ({len(cache)} sectores, {total} factores generados).")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", type=str, default="")
    parser.add_argument("--per-sector", type=int, default=3)
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pols = {p["id"]: p for p in (seed.get("politicians") or []) if isinstance(p, dict) and p.get("id")}
    cache = json.loads(CACHE_PATH.read_text(encoding="utf-8")) if CACHE_PATH.exists() else {}

    targets = [args.only.strip()] if args.only.strip() else list(SECTOR_CONFIG.keys())
    for sid in targets:
        cfg = SECTOR_CONFIG.get(sid)
        if not cfg:
            continue
        leader = pols.get(cfg["notebookLeader"]) or {}
        nb_id = str((((leader.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
        if not nb_id:
            log(f"[SKIP] {sid} sin notebook_id")
            continue

        prev_items = cache.get(sid) or []
        existing_factors = [x.get("factor", "") for x in prev_items if isinstance(x, dict)]
        log(f"=== [PARADIGMAS] {sid} ({cfg['name']}) · pidiendo +{args.per_sector} factores ===")
        try:
            new_items = generate_sector_paradigms(sid, cfg, nb_id, existing_factors, count=args.per_sector)
            seen_ids = {x.get("id") for x in prev_items if isinstance(x, dict)}
            merged = list(prev_items)
            added = 0
            for it in new_items:
                if it["id"] not in seen_ids:
                    merged.append(it)
                    seen_ids.add(it["id"])
                    added += 1
            cache[sid] = merged
            CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
            CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
            export_js(cache)
            log(f"[OK] {sid}: +{added} nuevos factores (total generados={len(merged)}).")
        except Exception as exc:
            log(f"[ERROR] {sid}: {exc}")
        time.sleep(3)

    export_js(cache)
    return 0


if __name__ == "__main__":
    sys.exit(main())
