#!/usr/bin/env python3
"""
Motor de Podcasts Rioplatenses Auditados 50/50 (VPS, 100% $0):
- Fuente y guión: NotebookLM CLI (`nlm`, $0) con auditoría previa de equilibrio 50/50.
  Si faltan logros o críticas verificables (<4 en cualquiera de los dos lados), dispara
  búsquedas web dirigidas antes de redactar el guión.
- Voces: `edge-tts` ($0) con 2 locutores argentinos reales (`es-AR-TomasNeural` y `es-AR-ElenaNeural`)
  concatenados con pausas naturales y normalización de audio (`ffmpeg`).

Uso:
  .venv/bin/python automation/rioplatense_podcast_worker.py --only javier-milei
  .venv/bin/python automation/rioplatense_podcast_worker.py --limit 3
"""

import argparse
import asyncio
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
SEED_PATH = ROOT / "public" / "seed" / "top9-candidates.json"
AUDIO_DIR = ROOT / "public" / "audio"
AUDIO_INDEX_PATH = AUDIO_DIR / "index.json"
SCRIPTS_DIR = ROOT / "automation" / "cache" / "rioplatense_scripts"
CRITIQUES_DIR = ROOT / "automation" / "cache" / "adversarial_critiques"
STATE_PATH = ROOT / "automation" / "cache" / "rioplatense_audio_state.json"

VOICE_MALE = "es-AR-TomasNeural"
VOICE_FEMALE = "es-AR-ElenaNeural"

PRIORITY_ORDER = [
    "javier-milei",
    "axel-kicillof",
    "guillermo-moreno",
    "cristina-fernandez-de-kirchner",
    "mauricio-macri",
    "sergio-massa",
    "patricia-bullrich",
    "victoria-villarruel",
    "juan-grabois",
    "myriam-bregman",
    "karina-milei",
    "nicolas-del-cano",
    "jorge-macri",
    "martin-lousteau",
    "maximiliano-pullaro",
    "martin-llaryora",
    "miguel-angel-pichetto",
    "cesar-biondini",
]

