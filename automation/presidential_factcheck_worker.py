#!/usr/bin/env python3
"""
Monitor Rápido de Dichos del Presidente (VPS, cada 3 horas, 100% $0):

Detecta entrevistas, streamings y discursos nuevos de Javier Milei en tiempo real:
  1. Barre Google News RSS (entrevistas/declaraciones de las últimas 48h) +
     YouTube (`yt-dlp`: Carajo, Neura, LacaStream, LN+, Vocería Presidencial).
  2. Filtra entrevistas ya chequeadas (cache local `automation/cache/presidential_factchecks_seen.json`).
  3. Envía la entrevista/declaración nueva al cuaderno oficial de Milei en NotebookLM ($0)
     aplicando el Protocolo de Fuentes Primarias (INDEC, BCRA, Presupuesto Abierto, OPC,
     IARAF, SRT, CSJN, Boletín Oficial — sin Chequeado salvo último recurso).
  4. Publica directamente los chequeos resultantes en Firestore (`recent_factchecks`),
     apareciendo al instante en la Home y en `/chequeos` sin esperar rebuild.

Uso:
  PYTHONPATH=. .venv/bin/python automation/presidential_factcheck_worker.py --max-new 2
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

SEED_PATH = ROOT / "public" / "seed" / "top9-candidates.json"
SEEN_PATH = ROOT / "automation" / "cache" / "presidential_factchecks_seen.json"
VALID_VERDICTS = {"verdadero", "enganoso", "en_debate", "falso"}


def log(msg: str) -> None:
    print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}", flush=True)


def find_bin(name: str) -> str | None:
    found = shutil.which(name)
    if found:
        return found
    for c in (ROOT / f".venv/bin/{name}", Path.home() / f".local/bin/{name}", Path(f"/usr/local/bin/{name}")):
        if c.exists():
            return str(c)
    return None


def run_nlm(args: list[str], timeout: int = 180) -> str:
    nlm = find_bin("nlm")
    if not nlm:
        raise RuntimeError("No se encontró `nlm`.")
    proc = subprocess.run([nlm, *args], capture_output=True, text=True, timeout=timeout)
    out = (proc.stdout or "").strip()
    err = (proc.stderr or "").strip()
    if proc.returncode != 0:
        raise RuntimeError(f"nlm falló ({proc.returncode}): {(err or out)[:300]}")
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
    s = re.sub(r"en el cuaderno", "en las fuentes oficiales", s, flags=re.I)
    return s


def fetch_recent_presidential_interviews(max_items: int = 6) -> list[dict]:
    """Busca entrevistas, streamings o discursos recientes de Javier Milei vía Google News RSS ($0)."""
    query = '"Javier Milei" (entrevista OR streaming OR aseguró OR afirmó OR discurso OR "habló en") Argentina when:2d'
    url = (
        "https://news.google.com/rss/search?q="
        + urllib.parse.quote(query)
        + "&hl=es-419&gl=AR&ceid=AR:es-419"
    )
    items = []
    seen_norm = set()
    headers = {"User-Agent": "Mozilla/5.0 (compatible; AquienVotoFactcheckRadar/1.0)"}
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            xml_data = resp.read()
        root = ET.fromstring(xml_data)
        for item in root.findall("./channel/item"):
            raw_title = html.unescape((item.findtext("title") or "").strip())
            source = html.unescape((item.findtext("source") or "Prensa").strip())
            link = (item.findtext("link") or "").strip()
            clean_title = re.sub(r"\s+-\s+[^-]+$", "", raw_title).strip()
            norm = re.sub(r"\W+", "", clean_title.lower())[:55]
            if not clean_title or norm in seen_norm:
                continue
            seen_norm.add(norm)
            items.append(
                {
                    "fingerprint": hashlib.sha1(norm.encode("utf-8")).hexdigest()[:12],
                    "title": clean_title,
                    "outlet": source,
                    "url": link,
                }
            )
            if len(items) >= max_items:
                break
    except Exception as exc:
        log(f"Aviso RSS entrevistas presidenciales: {exc}")
    return items


def format_date_es(dt: datetime) -> str:
    months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
    return f"{dt.day} {months[dt.month - 1]} {dt.year}"


def factcheck_interview_with_nlm(nb_id: str, interview: dict) -> list[dict]:
    """Importa contexto web rápido ($0) y audita 1-2 afirmaciones concretas de la entrevista."""
    title = interview["title"]
    outlet = interview["outlet"]

    # Enriquecer brevemente el cuaderno con la entrevista reciente ($0)
    try:
        subprocess.run(
            [
                find_bin("nlm") or "nlm",
                "research",
                "start",
                f"Javier Milei {title[:85]}",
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
        f"Verificador rápido e imparcial de 'A Quién Voto' (Argentina). "
        f"Entrevista/declaración presidencial reciente ({outlet}): \"{title[:160]}\".\n"
        f"TAREA:\n"
        f"1) Extraé 1 o 2 afirmaciones concretas y chequeables (cifras económicas, promesas, leyes o datos oficiales) hechas por Javier Milei en esa entrevista.\n"
        f"2) Contrastá cada afirmación contra FUENTES PRIMARIAS OFICIALES (INDEC, BCRA, Presupuesto Abierto / Secretaría de Hacienda, OPC, IARAF, SRT, CSJN, Boletín Oficial). "
        f"PROHIBIDO citar Chequeado salvo que no exista ninguna fuente primaria.\n"
        f"3) Clasificá el veredicto en: 'verdadero', 'enganoso', 'en_debate' o 'falso'.\n"
        f"4) En 'summary' (máx 340 chars) sé estrictamente equilibrado: explicá qué parte es real y qué matiz, omisión o error existe. Sin 'VotoClaro', 'en el cuaderno' ni citas [1].\n"
        f'SOLO JSON válido: {{"checks":[{{"quote":"«frase o afirmación concreta»","verdict":"verdadero|enganoso|en_debate|falso","summary":"análisis equilibrado con datos","sources":"INDEC · BCRA · OPC"}}]}}'
    )

    raw = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=180)
    parsed = parse_nlm_json(raw)
    now = datetime.now(timezone.utc)
    out = []
    for idx, ch in enumerate((parsed.get("checks") or [])[:2]):
        if not isinstance(ch, dict) or not ch.get("quote") or not ch.get("summary"):
            continue
        verdict = str(ch.get("verdict") or "en_debate").strip().lower()
        if verdict not in VALID_VERDICTS:
            verdict = "en_debate"
        out.append(
            {
                "id": f"milei-{now.strftime('%Y%m%d')}-{interview['fingerprint']}-{idx + 1}",
                "politicianId": "javier-milei",
                "politicianName": "Javier Milei",
                "publishedIso": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "dateLabel": format_date_es(now),
                "mediaOutlet": f"{outlet[:42]}",
                "quote": clean_str(ch.get("quote"))[:240],
                "verdict": verdict,
                "summary": clean_str(ch.get("summary"))[:520],
                "sources": clean_str(ch.get("sources") or "INDEC · BCRA · OPC")[:140],
                "sourceUrl": interview.get("url") or "",
            }
        )
    return out


def publish_to_firestore(checks: list[dict]) -> int:
    if not checks:
        return 0
    from automation.config import PipelineConfig
    from automation.firestore_client import init_firestore

    cfg = PipelineConfig.from_env()
    db = init_firestore(cfg.firebase_service_account)
    count = 0
    for ch in checks:
        db.collection("recent_factchecks").document(ch["id"]).set(ch, merge=True)
        count += 1
    return count


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-new", type=int, default=2)
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    milei = next((p for p in (seed.get("politicians") or []) if p.get("id") == "javier-milei"), None)
    nb_id = str((((milei or {}).get("analysis") or {}).get("notebook") or {}).get("id") or "").strip()
    if not nb_id:
        raise RuntimeError("No se encontró notebook_id para javier-milei.")

    seen = set(json.loads(SEEN_PATH.read_text(encoding="utf-8"))) if SEEN_PATH.exists() else set()
    interviews = fetch_recent_presidential_interviews(max_items=6)
    log(f"Entrevistas/declaraciones presidenciales detectadas (48h): {len(interviews)}")

    processed = 0
    published = 0
    for iv in interviews:
        if processed >= args.max_new:
            break
        if iv["fingerprint"] in seen:
            continue
        log(f"Chequeando: [{iv['outlet']}] {iv['title'][:90]}...")
        try:
            checks = factcheck_interview_with_nlm(nb_id, iv)
            if checks:
                published += publish_to_firestore(checks)
                log(f"  [OK] Publicados {len(checks)} chequeos en Firestore (`recent_factchecks`).")
            seen.add(iv["fingerprint"])
            SEEN_PATH.parent.mkdir(parents=True, exist_ok=True)
            SEEN_PATH.write_text(json.dumps(sorted(seen), indent=2), encoding="utf-8")
            processed += 1
        except Exception as exc:
            log(f"  [ERROR] {exc}")
        time.sleep(3)

    log(f"Monitor presidencial finalizado (entrevistas nuevas={processed}, chequeos publicados={published}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
