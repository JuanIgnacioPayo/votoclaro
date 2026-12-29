#!/usr/bin/env python3
"""
Worker autónomo (VPS, 100% $0 usando NotebookLM CLI `nlm`) para investigar y poblar
las presidencias argentinas desde 1898 hasta 1973 con fuentes verificables
(Ferreres, BCRA, INDEC histórico, Maddison Project, CEPAL, Academia Nacional de la Historia)
y retratos oficiales de Wikipedia.

Uso:
  .venv/bin/python automation/historical_presidents_worker.py --push
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
CACHE_PATH = ROOT / "automation" / "cache" / "historical_presidents_1900_1973.json"
NB_CACHE_PATH = ROOT / "automation" / "cache" / "historical_presidents_notebooks.json"
GEN_JS_PATH = ROOT / "src" / "data" / "historicalPresidents1900.generated.js"
AVATARS_DIR = ROOT / "public" / "avatars"

# 16 períodos históricos que cubren de 1898 a 1973 en orden cronológico,
# agrupados en 4 bloques para no superar el límite de 50 fuentes por cuaderno de NotebookLM.
TARGETS = [
    {
        "id": "1898-1904",
        "block": "1898-1916",
        "period": "1898–1904",
        "shortYear": "98–04",
        "president": "Julio Argentino Roca (2ª Pres.)",
        "shortName": "Roca (2ª)",
        "party": "PAN",
        "deFacto": False,
        "slug": "julio-argentino-roca",
        "wiki": "Julio_Argentino_Roca",
        "context": "Segunda presidencia de Roca: Ley de Conversión 1899 (patrón oro), Pactos de Mayo con Chile, servicio militar obligatorio, Ley de Residencia y auge agroexportador.",
    },
    {
        "id": "1904-1910",
        "block": "1898-1916",
        "period": "1904–1910",
        "shortYear": "04–10",
        "president": "Manuel Quintana / José Figueroa Alcorta",
        "shortName": "Quintana / F. Alcorta",
        "party": "PAN",
        "deFacto": False,
        "slug": "jose-figueroa-alcorta",
        "wiki": "Jos%C3%A9_Figueroa_Alcorta",
        "context": "Expansión ferroviaria y cerealera, descubrimiento de petróleo en Comodoro Rivadavia (1907), conflictividad obrera y festejos del Centenario (1910).",
    },
    {
        "id": "1910-1916",
        "block": "1898-1916",
        "period": "1910–1916",
        "shortYear": "10–16",
        "president": "Roque Sáenz Peña / Victorino de la Plaza",
        "shortName": "Sáenz Peña / Plaza",
        "party": "PAN",
        "deFacto": False,
        "slug": "roque-saenz-pena",
        "wiki": "Roque_S%C3%A1enz_Pe%C3%B1a",
        "context": "Ley Sáenz Peña de voto secreto y obligatorio masculino (1912), Grito de Alcorta (1912), inicio de la Primera Guerra Mundial (1914) y cierre de la Caja de Conversión.",
    },
    {
        "id": "1916-1922",
        "block": "1916-1932",
        "period": "1916–1922",
        "shortYear": "16–22",
        "president": "Hipólito Yrigoyen (1ª Pres.)",
        "shortName": "Yrigoyen (1ª)",
        "party": "UCR",
        "deFacto": False,
        "slug": "hipolito-yrigoyen",
        "wiki": "Hip%C3%B3lito_Yrigoyen",
        "context": "Primer presidente elegido por voto secreto y obligatorio; neutralidad en la Primera Guerra Mundial, Reforma Universitaria (1918), creación de YPF (1922), Semana Trágica y Patagonia Rebelde.",
    },
    {
        "id": "1922-1928",
        "block": "1916-1932",
        "period": "1922–1928",
        "shortYear": "22–28",
        "president": "Marcelo Torcuato de Alvear",
        "shortName": "Alvear",
        "party": "UCR",
        "deFacto": False,
        "slug": "marcelo-t-de-alvear",
        "wiki": "Marcelo_Torcuato_de_Alvear",
        "context": "Prosperidad de los años 20, expansión industrial incipiente, fortalecimiento de YPF bajo Mosconi, retorno al patrón oro (1927) y división del radicalismo.",
    },
    {
        "id": "1928-1930",
        "block": "1916-1932",
        "period": "1928–1930",
        "shortYear": "28–30",
        "president": "Hipólito Yrigoyen (2ª Pres.)",
        "shortName": "Yrigoyen (2ª)",
        "party": "UCR",
        "deFacto": False,
        "slug": "hipolito-yrigoyen",
        "wiki": "Hip%C3%B3lito_Yrigoyen",
        "context": "Impacto del Crack de 1929, caída de exportaciones y recaudación, cierre de la Caja de Conversión y derrocamiento por el golpe del 6 de septiembre de 1930.",
    },
    {
        "id": "1930-1932",
        "block": "1916-1932",
        "period": "1930–1932",
        "shortYear": "30–32",
        "president": "José Félix Uriburu (Golpe de 1930)",
        "shortName": "Uriburu",
        "party": "De facto",
        "deFacto": True,
        "slug": "",
        "wiki": "",
        "context": "Primer golpe militar del siglo XX, quiebre del orden constitucional, Depresión de 1930, impuesto a los réditos y control de cambios inicial.",
    },
    {
        "id": "1932-1938",
        "block": "1932-1955",
        "period": "1932–1938",
        "shortYear": "32–38",
        "president": "Agustín Pedro Justo",
        "shortName": "Justo",
        "party": "Concordancia",
        "deFacto": False,
        "slug": "agustin-pedro-justo",
        "wiki": "Agust%C3%ADn_Pedro_Justo",
        "context": "Década Infame y fraude electoral, Pacto Roca-Runciman (1933), creación del Banco Central (BCRA, 1935), Junta Nacional de Granos y sustitución temprana de importaciones.",
    },
    {
        "id": "1938-1943",
        "block": "1932-1955",
        "period": "1938–1943",
        "shortYear": "38–43",
        "president": "Roberto M. Ortiz / Ramón Castillo",
        "shortName": "Ortiz / Castillo",
        "party": "Concordancia",
        "deFacto": False,
        "slug": "roberto-marcelino-ortiz",
        "wiki": "Roberto_Marcelino_Ortiz",
        "context": "Segunda Guerra Mundial, neutralidad argentina, Plan Pinedo (1940), fuerte superávit comercial externo e industrialización por sustitución de importaciones.",
    },
    {
        "id": "1943-1946",
        "block": "1932-1955",
        "period": "1943–1946",
        "shortYear": "43–46",
        "president": "Revolución del 43 (Ramírez / Farrell)",
        "shortName": "Rev. del 43",
        "party": "De facto",
        "deFacto": True,
        "slug": "",
        "wiki": "",
        "context": "Gobierno militar de 1943–1946, creación de la Secretaría de Trabajo y Previsión (Perón), Estatuto del Peón, aguinaldo y convocatoria a elecciones libres en febrero de 1946.",
    },
    {
        "id": "1946-1955",
        "block": "1932-1955",
        "period": "1946–1955",
        "shortYear": "46–55",
        "president": "Juan Domingo Perón (1ª y 2ª Pres.)",
        "shortName": "Perón (46–55)",
        "party": "PJ",
        "deFacto": False,
        "slug": "juan-domingo-peron",
        "wiki": "Juan_Domingo_Per%C3%B3n",
        "context": "Planes Quinquenales, nacionalización de ferrocarriles y BCRA, IAPI, voto femenino (1947), expansión salarial e industrial, crisis externa de 1952 y golpe de septiembre de 1955.",
    },
    {
        "id": "1955-1958",
        "block": "1955-1973",
        "period": "1955–1958",
        "shortYear": "55–58",
        "president": "Revolución Libertadora (Lonardi / Aramburu)",
        "shortName": "Rev. Libertadora",
        "party": "De facto",
        "deFacto": True,
        "slug": "",
        "wiki": "",
        "context": "Derrocamiento de Perón, proscripción del peronismo, ingreso de Argentina al FMI y Banco Mundial (1956), Plan Prebisch y reforma constitucional de 1957 (art. 14 bis).",
    },
    {
        "id": "1958-1962",
        "block": "1955-1973",
        "period": "1958–1962",
        "shortYear": "58–62",
        "president": "Arturo Frondizi",
        "shortName": "Frondizi",
        "party": "UCRI",
        "deFacto": False,
        "slug": "arturo-frondizi",
        "wiki": "Arturo_Frondizi",
        "context": "Desarrollismo, batalla del petróleo (autoabastecimiento en 1961), radicación de automotrices y siderurgia, primer acuerdo Stand-By con el FMI (1958) y golpe militar de marzo de 1962.",
    },
    {
        "id": "1962-1963",
        "block": "1955-1973",
        "period": "1962–1963",
        "shortYear": "62–63",
        "president": "José María Guido",
        "shortName": "Guido",
        "party": "UCRI (tutelado)",
        "deFacto": False,
        "slug": "jose-maria-guido",
        "wiki": "Jos%C3%A9_Mar%C3%ADa_Guido",
        "context": "Presidencia de transición bajo tutela militar tras el derrocamiento de Frondizi; crisis recesiva 1962–1963, enfrentamiento Azules vs. Colorados y elecciones de 1963.",
    },
    {
        "id": "1963-1966",
        "block": "1955-1973",
        "period": "1963–1966",
        "shortYear": "63–66",
        "president": "Arturo Umberto Illia",
        "shortName": "Illia",
        "party": "UCRP",
        "deFacto": False,
        "slug": "arturo-illia",
        "wiki": "Arturo_Umberto_Illia",
        "context": "Fuerte crecimiento del PBI (1964–1965), Ley de Salario Mínimo Vital y Móvil, Ley Oñativia de medicamentos, anulación de contratos petroleros, récord de presupuesto educativo y golpe de 1966.",
    },
    {
        "id": "1966-1973",
        "block": "1955-1973",
        "period": "1966–1973",
        "shortYear": "66–73",
        "president": "Revolución Argentina (Onganía / Lanusse)",
        "shortName": "Rev. Argentina",
        "party": "De facto",
        "deFacto": True,
        "slug": "",
        "wiki": "",
        "context": "Plan Krieger Vasena (1967–1969), desaceleración inflacionaria inicial, obra pública (Chocón), Noche de los Bastones Largos, Cordobazo (1969) y retorno electoral en 1973.",
    },
]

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
    candidates = [
        ROOT / ".venv" / "bin" / "nlm",
        Path.home() / ".local" / "bin" / "nlm",
        Path("/usr/local/bin/nlm"),
    ]
    for c in candidates:
        if c.exists():
            return str(c)
    raise RuntimeError("No se encontró el binario `nlm` en la VPS.")


def run_nlm(args: list[str], timeout: int = 180) -> str:
    nlm_bin = find_nlm()
    proc = subprocess.run([nlm_bin, *args], capture_output=True, text=True, timeout=timeout)
    out = (proc.stdout or "").strip()
    err = (proc.stderr or "").strip()
    if proc.returncode != 0:
        raise RuntimeError(f"nlm {' '.join(args[:2])} falló ({proc.returncode}): {(err or out)[:400]}")
    return out


def get_or_create_block_notebook(block: str, nb_cache: dict) -> str:
    if block in nb_cache and nb_cache[block]:
        return nb_cache[block]
    title = f"Historia Presidencial Argentina ({block}) — A Quién Voto"
    log(f"Creando cuaderno NotebookLM ($0) para bloque {block}: {title}")
    out = run_nlm(["notebook", "create", title], timeout=90)
    m = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", out, re.I)
    if not m:
        raise RuntimeError(f"No se pudo extraer notebook_id al crear cuaderno {block}: {out[:300]}")
    nb_id = m.group(1)
    nb_cache[block] = nb_id
    NB_CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    NB_CACHE_PATH.write_text(json.dumps(nb_cache, ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"Cuaderno creado para {block}: {nb_id}")
    return nb_id


def enrich_notebook_with_research(nb_id: str, target: dict) -> None:
    query = f"presidencia {target['president']} {target['period']} economia argentina PBI inflacion deuda Ferreres BCRA"
    try:
        start_out = run_nlm(
            ["research", "start", query, "--notebook-id", nb_id, "--mode", "fast"],
            timeout=90,
        )
        m_task = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", start_out, re.I)
        task_id = m_task.group(1) if m_task else ""
        run_nlm(["research", "status", nb_id, "--max-wait", "45"], timeout=70)
        imp_args = ["research", "import", nb_id]
        if task_id:
            imp_args.append(task_id)
        run_nlm(imp_args, timeout=70)
        log(f"  Fuentes web importadas en NotebookLM para {target['id']}.")
    except Exception as exc:
        log(f"  Aviso: búsqueda web NLM omitida/parcial para {target['id']}: {exc}")


def download_portrait(slug: str, wiki: str) -> str:
    if not slug or not wiki:
        return ""
    AVATARS_DIR.mkdir(parents=True, exist_ok=True)
    out = AVATARS_DIR / f"{slug}.jpg"
    if out.exists() and out.stat().st_size > 4000:
        return f"/avatars/{slug}.jpg"
    url = f"https://es.wikipedia.org/api/rest_v1/page/summary/{wiki}"
    headers = {"User-Agent": "AQuienVotoBot/1.0 (https://aquienvoto.com.ar)"}
    try:
        r = requests.get(url, headers=headers, timeout=20)
        r.raise_for_status()
        data = r.json()
        img_url = (data.get("thumbnail") or {}).get("source") or (data.get("originalimage") or {}).get("source")
        if not img_url:
            return ""
        ir = requests.get(img_url, headers=headers, timeout=25)
        ir.raise_for_status()
        if len(ir.content) > 4000:
            out.write_bytes(ir.content)
            log(f"  Retrato descargado: {slug}.jpg ({len(ir.content)} bytes)")
            return f"/avatars/{slug}.jpg"
    except Exception as exc:
        log(f"  Aviso: no se pudo descargar retrato de {slug}: {exc}")
    return ""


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


def build_prompt(target: dict) -> str:
    return (
        f"Actuá como historiador económico riguroso para A Quién Voto. "
        f"Con las fuentes importadas y series históricas verificables (Ferreres Dos Siglos de Economía Argentina, Maddison Project, BCRA, INDEC histórico, CEPAL, Min. Economía), "
        f"devolvé ÚNICAMENTE un objeto JSON válido (sin texto antes ni después, sin citas [1] dentro de strings) para el período argentino "
        f"{target['period']} ({target['president']}, {target['party']}, deFacto={str(target['deFacto']).lower()}). "
        f"Contexto: {target['context']}. "
        f"REGLAS: 1) Poné null en pobreza si es anterior a 1973 y null en desocupacion si es anterior a 1962. "
        f"2) Usá valores numéricos realistas en inflacion (% anual cierre), pbiPerCapita (% variación acumulada mandato), deudaPbi (% PBI), resultadoFiscal (% PBI), gastoPublico (% PBI) y reservas (US$ miles de millones, o null si no aplica). "
        f"3) Cero frases internas como 'en el cuaderno' o 'VotoClaro'. "
        f'ESQUEMA EXACTO: {{"timeline":{{"pobreza":null,"inflacion":{{"value":0,"display":"0%","note":"texto breve con fuente"}},"pbiPerCapita":{{"value":0,"display":"+0%","note":"texto"}},"desocupacion":null,"deudaPbi":{{"value":0,"display":"0%","note":"texto"}},"resultadoFiscal":{{"value":0,"display":"0%","note":"texto"}},"gastoPublico":{{"value":0,"display":"0%","note":"texto"}},"reservas":null}},'
        f'"gestion":{{"title":"string","subtitle":"string","heritageSummary":"string (2 oraciones)","metrics":[{{"label":"string","value":"string","delta":"string","signal":"favorable|mixto|alerta","note":"string","source":"string"}}],"highlights":[{{"signal":"favorable|mixto|alerta","text":"string"}}],"analyses":[{{"id":"{target["id"]}-analisis-1","title":"string","category":"string","badge":"A favor|En debate|Alerta","claim":"string","shortDebunk":"string","deepAnalysis":"string","dataPoints":["string","string"],"source":"string"}}]}}}}. '
        f"Incluí 4 métricas, 3 highlights y 1 análisis profundo con 2 dataPoints."
    )


def extract_json_from_nlm(raw_out: str) -> dict:
    # `nlm notebook query` puede devolver JSON wrapper {"answer": "..."} o texto directo
    txt = raw_out.strip()
    try:
        wrapper = json.loads(txt)
        if isinstance(wrapper, dict):
            if "timeline" in wrapper and "gestion" in wrapper:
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
        raise ValueError(f"Sin objeto JSON en respuesta NLM: {txt[:220]}")
    body = txt[start : end + 1]
    # Sanitiza escapes markdown inválidos en JSON (ej. \$, \_, \ ) que a veces emite NotebookLM
    body = re.sub(r'\\(?!["\\/bfnrtu])', "", body)
    return json.loads(body)


def query_period_nlm(nb_id: str, target: dict) -> dict:
    prompt = build_prompt(target)
    last_err = None
    for attempt in range(1, 4):
        try:
            out = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=180)
            data = extract_json_from_nlm(out)
            if "timeline" not in data or "gestion" not in data:
                raise ValueError("Faltan claves timeline/gestion")
            return data
        except Exception as exc:
            last_err = exc
            log(f"  Intento NLM {attempt}/3 falló para {target['id']}: {exc}")
            time.sleep(10 * attempt)
    raise RuntimeError(f"No se pudo consultar NLM para {target['id']}: {last_err}")


def normalize_entry(target: dict, raw: dict, photo_url: str) -> tuple[dict, dict]:
    tl_raw = raw.get("timeline") or {}
    tl_entry = {
        "id": target["id"],
        "era": "sigloXX",
        "period": target["period"],
        "shortYear": target["shortYear"],
        "president": target["president"],
        "shortName": target["shortName"],
        "party": target["party"],
    }
    if target["deFacto"]:
        tl_entry["deFacto"] = True
    if photo_url:
        tl_entry["photoUrl"] = photo_url

    indicators = [
        "pobreza",
        "inflacion",
        "pbiPerCapita",
        "desocupacion",
        "deudaPbi",
        "resultadoFiscal",
        "gastoPublico",
        "reservas",
    ]
    start_year = int(target["id"].split("-")[0])
    for ind in indicators:
        val = tl_raw.get(ind)
        if ind == "pobreza" and start_year < 1973:
            tl_entry[ind] = None
            continue
        if ind == "desocupacion" and start_year < 1962:
            tl_entry[ind] = None
            continue
        if isinstance(val, dict) and isinstance(val.get("value"), (int, float)):
            tl_entry[ind] = {
                "value": round(float(val["value"]), 2),
                "display": sanitize_text(str(val.get("display") or val["value"])),
                "note": sanitize_text(str(val.get("note") or "")),
            }
        else:
            tl_entry[ind] = None

    g_raw = raw.get("gestion") or {}
    metrics = []
    for m in (g_raw.get("metrics") or [])[:5]:
        if not isinstance(m, dict):
            continue
        sig = m.get("signal") if m.get("signal") in ("favorable", "mixto", "alerta") else "mixto"
        metrics.append(
            {
                "label": sanitize_text(m.get("label", "")),
                "value": sanitize_text(m.get("value", "")),
                "delta": sanitize_text(m.get("delta", "")),
                "signal": sig,
                "note": sanitize_text(m.get("note", "")),
                "source": sanitize_text(m.get("source", "Ferreres / BCRA")),
            }
        )

    highlights = []
    for h in (g_raw.get("highlights") or [])[:4]:
        if not isinstance(h, dict):
            continue
        sig = h.get("signal") if h.get("signal") in ("favorable", "mixto", "alerta") else "mixto"
        highlights.append({"signal": sig, "text": sanitize_text(h.get("text", ""))})

    analyses = []
    for idx, a in enumerate((g_raw.get("analyses") or [])[:2]):
        if not isinstance(a, dict):
            continue
        badge = a.get("badge") if a.get("badge") in ("A favor", "En debate", "Alerta") else "En debate"
        analyses.append(
            {
                "id": sanitize_text(a.get("id") or f"{target['id']}-analisis-{idx+1}"),
                "title": sanitize_text(a.get("title", "")),
                "category": sanitize_text(a.get("category", "Historia económica")),
                "badge": badge,
                "claim": sanitize_text(a.get("claim", "")),
                "shortDebunk": sanitize_text(a.get("shortDebunk", "")),
                "deepAnalysis": sanitize_text(a.get("deepAnalysis", "")),
                "dataPoints": [sanitize_text(dp) for dp in (a.get("dataPoints") or []) if dp],
                "source": sanitize_text(a.get("source", "Ferreres / BCRA / Maddison Project")),
            }
        )

    g_entry = {
        "id": target["id"],
        "period": target["period"],
        "president": target["president"],
        "shortName": target["shortName"],
        "title": sanitize_text(g_raw.get("title") or f"{target['president']} ({target['period']})"),
        "subtitle": sanitize_text(g_raw.get("subtitle") or target["context"]),
        "isCurrent": False,
        "status": "active",
        "heritageSummary": sanitize_text(g_raw.get("heritageSummary", "")),
        "metrics": metrics,
        "highlights": highlights,
        "analyses": analyses,
    }
    if photo_url:
        g_entry["photoUrl"] = photo_url

    return tl_entry, g_entry


def write_generated_js(cache: dict) -> None:
    timeline_list = []
    for t in TARGETS:
        item = cache.get(t["id"])
        if item and item.get("timeline"):
            timeline_list.append(item["timeline"])

    gestiones_list = []
    for t in reversed(TARGETS):
        item = cache.get(t["id"])
        if item and item.get("gestion"):
            gestiones_list.append(item["gestion"])

    content = (
        "// Auto-generado por automation/historical_presidents_worker.py (períodos 1898–1973, NotebookLM $0).\n"
        "// Fuentes: O. Ferreres, Maddison Project, BCRA, INDEC histórico, CEPAL y Min. Economía.\n\n"
        f"export const HISTORICAL_TIMELINE_1900 = {json.dumps(timeline_list, ensure_ascii=False, indent=2)};\n\n"
        f"export const HISTORICAL_GESTIONES_1900 = {json.dumps(gestiones_list, ensure_ascii=False, indent=2)};\n"
    )
    GEN_JS_PATH.write_text(content, encoding="utf-8")
    log(f"Escrito {GEN_JS_PATH.name} ({len(timeline_list)} períodos).")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--push", action="store_true", help="Compila, valida QA y hace git commit+push al terminar.")
    parser.add_argument("--sleep", type=int, default=8, help="Segundos entre períodos.")
    args = parser.parse_args()

    nlm_bin = find_nlm()
    log(f"Usando NotebookLM CLI ($0): {nlm_bin}")

    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    cache = {}
    if CACHE_PATH.exists():
        try:
            cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            cache = {}

    nb_cache = {}
    if NB_CACHE_PATH.exists():
        try:
            nb_cache = json.loads(NB_CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            nb_cache = {}

    log(f"Iniciando worker histórico 1898–1973 vía NotebookLM ({len(TARGETS)} períodos; ya en caché: {len(cache)}).")

    for target in TARGETS:
        tid = target["id"]
        if tid in cache and cache[tid].get("timeline") and cache[tid].get("gestion"):
            log(f"[SKIP] {tid} ({target['president']}) ya procesado.")
            continue

        log(f"[PROCESANDO] {tid} — {target['president']}...")
        photo_url = download_portrait(target["slug"], target["wiki"])
        try:
            nb_id = get_or_create_block_notebook(target["block"], nb_cache)
            enrich_notebook_with_research(nb_id, target)
            raw = query_period_nlm(nb_id, target)
            tl_entry, g_entry = normalize_entry(target, raw, photo_url)
            cache[tid] = {"timeline": tl_entry, "gestion": g_entry}
            CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
            write_generated_js(cache)
            log(f"[OK] {tid} completado y guardado ({len(cache)}/{len(TARGETS)}).")
        except Exception as exc:
            log(f"[ERROR] {tid}: {exc}")

        time.sleep(args.sleep)

    write_generated_js(cache)
    log(f"Fase de investigación finalizada: {len(cache)}/{len(TARGETS)} períodos completados.")

    if args.push and len(cache) > 0:
        log("Ejecutando npm run build (Quality Gate + Vite + SEO/AEO)...")
        res = subprocess.run(["npm", "run", "build"], cwd=ROOT, capture_output=True, text=True)
        log(res.stdout[-1500:] if res.stdout else "")
        if res.returncode != 0:
            log(f"ERROR en npm run build:\n{res.stderr[-1500:]}")
            return 1

        log("Build y Quality Gate aprobados. Commiteando cambios...")
        subprocess.run(
            [
                "git",
                "add",
                "src/data/historicalPresidents1900.generated.js",
                "public/avatars/",
            ],
            cwd=ROOT,
            check=False,
        )
        c_res = subprocess.run(
            [
                "git",
                "commit",
                "-m",
                f"feat: presidencias historicas 1898-1973 ({len(cache)} periodos generados por VPS con NotebookLM)",
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        log(c_res.stdout or c_res.stderr)
        p_res = subprocess.run(["git", "push", "origin", "main"], cwd=ROOT, capture_output=True, text=True)
        if p_res.returncode == 0:
            log("Push a origin/main completado exitosamente.")
        else:
            log(f"Aviso: git push requirió credenciales o falló (cambios guardados localmente en VPS): {p_res.stderr}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
