#!/usr/bin/env python3
"""
Generador de Videos «Radiografía 50/50» por Dirigente (Documentary Collage Motion, $0):

Combina TODA la arquitectura de A Quién Voto en una pieza audiovisual 9:16 (o 16:9) de ~50–65s:
  1. Alimenta el guion con:
     - Críticas verificadas y priorizadas + Defensas oficialistas/afines (`adversarial_critique_engine.py`)
     - Expediente judicial real (`src/data/judicialCases.generated.js`)
     - Fuentes oficiales del cuaderno de NotebookLM ($0)
  2. Locución en ESPAÑOL RIOPLATENSE (`edge-tts` `es-AR-TomasNeural`, $0) + subtítulos `.ass` sincronizados.
  3. Render **Documentary Collage Motion** (`collage_renderer.py`: HyperFrames + GSAP 3 + texturas táctiles +
     Foley procedural `-14 LUFS` + acabado analógico **Look A 10fps CRT**), marca pública `aquienvoto.com.ar`.
  4. Opcional (`--upload-youtube`): sube automáticamente a YouTube y registra el `youtubeId` en
     `public/data/profile_videos.json` para incrustarlo en la ficha del candidato (Combo Híbrido).

Uso:
  .venv/bin/python automation/profile_video_worker.py --only javier-milei
  .venv/bin/python automation/profile_video_worker.py --only javier-milei --aspect 9:16 --upload-youtube
"""

from __future__ import annotations

import argparse
import json
import logging
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from automation.collage_renderer import render_collage_video
from automation.tts_generator import generate_tts_and_subtitles

logging.basicConfig(level=logging.INFO, format="[%(asctime)s] %(levelname)s %(message)s")
logger = logging.getLogger("profile_video_worker")

SEED_PATH = ROOT / "public" / "seed" / "top9-candidates.json"
CRITIQUES_DIR = ROOT / "automation" / "cache" / "adversarial_critiques"
JUDICIAL_CACHE = ROOT / "automation" / "cache" / "judicial_audit_cache.json"
OUT_VIDEO_DIR = ROOT / "automation" / "output" / "profile_videos"
MANIFEST_PATH = ROOT / "public" / "data" / "profile_videos.json"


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


def clean_public_text(val: str) -> str:
    s = re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(val or "")).strip()
    s = re.sub(r"Voto\s*Claro", "A Quién Voto", s, flags=re.I)
    s = re.sub(r"en el cuaderno", "en las fuentes públicas", s, flags=re.I)
    return s


def load_adversarial_context(pid: str, pols_by_id: dict) -> str:
    adv_file = CRITIQUES_DIR / f"{pid}.json"
    adv_data = None
    if adv_file.exists():
        try:
            adv_data = json.loads(adv_file.read_text(encoding="utf-8"))
        except Exception:
            adv_data = None
    if not adv_data:
        try:
            from automation.adversarial_critique_engine import discover_and_verify_critiques

            adv_data = discover_and_verify_critiques(pid, pols_by_id)
        except Exception as exc:
            logger.warning("No se pudo correr motor adversarial para %s: %s", pid, exc)
            return ""
    lines = []
    for c in (adv_data.get("verifiedCritiques") or [])[:4]:
        d = f" | Defensa: {c['defense'][:85]}" if c.get("defense") else ""
        lines.append(f"- [P{c.get('priority', 5)}] {c.get('topic', '')[:45]}: {c.get('critique', '')[:115]}{d}")
    return "\n".join(lines)[:950]


def load_judicial_context(pid: str) -> str:
    if not JUDICIAL_CACHE.exists():
        return ""
    try:
        jdata = json.loads(JUDICIAL_CACHE.read_text(encoding="utf-8")).get(pid)
        if not jdata:
            return ""
        return str(jdata.get("auditNote") or "")[:240]
    except Exception:
        return ""


