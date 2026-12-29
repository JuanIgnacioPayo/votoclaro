#!/usr/bin/env python3
"""
Worker liviano (VPS, 100% $0 vía NotebookLM CLI `nlm`) para ir poblando paulatinamente
el Mapa de Personajes Históricos de la Argentina (`src/data/historicalFigures.generated.js`)
sin consumir recursos de API pagos ni urgencia.

Uso:
  .venv/bin/python automation/historical_figures_worker.py --limit 6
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
CACHE_PATH = ROOT / "automation" / "cache" / "historical_figures_cache.json"
NB_CACHE_PATH = ROOT / "automation" / "cache" / "historical_figures_nb.json"
GEN_JS_PATH = ROOT / "src" / "data" / "historicalFigures.generated.js"

# Lista inicial extensible de figuras clave de la historia argentina (para bien o para mal)
TARGETS = [
    {"id": "mariano-moreno", "name": "Mariano Moreno", "years": "1778–1811", "era": "independencia", "roleType": "politica"},
    {"id": "martin-miguel-de-guemes", "name": "Martín Miguel de Güemes", "years": "1785–1821", "era": "independencia", "roleType": "militar"},
    {"id": "domingo-faustino-sarmiento", "name": "Domingo Faustino Sarmiento", "years": "1811–1888", "era": "independencia", "roleType": "ideas"},
    {"id": "justo-jose-de-urquiza", "name": "Justo José de Urquiza", "years": "1801–1870", "era": "independencia", "roleType": "politica"},
    {"id": "leandro-n-alem", "name": "Leandro N. Alem", "years": "1842–1896", "era": "moderna", "roleType": "politica"},
    {"id": "lisandro-de-la-torre", "name": "Lisandro de la Torre", "years": "1868–1939", "era": "moderna", "roleType": "politica"},
    {"id": "manuel-savio", "name": "Manuel Savio", "years": "1892–1948", "era": "moderna", "roleType": "ideas"},
    {"id": "ramon-carrillo", "name": "Ramón Carrillo", "years": "1906–1956", "era": "siglo20", "roleType": "ideas"},
    {"id": "ricardo-balbin", "name": "Ricardo Balbín", "years": "1904–1981", "era": "siglo20", "roleType": "politica"},
    {"id": "alvaro-alsogaray", "name": "Álvaro Alsogaray", "years": "1913–2005", "era": "siglo20", "roleType": "ideas"},
    {"id": "jose-ignacio-rucci", "name": "José Ignacio Rucci", "years": "1924–1973", "era": "siglo20", "roleType": "politica"},
    {"id": "jose-alfredo-martinez-de-hoz", "name": "José Alfredo Martínez de Hoz", "years": "1925–2013", "era": "siglo20", "roleType": "ideas"},
    {"id": "domingo-cavallo", "name": "Domingo Cavallo", "years": "1946–presente", "era": "siglo20", "roleType": "ideas"},
    {"id": "estela-de-carlotto", "name": "Estela de Carlotto", "years": "1930–presente", "era": "siglo20", "roleType": "politica"},
]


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
        raise RuntimeError(f"nlm falló ({proc.returncode}): {(err or out)[:300]}")
    return out


def get_notebook_id() -> str:
    if NB_CACHE_PATH.exists():
        try:
            d = json.loads(NB_CACHE_PATH.read_text(encoding="utf-8"))
            if d.get("id"):
                return d["id"]
        except Exception:
            pass
    out = run_nlm(["notebook", "create", "Personajes de la Historia Argentina — A Quién Voto"], timeout=90)
    m = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", out, re.I)
    if not m:
        raise RuntimeError(f"No se pudo crear cuaderno: {out[:200]}")
    nb_id = m.group(1)
    NB_CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    NB_CACHE_PATH.write_text(json.dumps({"id": nb_id}, indent=2), encoding="utf-8")
    return nb_id


def parse_nlm_json(raw: str) -> dict:
    txt = raw.strip()
    try:
        w = json.loads(txt)
        if isinstance(w, dict) and "summary" in w:
            return w
        if isinstance(w, dict):
            for k in ("answer", "response", "text"):
                if isinstance(w.get(k), str):
                    txt = w[k].strip()
                    break
    except Exception:
        pass
    s = txt.find("{")
    e = txt.rfind("}")
    if s == -1 or e == -1:
        raise ValueError("Sin JSON válido")
    body = re.sub(r'\\(?!["\\/bfnrtu])', "", txt[s : e + 1])
    return json.loads(body)


def write_js(cache: dict) -> None:
    items = [cache[t["id"]] for t in TARGETS if t["id"] in cache]
    content = (
        "// Auto-generado paulatinamente por automation/historical_figures_worker.py (VPS, NotebookLM $0).\n"
        "// Amplía src/data/historicalFigures.js con personajes históricos de la Argentina.\n\n"
        f"export const GENERATED_HISTORICAL_FIGURES = {json.dumps(items, ensure_ascii=False, indent=2)};\n"
    )
    GEN_JS_PATH.write_text(content, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=6)
    args = parser.parse_args()

    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    cache = json.loads(CACHE_PATH.read_text(encoding="utf-8")) if CACHE_PATH.exists() else {}
    nb_id = get_notebook_id()
    done = 0

    for t in TARGETS:
        if done >= args.limit:
            break
        if t["id"] in cache:
            continue
        log(f"[PROCESANDO] {t['name']} ({t['years']})...")
        prompt = (
            f"Devolvé ÚNICAMENTE un JSON válido (sin texto extra ni citas [1]) sobre el personaje histórico argentino "
            f"{t['name']} ({t['years']}), con equilibrio objetivo (luces y sombras, para bien o para mal) y sin mencionar 'cuaderno' ni 'VotoClaro': "
            f'{{"role":"rol breve","summary":"resumen verificable en 2-3 oraciones","legacyToday":"por qué importa en la Argentina de hoy en 1-2 oraciones","source":"fuente histórica verificable"}}'
        )
        try:
            raw = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=150)
            data = parse_nlm_json(raw)
            cache[t["id"]] = {
                "id": t["id"],
                "name": t["name"],
                "years": t["years"],
                "era": t["era"],
                "roleType": t["roleType"],
                "role": re.sub(r"\[\d+\]", "", str(data.get("role") or "")).strip(),
                "summary": re.sub(r"\[\d+\]", "", str(data.get("summary") or "")).strip(),
                "legacyToday": re.sub(r"\[\d+\]", "", str(data.get("legacyToday") or "")).strip(),
                "source": re.sub(r"\[\d+\]", "", str(data.get("source") or "Archivo Histórico Nacional")).strip(),
            }
            CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
            write_js(cache)
            done += 1
            log(f"[OK] {t['name']} guardado ({len(cache)}/{len(TARGETS)}).")
        except Exception as exc:
            log(f"[ERROR] {t['name']}: {exc}")
        time.sleep(10)

    write_js(cache)
    log(f"Corrida liviana finalizada ({len(cache)}/{len(TARGETS)} en caché).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