# Puntos críticos obligatorios que el guión NO puede omitir (regla anti-benevolencia 50/50)
MANDATORY_TOPICS = {
    "javier-milei": {
        "pros": "Baja del IPC anual en pesos (de 211% a 31,5%), superávit fiscal base caja 2024, desregulación y recorte de gasto público consolidado.",
        "cons": "Debate técnico sobre superávit base caja vs. base devengado (intereses capitalizados de LECAPs según OPC/FMI), endeudamiento para sostener el esquema, carry trade y apreciación cambiaria en dólares, destrucción de ~294.000 empleos registrados y 21.938 PyMEs, caída del salario real (-16,5% privados / -35,2% públicos), suba de morosidad familiar (6,2% BCRA), falta de transparencia en envío de oro del BCRA e investigación en trámite por $LIBRA.",
        "extra_cons_query": "Javier Milei criticas superavit base devengado LECAPs OPC FMI carry trade deuda empleo SIPA morosidad BCRA",
    },
    "axel-kicillof": {
        "pros": "Defensa de la educación y salud pública, obra pública provincial, reestructuración de deuda bonaerense y respaldo electoral en PBA.",
        "cons": "Su gestión como Ministro de Economía (2013–2015) y la devaluación de enero de 2014 con aceleración inflacionaria y estancamiento posterior; críticas documentadas desde el propio peronismo (como Guillermo Moreno) sobre ese giro; el costo del litigio internacional por la expropiación de YPF en Nueva York (~US$ 16.100M en apelación); presión impositiva e inseguridad en el conurbano bonaerense.",
        "extra_cons_query": "Axel Kicillof devaluacion enero 2014 Ministro Economia criticas Guillermo Moreno juicio YPF Nueva York PBA",
    },
    "guillermo-moreno": {
        "pros": "Defensa de la industria nacional, el empleo formal y los superávits gemelos iniciales (2006–2008) durante la Secretaría de Comercio Interior.",
        "cons": "Pérdida del superávit fiscal desde 2009, controles de precios y trabas a importaciones; intervención y subestimación del INDEC (aclarando con rigor que su condena de 1ª instancia en causa INDEC está apelada y SIN sentencia firme); condenas firmes por la asamblea de Papel Prensa y cotillón anti-Clarín; metas económicas actuales (<3% desempleo) sin modelización independiente.",
        "extra_cons_query": "Guillermo Moreno criticas gestion Comercio Interior 2009 2013 INDEC condenas firmes Papel Prensa cotillon CIJ",
    },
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
    raise RuntimeError("No se encontró `nlm` en la VPS.")


def run_nlm(args: list[str], timeout: int = 200) -> str:
    proc = subprocess.run([find_nlm(), *args], capture_output=True, text=True, timeout=timeout)
    out = (proc.stdout or "").strip()
    err = (proc.stderr or "").strip()
    if proc.returncode != 0:
        raise RuntimeError(f"nlm {' '.join(args[:2])} falló ({proc.returncode}): {(err or out)[:380]}")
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
        raise ValueError(f"Sin JSON en respuesta NLM: {txt[:200]}")
    body = re.sub(r'\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})', "", txt[s : e + 1])
    return json.loads(body, strict=False)


def enrich_side(nb_id: str, query: str) -> None:
    try:
        log(f"  Buscando fuentes adicionales NLM ($0): {query[:75]}...")
        run_nlm(["research", "start", query, "--notebook-id", nb_id, "--mode", "fast", "--force", "--auto-import"], timeout=120)
        time.sleep(3)
    except Exception as exc:
        log(f"  Aviso búsqueda web NLM: {exc}")


def audit_balance_50_50(nb_id: str, pid: str, name: str, role: str, pols_by_id: dict) -> dict:
    # 0) Descubrimiento adversarial + defensas oficialistas (si no está cacheado o le falta 'defense', refresca)
    adv_file = CRITIQUES_DIR / f"{pid}.json"
    adv_critiques = []
    loaded_ok = False
    if adv_file.exists():
        try:
            adv_data = json.loads(adv_file.read_text(encoding="utf-8"))
            vc = adv_data.get("verifiedCritiques") or []
            if vc and any(c.get("defense") for c in vc[:3]):
                adv_critiques = vc
                loaded_ok = True
        except Exception:
            adv_critiques = []
    if not loaded_ok:
        try:
            from automation.adversarial_critique_engine import discover_and_verify_critiques
            adv_data = discover_and_verify_critiques(pid, pols_by_id)
            adv_critiques = adv_data.get("verifiedCritiques") or []
        except Exception as exc:
            log(f"  Aviso motor adversarial ({pid}): {exc}")

    mandatory = MANDATORY_TOPICS.get(pid) or {}
    if mandatory.get("extra_cons_query"):
        enrich_side(nb_id, mandatory["extra_cons_query"])

    prioritized_cons_hint = "; ".join(
        f"[P{c.get('priority', 5)}] {c.get('critique', '')[:120]}"
        + (f" (Defensa afín: {c['defense'][:95]})" if c.get("defense") else "")
        for c in adv_critiques[:5]
    )
    cons_requirement = " | ".join(x for x in (mandatory.get("cons", ""), prioritized_cons_hint) if x) or (
        "Críticas documentadas, costos de gestión, contradicciones y causas judiciales si existen"
    )

    def _query_inventory() -> dict:
        prompt = (
            f"Actuá como editor jefe riguroso de 'A Quién Voto' (Argentina). "
            f"Sobre {name} ({role}), armá un inventario estrictamente equilibrado 50/50 en JSON válido "
            f"(sin citas [1], sin mencionar 'cuaderno' ni 'VotoClaro'): "
            f"- 'pros': exactamente 5 logros, medidas defendidas o argumentos a favor verificables con fuente; "
            f"- 'cons': exactamente 5 críticas fuertes, deudas, errores de gestión, contradicciones PROPIAS o causas judiciales "
            f"(diferenciando con rigor condena firme vs. causa apelada/en trámite; nunca atribuirle como culpa propia cifras del gobierno actual si es opositor). "
            f"Temas obligatorios a favor si aplican: {mandatory.get('pros', 'Trayectoria y propuestas verificables')}. "
            f"Críticas verificadas y priorizadas por el espectro opositor que NO podés omitir: {cons_requirement[:950]}. "
            f'ESQUEMA EXACTO: {{"pros":["punto con dato y fuente"],"cons":["crítica concreta con dato y fuente"]}}'
        )
        raw = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=180)
        return parse_nlm_json(raw)

    inv = _query_inventory()
    pros = [str(x).strip() for x in (inv.get("pros") or []) if str(x).strip()]
    cons = [str(x).strip() for x in (inv.get("cons") or []) if str(x).strip()]

    # Si falta equilibrio en alguno de los dos lados (<4 puntos), sale a buscar más fuentes antes de grabar
    if len(cons) < 4:
        log(f"  Desbalance detectado ({len(pros)} pros / {len(cons)} cons): buscando más fuentes críticas...")
        enrich_side(nb_id, f"{name} criticas errores gestion contradicciones causas judiciales datos oficiales Argentina")
        inv = _query_inventory()
        pros = [str(x).strip() for x in (inv.get("pros") or []) if str(x).strip()]
        cons = [str(x).strip() for x in (inv.get("cons") or []) if str(x).strip()]
    if len(pros) < 4:
        log(f"  Desbalance detectado ({len(pros)} pros / {len(cons)} cons): buscando más fuentes de logros/propuestas...")
        enrich_side(nb_id, f"{name} logros gestion propuestas proyectos aprobados defensa argumentos Argentina")
        inv = _query_inventory()
        pros = [str(x).strip() for x in (inv.get("pros") or []) if str(x).strip()]
        cons = [str(x).strip() for x in (inv.get("cons") or []) if str(x).strip()]

    log(f"  Balance auditado para {pid}: {len(pros)} pros / {len(cons)} cons.")
    return {"pros": pros[:5], "cons": cons[:5]}


