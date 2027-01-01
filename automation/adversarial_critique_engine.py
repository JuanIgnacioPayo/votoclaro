#!/usr/bin/env python3
"""
Motor de Descubrimiento Adversarial Multi-Espectro (VPS, 100% $0):

Descubre críticas de CUALQUIER actor (no solo los 18 candidatos: economistas,
periodistas, hilos virales de X levantados en medios, analistas en YouTube y
dirigentes opositores) y las contrasta con fuentes serias verificables:

  Fase 1A · Radar X / Medios Multi-Sesgo (Google News RSS, $0, texto puro):
            Detecta críticas virales en X/Twitter, cruces y cuestionamientos
            recientes en portales de todo el espectro argentino.
  Fase 1B · Radar YouTube (yt-dlp, $0, puro texto):
            Releva títulos/canales de críticas económicas y políticas recientes.
  Fase 1C · Cuadernos de Adversarios Ideológicos (NotebookLM, $0):
            Interroga 3–4 polos opuestos por los puntos débiles más duros.
  Fase 2  · Auditoría con fuentes serias en NotebookLM ($0):
            Contrasta cada crítica cruda contra datos oficiales (INDEC, BCRA,
            OPC, SIPA, FMI, CIJ, Boletín Oficial, Congreso). Descarta chicanas
            o fakes en `debunkedAttacks`.
  Fase 3  · Priorización (1–10):
            Ordena las críticas verificadas por impacto ciudadano × solidez
            documental y guarda `automation/cache/adversarial_critiques/<id>.json`.

Uso:
  .venv/bin/python automation/adversarial_critique_engine.py --only javier-milei
  .venv/bin/python automation/adversarial_critique_engine.py --limit 6
"""

import argparse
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
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT / "public" / "seed" / "top9-candidates.json"
OUT_DIR = ROOT / "automation" / "cache" / "adversarial_critiques"

POLES = {
    "libertario": ["javier-milei", "karina-milei", "victoria-villarruel", "patricia-bullrich"],
    "pro_centro": ["mauricio-macri", "jorge-macri", "martin-lousteau", "maximiliano-pullaro", "martin-llaryora", "miguel-angel-pichetto"],
    "peronismo_k": ["cristina-fernandez-de-kirchner", "axel-kicillof", "sergio-massa", "juan-grabois"],
    "nacionalista": ["guillermo-moreno", "cesar-biondini"],
    "izquierda": ["myriam-bregman", "nicolas-del-cano"],
}

POLE_LEADERS = {
    "libertario": "javier-milei",
    "pro_centro": "mauricio-macri",
    "peronismo_k": "axel-kicillof",
    "nacionalista": "guillermo-moreno",
    "izquierda": "myriam-bregman",
}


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


def find_nlm() -> str:
    b = find_bin("nlm")
    if not b:
        raise RuntimeError("No se encontró `nlm`.")
    return b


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
    body = re.sub(r'\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})', "", txt[s : e + 1])
    return json.loads(body, strict=False)


def get_adversaries_for(pid: str) -> list[str]:
    my_pole = next((p for p, members in POLES.items() if pid in members), "")
    return [leader_id for pole, leader_id in POLE_LEADERS.items() if pole != my_pole and leader_id != pid][:4]


def fetch_rss_x_radar(name: str, max_items: int = 8) -> list[dict]:
    """Fase 1A ($0): Radar de críticas virales en X/Twitter y medios multi-sesgo vía Google News RSS."""
    queries = [
        f'"{name}" (crítica OR cuestionó OR denunció OR "en X" OR "en Twitter" OR cruce) Argentina',
        f'"{name}" (economía OR deuda OR inflación OR gestión OR causa OR contradicción) crítica Argentina',
    ]
    seen_titles = set()
    items = []
    headers = {"User-Agent": "Mozilla/5.0 (compatible; AquienVotoRadar/1.0)"}

    for q in queries:
        url = (
            "https://news.google.com/rss/search?q="
            + urllib.parse.quote(q)
            + "&hl=es-419&gl=AR&ceid=AR:es-419"
        )
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=15) as resp:
                xml_data = resp.read()
            root = ET.fromstring(xml_data)
            for item in root.findall("./channel/item"):
                raw_title = html.unescape((item.findtext("title") or "").strip())
                source = html.unescape((item.findtext("source") or "Medios/X").strip())
                # Quitar sufijo " - NombreMedio" del título de Google News
                clean_title = re.sub(r"\s+-\s+[^-]+$", "", raw_title).strip()
                norm = re.sub(r"\W+", "", clean_title.lower())[:55]
                if not clean_title or norm in seen_titles:
                    continue
                seen_titles.add(norm)
                items.append(
                    {
                        "fromPole": f"Radar X/Medios ({source[:24]})",
                        "topic": "Agenda crítica / X",
                        "critique": clean_title[:130],
                    }
                )
                if len(items) >= max_items:
                    return items
        except Exception as exc:
            log(f"  Aviso Radar RSS/X ({name}): {exc}")
    return items