def generate_collage_script_50_50(pol: dict, pols_by_id: dict, *, aspect: str = "16:9") -> dict:
    pid = pol["id"]
    name = pol.get("name") or pid
    role = pol.get("role") or "Dirigente político"
    nb_id = str((((pol.get("analysis") or {}).get("notebook") or {}).get("id")) or "").strip()
    if not nb_id:
        raise RuntimeError(f"{pid} sin notebook_id.")

    adv_ctx = load_adversarial_context(pid, pols_by_id)
    jud_ctx = load_judicial_context(pid)
    is_long = str(aspect).strip() == "16:9"
    dur_spec = (
        "MINI-DOCUMENTAL HORIZONTAL 16:9 de 2:30 a 3:30 minutos (360 a 430 palabras, 14 beats visuales)"
        if is_long
        else "VIDEO SHORT VERTICAL 9:16 de 55 a 65 segundos (140 a 165 palabras, 10 beats visuales)"
    )
    beat_count = 14 if is_long else 10
    min_words = 220 if is_long else 80

    prompt = (
        f"Guionista documental de 'A Quién Voto' (Argentina). Armá un {dur_spec} "
        f"sobre {name} ({role}) con estética Documentary Collage Motion (Vox/EarnEdits).\n"
        f"CRÍTICAS PRIORIZADAS + DEFENSAS OFICIALISTAS:\n{adv_ctx or 'Balance verificable 50/50'}\n"
        f"ESTADO JUDICIAL: {jud_ctx or 'Según registros públicos'}\n\n"
        f"REGLAS EDITORIALES ESTRICTAS:\n"
        f"1) 'guion_locucion': en ESPAÑOL RIOPLATENSE ARGENTINO (voseo: vos, mirá, fijate; cero modismos mexicanos ni de España). "
        f"EQUILIBRIO 50/50 DIALÉCTICO: gancho + logros y defensa oficialista con datos + críticas más fuertes con datos + estado judicial real.\n"
        f"2) RIGOR MACRO ANTI-DATO INCOMPLETO: PROHIBIDO citar un indicador macro aislado sin su contexto o composición real "
        f"(ej.: si citás el 211% de inflación de 2023, aclarar el salto de diciembre tras la devaluación oficial al doble; "
        f"si citás reservas brutas, explicar su origen —FMI, blanqueo/encajes, swap, deuda— y contrastarlas con reservas netas; "
        f"si citás superávit base caja, mencionar el debate base devengado; "
        f"PROHIBIDO decir 'sin emisión' en abstracto: diferenciar fin de emisión directa para financiar al Tesoro vs. expansión de base monetaria por compra de divisas, pasivos remunerados e intereses capitalizados).\n"
        f"3) CIERRE WEB OBLIGATORIO (literal para buena pronunciación): terminá SIEMPRE diciendo exactamente "
        f"'Entrá a la página web triple doble ve, punto aquienvoto, punto com, punto ar, y sacá tus propias conclusiones.'\n"
        f"4) 'visual_beats': exactamente {beat_count} beats alternando archetypes entre: "
        f"flash_title, evidence_polaroid, kinetic_stat, dossier_highlight, broadsheet_swap, stamp_verdict (NUNCA repetir archetype seguido). "
        f"Cada beat: hero_text (2-4 palabras MAYÚSCULAS), quote_text (dato verificable <=95 chars), highlight_phrase (3-5 palabras dentro de quote_text), "
        f"source_label (INDEC/OPC/BCRA/CSJN), stamp_text (<=18 chars), sfx (whoosh|paper_rip|stamp_slam|marker_slash|typewriter|page_flip|thud). "
        f"En el último beat poné source_label='WWW.AQUIENVOTO.COM.AR'.\n"
        f"5) PROHIBIDO mencionar 'VotoClaro', 'en el cuaderno' ni citas [1]. FUENTES PRIMARIAS: priorizá siempre organismos oficiales (INDEC, BCRA, Presupuesto Abierto, OPC, IARAF, CSJN, CIJ, SRT) y evitá citar a Chequeado salvo que no exista otra fuente primaria.\n"
        f'SOLO JSON válido: {{"titulo_yt":"str <=75 chars","guion_locucion":"str","citas_verificables":[{{"texto":"str","fuente":"str"}}],"visual_beats":[{{"archetype":"flash_title","hero_text":"str","quote_text":"str","highlight_phrase":"str","source_label":"str","stamp_text":"str","sfx":"whoosh"}}]}}'
    )

    last_err = None
    for attempt in range(1, 4):
        try:
            raw = run_nlm(["notebook", "query", nb_id, prompt, "--json"], timeout=180)
            parsed = parse_nlm_json(raw)
            guion = clean_public_text(parsed.get("guion_locucion") or "")
            beats = parsed.get("visual_beats") or []
            if len(guion.split()) < min_words or len(beats) < 6:
                raise ValueError(f"Guion o beats insuficientes ({len(guion.split())} palabras, {len(beats)} beats)")
            clean_beats = []
            for b in beats[:16]:
                if not isinstance(b, dict):
                    continue
                clean_beats.append(
                    {
                        "archetype": str(b.get("archetype") or "dossier_highlight").strip(),
                        "hero_text": clean_public_text(b.get("hero_text") or "")[:40],
                        "quote_text": clean_public_text(b.get("quote_text") or "")[:120],
                        "highlight_phrase": clean_public_text(b.get("highlight_phrase") or "")[:45],
                        "source_label": clean_public_text(b.get("source_label") or "Fuentes públicas")[:36],
                        "stamp_text": clean_public_text(b.get("stamp_text") or "")[:22],
                        "sfx": str(b.get("sfx") or "whoosh").strip(),
                    }
                )
            return {
                "titulo_yt": clean_public_text(parsed.get("titulo_yt") or f"{name}: logros, críticas y causas en 60 segundos")[:90],
                "guion_locucion": guion,
                "citas_verificables": [
                    {
                        "texto": clean_public_text(c.get("texto") or ""),
                        "fuente": clean_public_text(c.get("fuente") or "Fuentes públicas"),
                    }
                    for c in (parsed.get("citas_verificables") or [])
                    if isinstance(c, dict) and c.get("texto")
                ],
                "visual_beats": clean_beats,
            }
        except Exception as exc:
            last_err = exc
            logger.warning("Intento guion collage %d/3 falló (%s): %s", attempt, pid, exc)
            time.sleep(6 * attempt)
    raise RuntimeError(f"No se pudo generar guion collage para {pid}: {last_err}")


