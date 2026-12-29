#!/usr/bin/env python3
"""
Worker autónomo (VPS, 100% $0 usando NotebookLM CLI `nlm`) para completar
la sección «Qué se dice de [Dirigente] · Mitos y realidades» de los 10 dirigentes
restantes usando sus cuadernos verificados de NotebookLM.

Uso:
  .venv/bin/python automation/candidate_myths_worker.py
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
CACHE_PATH = ROOT / "automation" / "cache" / "candidate_myths_remaining.json"
GEN_JS_PATH = ROOT / "src" / "data" / "candidateMyths.generated.js"

# Los 10 dirigentes que todavía no están en CURATED_CANDIDATE_MYTHS
REMAINING_IDS = [
    "myriam-bregman",
    "karina-milei",
    "nicolas-del-cano",
    "sergio-massa",
    "jorge-macri",
    "martin-lousteau",
    "maximiliano-pullaro",
    "martin-llaryora",
    "miguel-angel-pichetto",
    "cesar-biondini",
]

VALID_CATEGORIES = ("verdad", "no_demostrado", "media_verdad", "mentira")

FORBIDDEN_META = [
    "en el cuaderno",
    "del cuaderno",
    "el cuaderno carece",
    "dato oficial faltante",
    "faltan series oficiales",
    "votoclaro",
    "voto claro",
]


def log(msg: str) -> None:
    ts = time.strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{ts}] {msg}", flush=True)


def find_nlm() -> str:
    found = shutil.which("nlm")
    if found:
        return found
    for c in (
        ROOT / ".venv" / "bin" / "nlm",
        Path.home() / ".local" / "bin" / "nlm",
        Path("/usr/local/bin/nlm"),
    ):
        if c.exists():
            return str(c)
    raise RuntimeError("No se encontró `nlm` en la VPS.")


def run_nlm(args: list[str], timeout: int = 180) -> str:
    proc = subprocess.run([find_nlm(), *args], capture_output=True, text=True, timeout=timeout)
    out = (proc.stdout or "").strip()
    err = (proc.stderr or "").strip()
    if proc.returncode != 0:
        raise RuntimeError(f"nlm {' '.join(args[:2])} falló ({proc.returncode}): {(err or out)[:400]}")
    return out


def sanitize_text(s: str) -> str:
    if not isinstance(s, str):
        return ""
    out = s.strip()
    out = re.sub(r"\[\d+(?:,\s*\d+)*\]", "", out)
    out = re.sub(r"Voto\s*Claro", "A Quién Voto", out, flags=re.IGNORECASE)
    for bad in FORBIDDEN_META:
        if bad in out.lower():
            out = re.sub(re.escape(bad), "", out, flags=re.IGNORECASE).strip()
    return re.sub(r"\s{2,}", " ", out).strip()


def extract_json_from_nlm(raw_out: str) -> dict:
    txt = raw_out.strip()
    try:
        wrapper = json.loads(txt)
        if isinstance(wrapper, dict):
            if "myths" in wrapper:
                return wrapper
            for k in ("answer", "response", "text", "result"):
                if isinstance(wrapper.get(k), str):
                    txt = wrapper[k].strip()
                    break
    except Exception:
        pass

    if "```" in txt:
        m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", txt, re.S)
        if m:
            txt = m.group(1)

    start = txt.find("{")
    end = txt.rfind("}")
    if start == -1 or end == -1:
        raise ValueError(f"Sin objeto JSON válido en respuesta NLM: {txt[:200]}")
    body = txt[start : end + 1]
    # Sanitiza escapes markdown inválidos en JSON (ej. \$, \_, \ ) que a veces emite NotebookLM
    body = re.sub(r'\\(?!["\\/bfnrtu])', "", body)
    return json.loads(body)


def build_prompt(pol_name: str, pol_role: str) -> str:
    return (
        f"Actuá como verificador de datos riguroso para A Quién Voto (Argentina). "
        f"Sobre el dirigente argentino {pol_name} ({pol_role}), devolvé ÚNICAMENTE un JSON válido "
        f"(sin texto antes ni después, sin citas [1] dentro de strings) con 3 o 4 afirmaciones/mitos "
        f"que circulan en redes o en el debate público sobre esta persona, clasificadas con rigor en: "
        f"1) 'verdad' (hecho, voto, decreto o dato oficial verificado), "
        f"2) 'no_demostrado' (acusación, rumor o causa sin condena firme ni prueba concluyente), "
        f"3) 'media_verdad' (dato real sacado de contexto o incompleto), "
        f"4) 'mentira' (versión falsa o desmentida con registros públicos). "
        f"REGLAS OBLIGATORIAS: respetá siempre la presunción de inocencia si no hay condena firme; "
        f"no atribuirle al dirigente cifras negativas de un gobierno del que es opositor; "
        f"cero frases internas como 'en el cuaderno' o 'VotoClaro'; "
        f"cada ítem DEBE tener 'source' concreta y verificable (ej. HCDN, Boletín Oficial, INDEC, CIJ, entrevistas públicas). "
        f'ESQUEMA EXACTO: {{"myths":[{{"id":"slug-unico","category":"verdad|no_demostrado|media_verdad|mentira","claim":"Afirmación breve que circula","explanation":"Explicación verificable en 2-3 oraciones","source":"Fuente concreta"}}]}}'
    )


def load_seed_index() -> dict:
    data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pols = data.get("politicians") if isinstance(data, dict) else data
    return {p["id"]: p for p in (pols or []) if isinstance(p, dict) and p.get("id")}


def write_generated_js(cache: dict) -> None:
    ordered = {}
    for pid in REMAINING_IDS:
        items = cache.get(pid)
        if isinstance(items, list) and len(items) > 0:
            ordered[pid] = items

    content = (
        "// Auto-generado por automation/candidate_myths_worker.py (NotebookLM $0).\n"
        "// Complementa src/data/candidateMyths.js con mitos verificados para los 18 dirigentes.\n\n"
        f"export const GENERATED_CANDIDATE_MYTHS = {json.dumps(ordered, ensure_ascii=False, indent=2)};\n"
    )
    GEN_JS_PATH.write_text(content, encoding="utf-8")
    log(f"Escrito {GEN_JS_PATH.name} ({len(ordered)}/{len(REMAINING_IDS)} dirigentes).")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--sleep", type=int, default=10, help="Segundos entre consultas.")
    args = parser.parse_args()

    log(f"Iniciando worker de Mitos y Realidades vía NotebookLM ($0): {find_nlm()}")
    seed_by_id = load_seed_index()

    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    cache = {}
    if CACHE_PATH.exists():
        try:
            cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            cache = {}

    for pid in REMAINING_IDS:
        if pid in cache and isinstance(cache[pid], list) and len(cache[pid]) >= 3:
            log(f"[SKIP] {pid} ya procesado ({len(cache[pid])} mitos).")
            continue

        pol = seed_by_id.get(pid) or {}
        name = pol.get("name") or pid
        role = pol.get("role") or "Dirigente político"
        nb = ((pol.get("analysis") or {}).get("notebook") or {})
        nb_id = str(nb.get("id") or nb.get("notebookId") or "").strip()

        if not nb_id:
            log(f"[WARN] {pid} ({name}) sin notebook_id en seed, omitido.")
            continue

        log(f"[PROCESANDO] {pid} ({name}) en cuaderno {nb_id[:8]}...")
        prompt = build_prompt(name, role)

        raw = None
        for attempt in range(1, 4):
            try:
                out = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=180)
                raw = extract_json_from_nlm(out)
                break
            except Exception as exc:
                log(f"  Intento {attempt}/3 falló para {pid}: {exc}")
                time.sleep(10 * attempt)

        if not raw or not isinstance(raw.get("myths"), list):
            log(f"[ERROR] No se pudieron obtener mitos válidos para {pid}.")
            continue

        cleaned = []
        for idx, m in enumerate(raw["myths"][:4]):
            if not isinstance(m, dict):
                continue
            cat = m.get("category") if m.get("category") in VALID_CATEGORIES else "no_demostrado"
            claim = sanitize_text(m.get("claim", ""))
            explanation = sanitize_text(m.get("explanation", ""))
            source = sanitize_text(m.get("source", ""))
            if not claim or not explanation or not source:
                continue
            slug_id = re.sub(r"[^a-z0-9-]+", "-", f"{pid}-{cat}-{idx+1}".lower()).strip("-")
            cleaned.append(
                {
                    "id": slug_id,
                    "category": cat,
                    "claim": claim,
                    "explanation": explanation,
                    "source": source,
                }
            )

        if cleaned:
            cache[pid] = cleaned
            CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
            write_generated_js(cache)
            log(f"[OK] {pid} completado ({len(cleaned)} mitos guardados).")
        else:
            log(f"[WARN] {pid} devolvió 0 mitos válidos tras saneamiento.")

        time.sleep(args.sleep)

    write_generated_js(cache)
    log(f"Worker finalizado: {len(cache)}/{len(REMAINING_IDS)} dirigentes completados.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