def generate_rioplatense_dialogue(nb_id: str, pid: str, name: str, role: str, inv: dict) -> list[dict]:
    pros_txt = "\n".join(f"- {p[:170]}" for p in inv["pros"][:5])
    cons_txt = "\n".join(f"- {c[:170]}" for c in inv["cons"][:5])

    prompt = (
        f"Escribí un guión de podcast periodístico en ESPAÑOL RIOPLATENSE DE ARGENTINA "
        f"(voseo argentino: vos, mirá, fijate, tenés, acá; cero modismos mexicanos ni de España) "
        f"para 'A Quién Voto' sobre {name} ({role}), entre Tomás (M) y Elena (F).\n"
        f"REGLAS:\n"
        f"1) 28 a 32 turnos de 35 a 60 palabras (~8 a 11 min).\n"
        f"2) EQUILIBRIO 50/50 DIALÉCTICO: por cada crítica fuerte que tire uno, el otro debe plantear también el descargo/defensa oficialista o afín con datos, y viceversa. Ni propaganda ni linchamiento.\n"
        f"2b) RIGOR MACRO: prohibido tirar cifras aisladas sin contexto (aclarar devaluación inicial dic-2023 al citar inflación 2023; distinguir reservas brutas vs. netas y su origen; distinguir superávit caja vs. devengado; prohibido decir 'sin emisión' en abstracto: diferenciar asistencia directa al Tesoro vs. expansión de base monetaria y pasivos/intereses capitalizados).\n"
        f"2c) CIERRE WEB: cerrar invitando a 'la página web triple doble ve, punto aquienvoto, punto com, punto ar'.\n"
        f"2d) FUENTES PRIMARIAS: citá siempre las fuentes primarias (INDEC, BCRA, Presupuesto Abierto, OPC, IARAF, CSJN, CIJ, SRT); evitá citar a Chequeado salvo que no exista ninguna otra fuente primaria.\n"
        f"3) Incluí TODOS estos puntos con sus fuentes (INDEC, BCRA, OPC, FMI, SIPA, CIJ, Congreso):\n"
        f"PROS:\n{pros_txt}\n\n"
        f"CRÍTICAS:\n{cons_txt}\n\n"
        f"4) Nunca digas 'VotoClaro', 'en el cuaderno' ni citas [1].\n"
        f'SOLO JSON válido: {{"turns":[{{"speaker":"M|F","text":"texto rioplatense"}}]}}'
    )

    last_err = None
    for attempt in range(1, 4):
        try:
            raw = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=220)
            parsed = parse_nlm_json(raw)
            turns = parsed.get("turns") or []
            clean = []
            for t in turns:
                if not isinstance(t, dict):
                    continue
                sp = "F" if str(t.get("speaker", "")).upper().startswith("F") else "M"
                tx = re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(t.get("text") or "")).strip()
                tx = re.sub(r"Voto\s*Claro", "A Quién Voto", tx, flags=re.I)
                tx = re.sub(r"en el cuaderno", "en las fuentes públicas", tx, flags=re.I)
                if len(tx) > 10:
                    clean.append({"speaker": sp, "text": tx})
            if len(clean) >= 12:
                return clean
            raise ValueError(f"Muy pocas intervenciones ({len(clean)})")
        except Exception as exc:
            last_err = exc
            log(f"  Intento guión {attempt}/3 falló ({pid}): {exc}")
            time.sleep(8 * attempt)
    raise RuntimeError(f"No se pudo generar guión rioplatense para {pid}: {last_err}")