def save_manifest_entry(pid: str, entry: dict) -> None:
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")) if MANIFEST_PATH.exists() else {}
    data[pid] = entry
    MANIFEST_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def build_profile_video(
    pid: str,
    pols_by_id: dict,
    *,
    aspect: str = "16:9",
    look: str = "A",
    voice: str = "es-AR-TomasNeural",
    tts_provider: str = "gemini",
    upload_youtube: bool = False,
    privacy: str = "unlisted",
) -> Path:
    pol = pols_by_id.get(pid)
    if not pol:
        raise RuntimeError(f"Dirigente no encontrado en seed: {pid}")

    name = pol.get("name") or pid
    role = pol.get("role") or "Dirigente político"
    logger.info("=== [RADIOGRAFÍA VIDEO 50/50] %s (%s) · %s · Look %s · TTS %s ===", pid, name, aspect, look, tts_provider)

    # 1. Guion 50/50 + beats Documentary Collage Motion
    script = generate_collage_script_50_50(pol, pols_by_id, aspect=aspect)
    work_dir = OUT_VIDEO_DIR / f".work_{pid}"
    work_dir.mkdir(parents=True, exist_ok=True)
    (work_dir / "script.json").write_text(json.dumps(script, ensure_ascii=False, indent=2), encoding="utf-8")

    # 2. Locución en español rioplatense (Gemini TTS broadcast con fallback automático a edge-tts es-AR)
    audio_mp3 = work_dir / f"{pid}_voice.mp3"
    ass_path = work_dir / f"{pid}_subs.ass"
    tts_res = generate_tts_and_subtitles(
        text=script["guion_locucion"],
        audio_path=audio_mp3,
        ass_path=ass_path,
        voice=voice,
        rate="+2%",
        provider=tts_provider,
        alternate_gender=True,
        aspect=aspect,
    )
    logger.info("Locución rioplatense lista: %.1fs (%d palabras)", tts_res.duration_sec, tts_res.word_count)

    # 3. Render Documentary Collage Motion (HyperFrames + GSAP + Foley + Look A/B)
    OUT_VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    out_mp4 = OUT_VIDEO_DIR / f"{pid}_{aspect.replace(':', 'x')}.mp4"
    local_avatar = ROOT / "public" / "avatars" / f"{pid}.jpg"
    photo_ref = str(local_avatar) if local_avatar.exists() else f"https://aquienvoto.com.ar/avatars/{pid}.jpg"

    render_collage_video(
        audio_path=tts_res.audio_path,
        ass_path=tts_res.ass_path,
        output_mp4=out_mp4,
        personaje_nombre=name,
        personaje_subtitulo=role,
        citas_verificables=script["citas_verificables"],
        visual_beats=script["visual_beats"],
        guion_locucion=script["guion_locucion"],
        titulo_contexto=f"Radiografía 50/50 · {name}",
        photo_url=photo_ref,
        duration_hint_sec=tts_res.duration_sec,
        site_label="www.aquienvoto.com.ar",
        look=look,
        foley_enabled=True,
        aspect=aspect,
        work_dir=work_dir,
    )
    logger.info("Video Collage Motion listo: %s (%.2f MB)", out_mp4, out_mp4.stat().st_size / (1024 * 1024))

    entry = {
        "title": script["titulo_yt"],
        "aspect": aspect,
        "look": look,
        "durationSec": round(tts_res.duration_sec, 1),
        "localPath": str(out_mp4.relative_to(ROOT)).replace("\\", "/"),
        "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }

    # 4. Subida opcional a YouTube para incrustar en la ficha sin pesar en Firebase Hosting
    if upload_youtube:
        from automation.config import PipelineConfig
        from automation.youtube_uploader import YouTubeUploader

        cfg = PipelineConfig.from_env()
        uploader = YouTubeUploader(cfg)
        desc = (
            f"Radiografía 50/50 verificable de {name} ({role}) en A Quién Voto.\n\n"
            f"Logros, defensa oficialista, críticas priorizadas y estado judicial real con fuentes oficiales.\n"
            f"Expediente completo en: https://aquienvoto.com.ar/perfiles/{pid}\n\n"
            f"#Argentina #PoliticaArgentina #AQuiénVoto #{pid.replace('-', '')}"
        )
        res = uploader.upload_video(
            video_path=out_mp4,
            titulo_yt=script["titulo_yt"],
            descripcion_yt=desc,
            tags=["Argentina", "Política Argentina", "A Quién Voto", name],
            privacy_status=privacy,
        )
        entry["youtubeId"] = res.video_id
        entry["youtubeUrl"] = res.url
        entry["privacyStatus"] = res.privacy_status
        logger.info("Subido a YouTube (%s): %s", res.privacy_status, res.url)

    save_manifest_entry(pid, entry)
    return out_mp4


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", type=str, required=True, help="ID del dirigente (ej. javier-milei)")
    parser.add_argument("--aspect", type=str, default="16:9", choices=["9:16", "16:9"])
    parser.add_argument("--look", type=str, default="A", choices=["A", "B"])
    parser.add_argument("--voice", type=str, default="es-AR-TomasNeural")
    parser.add_argument("--tts-provider", type=str, default="gemini", choices=["gemini", "edge"])
    parser.add_argument("--upload-youtube", action="store_true")
    parser.add_argument("--privacy", type=str, default="unlisted", choices=["private", "unlisted", "public"])
    args = parser.parse_args()

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    pols_by_id = {p["id"]: p for p in (seed.get("politicians") or []) if isinstance(p, dict) and p.get("id")}
    build_profile_video(
        args.only.strip(),
        pols_by_id,
        aspect=args.aspect,
        look=args.look,
        voice=args.voice,
        tts_provider=args.tts_provider,
        upload_youtube=args.upload_youtube,
        privacy=args.privacy,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