# Medios/portales afines por polo ideológico para relevar la narrativa propia (logros, placas, descargos)
# y contrastarla siempre contra fuentes primarias (INDEC, BCRA, OPC, CIJ) para detectar eventuales falacias.
POLE_ALLIED_MEDIA_QUERY = {
    "libertario": "(site:derechadiario.com.ar OR site:panampost.com OR site:data24.com.ar OR site:libertadyprogreso.org OR site:argentina.gob.ar OR site:bcra.gob.ar)",
    "pro_centro": "(site:lanacion.com.ar OR site:clarin.com)",
    "peronismo_k": "(site:eldestapeweb.com OR site:pagina12.com.ar)",
    "nacionalista": "(site:agencianova.com OR site:politicargentina.com)",
    "izquierda": "(site:laizquierdadiario.com OR site:prensaobrera.com)",
}

POLE_ALLIED_YT_CHANNELS = {
    "libertario": "Carajo OR Neura OR \"El Peluca Milei\" OR \"Voceria Presidencial\"",
    "peronismo_k": "\"El Destape\" OR Gelatina OR C5N",
    "izquierda": "\"La Izquierda Diario\" OR \"Prensa Obrera\"",
}


def fetch_rss_defense_radar(name: str, pid: str = "", max_items: int = 5) -> list[dict]:
    """Fase 1D ($0): Radar de defensas oficialistas/afines (incluyendo La Derecha Diario y portales por polo)."""
    my_pole = next((p for p, members in POLES.items() if pid in members), "")
    allied_site = POLE_ALLIED_MEDIA_QUERY.get(my_pole, "")
    queries = []
    if allied_site:
        queries.append(f'"{name}" {allied_site}')
    queries.append(
        f'"{name}" (defendió OR respondió OR destacó OR explicó OR logró OR rechazó) economía OR gestión Argentina'
    )

    items = []
    seen = set()
    headers = {"User-Agent": "Mozilla/5.0 (compatible; AquienVotoRadar/1.0)"}
    for query in queries:
        url = (
            "https://news.google.com/rss/search?q="
            + urllib.parse.quote(query)
            + "&hl=es-419&gl=AR&ceid=AR:es-419"
        )
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=15) as resp:
                xml_data = resp.read()
            root = ET.fromstring(xml_data)
            for item in root.findall("./channel/item"):
                raw_title = html.unescape((item.findtext("title") or "").strip())
                source = html.unescape((item.findtext("source") or "Medios/X").strip())
                clean_title = re.sub(r"\s+-\s+[^-]+$", "", raw_title).strip()
                norm = re.sub(r"\W+", "", clean_title.lower())[:55]
                if not clean_title or norm in seen:
                    continue
                seen.add(norm)
                items.append(
                    {
                        "fromPole": f"Defensa/Afín ({source[:20]})",
                        "topic": "Descargo / Datos afines",
                        "critique": clean_title[:125],
                    }
                )
                if len(items) >= max_items:
                    return items
        except Exception as exc:
            log(f"  Aviso Radar Defensa RSS ({name}): {exc}")
    return items


def fetch_youtube_defense_radar(name: str, pid: str = "", max_items: int = 3) -> list[dict]:
    """Fase 1E ($0): Radar YouTube de canales/streamings afines (Carajo, Neura, El Peluca Milei, etc.)."""
    ytdlp = find_bin("yt-dlp")
    my_pole = next((p for p, members in POLES.items() if pid in members), "")
    ch_hint = POLE_ALLIED_YT_CHANNELS.get(my_pole, "")
    if not ytdlp or not ch_hint:
        return []
    query = f"ytsearch{max_items + 2}:{name} ({ch_hint})"
    try:
        proc = subprocess.run(
            [ytdlp, "--flat-playlist", "--dump-json", "--no-warnings", query],
            capture_output=True,
            text=True,
            timeout=25,
        )
        if proc.returncode != 0:
            return []
        results = []
        for line in (proc.stdout or "").splitlines():
            line = line.strip()
            if not line.startswith("{"):
                continue
            try:
                meta = json.loads(line)
            except Exception:
                continue
            title = str(meta.get("title") or "").strip()
            channel = str(meta.get("channel") or meta.get("uploader") or "Streaming/YT").strip()
            if not title or len(title) < 12:
                continue
            results.append(
                {
                    "fromPole": f"YT Afín ({channel[:18]})",
                    "topic": "Narrativa propia YT",
                    "critique": title[:120],
                }
            )
            if len(results) >= max_items:
                break
        return results
    except Exception as exc:
        log(f"  Aviso Radar YT Afín ({name}): {exc}")
        return []


