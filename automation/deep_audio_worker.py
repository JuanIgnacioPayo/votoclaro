#!/usr/bin/env python3
"""
Pipeline verificado (VPS, 100% $0 vía NotebookLM CLI `nlm`) para generar
resúmenes de audio largos (~12–15 min, formato Deep Dive en español) para los
18 dirigentes de A Quién Voto.

Flujo obligatorio en 3 pasos para cada dirigente:
  1. Enriquecimiento previo: busca e importa fuentes verificables faltantes
     (gestión/votos, causas judiciales y chequeos recientes) en su cuaderno NLM.
  2. Corroboración editorial: consulta el cuaderno para armar un brief verificado
     (atribución estricta, distinción entre condena firme vs. causa apelada/en trámite,
     cero meta-texto y marca pública «A Quién Voto»).
  3. Generación y descarga del podcast largo (`deep_dive`, `long`, `es`), conversión
     a MP3 optimizado y actualización de `public/audio/index.json`.

Uso:
  .venv/bin/python automation/deep_audio_worker.py --limit 4
  .venv/bin/python automation/deep_audio_worker.py --only guillermo-moreno
"""

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT / "public" / "seed" / "top9-candidates.json"
AUDIO_DIR = ROOT / "public" / "audio"
AUDIO_INDEX_PATH = AUDIO_DIR / "index.json"
BRIEFS_DIR = ROOT / "automation" / "cache" / "audio_briefs"
STATE_PATH = ROOT / "automation" / "cache" / "deep_audio_state.json"

# Orden de prioridad: primero los dirigentes sin audio largo (>5 min), arrancando por Moreno, Milei y Kicillof
PRIORITY_ORDER = [
    "guillermo-moreno",
    "javier-milei",
    "axel-kicillof",
    "patricia-bullrich",
    "victoria-villarruel",
    "juan-grabois",
    "myriam-bregman",
    "sergio-massa",
    "mauricio-macri",
    "cristina-fernandez-de-kirchner",
    "karina-milei",
    "nicolas-del-cano",
    "jorge-macri",
    "martin-lousteau",
    "maximiliano-pullaro",
    "martin-llaryora",
    "miguel-angel-pichetto",
    "cesar-biondini",
]

# Búsquedas específicas previas para reforzar temas clave antes de grabar el resumen largo
EXTRA_RESEARCH_TOPICS = {
    "guillermo-moreno": [
        "Guillermo Moreno gestion Secretaria de Comercio Interior 2006 2013 superavit INDEC FMI datos",
        "Guillermo Moreno causas judiciales condenas firmes Papel Prensa cotillon causa INDEC apelada CIJ",
    ],
    "javier-milei": [
        "Javier Milei balance gestion 2024 2025 2026 INDEC inflacion pobreza empleo SIPA superavit OPC FMI",
        "Javier Milei causas judiciales LIBRA oro BCRA salarios reales actividad industrial",
    ],
    "axel-kicillof": [
        "Axel Kicillof gestion Provincia de Buenos Aires 2019 2026 presupuesto deuda seguridad educacion salud",
        "Axel Kicillof YPF expropiacion juicio Nueva York Dolar Futuro sobreseimiento trayectoria",
    ],
}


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


def run_nlm(args: list[str], timeout: int = 240) -> str:
    proc = subprocess.run([find_nlm(), *args], capture_output=True, text=True, timeout=timeout)
    out = (proc.stdout or "").strip()
    err = (proc.stderr or "").strip()
    if proc.returncode != 0:
        raise RuntimeError(f"nlm {' '.join(args[:2])} falló ({proc.returncode}): {(err or out)[:450]}")
    return out


