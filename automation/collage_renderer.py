"""Motor de render Documentary Collage Motion (HyperFrames + GSAP 3 + Foley + Grading analógico) a costo $0.

Reemplaza las placas estáticas por piezas editoriales dinámicas 9:16 estilo Vox / EarnEdits:
- 7 a 10 beats visuales táctiles (nunca repite la misma superficie dos veces seguidas):
  `flash_title`, `evidence_polaroid`, `broadsheet_swap`, `dossier_highlight`, `stamp_verdict`, `kinetic_stat`.
- Entradas físicas reales (`Rise Snap`, `Heavy Drop + 3f #cam Shake`, `3D Perspective Toss`,
  `Highlighter Brush Clip-Path Reveal`, `Stop-Motion Broadsheet Swap`, `Rubber Stamp Slam`).
- Speed-Blur Seam Law en todos los cortes (`zoom_dive`, `whip_left`, `z_sweep`, `paper_rip`).
- Foley procedural (`automation/foley_synth.py`) + mezcla broadcast `-14 LUFS` con sidechain ducking.
- Acabado analógico forense (`automation/style_grade.py`): Look A (10fps Editorial CRT) o Look B (12fps Archivo).
- Subtítulos `.ass` sincronizados quemados a 30fps nítidos en la zona segura inferior de Shorts.
"""

from __future__ import annotations

import html
import json
import logging
import os
import re
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from automation.foley_synth import mix_voice_and_foley, render_foley_track
from automation.script_gen import VALID_BEAT_ARCHETYPES, VALID_BEAT_SFX
from automation.style_grade import grade_video
from automation.tactile_assets import generate_tactile_pack
from automation.video_renderer import VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH, _escape_ffmpeg_filter_path, probe_audio_duration

logger = logging.getLogger(__name__)

HYPERFRAMES_VERSION = "0.10.34"
HF_WIDTH = 720
HF_HEIGHT = 1280
HF_LANDSCAPE_WIDTH = 1280
HF_LANDSCAPE_HEIGHT = 720
VIDEO_LANDSCAPE_WIDTH = 1920
VIDEO_LANDSCAPE_HEIGHT = 1080
SEAM_TRANSITIONS = ("zoom_dive", "paper_rip", "whip_left", "z_sweep")


@dataclass(frozen=True)
class ScheduledBeat:
    index: int
    start_sec: float
    end_sec: float
    duration_sec: float
    archetype: str
    hero_text: str
    quote_text: str
    highlight_phrase: str
    source_label: str
    stamp_text: str
    sfx: str
    seam_out: str
    seam_in: str


def _esc(text: str) -> str:
    return html.escape(str(text or "").strip(), quote=True)


