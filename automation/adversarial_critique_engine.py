#!/usr/bin/env python3
"""
Motor de Descubrimiento Adversarial de Críticas (VPS, 100% $0 vía NotebookLM):

Resuelve el sesgo de benevolencia SIN depender de intervención manual del editor:
  1. Descubrimiento multi-polo: interroga los cuadernos de 3–4 adversarios ideológicos
     de cada dirigente (de polos distintos + un crítico cercano) para extraer las críticas
     más duras que le hace la oposición.
  2. Verificación seria: contrasta cada crítica cruda contra el cuaderno oficial del
     propio dirigente (y fuentes serias: INDEC, BCRA, OPC, SIPA, FMI, CIJ, Congreso),
     descartando chicanas/fakes (que quedan guardadas aparte para Mitos y Realidades).
  3. Priorización: ordena las críticas verificadas de 1 a 10 según impacto ciudadano
     (bolsillo, empleo, inflación, deuda, seguridad, institucionalidad) × solidez documental,
     y guarda el ranking en `automation/cache/adversarial_critiques/<id>.json` para alimentar
     directamente al Motor de Podcasts Rioplatenses 50/50.

Uso:
  .venv/bin/python automation/adversarial_critique_engine.py --only javier-milei
  .venv/bin/python automation/adversarial_critique_engine.py --limit 6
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
OUT_DIR = ROOT / "automation" / "cache" / "adversarial_critiques"

# Mapa de polos ideológicos para cruzar automáticamente a cada dirigente contra adversarios reales
POLES = {
    "libertario": ["javier-milei", "karina-milei", "victoria-villarruel", "patricia-bullrich"],
    "pro_centro": ["mauricio-macri", "jorge-macri", "martin-lousteau", "maximiliano-pullaro", "martin-llaryora", "miguel-angel-pichetto"],
    "peronismo_k": ["cristina-fernandez-de-kirchner", "axel-kicillof", "sergio-massa", "juan-grabois"],
    "nacionalista": ["guillermo-moreno", "cesar-biondini"],
    "izquierda": ["myriam-bregman", "nicolas-del-cano"],
}

# Cuadernos referencia por polo (los más ricos en fuentes)
POLE_LEADERS = {
    "libertario": "javier-milei",
    "pro_centro": "mauricio-macri",
    "peronismo_k": "axel-kicillof",
    "nacionalista": "guillermo-moreno",
    "izquierda": "myriam-bregman",
}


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
        raise RuntimeError(f"nlm {' '.join(args[:2])} falló ({proc.returncode}): {(err or out)[:360]}")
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
    body = re.sub(r'\\(?!["\\/bfnrtu])', "", txt[s : e + 1])
    return json.loads(body)


def get_adversaries_for(pid: str) -> list[str]:
    my_pole = next((p for p, members in POLES.items() if pid in members), "")
    opponents = []
    for pole, leader_id in POLE_LEADERS.items():
        if pole != my_pole and leader_id != pid:
            opponents.append(leader_id)
    # Máximo 4 polos opositores distintos (ej. para Kicillof: Milei, Macri, Moreno, Bregman)
    return opponents[:4]


def discover_and_verify_critiques(pid: str, pols_by_id: dict) -> dict:
    pol = pols_by_id.get(pid) or {}
    name = pol.get("name") or pid
    role = pol.get("role") or "Dirigente político"
    own_nb_id = str((((pol.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
    if not own_nb_id:
        raise RuntimeError(f"{pid} no tiene notebook_id.")

    adversary_ids = get_adversaries_for(pid)
    raw_attacks = []

    # FASE 1: Interrogar al espectro opositor (cuadernos de adversarios ideológicos)
    log(f"[Fase 1/3] Recolectando críticas opositoras contra {name} desde {len(adversary_ids)} polos...")
    for adv_id in adversary_ids:
        adv = pols_by_id.get(adv_id) or {}
        adv_name = adv.get("name") or adv_id
        adv_nb = str((((adv.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
        if not adv_nb:
            continue
        q_adv = (
            f"¿Cuáles son las 3 críticas, acusaciones o puntos débiles más fuertes y concretos que "
            f"{adv_name} o su espacio político suelen señalar sobre {name} (gestión, economía, "
            f"contradicciones, votaciones o causas)? Devolvé SOLO JSON válido sin citas [1]: "
            f'{{"attacks":[{{"topic":"tema breve","critique":"crítica concreta en 1-2 oraciones"}}]}}'
        )
        try:
            raw = run_nlm(["notebook", "query", adv_nb, q_adv, "--json"], timeout=140)
            parsed = parse_nlm_json(raw)
            for item in (parsed.get("attacks") or [])[:3]:
                if isinstance(item, dict) and item.get("critique"):
                    raw_attacks.append(
                        {
                            "fromPole": adv_name,
                            "topic": str(item.get("topic") or "").strip(),
                            "critique": re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(item.get("critique"))).strip(),
                        }
                    )
        except Exception as exc:
            log(f"  Aviso consultando adversario {adv_id}: {exc}")
        time.sleep(2)

    # FASE 2 + 3: Verificar cada crítica opositora contra fuentes serias y ordenar por prioridad (1-10)
    # Compactar a <= 1.250 chars para respetar siempre el límite de chat de NotebookLM (~3.500 chars)
    attacks_text = "\n".join(
        f"- ({a['fromPole']} · {a['topic'][:40]}): {a['critique'][:125]}" for a in raw_attacks[:8]
    ) or f"- Críticas generales documentadas a la gestión, propuestas y trayectoria de {name}."

    log(f"[Fase 2-3/3] Auditando {len(raw_attacks)} críticas opositoras con fuentes serias y priorizando...")
    verify_prompt = (
        f"Auditor editorial de 'A Quién Voto' (Argentina). Críticas opositoras crudas contra {name} ({role}):\n"
        f"{attacks_text}\n\n"
        f"TAREA:\n"
        f"1) Contrastá cada crítica (y sumá críticas graves verificadas faltantes) con fuentes serias "
        f"(INDEC, BCRA, OPC, SIPA, FMI, CIJ, Boletín Oficial, Congreso).\n"
        f"2) Clasificá: 'verificada' (dato oficial/voto/condena firme), 'en_debate' (hecho real discutido o causa en trámite/apelada), "
        f"'desmentida' (chicana falsa o mal atribuida).\n"
        f"3) Asigná 'priority' 1-10 (impacto ciudadano × solidez documental) y ordená de MAYOR a MENOR.\n"
        f"4) Reglas: nunca culpar a un opositor por cifras del gobierno actual; sin 'VotoClaro', 'en el cuaderno' ni citas [1].\n"
        f'SOLO JSON válido: {{"verified_critiques":[{{"topic":"str","critique":"crítica con dato","verdict":"verificada|en_debate","priority":9,"source":"fuente"}}],"debunked_attacks":[{{"topic":"str","claim":"ataque","why_false":"motivo","source":"fuente"}}]}}'
    )

    last_err = None
    verified_data = None
    for attempt in range(1, 4):
        try:
            raw = run_nlm(["notebook", "query", own_nb_id, verify_prompt, "--json"], timeout=190)
            verified_data = parse_nlm_json(raw)
            break
        except Exception as exc:
            last_err = exc
            log(f"  Intento auditoría {attempt}/3 falló ({pid}): {exc}")
            time.sleep(8 * attempt)

    if not verified_data:
        raise RuntimeError(f"No se pudo auditar críticas de {pid}: {last_err}")

    critiques = []
    for c in verified_data.get("verified_critiques") or []:
        if not isinstance(c, dict) or not c.get("critique"):
            continue
        critiques.append(
            {
                "topic": str(c.get("topic") or "").strip(),
                "critique": re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(c.get("critique"))).strip(),
                "verdict": c.get("verdict") if c.get("verdict") in ("verificada", "en_debate") else "en_debate",
                "priority": max(1, min(10, int(c.get("priority") or 5))),
                "source": str(c.get("source") or "Fuentes públicas verificables").strip(),
            }
        )
    critiques.sort(key=lambda x: x["priority"], reverse=True)

    result = {
        "politicianId": pid,
        "politicianName": name,
        "adversariesQueried": adversary_ids,
        "rawAttacksCollected": len(raw_attacks),
        "verifiedCritiques": critiques,
        "debunkedAttacks": verified_data.get("debunked_attacks") or [],
        "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / f"{pid}.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"[OK] {pid}: {len(critiques)} críticas verificadas y priorizadas (top priority={critiques[0]['priority'] if critiques else 0}).")
    return result


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", type=str, default="")
    parser.add_argument("--limit", type=int, default=6)
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pols = {p["id"]: p for p in (seed.get("politicians") or []) if isinstance(p, dict) and p.get("id")}
    targets = [args.only.strip()] if args.only.strip() else list(pols.keys())

    done = 0
    for pid in targets:
        if done >= args.limit:
            break
        out_file = OUT_DIR / f"{pid}.json"
        if not args.only and out_file.exists():
            log(f"[SKIP] {pid} ya auditado.")
            continue
        try:
            discover_and_verify_critiques(pid, pols)
            done += 1
        except Exception as exc:
            log(f"[ERROR] {pid}: {exc}")
        time.sleep(6)

    log(f"Motor adversarial finalizado ({done} dirigentes auditados en esta sesión).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