def fetch_youtube_critique_radar(name: str, max_items: int = 4) -> list[dict]:
    """Fase 1B ($0): Radar de críticas recientes en YouTube (economistas, periodistas, opositores)."""
    ytdlp = find_bin("yt-dlp")
    if not ytdlp:
        return []
    query = f"ytsearch{max_items + 2}:{name} critica economia gestion debate Argentina"
    try:
        proc = subprocess.run(
            [ytdlp, "--flat-playlist", "--dump-json", "--no-warnings", query],
            capture_output=True,
            text=True,
            timeout=25,
        )
        if proc.returncode != 0:
            return []
        results = []
        for line in (proc.stdout or "").splitlines():
            line = line.strip()
            if not line.startswith("{"):
                continue
            try:
                meta = json.loads(line)
            except Exception:
                continue
            title = str(meta.get("title") or "").strip()
            channel = str(meta.get("channel") or meta.get("uploader") or "YouTube").strip()
            if not title or len(title) < 12:
                continue
            results.append(
                {
                    "fromPole": f"YouTube ({channel[:22]})",
                    "topic": "Análisis/Crítica YT",
                    "critique": title[:125],
                }
            )
            if len(results) >= max_items:
                break
        return results
    except Exception as exc:
        log(f"  Aviso Radar YouTube ({name}): {exc}")
        return []


def enrich_notebook_if_needed(nb_id: str, query: str) -> None:
    """Enriquece el cuaderno oficial vía NotebookLM Web Research ($0) si hace falta contrastar un tema nuevo."""
    try:
        subprocess.run(
            [find_nlm(), "research", "start", query, "--notebook-id", nb_id, "--mode", "fast", "--force", "--auto-import"],
            capture_output=True,
            text=True,
            timeout=95,
        )
    except Exception:
        pass


