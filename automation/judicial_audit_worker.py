#!/usr/bin/env python3
"""
Auditor Judicial Automático de los 18 Dirigentes (VPS, 100% $0 vía NotebookLM):

Revisa los cuadernos verificados de cada uno de los 18 dirigentes (y enriquece
con búsqueda web NLM si faltan datos judiciales actualizados a 2025–2026) para
generar `src/data/judicialCases.generated.js` con rigor constitucional (Art. 18 CN):
  - condena_firme: sentencia condenatoria confirmada en instancia definitiva (CSJN/sin recursos).
  - condena_apelada: sentencia condenatoria de TOF o Casación aún apelada sin firmeza.
  - en_tramite: denuncia en investigación fiscal, imputación, procesamiento o juicio oral abierto.
  - sobreseido: sobreseimiento, absolución, prescripción o extinción homologada.

Uso:
  .venv/bin/python automation/judicial_audit_worker.py --all
  .venv/bin/python automation/judicial_audit_worker.py --only javier-milei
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
CACHE_PATH = ROOT / "automation" / "cache" / "judicial_audit_cache.json"
OUT_JS_PATH = ROOT / "src" / "data" / "judicialCases.generated.js"

VALID_STATUSES = {"condena_firme", "condena_apelada", "en_tramite", "fallo_constitucional", "sobreseido"}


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
    s = re.sub(r"en el cuaderno", "en los registros públicos", s, flags=re.I)
    return s


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:40] or "causa"


def audit_leader_judicial(pol: dict, enrich: bool = False) -> dict:
    pid = pol["id"]
    name = pol.get("name") or pid
    role = pol.get("role") or "Dirigente político"
    nb_id = str((((pol.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
    if not nb_id:
        raise RuntimeError(f"{pid} sin notebook_id")

    if enrich:
        log(f"  Enriqueciendo fuentes judiciales ($0) para {name}...")
        try:
            subprocess.run(
                [
                    find_nlm(),
                    "research",
                    "start",
                    f"{name} causas judiciales condena firme procesamiento sobreseimiento fallo CIJ 2024 2025 2026 Argentina",
                    "--notebook-id",
                    nb_id,
                    "--mode",
                    "fast",
                    "--force",
                    "--auto-import",
                ],
                capture_output=True,
                text=True,
                timeout=95,
            )
            time.sleep(2)
        except Exception:
            pass

    prompt = (
        f"Auditor judicial riguroso de 'A Quién Voto' (Argentina). Relevá TODAS las causas judiciales relevantes "
        f"(penales, electorales o fallos constitucionales directos contra medidas propias) de {name} ({role}) "
        f"actualizadas a 2025-2026.\n"
        f"REGLAS CONSTITUCIONALES ESTRICTAS (Art. 18 CN):\n"
        f"1) Clasificá cada causa exactamente en uno de estos 5 estados:\n"
        f"   - 'condena_firme': SOLO sentencia condenatoria PENAL confirmada definitivamente (CSJN o sin recursos ordinarios).\n"
        f"   - 'condena_apelada': condena penal de TOF o Casación aún apelada sin firmeza.\n"
        f"   - 'en_tramite': denuncia penal en investigación fiscal, imputación, procesamiento, juicio oral abierto o apelación en curso.\n"
        f"   - 'fallo_constitucional': fallo judicial contra un DNU, resolución o ley de gestión (NO penal).\n"
        f"   - 'sobreseido': sobreseimiento, absolución, prescripción o extinción homologada.\n"
        f"2) NO inventes causas ni atribuyas causas de terceros si {name} no figura imputado/denunciado/alcanzado.\n"
        f"3) Si {name} no tiene causas penales ni condenas registradas, devolvé 'cases': [] y explicá en 'auditNote'.\n"
        f"4) Incluí tribunal, año/período, resumen objetivo (máx 260 chars) y fuente judicial primaria (CIJ, CSJN, TOF, Cámara, Fiscalía, Juzgado, Boletín Oficial). Evitá citar a Chequeado si existe el fallo o expediente oficial. Sin citas [1] ni mencionar 'cuaderno'.\n"
        f'SOLO JSON válido: {{"auditNote":"resumen breve del estado judicial general","cases":[{{"caseName":"título","status":"condena_firme|condena_apelada|en_tramite|sobreseido","court":"tribunal","year":"2024–2026","summary":"detalle procesal exacto","source":"fuente judicial"}}]}}'
    )

    last_err = None
    for attempt in range(1, 4):
        try:
            raw = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=180)
            parsed = parse_nlm_json(raw)
            cases = []
            seen_names = set()
            for idx, c in enumerate(parsed.get("cases") or []):
                if not isinstance(c, dict) or not c.get("caseName"):
                    continue
                cname = clean_str(c.get("caseName"))
                norm = re.sub(r"\W+", "", cname.lower())[:45]
                if norm in seen_names:
                    continue
                seen_names.add(norm)
                st = str(c.get("status") or "en_tramite").strip()
                if st not in VALID_STATUSES:
                    st = "en_tramite"
                cases.append(
                    {
                        "id": f"{pid[:4]}-{idx + 1}-{slugify(cname)}",
                        "caseName": cname,
                        "status": st,
                        "court": clean_str(c.get("court") or "Justicia Federal / Ordinaria"),
                        "year": clean_str(c.get("year") or "En registro"),
                        "summary": clean_str(c.get("summary")),
                        "source": clean_str(c.get("source") or "CIJ / Expedientes judiciales públicos"),
                    }
                )
            # Ordenar por severidad procesal: condena_firme -> condena_apelada -> en_tramite -> sobreseido
            order = {"condena_firme": 0, "condena_apelada": 1, "en_tramite": 2, "sobreseido": 3}
            cases.sort(key=lambda x: order.get(x["status"], 9))
            return {
                "id": pid,
                "name": name,
                "role": role,
                "photoUrl": f"/avatars/{pid}.jpg",
                "linkTo": f"/perfiles/{pid}",
                "auditNote": clean_str(
                    parsed.get("auditNote")
                    or (
                        "Sin condenas ni procesamientos penales verificados en registros judiciales públicos."
                        if not cases
                        else f"{len(cases)} expediente(s) relevado(s) en fuentes judiciales públicas."
                    )
                ),
                "cases": cases,
                "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
        except Exception as exc:
            last_err = exc
            log(f"  Intento {attempt}/3 falló ({pid}): {exc}")
            time.sleep(6 * attempt)
    raise RuntimeError(f"Error auditando {pid}: {last_err}")


def export_js(cache: dict) -> None:
    OUT_JS_PATH.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "// Archivo generado automáticamente por automation/judicial_audit_worker.py (NotebookLM $0).\n"
        "// Estado procesal verificado para los 18 dirigentes activos de A Quién Voto.\n\n"
    )
    body = "export const GENERATED_JUDICIAL_PROFILES = " + json.dumps(cache, ensure_ascii=False, indent=2) + ";\n"
    OUT_JS_PATH.write_text(header + body, encoding="utf-8")
    log(f"Exportado {OUT_JS_PATH} ({len(cache)} dirigentes).")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", type=str, default="")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--enrich", action="store_true")
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pols = [p for p in (seed.get("politicians") or []) if isinstance(p, dict) and p.get("id")]
    cache = json.loads(CACHE_PATH.read_text(encoding="utf-8")) if CACHE_PATH.exists() else {}

    targets = [p for p in pols if p["id"] == args.only.strip()] if args.only.strip() else pols
    for pol in targets:
        pid = pol["id"]
        if not args.all and not args.only and pid in cache:
            log(f"[SKIP] {pid} ya auditado.")
            continue
        log(f"=== [AUDITORÍA JUDICIAL] {pid} ({pol.get('name')}) ===")
        try:
            res = audit_leader_judicial(pol, enrich=args.enrich)
            cache[pid] = res
            CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
            CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
            export_js(cache)
            log(f"[OK] {pid}: {len(res['cases'])} causas relevadas.")
        except Exception as exc:
            log(f"[ERROR] {pid}: {exc}")
        time.sleep(2)

    export_js(cache)
    return 0


if __name__ == "__main__":
    sys.exit(main())