def probe_duration_sec(audio_path: Path) -> float:
    ffprobe = shutil.which("ffprobe")
    if not ffprobe or not audio_path.exists():
        return 0.0
    try:
        proc = subprocess.run(
            [
                ffprobe,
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
    except Exception:
        return 0.0


def load_seed_index() -> dict:
    data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pols = data.get("politicians") if isinstance(data, dict) else data
    return {p["id"]: p for p in (pols or []) if isinstance(p, dict) and p.get("id")}


def step1_enrich_sources(nb_id: str, pid: str, name: str, role: str) -> None:
    queries = EXTRA_RESEARCH_TOPICS.get(pid) or [
        f"{name} {role} gestion votaciones Congreso proyectos datos oficiales verificables Argentina",
        f"{name} causas judiciales chequeos archivo declaraciones contradicciones Argentina",
    ]
    for q in queries:
        try:
            log(f"  [Paso 1/3] Buscando e importando fuentes NLM: {q[:72]}...")
            start_out = run_nlm(
                ["research", "start", q, "--notebook-id", nb_id, "--mode", "fast"],
                timeout=90,
            )
            m_task = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", start_out, re.I)
            task_id = m_task.group(1) if m_task else ""
            run_nlm(["research", "status", nb_id, "--max-wait", "45"], timeout=70)
            imp_args = ["research", "import", nb_id]
            if task_id:
                imp_args.append(task_id)
            run_nlm(imp_args, timeout=70)
            time.sleep(4)
        except Exception as exc:
            log(f"  Aviso en enriquecimiento NLM ({pid}): {exc}")


def step2_verify_editorial_brief(nb_id: str, pid: str, name: str, role: str) -> str:
    log(f"  [Paso 2/3] Corroborando hechos, gestión y causas judiciales de {name}...")
    prompt = (
        f"Armá un brief de verificación editorial conciso (máximo 180 palabras) sobre {name} ({role}) "
        f"para guiar un podcast periodístico objetivo de 15 minutos en 'A Quién Voto'. "
        f"Incluí ÚNICAMENTE hechos verificados en las fuentes: "
        f"1) Trayectoria y gestión concreta (o votaciones si no tuvo cargo ejecutivo); "
        f"2) Logros o argumentos a favor con cifras reales; "
        f"3) Críticas documentadas y contradicciones PROPIAS (nunca atribuirle como error propio datos del gobierno actual si es opositor); "
        f"4) Precisión judicial estricta: diferenciar claramente qué tiene condena firme, qué está apelado sin firmeza y qué está sobreseído o en trámite. "
        f"No menciones las palabras 'cuaderno' ni 'VotoClaro'."
    )
    brief = ""
    for attempt in range(1, 3):
        try:
            raw = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=180)
            try:
                parsed = json.loads(raw)
                brief = parsed.get("answer") or parsed.get("response") or raw
            except Exception:
                brief = raw
            brief = re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(brief)).strip()
            brief = re.sub(r"Voto\s*Claro", "A Quién Voto", brief, flags=re.I)
            break
        except Exception as exc:
            log(f"  Intento de brief {attempt}/2 falló ({pid}): {exc}")
            time.sleep(8)

    BRIEFS_DIR.mkdir(parents=True, exist_ok=True)
    (BRIEFS_DIR / f"{pid}.txt").write_text(brief or f"Brief estándar para {name}.", encoding="utf-8")
    return brief[:900]


def step3_generate_and_download_audio(nb_id: str, pid: str, name: str, brief: str) -> Path:
    log(f"  [Paso 3/3] Generando podcast largo (~15 min, $0) en NotebookLM Studio para {name}...")
    focus = (
        f"Podcast periodístico independiente de 'A Quién Voto' en español rioplatense claro, "
        f"profundo y equilibrado sobre {name}. Presentá luces y sombras con datos verificables, "
        f"distinguiendo con rigor hechos comprobados, gestiones, votaciones, mitos desmentidos y "
        f"estado procesal exacto de cualquier causa judicial (nunca presentar una causa apelada o "
        f"en trámite como condena firme). Nunca digas 'VotoClaro' ni 'en el cuaderno'. "
        f"Puntos verificados prioritarios: {brief}"
    )

    create_out = run_nlm(
        [
            "studio",
            "create",
            nb_id,
            "--type",
            "audio",
            "--format",
            "deep_dive",
            "--length",
            "long",
            "--language",
            "es",
            "--focus",
            focus[:1400],
            "--confirm",
        ],
        timeout=120,
    )
    m_art = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", create_out, re.I)
    artifact_id = m_art.group(1) if m_art else ""
    log(f"  Studio create OK ({pid}): artifact_id={artifact_id or 'auto'}")

    # Esperar hasta 12 minutos a que NotebookLM termine de sintetizar el podcast largo
    ready = False
    for poll in range(1, 37):
        time.sleep(20)
        try:
            st_out = run_nlm(["studio", "status", nb_id], timeout=60)
            low = st_out.lower()
            if "completed" in low or "ready" in low:
                # Si tenemos artifact_id, verificamos que aparezca completado
                if not artifact_id or artifact_id.lower() in low:
                    ready = True
                    break
            if "failed" in low and (not artifact_id or artifact_id.lower() in low):
                raise RuntimeError(f"NotebookLM Studio marcó fallo: {st_out[:260]}")
        except Exception as exc:
            log(f"  Poll {poll}/36 aviso ({pid}): {exc}")

    if not ready:
        raise RuntimeError(f"Timeout esperando generación de audio largo para {pid}.")

    tmp_dir = ROOT / "automation" / "cache" / "audio_downloads" / pid
    tmp_dir.mkdir(parents=True, exist_ok=True)
    raw_file = tmp_dir / "deep_dive_raw.m4a"
    dl_args = ["download", "audio", nb_id, "--output", str(raw_file)]
    if artifact_id:
        dl_args.extend(["--id", artifact_id])
    run_nlm(dl_args, timeout=180)

    if not raw_file.exists() or raw_file.stat().st_size < 100_000:
        raise RuntimeError(f"Archivo de audio descargado inválido o muy pequeño para {pid}.")

    out_dir = AUDIO_DIR / pid
    out_dir.mkdir(parents=True, exist_ok=True)
    final_mp3 = out_dir / "global.mp3"

    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(raw_file),
                "-vn",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "96k",
                "-ar",
                "44100",
                str(final_mp3),
            ],
            check=True,
            capture_output=True,
            timeout=180,
        )
    else:
        shutil.copy2(raw_file, final_mp3)

    return final_mp3