async def synthesize_turns_to_mp3(turns: list[dict], out_mp3: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        part_files = []
        silence_file = tmp_path / "pause.mp3"
        # Pausa natural de 260ms entre turnos
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "lavfi",
                "-i",
                "anullsrc=r=24000:cl=mono",
                "-t",
                "0.26",
                "-q:a",
                "9",
                "-acodec",
                "libmp3lame",
                str(silence_file),
            ],
            check=True,
            capture_output=True,
        )

        for idx, turn in enumerate(turns):
            voice = VOICE_FEMALE if turn["speaker"] == "F" else VOICE_MALE
            part = tmp_path / f"turn_{idx:03d}.mp3"
            comm = edge_tts.Communicate(turn["text"], voice, rate="+2%")
            await comm.save(str(part))
            part_files.append(part)
            if idx < len(turns) - 1:
                part_files.append(silence_file)

        concat_list = tmp_path / "list.txt"
        concat_list.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in part_files),
            encoding="utf-8",
        )
        out_mp3.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_list),
                "-c:a",
                "libmp3lame",
                "-b:a",
                "96k",
                "-ar",
                "44100",
                str(out_mp3),
            ],
            check=True,
            capture_output=True,
            timeout=240,
        )


def probe_duration_sec(audio_path: Path) -> float:
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        capture_output=True,
        text=True,
        timeout=20,
    )
    return round(float((proc.stdout or "0").strip()), 2)


def update_audio_index(pid: str, mp3_path: Path) -> float:
    dur = probe_duration_sec(mp3_path)
    digest = hashlib.sha256(mp3_path.read_bytes()).hexdigest()[:16]
    idx = json.loads(AUDIO_INDEX_PATH.read_text(encoding="utf-8")) if AUDIO_INDEX_PATH.exists() else {}
    entry = idx.setdefault(pid, {})
    entry["global"] = {
        "url": f"/audio/{pid}/global.mp3",
        "durationSec": dur,
        "hash": digest,
        "format": "rioplatense_50_50",
    }
    AUDIO_INDEX_PATH.write_text(json.dumps(idx, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return dur


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", type=str, default="", help="Procesar un solo politicianId.")
    parser.add_argument("--limit", type=int, default=3, help="Máximo de podcasts en esta corrida.")
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pols = {p["id"]: p for p in (seed.get("politicians") or []) if isinstance(p, dict) and p.get("id")}
    idx = json.loads(AUDIO_INDEX_PATH.read_text(encoding="utf-8")) if AUDIO_INDEX_PATH.exists() else {}
    state = json.loads(STATE_PATH.read_text(encoding="utf-8")) if STATE_PATH.exists() else {}

    targets = [args.only.strip()] if args.only.strip() else PRIORITY_ORDER
    done = 0

    for pid in targets:
        if done >= args.limit:
            break
        existing_fmt = ((idx.get(pid) or {}).get("global") or {}).get("format")
        if not args.only and existing_fmt == "rioplatense_50_50":
            log(f"[SKIP] {pid} ya tiene podcast rioplatense 50/50.")
            continue

        pol = pols.get(pid) or {}
        name = pol.get("name") or pid
        role = pol.get("role") or "Dirigente político"
        nb_id = str((((pol.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
        if not nb_id:
            log(f"[WARN] {pid} sin notebook_id.")
            continue

        log(f"=== [PODCAST RIOPLATENSE 50/50] {pid} ({name}) ===")
        try:
            inv = audit_balance_50_50(nb_id, pid, name, role, pols)
            turns = generate_rioplatense_dialogue(nb_id, pid, name, role, inv)
            SCRIPTS_DIR.mkdir(parents=True, exist_ok=True)
            (SCRIPTS_DIR / f"{pid}.json").write_text(
                json.dumps({"inventory": inv, "turns": turns}, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
            out_mp3 = AUDIO_DIR / pid / "global.mp3"
            log(f"  Sintetizando {len(turns)} intervenciones en voces argentinas ({VOICE_MALE} + {VOICE_FEMALE})...")
            asyncio.run(synthesize_turns_to_mp3(turns, out_mp3))
            dur = update_audio_index(pid, out_mp3)
            done += 1
            state[pid] = {
                "status": "done",
                "format": "rioplatense_50_50",
                "turns": len(turns),
                "durationSec": dur,
                "sizeBytes": out_mp3.stat().st_size,
                "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
            STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
            STATE_PATH.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
            log(f"[OK] {pid} podcast rioplatense 50/50 listo: {dur:.1f}s ({out_mp3.stat().st_size // 1024} KB).")
        except Exception as exc:
            log(f"[ERROR] {pid}: {exc}")
            state[pid] = {"status": "error", "error": str(exc)[:300]}
            STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
            STATE_PATH.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")

        time.sleep(8)

    log(f"Corrida finalizada. Podcasts rioplatenses 50/50 generados: {done}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