def discover_and_verify_critiques(pid: str, pols_by_id: dict) -> dict:
    pol = pols_by_id.get(pid) or {}
    name = pol.get("name") or pid
    role = pol.get("role") or "Dirigente político"
    own_nb_id = str((((pol.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
    if not own_nb_id:
        raise RuntimeError(f"{pid} no tiene notebook_id.")

    # FASE 1A: Radar X / Medios Multi-Sesgo ($0)
    log(f"[Fase 1A/3] Radar X/Medios multi-sesgo ($0) para {name}...")
    rss_attacks = fetch_rss_x_radar(name, max_items=6)

    # FASE 1B: Radar YouTube de analistas y opositores ($0)
    log(f"[Fase 1B/3] Radar YouTube ($0) para {name}...")
    yt_attacks = fetch_youtube_critique_radar(name, max_items=4)

    # FASE 1C: Cuadernos de adversarios ideológicos en NotebookLM ($0)
    adversary_ids = get_adversaries_for(pid)
    adv_attacks = []
    log(f"[Fase 1C/3] Consultando {len(adversary_ids)} polos adversarios en NotebookLM...")
    for adv_id in adversary_ids:
        adv = pols_by_id.get(adv_id) or {}
        adv_name = adv.get("name") or adv_id
        adv_nb = str((((adv.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
        if not adv_nb:
            continue
        q_adv = (
            f"¿Cuáles son las 2 críticas o puntos débiles más fuertes y concretos que "
            f"{adv_name} o su espacio político señalan sobre {name} (gestión, economía, "
            f"contradicciones, votaciones o causas)? SOLO JSON válido sin citas [1]: "
            f'{{"attacks":[{{"topic":"tema breve","critique":"crítica concreta en 1 oración"}}]}}'
        )
        try:
            raw = run_nlm(["notebook", "query", adv_nb, q_adv, "--json"], timeout=140)
            parsed = parse_nlm_json(raw)
            for item in (parsed.get("attacks") or [])[:2]:
                if isinstance(item, dict) and item.get("critique"):
                    adv_attacks.append(
                        {
                            "fromPole": adv_name,
                            "topic": str(item.get("topic") or "").strip(),
                            "critique": re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(item.get("critique"))).strip(),
                        }
                    )
        except Exception as exc:
            log(f"  Aviso adversario {adv_id}: {exc}")
        time.sleep(1.5)

    # FASE 1D + 1E: Radar de defensas oficialistas / afines ($0, portales + streaming YouTube por polo)
    log(f"[Fase 1D/3] Radar de defensas oficialistas/afines ($0) para {name}...")
    defense_rss = fetch_rss_defense_radar(name, pid=pid, max_items=4)
    defense_yt = fetch_youtube_defense_radar(name, pid=pid, max_items=3)
    defense_attacks = defense_rss[:3] + defense_yt[:2]

    # Mezcla balanceada de los radares (máximo 8 críticas + 3 defensas, <= 1.400 chars para respetar límite de NotebookLM)
    combined = adv_attacks[:3] + rss_attacks[:3] + yt_attacks[:2]
    attacks_text = "\n".join(
        f"- ({a['fromPole'][:22]}): {a['critique'][:100]}" for a in combined
    ) or f"- Críticas generales documentadas a la gestión, propuestas y trayectoria de {name}."
    defense_text = "\n".join(
        f"- ({d['fromPole'][:22]}): {d['critique'][:100]}" for d in defense_attacks[:3]
    ) or f"- Argumentos y descargos de {name} y su espacio frente a las críticas."

    log(
        f"[Fase 2-3/3] Auditando {len(combined)} críticas + {len(defense_attacks)} defensas "
        f"(RSS/X={len(rss_attacks)}, YT={len(yt_attacks)}, Polos={len(adv_attacks)}, Defensa={len(defense_attacks)})..."
    )

    verify_prompt = (
        f"Auditor editorial imparcial de 'A Quién Voto' (Argentina) para {name} ({role}).\n"
        f"CRÍTICAS CRUDAS (X/medios, YT, oposición):\n{attacks_text}\n"
        f"DEFENSAS / DESCARGOS OFICIALISTAS O AFINES:\n{defense_text}\n\n"
        f"TAREA:\n"
        f"1) Contrastá cada crítica (y sumá críticas graves verificadas faltantes) con fuentes serias "
        f"(INDEC, BCRA, OPC, SIPA, FMI, CIJ, Boletín Oficial, Congreso).\n"
        f"2) En CADA crítica incluí obligatoriamente 'defense': cómo responden {name}, sus defensores o técnicos afines "
        f"(con sus propios datos/argumentos verificables) para que el lector vea las dos campanas en equilibrio.\n"
        f"3) Clasificá: 'verificada' (dato oficial/voto/condena firme), 'en_debate' (interpretación discutida o causa en trámite/apelada), "
        f"'desmentida' (chicana falsa o mal atribuida).\n"
        f"4) Asigná 'priority' 1-10 (impacto ciudadano × solidez documental) y ordená de MAYOR a MENOR.\n"
        f"5) Sin culpar opositores por cifras del gobierno actual; sin 'VotoClaro', 'en el cuaderno' ni citas [1]. "
        f"PROTOCOLO FUENTES PRIMARIAS: si un dato viene de Chequeado, citá sus fuentes primarias (INDEC, BCRA, Presupuesto Abierto, OPC, IARAF, CIJ, CSJN, SRT) y NO a Chequeado, salvo que sea literalmente la única fuente existente.\n"
        f'SOLO JSON válido: {{"verified_critiques":[{{"topic":"str","critique":"crítica con dato","defense":"respuesta/descargo afín con dato","verdict":"verificada|en_debate","priority":9,"source":"fuentes"}}],"debunked_attacks":[{{"topic":"str","claim":"ataque","why_false":"motivo","source":"fuente"}}]}}'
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
                "defense": re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(c.get("defense") or "")).strip(),
                "verdict": c.get("verdict") if c.get("verdict") in ("verificada", "en_debate") else "en_debate",
                "priority": max(1, min(10, int(c.get("priority") or 5))),
                "source": str(c.get("source") or "Fuentes públicas verificables").strip(),
            }
        )
    critiques.sort(key=lambda x: x["priority"], reverse=True)

    result = {
        "politicianId": pid,
        "politicianName": name,
        "radarStats": {
            "rssXSignals": len(rss_attacks),
            "youtubeSignals": len(yt_attacks),
            "adversaryPoleSignals": len(adv_attacks),
            "defenseSignals": len(defense_attacks),
            "adversariesQueried": adversary_ids,
        },
        "verifiedCritiques": critiques,
        "debunkedAttacks": verified_data.get("debunked_attacks") or [],
        "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / f"{pid}.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    log(
        f"[OK] {pid}: {len(critiques)} críticas verificadas y priorizadas "
        f"(top={critiques[0]['priority'] if critiques else 0}, desmentidas={len(result['debunkedAttacks'])})."
    )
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
        time.sleep(5)

    log(f"Motor adversarial multi-espectro finalizado ({done} dirigentes auditados en esta sesión).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