def _format_highlighted_quote(quote_text: str, highlight_phrase: str) -> str:
    """Envuelve la frase clave dentro de la cita en un `<span class='hl-mark'>` compatible con múltiples líneas."""
    q = str(quote_text or "").strip()
    if not q:
        return ""
    phrase = str(highlight_phrase or "").strip()
    if phrase:
        idx = q.lower().find(phrase.lower())
        if idx >= 0:
            before = _esc(q[:idx])
            target = _esc(q[idx : idx + len(phrase)])
            after = _esc(q[idx + len(phrase) :])
            return f'“{before}<span class="hl-mark">{target}</span>{after}”'
    words = q.split()
    if len(words) >= 6:
        mid_start = max(1, len(words) // 3)
        mid_end = min(len(words), mid_start + 5)
        before = _esc(" ".join(words[:mid_start]))
        target = _esc(" ".join(words[mid_start:mid_end]))
        after = _esc(" ".join(words[mid_end:]))
        sep_l = " " if before else ""
        sep_r = " " if after else ""
        return f'“{before}{sep_l}<span class="hl-mark">{target}</span>{sep_r}{after}”'
    return f'“<span class="hl-mark">{_esc(q)}</span>”'


def build_fallback_beats(
    *,
    personaje_nombre: str,
    titulo_contexto: str,
    guion_locucion: str,
    citas_verificables: list[dict[str, Any]],
    site_label: str = "votoclaro.com.ar",
) -> list[dict[str, Any]]:
    """Genera un storyboard documental de 7–8 beats cuando el guion no incluye `visual_beats`."""
    citas = [c for c in (citas_verificables or []) if isinstance(c, dict) and str(c.get("texto") or "").strip()]
    first_quote = str(citas[0].get("texto") or "").strip() if citas else ""
    first_source = str(citas[0].get("fuente") or "").strip() if citas else "Archivo VotoClaro"
    second_quote = str(citas[1].get("texto") or "").strip() if len(citas) > 1 else ""
    second_source = str(citas[1].get("fuente") or "").strip() if len(citas) > 1 else first_source

    topic_words = [w for w in re.split(r"[\s:·—–-]+", titulo_contexto or "") if len(w) >= 3]
    short_topic = " ".join(topic_words[:3]).upper() or "ARCHIVO POLÍTICO"
    short_name = (personaje_nombre or "VOTOCLARO").strip().upper()[:28]

    # Extrae frase corta destacable de la cita principal
    q_words = first_quote.split()
    hl = " ".join(q_words[max(0, len(q_words) // 4) : max(4, len(q_words) // 4 + 4)]) if q_words else ""

    beats: list[dict[str, Any]] = [
        {
            "archetype": "flash_title",
            "hero_text": short_topic[:36],
            "quote_text": "",
            "highlight_phrase": "",
            "source_label": "VOTOCLARO · ARCHIVO",
            "stamp_text": "",
            "weight": 1,
            "sfx": "whoosh",
        },
        {
            "archetype": "evidence_polaroid",
            "hero_text": short_name,
            "quote_text": "",
            "highlight_phrase": "",
            "source_label": first_source[:46],
            "stamp_text": "",
            "weight": 2,
            "sfx": "shutter",
        },
        {
            "archetype": "broadsheet_swap",
            "hero_text": "QUÉ DIJO EXACTAMENTE",
            "quote_text": "",
            "highlight_phrase": "",
            "source_label": first_source[:46],
            "stamp_text": "EN VIDEO",
            "weight": 2,
            "sfx": "page_flip",
        },
        {
            "archetype": "dossier_highlight",
            "hero_text": "CITA VERIFICABLE",
            "quote_text": first_quote[:160] or guion_locucion[:140],
            "highlight_phrase": hl[:55],
            "source_label": first_source[:46],
            "stamp_text": "",
            "weight": 3,
            "sfx": "marker_slash",
        },
    ]

    if second_quote:
        q2_words = second_quote.split()
        hl2 = " ".join(q2_words[:4]) if q2_words else ""
        beats.append(
            {
                "archetype": "kinetic_stat",
                "hero_text": "SEGUNDO DATO CLAVE",
                "quote_text": "",
                "highlight_phrase": "",
                "source_label": second_source[:46],
                "stamp_text": "",
                "weight": 1,
                "sfx": "thud",
            }
        )
        beats.append(
            {
                "archetype": "dossier_highlight",
                "hero_text": "REGISTRO PÚBLICO",
                "quote_text": second_quote[:160],
                "highlight_phrase": hl2[:55],
                "source_label": second_source[:46],
                "stamp_text": "",
                "weight": 3,
                "sfx": "pen",
            }
        )
    else:
        beats.append(
            {
                "archetype": "kinetic_stat",
                "hero_text": short_topic[:32],
                "quote_text": "",
                "highlight_phrase": "",
                "source_label": first_source[:46],
                "stamp_text": "CON FUENTE",
                "weight": 2,
                "sfx": "thud",
            }
        )

    beats.append(
        {
            "archetype": "stamp_verdict",
            "hero_text": "FUENTES COMPLETAS",
            "quote_text": "",
            "highlight_phrase": "",
            "source_label": site_label,
            "stamp_text": "VOTOCLARO",
            "weight": 2,
            "sfx": "stamp_slam",
        }
    )
    return beats


def schedule_beats(
    raw_beats: list[dict[str, Any]],
    total_duration: float,
    *,
    snap_fps: float = 10.0,
) -> list[ScheduledBeat]:
    """Asigna timestamps exactos alineados a `snap_fps` (evitando drift de posterización) y transiciones alternadas."""
    if not raw_beats:
        return []

    dur = max(4.0, float(total_duration))
    weights = [max(1, min(4, int(b.get("weight") or 2))) for b in raw_beats]
    total_w = float(sum(weights))

    # Garantiza que nunca se repitan 2 archetypes seguidos y preserva el cierre stamp_verdict del último beat
    norm_beats: list[dict[str, Any]] = []
    prev_arch = ""
    n_raw = len(raw_beats)
    for i, b in enumerate(raw_beats):
        arch = str(b.get("archetype") or "flash_title").strip().lower()
        if arch not in VALID_BEAT_ARCHETYPES:
            arch = VALID_BEAT_ARCHETYPES[i % len(VALID_BEAT_ARCHETYPES)]
        if arch == prev_arch:
            arch = VALID_BEAT_ARCHETYPES[(VALID_BEAT_ARCHETYPES.index(arch) + 1) % len(VALID_BEAT_ARCHETYPES)]
        # Si el anteúltimo beat coincide con el stamp_verdict final, usar kinetic_stat para no pisar el cierre
        if n_raw >= 3 and i == n_raw - 2 and arch == "stamp_verdict":
            next_arch = str(raw_beats[-1].get("archetype") or "").strip().lower()
            if next_arch == "stamp_verdict":
                arch = "kinetic_stat" if prev_arch != "kinetic_stat" else "broadsheet_swap"
        prev_arch = arch
        sfx = str(b.get("sfx") or "whoosh").strip().lower()
        if sfx not in VALID_BEAT_SFX:
            sfx = "whoosh"
        norm_beats.append({**b, "archetype": arch, "sfx": sfx})

    scheduled: list[ScheduledBeat] = []
    cursor = 0.0
    n = len(norm_beats)

    for i, b in enumerate(norm_beats):
        if i == n - 1:
            end = round(dur, 3)
        else:
            raw_end = cursor + dur * (weights[i] / total_w)
            # Alinea el corte hacia abajo a múltiplo exacto del step 10fps/12fps (Pitfall #2)
            step = 1.0 / max(1.0, snap_fps)
            snapped = int(raw_end / step) * step
            end = round(max(cursor + 1.2, min(dur - 1.2, snapped)), 3)

        seam_in = "none" if i == 0 else SEAM_TRANSITIONS[(i - 1) % len(SEAM_TRANSITIONS)]
        seam_out = "none" if i == n - 1 else SEAM_TRANSITIONS[i % len(SEAM_TRANSITIONS)]
        scheduled.append(
            ScheduledBeat(
                index=i,
                start_sec=round(cursor, 3),
                end_sec=end,
                duration_sec=round(max(0.8, end - cursor), 3),
                archetype=b["archetype"],
                hero_text=str(b.get("hero_text") or "").strip() or "VOTOCLARO",
                quote_text=str(b.get("quote_text") or "").strip(),
                highlight_phrase=str(b.get("highlight_phrase") or "").strip(),
                source_label=str(b.get("source_label") or "").strip(),
                stamp_text=str(b.get("stamp_text") or "").strip().upper(),
                sfx=b["sfx"],
                seam_out=seam_out,
                seam_in=seam_in,
            )
        )
        cursor = end

    return scheduled


def build_foley_cue_events(beats: list[ScheduledBeat]) -> list[dict[str, Any]]:
    """Construye la lista de eventos Foley sincronizados a entradas, impactos y cortes de cada beat."""
    events: list[dict[str, Any]] = []
    for b in beats:
        # Evento principal del beat (ligeramente desplazado al momento del impacto/trazo)
        impact_delay = {
            "stamp_verdict": 0.34,
            "dossier_highlight": 0.42,
            "broadsheet_swap": 0.24,
            "evidence_polaroid": 0.16,
            "kinetic_stat": 0.14,
            "flash_title": 0.08,
        }.get(b.archetype, 0.14)
        events.append({"t": round(b.start_sec + impact_delay, 3), "type": b.sfx, "gain": 0.32})

        # En broadsheet_swap agrega clicks sutiles en cada cambio de hoja stop-motion
        if b.archetype == "broadsheet_swap":
            for k in (1, 2, 3):
                t_swap = b.start_sec + k * 0.40
                if t_swap < b.end_sec - 0.25:
                    events.append({"t": round(t_swap, 3), "type": "page_flip", "gain": 0.16})

        # Evento de transición física al corte saliente
        if b.seam_out != "none":
            seam_sfx = {
                "paper_rip": "paper_rip",
                "whip_left": "whoosh",
                "zoom_dive": "whoosh",
                "z_sweep": "crinkle",
            }.get(b.seam_out, "whoosh")
            t_seam = max(0.0, b.end_sec - 0.14)
            events.append({"t": round(t_seam, 3), "type": seam_sfx, "gain": 0.28})

    events.sort(key=lambda e: e["t"])
    return events


def _render_beat_html(
    beat: ScheduledBeat,
    *,
    personaje_nombre: str,
    personaje_subtitulo: str,
    site_label: str,
    prev_bg_url: str,
    polaroid_url: str = "assets/polaroid_subject.png",
    has_real_photos: bool = False,
) -> str:
    """Genera el markup HTML de un beat respetando márgenes seguros (y: 88..890 en 720x1280)."""
    idx = beat.index
    hero = _esc(beat.hero_text)
    src = _esc(beat.source_label or "ARCHIVO VOTOCLARO")
    name_esc = _esc(personaje_nombre)
    sub_esc = _esc(personaje_subtitulo)
    stamp = _esc(beat.stamp_text or "VERIFICABLE")

    # Halves para transición física Torn-Paper Rip en la entrada
    rip_html = ""
    if beat.seam_in == "paper_rip":
        rip_html = f"""
        <div class="rip-layer" id="rip-l-{idx}" style="background-image:url('{prev_bg_url}')"></div>
        <div class="rip-layer" id="rip-r-{idx}" style="background-image:url('{prev_bg_url}')"></div>"""

    if beat.archetype == "flash_title":
        words = beat.hero_text.split()
        if len(words) >= 2:
            top_w = _esc(" ".join(words[:-1]))
            bot_w = _esc(words[-1])
            headline_html = f'<div class="ft-serif">{top_w}</div><div class="ft-impact">{bot_w}</div>'
        else:
            headline_html = f'<div class="ft-impact">{hero}</div>'
        body = f"""
        <div class="bg-oversize bg-light"></div>
        <div class="reg-marks"></div>
        <div class="stage-safe stage-center">
          <div class="archival-kicker" id="kicker-{idx}">{name_esc} · ARCHIVO</div>
          <div class="hero-block" id="hero-{idx}">{headline_html}</div>
          <div class="ink-rule" id="rule-{idx}"></div>
          <div class="mono-meta" id="meta-{idx}">{src}</div>
        </div>"""

    elif beat.archetype == "evidence_polaroid":
        body = f"""
        <div class="bg-oversize bg-dark"></div>
        <div class="halftone-mesh"></div>
        <svg class="crimson-thread" viewBox="0 0 720 1280" preserveAspectRatio="none">
          <path id="thread-{idx}" d="M -20 260 Q 340 160 740 310" fill="none" stroke="#a62620" stroke-width="4" stroke-dasharray="900" stroke-dashoffset="900" />
        </svg>
        <div class="stage-safe stage-polaroid">
          <div class="pol-title" id="hero-{idx}">{hero}</div>
          <div class="polaroid-wrap" id="card-{idx}">
            <div class="push-pin"></div>
            <div class="polaroid-img" style="background-image:url('{polaroid_url}')"></div>
          </div>
          <div class="mono-meta light-meta" id="meta-{idx}">{src}</div>
        </div>"""

    elif beat.archetype == "broadsheet_swap":
        mini_pol = (
            f'<div class="mini-polaroid mini-pol-right" style="background-image:url(\'{polaroid_url}\')"></div>'
            if has_real_photos
            else ""
        )
        body = f"""
        <div class="bg-oversize swap-bg" id="swap-{idx}-1" style="background-image:url('assets/tex_news_swap_1.jpg')"></div>
        <div class="bg-oversize swap-bg" id="swap-{idx}-2" style="background-image:url('assets/tex_news_swap_2.jpg'); opacity:0"></div>
        <div class="bg-oversize swap-bg" id="swap-{idx}-3" style="background-image:url('assets/tex_news_swap_3.jpg'); opacity:0"></div>
        <div class="bg-oversize swap-bg" id="swap-{idx}-4" style="background-image:url('assets/tex_news_swap_4.jpg'); opacity:0"></div>
        <div class="paper-wash"></div>
        {mini_pol}
        <div class="stage-safe stage-center">
          <div class="press-strip" id="hero-{idx}">
            <div class="press-strip-tag">{_esc(beat.stamp_text or 'ARCHIVO EN VIDEO')}</div>
            <div class="press-strip-title">{hero}</div>
          </div>
          <div class="press-sub" id="meta-{idx}">{name_esc} · {src}</div>
        </div>"""

    elif beat.archetype == "dossier_highlight":
        formatted_q = _format_highlighted_quote(beat.quote_text or beat.hero_text, beat.highlight_phrase)
        mini_pol = (
            f'<div class="mini-polaroid mini-pol-dossier" style="background-image:url(\'{polaroid_url}\')"></div>'
            if has_real_photos
            else ""
        )
        body = f"""
        <div class="bg-oversize bg-parchment"></div>
        <div class="dossier-lines"></div>
        <div class="stage-safe stage-dossier">
          <div class="dossier-head" id="kicker-{idx}">
            <span class="dossier-id">DOC #{idx + 1:02d}</span>
            <span class="dossier-src">{src}</span>
          </div>
          <div class="dossier-paper" id="card-{idx}">
            <div class="dossier-tape"></div>
            {mini_pol}
            <div class="dossier-topic">{hero}</div>
            <div class="dossier-quote" id="quote-{idx}">{formatted_q}</div>
            <div class="dossier-who">— {name_esc}{f' ({sub_esc})' if sub_esc else ''}</div>
          </div>
        </div>"""

    elif beat.archetype == "stamp_verdict":
        is_outro = "VOTOCLARO" in (beat.stamp_text or "").upper() or beat.index >= 4 and "FUENTE" in beat.hero_text.upper()
        bg_cls = "bg-dark" if is_outro else "bg-kraft"
        txt_cls = "light-ink" if is_outro else "dark-ink"
        sub_line = _esc(site_label) if is_outro else src
        body = f"""
        <div class="bg-oversize {bg_cls}"></div>
        <div class="halftone-mesh"></div>
        <div class="stage-safe stage-center">
          <div class="verdict-kicker {txt_cls}" id="kicker-{idx}">{name_esc}</div>
          <div class="verdict-hero {txt_cls}" id="hero-{idx}">{hero}</div>
          <div class="rubber-stamp" id="stamp-{idx}">
            <div class="rubber-stamp-inner">{stamp}</div>
          </div>
          <div class="mono-meta {'light-meta' if is_outro else ''}" id="meta-{idx}">{sub_line}</div>
        </div>"""

    else:  # kinetic_stat
        body = f"""
        <div class="bg-oversize bg-dark"></div>
        <div class="halftone-mesh"></div>
        <div class="stage-safe stage-center">
          <div class="stat-accent-bar" id="rule-{idx}"></div>
          <div class="stat-kicker" id="kicker-{idx}">{name_esc}</div>
          <div class="stat-hero" id="hero-{idx}">{hero}</div>
          <div class="mono-meta light-meta" id="meta-{idx}">{src}</div>
        </div>"""

    return f"""
      <section class="beat beat-{beat.archetype}" id="beat-{idx}">
        <div class="cam" id="cam-{idx}">
          {body}
        </div>
        {rip_html}
      </section>"""


def _bg_asset_for_archetype(archetype: str, is_outro: bool = False) -> str:
    if archetype == "flash_title":
        return "assets/tex_paper_light.jpg"
    if archetype == "dossier_highlight":
        return "assets/tex_paper_parchment.jpg"
    if archetype == "broadsheet_swap":
        return "assets/tex_news_swap_1.jpg"
    if archetype == "stamp_verdict":
        return "assets/tex_paper_dark.jpg" if is_outro else "assets/tex_paper_kraft.jpg"
    return "assets/tex_paper_dark.jpg"


def _build_gsap_js(beats: list[ScheduledBeat]) -> str:
    """Genera el script GSAP 3 determinista obedeciendo las 12 reglas anti-lint de HyperFrames."""
    lines: list[str] = [
        "const tl = gsap.timeline({ paused: true });",
        "window.__timelines = window.__timelines || {};",
    ]

    # Beat 0 arranca visible (CSS #beat-0 { opacity: 1 }); el resto inicia oculto por CSS (.beat { opacity: 0 })
    for b in beats:
        i = b.index
        t0 = b.start_sec
        t1 = b.end_sec
        dur = b.duration_sec

        # Revela beat exactamente en t0 (beat 0 ya es visible en frame 0)
        if i > 0:
            lines.append(f'tl.set("#beat-{i}", {{ opacity: 1 }}, {t0:.3f});')

        # ── 1. Llegada Speed-Blur Seam Law o Torn-Paper Rip ──
        if b.seam_in == "paper_rip":
            lines.append(f'tl.fromTo("#cam-{i}", {{ scale: 1.08, opacity: 1 }}, {{ scale: 1.0, opacity: 1, duration: 0.36, ease: "power4.out" }}, {t0:.3f});')
            lines.append(f'tl.to("#rip-l-{i}", {{ x: -460, rotation: -11, duration: 0.42, ease: "power2.inOut" }}, {t0 + 0.02:.3f});')
            lines.append(f'tl.to("#rip-r-{i}", {{ x: 460, rotation: 11, duration: 0.42, ease: "power2.inOut" }}, {t0 + 0.02:.3f});')
            lines.append(f'tl.set(["#rip-l-{i}", "#rip-r-{i}"], {{ opacity: 0 }}, {t0 + 0.46:.3f});')
        elif b.seam_in == "zoom_dive":
            lines.append(
                f'tl.fromTo("#cam-{i}", {{ scale: 0.80, filter: "blur(12px)", opacity: 1 }}, '
                f'{{ scale: 1.0, filter: "blur(0px)", opacity: 1, duration: 0.26, ease: "power4.out" }}, {t0:.3f});'
            )
        elif b.seam_in == "whip_left":
            lines.append(
                f'tl.fromTo("#cam-{i}", {{ x: 740, filter: "blur(12px)", opacity: 1 }}, '
                f'{{ x: 0, filter: "blur(0px)", opacity: 1, duration: 0.26, ease: "power4.out" }}, {t0:.3f});'
            )
        elif b.seam_in == "z_sweep":
            lines.append(
                f'tl.fromTo("#cam-{i}", {{ rotation: 24, scale: 1.34, filter: "blur(12px)", opacity: 1 }}, '
                f'{{ rotation: 0, scale: 1.0, filter: "blur(0px)", opacity: 1, duration: 0.28, ease: "power4.out" }}, {t0:.3f});'
            )
        else:
            # Beat 0 apertura contundente
            lines.append(
                f'tl.fromTo("#cam-{i}", {{ scale: 1.14, opacity: 1 }}, '
                f'{{ scale: 1.0, opacity: 1, duration: 0.34, ease: "power4.out" }}, {t0:.3f});'
            )

        # ── 2. Entradas físicas específicas de cada arquetipo ──
        if b.archetype == "flash_title":
            lines.append(
                f'tl.fromTo("#hero-{i}", {{ y: 360, scale: 1.12, rotation: 4, opacity: 1 }}, '
                f'{{ y: 0, scale: 1.0, rotation: 0, opacity: 1, duration: 0.32, ease: "power4.out" }}, {t0 + 0.05:.3f});'
            )
            lines.append(
                f'tl.fromTo("#rule-{i}", {{ clipPath: "inset(0 100% 0 0)" }}, '
                f'{{ clipPath: "inset(0 0% 0 0)", duration: 0.36, ease: "expo.out" }}, {t0 + 0.24:.3f});'
            )
            lines.append(
                f'tl.fromTo("#kicker-{i}", {{ y: -90, opacity: 1 }}, '
                f'{{ y: 0, opacity: 1, duration: 0.28, ease: "power4.out" }}, {t0 + 0.12:.3f});'
            )

        elif b.archetype == "evidence_polaroid":
            lines.append(
                f'tl.fromTo("#card-{i}", '
                f'{{ x: -290, y: -140, rotationY: 54, rotationX: 20, rotation: -16, scale: 1.38, opacity: 1 }}, '
                f'{{ x: 0, y: 0, rotationY: 0, rotationX: 0, rotation: -3.2, scale: 1.0, opacity: 1, duration: 0.40, ease: "power4.out" }}, '
                f'{t0 + 0.10:.3f});'
            )
            lines.append(
                f'tl.fromTo("#hero-{i}", {{ clipPath: "inset(0 100% 0 0)" }}, '
                f'{{ clipPath: "inset(0 0% 0 0)", duration: 0.34, ease: "expo.out" }}, {t0 + 0.22:.3f});'
            )
            lines.append(
                f'tl.to("#thread-{i}", {{ strokeDashoffset: 0, duration: 0.55, ease: "power2.out" }}, {t0 + 0.28:.3f});'
            )

        elif b.archetype == "broadsheet_swap":
            # Stop-Motion Background Swap cada 0.40s detrás del titular pesado
            for step_k, prev_n, next_n in ((1, 1, 2), (2, 2, 3), (3, 3, 4), (4, 4, 1), (5, 1, 2)):
                t_sw = t0 + step_k * 0.40
                if t_sw < t1 - 0.25:
                    lines.append(f'tl.set("#swap-{i}-{prev_n}", {{ opacity: 0 }}, {t_sw:.3f});')
                    lines.append(f'tl.set("#swap-{i}-{next_n}", {{ opacity: 1 }}, {t_sw:.3f});')
            # Heavy Drop + Rebound + 3-Frame #cam Impact Shake
            lines.append(
                f'tl.fromTo("#hero-{i}", {{ y: -620, rotation: -8, scale: 1.15, opacity: 1 }}, '
                f'{{ y: 0, rotation: -1.5, scale: 1.0, opacity: 1, duration: 0.26, ease: "power3.in" }}, {t0 + 0.06:.3f});'
            )
            imp = t0 + 0.32
            lines.append(f'tl.to("#hero-{i}", {{ y: -16, rotation: 0.8, duration: 0.08, ease: "power2.out" }}, {imp:.3f});')
            lines.append(f'tl.to("#hero-{i}", {{ y: 0, rotation: -1.2, duration: 0.12, ease: "bounce.out" }}, {imp + 0.08:.3f});')
            lines.append(f'tl.to("#cam-{i}", {{ y: 11, x: -4, duration: 0.035, ease: "none" }}, {imp:.3f});')
            lines.append(f'tl.to("#cam-{i}", {{ y: -7, x: 5, duration: 0.035, ease: "none" }}, {imp + 0.035:.3f});')
            lines.append(f'tl.to("#cam-{i}", {{ y: 0, x: 0, duration: 0.05, ease: "power2.out" }}, {imp + 0.07:.3f});')

        elif b.archetype == "dossier_highlight":
            lines.append(
                f'tl.fromTo("#card-{i}", {{ y: 420, rotation: 6, scale: 1.08, opacity: 1 }}, '
                f'{{ y: 0, rotation: -1.2, scale: 1.0, opacity: 1, duration: 0.34, ease: "power4.out" }}, {t0 + 0.06:.3f});'
            )
            # Subrayado marcador vivo multilínea sobre la frase verificable
            lines.append(
                f'tl.fromTo("#quote-{i} .hl-mark", {{ backgroundSize: "0% 100%" }}, '
                f'{{ backgroundSize: "100% 100%", duration: 0.56, ease: "expo.out" }}, {t0 + 0.44:.3f});'
            )

        elif b.archetype == "stamp_verdict":
            lines.append(
                f'tl.fromTo("#hero-{i}", {{ y: 260, scale: 1.08, opacity: 1 }}, '
                f'{{ y: 0, scale: 1.0, opacity: 1, duration: 0.28, ease: "power4.out" }}, {t0 + 0.05:.3f});'
            )
            # Instant Stamp Slam + 3f Impact Shake (.rubber-stamp inicia oculto por CSS; immediateRender:false)
            st_t = t0 + 0.32
            lines.append(f'tl.set("#stamp-{i}", {{ opacity: 1 }}, {st_t:.3f});')
            lines.append(
                f'tl.fromTo("#stamp-{i}", {{ scale: 1.95, rotation: -18, opacity: 1 }}, '
                f'{{ scale: 1.0, rotation: -7, opacity: 1, duration: 0.22, ease: "back.out(1.7)", immediateRender: false }}, {st_t:.3f});'
            )
            lines.append(f'tl.to("#cam-{i}", {{ y: 12, x: -5, duration: 0.035, ease: "none" }}, {st_t + 0.08:.3f});')
            lines.append(f'tl.to("#cam-{i}", {{ y: -7, x: 5, duration: 0.035, ease: "none" }}, {st_t + 0.115:.3f});')
            lines.append(f'tl.to("#cam-{i}", {{ y: 0, x: 0, duration: 0.05, ease: "power2.out" }}, {st_t + 0.15:.3f});')

        else:  # kinetic_stat
            lines.append(
                f'tl.fromTo("#hero-{i}", {{ y: 420, scale: 1.15, opacity: 1 }}, '
                f'{{ y: 0, scale: 1.0, opacity: 1, duration: 0.32, ease: "power4.out" }}, {t0 + 0.06:.3f});'
            )
            lines.append(
                f'tl.fromTo("#rule-{i}", {{ clipPath: "inset(0 100% 0 0)" }}, '
                f'{{ clipPath: "inset(0 0% 0 0)", duration: 0.32, ease: "expo.out" }}, {t0 + 0.18:.3f});'
            )

        # ── 3. Continuidad viva de cámara (Pitfall #12: ningún plano se congela muerto) ──
        drift_start = t0 + 0.48
        exit_window = 0.22 if b.seam_out not in ("none", "paper_rip") else 0.0
        drift_end = max(drift_start + 0.2, t1 - exit_window)
        drift_dur = drift_end - drift_start
        if drift_dur > 0.15:
            drift_scale = 1.055 if i % 2 == 0 else 0.96
            drift_rot = 0.8 if i % 2 == 0 else -0.8
            lines.append(
                f'tl.to("#cam-{i}", {{ scale: {drift_scale}, rotation: {drift_rot}, duration: {drift_dur:.3f}, ease: "none" }}, {drift_start:.3f});'
            )

        # ── 4. Salida acelerada Speed-Blur Seam Law ──
        if b.seam_out == "zoom_dive":
            lines.append(
                f'tl.to("#cam-{i}", {{ scale: 1.85, filter: "blur(12px)", duration: 0.22, ease: "power3.in" }}, {t1 - 0.22:.3f});'
            )
        elif b.seam_out == "whip_left":
            lines.append(
                f'tl.to("#cam-{i}", {{ x: -740, filter: "blur(12px)", duration: 0.22, ease: "power3.in" }}, {t1 - 0.22:.3f});'
            )
        elif b.seam_out == "z_sweep":
            lines.append(
                f'tl.to("#cam-{i}", {{ rotation: -26, scale: 1.44, filter: "blur(12px)", duration: 0.22, ease: "power3.in" }}, {t1 - 0.22:.3f});'
            )

        # Oculta el beat saliente justo en el corte exacto
        if i < len(beats) - 1:
            lines.append(f'tl.set("#beat-{i}", {{ opacity: 0 }}, {t1:.3f});')

    lines.append('window.__timelines["main"] = tl;')
    lines.append("tl.seek(0);")
    return "\n      ".join(lines)


def build_hyperframes_project(
    project_dir: Path,
    *,
    beats: list[ScheduledBeat],
    total_duration: float,
    personaje_nombre: str,
    personaje_subtitulo: str,
    site_label: str = "votoclaro.com.ar",
    photo_url: str = "",
    topic: str = "POLÍTICA ARGENTINA",
    aspect: str = "16:9",
) -> Path:
    """Escribe el proyecto HyperFrames completo (`index.html`, `hyperframes.json`, `meta.json` y `assets/`)."""
    is_landscape = str(aspect or "16:9").strip() == "16:9"
    hf_w = HF_LANDSCAPE_WIDTH if is_landscape else HF_WIDTH
    hf_h = HF_LANDSCAPE_HEIGHT if is_landscape else HF_HEIGHT
    root_cls = "landscape" if is_landscape else "portrait"

    project_dir.mkdir(parents=True, exist_ok=True)
    assets_dir = project_dir / "assets"
    tactile_pack = generate_tactile_pack(
        assets_dir,
        topic=topic,
        personaje_nombre=personaje_nombre,
        personaje_subtitulo=personaje_subtitulo,
        photo_url=photo_url,
    )
    polaroid_paths = tactile_pack.get("polaroids") or [tactile_pack["polaroid"]]
    polaroid_urls = [f"assets/{p.name}" for p in polaroid_paths]
    has_real_photos = bool(tactile_pack.get("photo_urls"))

    sections: list[str] = []
    prev_bg = "assets/tex_paper_light.jpg"
    pol_cursor = 0
    for b in beats:
        is_outro = "VOTOCLARO" in (b.stamp_text or "").upper() or (b.index == len(beats) - 1)
        chosen_pol = polaroid_urls[pol_cursor % len(polaroid_urls)]
        if b.archetype in ("evidence_polaroid", "broadsheet_swap", "dossier_highlight"):
            pol_cursor += 1
        sections.append(
            _render_beat_html(
                b,
                personaje_nombre=personaje_nombre,
                personaje_subtitulo=personaje_subtitulo,
                site_label=site_label,
                prev_bg_url=prev_bg,
                polaroid_url=chosen_pol,
                has_real_photos=has_real_photos,
            )
        )
        prev_bg = _bg_asset_for_archetype(b.archetype, is_outro=is_outro)

    gsap_js = _build_gsap_js(beats)
    dur_str = f"{total_duration:.3f}"

    index_html = f"""<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={hf_w}, height={hf_h}" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&family=Oswald:wght@600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root {{
        --ink-dark: #1a1714;
        --ink-light: #f2efe8;
        --ink-muted: #5a5248;
        --red-stamp: #9d231d;
        --amber-hl: rgba(238, 190, 62, 0.56);
        --cyan-accent: #38bdf8;
        --brass: #c9a24b;
      }}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{
        width: {hf_w}px;
        height: {hf_h}px;
        overflow: hidden;
        background: #0d1016;
        font-family: 'Inter', 'DejaVu Sans', sans-serif;
        font-variant-numeric: lining-nums tabular-nums;
      }}
      #root {{
        position: relative;
        width: {hf_w}px;
        height: {hf_h}px;
        overflow: hidden;
      }}
      .brand-bug {{
        position: absolute;
        top: 48px;
        left: 44px;
        right: 44px;
        z-index: 40;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.14em;
        color: #f2efe8;
        pointer-events: none;
      }}
      .brand-bug > span {{
        background: rgba(16, 18, 22, 0.72);
        padding: 5px 11px;
      }}
      .brand-dot {{
        display: inline-block;
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #c8322a;
        margin-right: 8px;
        vertical-align: middle;
      }}
      .beat {{
        position: absolute;
        inset: 0;
        overflow: hidden;
        opacity: 0;
      }}
      #beat-0 {{
        opacity: 1;
      }}
      .cam {{
        position: absolute;
        inset: 0;
        perspective: 1050px;
        transform-origin: 50% 44%;
      }}
      /* Fondos sobredimensionados para evitar esquinas negras en Z-Sweep */
      .bg-oversize {{
        position: absolute;
        inset: -160px;
        background-size: cover;
        background-position: center;
        background-repeat: no-repeat;
      }}
      .bg-light {{ background-image: url('assets/tex_paper_light.jpg'); }}
      .bg-parchment {{ background-image: url('assets/tex_paper_parchment.jpg'); }}
      .bg-kraft {{ background-image: url('assets/tex_paper_kraft.jpg'); }}
      .bg-dark {{ background-image: url('assets/tex_paper_dark.jpg'); }}
      .paper-wash {{
        position: absolute;
        inset: 0;
        background: rgba(24, 20, 16, 0.24);
      }}
      .halftone-mesh {{
        position: absolute;
        inset: 0;
        background-image: radial-gradient(circle, rgba(8, 8, 10, 0.36) 1.2px, transparent 1.6px);
        background-size: 5px 5px;
        opacity: 0.22;
        mix-blend-mode: multiply;
        pointer-events: none;
      }}
      .reg-marks {{
        position: absolute;
        inset: 42px;
        border: 1px solid rgba(26, 23, 20, 0.14);
        pointer-events: none;
      }}
      /* Zona segura superior-central (y: 96..880), deja libre banda de subtítulos 910..1080 y UI Shorts 1080..1280 */
      .stage-safe {{
        position: absolute;
        top: 96px;
        left: 52px;
        right: 52px;
        height: 785px;
        z-index: 6;
        display: flex;
        flex-direction: column;
      }}
      .stage-center {{
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 22px;
      }}
      .stage-polaroid {{
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 20px;
      }}
      .stage-dossier {{
        align-items: stretch;
        justify-content: center;
        gap: 18px;
      }}
      /* ── Flash Title ── */
      .archival-kicker {{
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        color: var(--red-stamp);
      }}
      .hero-block {{
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }}
      .ft-serif {{
        font-family: 'Playfair Display', Georgia, serif;
        font-style: italic;
        font-weight: 700;
        font-size: 52px;
        line-height: 1.06;
        color: var(--ink-dark);
      }}
      .ft-impact {{
        font-family: 'Oswald', 'DejaVu Sans', sans-serif;
        font-weight: 700;
        font-size: 86px;
        line-height: 0.96;
        letter-spacing: 0.02em;
        text-transform: uppercase;
        color: var(--ink-dark);
      }}
      .ink-rule {{
        width: 240px;
        height: 7px;
        background: var(--red-stamp);
      }}
      .mono-meta {{
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: #3f3830;
        max-width: 580px;
      }}
      .light-meta {{
        color: rgba(236, 232, 222, 0.78);
      }}
      /* ── Evidence Polaroid ── */
      .crimson-thread {{
        position: absolute;
        inset: 0;
        width: 720px;
        height: 1280px;
        z-index: 4;
        pointer-events: none;
      }}
      .pol-title {{
        font-family: 'Oswald', 'DejaVu Sans', sans-serif;
        font-weight: 700;
        font-size: 46px;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--ink-light);
        text-shadow: 0 4px 18px rgba(0, 0, 0, 0.7);
      }}
      .polaroid-wrap {{
        position: relative;
        width: 410px;
        height: 492px;
        filter: drop-shadow(0 26px 34px rgba(0, 0, 0, 0.68));
      }}
      .polaroid-img {{
        width: 100%;
        height: 100%;
        background-image: url('assets/polaroid_subject.png');
        background-size: contain;
        background-position: center;
        background-repeat: no-repeat;
      }}
      .push-pin {{
        position: absolute;
        top: -10px;
        left: 50%;
        width: 26px;
        height: 26px;
        margin-left: -13px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 35%, #e25148, #8c1c16);
        box-shadow: 0 6px 10px rgba(0, 0, 0, 0.55);
        z-index: 8;
      }}
      .mini-polaroid {{
        position: absolute;
        width: 158px;
        height: 190px;
        background-size: contain;
        background-position: center;
        background-repeat: no-repeat;
        filter: drop-shadow(0 12px 18px rgba(0, 0, 0, 0.42));
        pointer-events: none;
        z-index: 12;
      }}
      .mini-pol-right {{
        top: 122px;
        right: 36px;
        transform: rotate(6deg);
      }}
      .mini-pol-dossier {{
        top: -42px;
        right: -14px;
        width: 136px;
        height: 164px;
        transform: rotate(5deg);
      }}
      /* ── Broadsheet Swap ── */
      .press-strip {{
        background: #141210;
        color: var(--ink-light);
        padding: 34px 36px;
        width: 100%;
        box-shadow: 0 22px 40px rgba(0, 0, 0, 0.48);
        border-top: 6px solid var(--red-stamp);
        border-bottom: 6px solid var(--brass);
      }}
      .press-strip-tag {{
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.2em;
        color: var(--brass);
        margin-bottom: 12px;
      }}
      .press-strip-title {{
        font-family: 'Oswald', 'DejaVu Sans', sans-serif;
        font-weight: 700;
        font-size: 68px;
        line-height: 1.02;
        text-transform: uppercase;
        color: var(--ink-light);
      }}
      .press-sub {{
        background: rgba(242, 236, 224, 0.92);
        color: var(--ink-dark);
        padding: 10px 20px;
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }}
      /* ── Dossier Highlight ── */
      .dossier-lines {{
        position: absolute;
        inset: 0;
        background-image: repeating-linear-gradient(
          to bottom,
          transparent 0px,
          transparent 44px,
          rgba(80, 68, 52, 0.09) 45px
        );
        pointer-events: none;
      }}
      .dossier-head {{
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 2px solid rgba(28, 20, 13, 0.35);
        padding-bottom: 10px;
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 16px;
        font-weight: 700;
        color: var(--ink-dark);
      }}
      .dossier-id {{
        color: var(--red-stamp);
        letter-spacing: 0.14em;
      }}
      .dossier-paper {{
        position: relative;
        background: rgba(247, 241, 228, 0.95);
        padding: 40px 36px 34px;
        box-shadow: 0 22px 38px rgba(24, 18, 12, 0.28);
        border: 1px solid rgba(90, 76, 58, 0.35);
      }}
      .dossier-tape {{
        position: absolute;
        top: -16px;
        left: 50%;
        width: 150px;
        height: 30px;
        margin-left: -75px;
        background: rgba(212, 196, 158, 0.72);
        transform: rotate(-2deg);
      }}
      .dossier-topic {{
        font-family: 'Oswald', 'DejaVu Sans', sans-serif;
        font-weight: 700;
        font-size: 28px;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--red-stamp);
        margin-bottom: 18px;
      }}
      .dossier-quote {{
        font-family: 'Playfair Display', Georgia, serif;
        font-weight: 700;
        font-size: 36px;
        line-height: 1.32;
        color: #19140f;
      }}
      .hl-mark {{
        display: inline;
        padding: 1px 4px;
        background-image: linear-gradient(transparent 14%, rgba(238, 190, 62, 0.62) 14%, rgba(238, 190, 62, 0.62) 92%, transparent 92%);
        background-repeat: no-repeat;
        background-position: 0 0;
        background-size: 0% 100%;
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }}
      .dossier-who {{
        margin-top: 24px;
        padding-top: 14px;
        border-top: 1px dashed rgba(28, 20, 13, 0.35);
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 16px;
        font-weight: 700;
        color: #463c32;
      }}
      /* ── Stamp Verdict ── */
      .verdict-kicker {{
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
      }}
      .verdict-hero {{
        font-family: 'Oswald', 'DejaVu Sans', sans-serif;
        font-weight: 700;
        font-size: 70px;
        line-height: 1.0;
        text-transform: uppercase;
      }}
      .dark-ink {{ color: #1a1511; }}
      .light-ink {{ color: #f2efe8; }}
      .rubber-stamp {{
        margin-top: 10px;
        padding: 10px 14px;
        border: 6px solid #a8201a;
        border-radius: 6px;
        background: rgba(168, 32, 26, 0.12);
        box-shadow: 0 12px 26px rgba(0, 0, 0, 0.28);
        opacity: 0;
      }}
      .rubber-stamp-inner {{
        border: 2px solid #a8201a;
        padding: 12px 30px;
        font-family: 'Oswald', 'DejaVu Sans', sans-serif;
        font-weight: 700;
        font-size: 54px;
        letter-spacing: 0.12em;
        color: #b8241d;
        text-transform: uppercase;
      }}
      /* ── Kinetic Stat ── */
      .stat-accent-bar {{
        width: 140px;
        height: 8px;
        background: var(--brass);
      }}
      .stat-kicker {{
        font-family: 'Space Mono', 'DejaVu Sans Mono', monospace;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: 0.18em;
        color: var(--brass);
        text-transform: uppercase;
      }}
      .stat-hero {{
        font-family: 'Oswald', 'DejaVu Sans', sans-serif;
        font-weight: 700;
        font-size: 86px;
        line-height: 0.98;
        text-transform: uppercase;
        color: var(--ink-light);
        text-shadow: 0 6px 24px rgba(0, 0, 0, 0.72);
      }}
      /* ── Torn-Paper Rip Halves ── */
      .rip-layer {{
        position: absolute;
        inset: 0;
        z-index: 20;
        background-size: cover;
        background-position: center;
        filter: drop-shadow(0 0 6px rgba(245, 240, 230, 0.95));
      }}
      #root .rip-layer[id^="rip-l-"] {{
        clip-path: polygon(0 0, 52% 0, 48% 12%, 53% 24%, 47% 37%, 52% 50%, 48% 63%, 53% 76%, 47% 88%, 51% 100%, 0 100%);
      }}
      #root .rip-layer[id^="rip-r-"] {{
        clip-path: polygon(51% 0, 100% 0, 100% 100%, 50% 100%, 46% 88%, 52% 76%, 47% 63%, 51% 50%, 46% 37%, 52% 24%, 47% 12%);
      }}
      /* ── Overrides panorámicos 16:9 (1280x720 -> 1920x1080 Full HD) ── */
      #root.landscape .brand-bug {{
        top: 28px;
        left: 48px;
        right: 48px;
        font-size: 13px;
      }}
      #root.landscape .reg-marks {{
        inset: 22px;
      }}
      #root.landscape .stage-safe {{
        top: 78px;
        left: 72px;
        right: 72px;
        height: 520px;
      }}
      #root.landscape .crimson-thread {{
        width: 1280px;
        height: 720px;
      }}
      #root.landscape .stage-polaroid {{
        flex-direction: row;
        align-items: center;
        justify-content: center;
        text-align: left;
        gap: 48px;
      }}
      #root.landscape .polaroid-wrap {{
        width: 320px;
        height: 384px;
        flex-shrink: 0;
      }}
      #root.landscape .pol-title {{
        font-size: 48px;
        max-width: 560px;
      }}
      #root.landscape .ft-serif {{
        font-size: 46px;
      }}
      #root.landscape .ft-impact {{
        font-size: 76px;
        max-width: 1020px;
      }}
      #root.landscape .mono-meta {{
        max-width: 860px;
        font-size: 15px;
      }}
      #root.landscape .press-strip {{
        max-width: 1020px;
        margin: 0 auto;
        padding: 28px 42px;
      }}
      #root.landscape .press-strip-title {{
        font-size: 62px;
      }}
      #root.landscape .stage-dossier {{
        max-width: 980px;
        margin: 0 auto;
        width: 100%;
      }}
      #root.landscape .dossier-paper {{
        padding: 32px 44px 26px;
      }}
      #root.landscape .dossier-quote {{
        font-size: 31px;
        line-height: 1.3;
      }}
      #root.landscape .mini-pol-right {{
        top: 86px;
        right: 54px;
        width: 150px;
        height: 180px;
      }}
      #root.landscape .mini-pol-dossier {{
        top: -36px;
        right: -22px;
        width: 132px;
        height: 158px;
      }}
      #root.landscape .verdict-hero {{
        font-size: 64px;
        max-width: 980px;
      }}
      #root.landscape .rubber-stamp-inner {{
        font-size: 48px;
        padding: 10px 28px;
      }}
      #root.landscape .stat-hero {{
        font-size: 84px;
        max-width: 1020px;
      }}
    </style>
  </head>
  <body>
    <div
      id="root"
      class="{root_cls}"
      data-composition-id="main"
      data-start="0"
      data-duration="{dur_str}"
      data-width="{hf_w}"
      data-height="{hf_h}"
      data-fps="{VIDEO_FPS}"
      data-motion-blur="on"
    >
      <div class="brand-bug">
        <span><span class="brand-dot"></span>VOTOCLARO</span>
        <span>{_esc(site_label)}</span>
      </div>
      {"".join(sections)}
    </div>
    <script>
      {gsap_js}
    </script>
  </body>
</html>
"""
    (project_dir / "index.html").write_text(index_html, encoding="utf-8")
    (project_dir / "hyperframes.json").write_text(
        json.dumps(
            {
                "$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
                "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"},
                "media": {"autoProxy": False},
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    (project_dir / "meta.json").write_text(
        json.dumps({"id": project_dir.name, "name": f"VotoClaro {personaje_nombre}"}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return project_dir


def _npx_executable() -> str:
    return "npx.cmd" if os.name == "nt" else "npx"


def lint_hyperframes_project(project_dir: Path) -> None:
    """Valida la composición con `hyperframes lint` (exige exit 0)."""
    cmd = [_npx_executable(), "--yes", f"hyperframes@{HYPERFRAMES_VERSION}", "lint", str(project_dir)]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    if proc.returncode != 0:
        detail = (proc.stderr or proc.stdout or "")[-800:]
        raise RuntimeError(f"HyperFrames lint falló (exit {proc.returncode}): {detail}")


def render_collage_video(
    audio_path: Path,
    ass_path: Path,
    output_mp4: Path,
    *,
    personaje_nombre: str,
    personaje_subtitulo: str,
    citas_verificables: list[dict[str, Any]],
    visual_beats: list[dict[str, Any]] | None = None,
    guion_locucion: str = "",
    titulo_contexto: str = "",
    photo_url: str = "",
    duration_hint_sec: float = 40.0,
    site_label: str = "votoclaro.com.ar",
    look: str = "A",
    foley_enabled: bool = True,
    aspect: str = "16:9",
    work_dir: Path | None = None,
) -> Path:
    """Renderiza el video completo estilo Documentary Collage Motion (16:9 Full HD por defecto, o 9:16)."""
    is_landscape = str(aspect or "16:9").strip() == "16:9"
    out_w = VIDEO_LANDSCAPE_WIDTH if is_landscape else VIDEO_WIDTH
    out_h = VIDEO_LANDSCAPE_HEIGHT if is_landscape else VIDEO_HEIGHT
    chosen_look = "B" if str(look or "A").strip().upper() == "B" else "A"
    snap_fps = 12.0 if chosen_look == "B" else 10.0

    tmp_dir = work_dir or output_mp4.parent / f".collage_{output_mp4.stem}"
    hf_dir = tmp_dir / "hf_project"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    output_mp4.parent.mkdir(parents=True, exist_ok=True)

    duration_sec = probe_audio_duration(audio_path, fallback_sec=duration_hint_sec)
    target_duration = round(duration_sec + 0.35, 3)

    beats_raw = visual_beats if visual_beats and len(visual_beats) >= 3 else build_fallback_beats(
        personaje_nombre=personaje_nombre,
        titulo_contexto=titulo_contexto,
        guion_locucion=guion_locucion,
        citas_verificables=citas_verificables,
        site_label=site_label,
    )
    scheduled = schedule_beats(beats_raw, target_duration, snap_fps=snap_fps)

    # 1. Construye proyecto HyperFrames + texturas táctiles
    build_hyperframes_project(
        hf_dir,
        beats=scheduled,
        total_duration=target_duration,
        personaje_nombre=personaje_nombre,
        personaje_subtitulo=personaje_subtitulo,
        site_label=site_label,
        photo_url=photo_url,
        topic=titulo_contexto or personaje_nombre,
        aspect=aspect,
    )

    # 2. Sintetiza Foley procedural + mezcla broadcast -14 LUFS con la locución
    master_audio = tmp_dir / "master_audio.m4a"
    if foley_enabled:
        foley_wav = tmp_dir / "foley_bed.wav"
        cue_events = build_foley_cue_events(scheduled)
        render_foley_track(target_duration, cue_events, foley_wav, underscore=True, bpm=108.0)
        mix_voice_and_foley(audio_path, foley_wav, master_audio, target_duration=target_duration, foley_volume=0.22)
    else:
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error", "-i", str(audio_path),
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                "-t", f"{target_duration:.3f}",
                "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
                str(master_audio),
            ],
            check=True,
            capture_output=True,
            text=True,
        )

    # 3. Lint y render con HyperFrames: como Look A/B posterizan a 10/12fps, renderizar directo a snap_fps
    # ahorra 3× de CPU/RAM en VPS sin perder nada del acabado CRT/Archivo (subtítulos .ass siguen a 30fps en el mux final).
    lint_hyperframes_project(hf_dir)
    smooth30_mp4 = tmp_dir / "out_smooth30.mp4"
    hf_render_fps = int(snap_fps) if os.environ.get("COLLAGE_FULL_30FPS", "0") != "1" else VIDEO_FPS
    render_cmd = [
        _npx_executable(),
        "--yes",
        f"hyperframes@{HYPERFRAMES_VERSION}",
        "render",
        str(hf_dir),
        "--output",
        str(smooth30_mp4),
        "--fps",
        str(hf_render_fps),
        "--quality",
        "standard",
        "--no-browser-gpu",
        "--low-memory-mode",
    ]
    logger.info(
        "Renderizando Documentary Collage con HyperFrames (%d beats, %.1fs, %dfps, Look %s) → %s",
        len(scheduled),
        target_duration,
        hf_render_fps,
        chosen_look,
        output_mp4.name,
    )
    proc = subprocess.run(render_cmd, capture_output=True, text=True, timeout=1200)
    if proc.returncode != 0 or not smooth30_mp4.is_file():
        detail = (proc.stderr or proc.stdout or "")[-900:]
        raise RuntimeError(f"HyperFrames render falló (exit {proc.returncode}): {detail}")

    # 4. Acabado analógico forense (Look A 10fps CRT --phase 1 o Look B 12fps Pergamino)
    graded_mp4 = tmp_dir / "out_graded.mp4"
    paper_overlay = hf_dir / "assets" / "tex_paper_parchment.jpg" if chosen_look == "B" else None
    grade_video(smooth30_mp4, graded_mp4, look=chosen_look, posterize=True, paper_path=paper_overlay, phase=1)

    # 5. Upscale limpio a 1920x1080 (16:9) o 1080x1920 (9:16) + subtítulos .ass nítidos a 30fps + mux audio -14 LUFS
    ass_escaped = _escape_ffmpeg_filter_path(ass_path)
    vf_final = f"scale={out_w}:{out_h}:flags=lanczos,ass='{ass_escaped}'"
    mux_cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-i",
        str(graded_mp4),
        "-i",
        str(master_audio),
        "-vf",
        vf_final,
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-r",
        str(VIDEO_FPS),
        "-c:a",
        "copy",
        "-movflags",
        "+faststart",
        "-t",
        f"{target_duration:.3f}",
        "-shortest",
        str(output_mp4),
    ]
    mux_proc = subprocess.run(mux_cmd, capture_output=True, text=True)
    if mux_proc.returncode != 0:
        detail = (mux_proc.stderr or mux_proc.stdout or "")[-600:]
        raise RuntimeError(f"FFmpeg mux final falló (exit {mux_proc.returncode}): {detail}")

    return output_mp4