def update_audio_index(pid: str, mp3_path: Path) -> float:
    dur = probe_duration_sec(mp3_path)
    digest = hashlib.sha256(mp3_path.read_bytes()).hexdigest()[:16]

    idx = {}
    if AUDIO_INDEX_PATH.exists():
        idx = json.loads(AUDIO_INDEX_PATH.read_text(encoding="utf-8"))

    entry = idx.setdefault(pid, {})
    entry["global"] = {
        "url": f"/audio/{pid}/global.mp3",
        "durationSec": dur,
        "hash": digest,
        "format": "deep_dive_nlm",
    }
    AUDIO_INDEX_PATH.write_text(json.dumps(idx, ensure_ascii=False, indent=2), encoding="utf-8")
    return dur


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=4, help="Máximo de audios largos a generar en esta corrida.")
    parser.add_argument("--only", type=str, default="", help="Procesar solo un politicianId específico.")
    parser.add_argument("--min-long-sec", type=float, default=300.0, help="Si ya dura más de esto (seg), se saltea.")
    args = parser.parse_args()

    log(f"Iniciando Deep Audio Worker ($0 NotebookLM): {find_nlm()}")
    seed_by_id = load_seed_index()
    idx = json.loads(AUDIO_INDEX_PATH.read_text(encoding="utf-8")) if AUDIO_INDEX_PATH.exists() else {}

    state = {}
    if STATE_PATH.exists():
        try:
            state = json.loads(STATE_PATH.read_text(encoding="utf-8"))
        except Exception:
            state = {}

    targets = [args.only.strip()] if args.only.strip() else PRIORITY_ORDER
    generated_count = 0

    for pid in targets:
        if generated_count >= args.limit:
            log(f"Límite de corrida alcanzado ({args.limit} audios). Deteniendo limpiamente.")
            break

        existing_dur = float(((idx.get(pid) or {}).get("global") or {}).get("durationSec") or 0)
        if not args.only and existing_dur >= args.min_long_sec:
            log(f"[SKIP] {pid} ya tiene audio largo ({existing_dur:.0f}s).")
            continue

        pol = seed_by_id.get(pid) or {}
        name = pol.get("name") or pid
        role = pol.get("role") or "Dirigente político"
        nb_id = str((((pol.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
        if not nb_id:
            log(f"[WARN] {pid} sin notebook_id, omitido.")
            continue

        log(f"=== [PROCESANDO AUDIO LARGO] {pid} ({name}) · cuaderno {nb_id[:8]} ===")
        try:
            step1_enrich_sources(nb_id, pid, name, role)
            brief = step2_verify_editorial_brief(nb_id, pid, name, role)
            mp3_path = step3_generate_and_download_audio(nb_id, pid, name, brief)
            dur = update_audio_index(pid, mp3_path)
            generated_count += 1
            state[pid] = {
                "status": "done",
                "durationSec": dur,
                "sizeBytes": mp3_path.stat().st_size,
                "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
            STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
            STATE_PATH.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
            log(f"[OK] {pid} audio largo generado: {dur:.1f}s ({mp3_path.stat().st_size // 1024} KB).")
        except Exception as exc:
            log(f"[ERROR] {pid}: {exc}")
            state[pid] = {"status": "error", "error": str(exc)[:300]}
            STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
            STATE_PATH.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")

        time.sleep(15)

    log(f"Corrida finalizada. Audios largos generados en esta sesión: {generated_count}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
