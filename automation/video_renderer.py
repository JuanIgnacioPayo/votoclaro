"""Renderizador de video vertical 9:16 (1080x1920, 30fps, H.264 + AAC) con Pillow + FFmpeg.

Diseño editorial VotoClaro (sin GPU, ultra liviano para GitHub Actions):
- Fondo oscuro sobrio (#05070d → #0c1629) con acento superior celeste/violeta.
- Header superior con etiqueta `VotoClaro · Análisis Verificable` y nombre del personaje.
- Zona central con placas rotativas de `citas_verificables` y su fuente.
- Zona inferior despejada para quemar subtítulos `.ass` por encima de los últimos 320px
  (zona segura de YouTube Shorts) + pie `votoclaro-app.web.app`.
"""

from __future__ import annotations

import logging
import subprocess
import textwrap
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

VIDEO_WIDTH = 1080
VIDEO_HEIGHT = 1920
VIDEO_FPS = 30

# Paleta editorial VotoClaro
BG_TOP = (5, 7, 13)
BG_BOTTOM = (13, 22, 41)
ACCENT_CYAN = (56, 189, 248)
ACCENT_VIOLET = (167, 139, 250)
CARD_FILL = (17, 25, 42)
CARD_BORDER = (46, 72, 108)
TEXT_PRIMARY = (248, 250, 252)
TEXT_SECONDARY = (163, 180, 204)
TEXT_MUTED = (118, 136, 164)

FONT_CANDIDATES_BOLD = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "C:/Windows/Fonts/segoeuib.ttf",
)
FONT_CANDIDATES_REGULAR = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "C:/Windows/Fonts/arial.ttf",
    "C:/Windows/Fonts/segoeui.ttf",
)


def _load_font(size: int, bold: bool = False) -> Any:
    from PIL import ImageFont

    candidates = FONT_CANDIDATES_BOLD if bold else FONT_CANDIDATES_REGULAR
    for path in candidates:
        if Path(path).is_file():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def _create_gradient_canvas() -> Any:
    from PIL import Image, ImageDraw

    img = Image.new("RGB", (VIDEO_WIDTH, VIDEO_HEIGHT), BG_TOP)
    draw = ImageDraw.Draw(img)
    for y in range(VIDEO_HEIGHT):
        ratio = y / (VIDEO_HEIGHT - 1)
        r = int(BG_TOP[0] + (BG_BOTTOM[0] - BG_TOP[0]) * ratio)
        g = int(BG_TOP[1] + (BG_BOTTOM[1] - BG_TOP[1]) * ratio)
        b = int(BG_TOP[2] + (BG_BOTTOM[2] - BG_TOP[2]) * ratio)
        draw.line([(0, y), (VIDEO_WIDTH, y)], fill=(r, g, b))

    # Barra superior degradada celeste → violeta
    bar_h = 10
    for x in range(VIDEO_WIDTH):
        t = x / (VIDEO_WIDTH - 1)
        color = (
            int(ACCENT_CYAN[0] + (ACCENT_VIOLET[0] - ACCENT_CYAN[0]) * t),
            int(ACCENT_CYAN[1] + (ACCENT_VIOLET[1] - ACCENT_CYAN[1]) * t),
            int(ACCENT_CYAN[2] + (ACCENT_VIOLET[2] - ACCENT_CYAN[2]) * t),
        )
        draw.line([(x, 0), (x, bar_h)], fill=color)
    return img


def render_slide_image(
    output_path: Path,
    personaje_nombre: str,
    personaje_subtitulo: str,
    cita_texto: str,
    cita_fuente: str,
    slide_index: int,
    total_slides: int,
    site_label: str = "votoclaro-app.web.app",
) -> Path:
    """Genera una placa PNG editorial 1080x1920 para una cita verificable."""
    from PIL import ImageDraw

    img = _create_gradient_canvas()
    draw = ImageDraw.Draw(img)

    font_badge = _load_font(26, bold=True)
    font_name = _load_font(58, bold=True)
    font_sub = _load_font(30, bold=False)
    font_step = _load_font(26, bold=True)
    font_quote = _load_font(44, bold=True)
    font_source = _load_font(28, bold=False)
    font_footer = _load_font(26, bold=True)

    # ─── Header superior (margen superior seguro para UI de Shorts: y >= 110) ───
    badge_text = "VotoClaro · Análisis Verificable"
    badge_box = [76, 118, 610, 174]
    draw.rounded_rectangle(badge_box, radius=28, fill=(14, 34, 58), outline=ACCENT_CYAN, width=2)
    draw.text((104, 132), badge_text, fill=ACCENT_CYAN, font=font_badge)

    name_lines = textwrap.wrap(personaje_nombre or "VotoClaro", width=22)[:2]
    y_cursor = 204
    for line in name_lines:
        draw.text((76, y_cursor), line, fill=TEXT_PRIMARY, font=font_name)
        y_cursor += 68

    if personaje_subtitulo:
        sub_lines = textwrap.wrap(personaje_subtitulo, width=42)[:2]
        for sline in sub_lines:
            draw.text((76, y_cursor + 4), sline, fill=TEXT_SECONDARY, font=font_sub)
            y_cursor += 38

    # ─── Zona central: tarjeta con cita verificable (y: 405 → 1185) ───
    card_rect = [68, 405, VIDEO_WIDTH - 68, 1185]
    draw.rounded_rectangle(card_rect, radius=36, fill=CARD_FILL, outline=CARD_BORDER, width=3)

    # Barra de acento vertical izquierda dentro de la tarjeta
    draw.rounded_rectangle([96, 445, 108, 505], radius=6, fill=ACCENT_CYAN)
    step_label = (
        f"DATO VERIFICABLE  {slide_index + 1} / {total_slides}"
        if total_slides > 1
        else "DATO VERIFICABLE"
    )
    draw.text((126, 461), step_label, fill=ACCENT_CYAN, font=font_step)

    # Cita principal
    quote_clean = f"“{str(cita_texto or '').strip()}”"
    quote_lines = textwrap.wrap(quote_clean, width=28)[:9]
    qy = 545
    for qline in quote_lines:
        draw.text((108, qy), qline, fill=TEXT_PRIMARY, font=font_quote)
        qy += 58

    # Línea divisoria y fuente verificable
    draw.line([(108, 1050), (VIDEO_WIDTH - 108, 1050)], fill=(38, 54, 82), width=2)
    src_text = f"Fuente: {cita_fuente}" if cita_fuente else "Fuente verificable en VotoClaro"
    src_lines = textwrap.wrap(src_text, width=44)[:2]
    sy = 1076
    for sline in src_lines:
        draw.text((108, sy), sline, fill=TEXT_SECONDARY, font=font_source)
        sy += 36

    # Indicadores de progreso de placas debajo de la tarjeta
    if total_slides > 1:
        dot_w = 44
        gap = 16
        total_w = total_slides * dot_w + (total_slides - 1) * gap
        start_x = (VIDEO_WIDTH - total_w) // 2
        for i in range(total_slides):
            x0 = start_x + i * (dot_w + gap)
            color = ACCENT_CYAN if i == slide_index else (40, 56, 82)
            draw.rounded_rectangle([x0, 1212, x0 + dot_w, 1222], radius=5, fill=color)

    # ─── Zona inferior segura: 1255–1465 reservada para subtítulos .ass (MarginV=460) ───
    # Pie discreto en y=1562 (con ~100px de aire debajo de subtítulos y por encima de los últimos 320px UI Shorts)
    footer_text = f"Fuentes y archivo completo en  {site_label}"
    bbox = draw.textbbox((0, 0), footer_text, font=font_footer)
    fw = bbox[2] - bbox[0]
    draw.text(((VIDEO_WIDTH - fw) // 2, 1562), footer_text, fill=TEXT_MUTED, font=font_footer)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(output_path, format="PNG", optimize=True)
    return output_path


def probe_audio_duration(audio_path: Path, fallback_sec: float = 60.0) -> float:
    """Obtiene la duración exacta del audio usando ffprobe (con fallback seguro)."""
    try:
        res = subprocess.run(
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
            check=True,
        )
        val = float(res.stdout.strip())
        if val > 0:
            return val
    except Exception:
        pass
    return max(1.0, float(fallback_sec))


def _escape_ffmpeg_filter_path(path: Path) -> str:
    """Escapa rutas para el filtro `ass=...` de FFmpeg en Linux y Windows."""
    posix = path.resolve().as_posix()
    return posix.replace(":", r"\:").replace("'", r"\'")


def render_vertical_video(
    audio_path: Path,
    ass_path: Path,
    output_mp4: Path,
    personaje_nombre: str,
    personaje_subtitulo: str,
    citas_verificables: list[dict[str, Any]],
    duration_hint_sec: float = 60.0,
    site_label: str = "votoclaro-app.web.app",
    work_dir: Path | None = None,
) -> Path:
    """Renderiza el video final 1080x1920 (9:16), 30fps, H.264 + AAC con subtítulos quemados."""
    tmp_dir = work_dir or output_mp4.parent / f".slides_{output_mp4.stem}"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    output_mp4.parent.mkdir(parents=True, exist_ok=True)

    citas = [c for c in (citas_verificables or []) if isinstance(c, dict) and str(c.get("texto") or "").strip()]
    if not citas:
        citas = [{"texto": f"Análisis verificable sobre {personaje_nombre}.", "fuente": site_label}]

    duration_sec = probe_audio_duration(audio_path, fallback_sec=duration_hint_sec)
    # Margen breve (0.35s) tras la última palabra y tope duro `-t` para evitar silencios largos al final
    target_duration = round(duration_sec + 0.35, 3)
    slide_duration = max(2.0, target_duration / len(citas))

    slide_paths: list[Path] = []
    for idx, cita in enumerate(citas):
        slide_file = tmp_dir / f"slide_{idx:02d}.png"
        render_slide_image(
            output_path=slide_file,
            personaje_nombre=personaje_nombre,
            personaje_subtitulo=personaje_subtitulo,
            cita_texto=str(cita.get("texto") or ""),
            cita_fuente=str(cita.get("fuente") or ""),
            slide_index=idx,
            total_slides=len(citas),
            site_label=site_label,
        )
        slide_paths.append(slide_file)

    # Archivo de lista para el demuxer concat de FFmpeg
    concat_file = tmp_dir / "slides.txt"
    lines: list[str] = []
    for sp in slide_paths:
        escaped_path = sp.resolve().as_posix().replace("'", r"'\''")
        lines.append(f"file '{escaped_path}'")
        lines.append(f"duration {slide_duration:.3f}")
    # Repite la última imagen (requerido por FFmpeg concat demuxer para respetar duración final)
    last_escaped = slide_paths[-1].resolve().as_posix().replace("'", r"'\''")
    lines.append(f"file '{last_escaped}'")
    concat_file.write_text("\n".join(lines) + "\n", encoding="utf-8")

    ass_escaped = _escape_ffmpeg_filter_path(ass_path)
    vf_chain = f"scale={VIDEO_WIDTH}:{VIDEO_HEIGHT}:flags=lanczos,fps={VIDEO_FPS},ass='{ass_escaped}'"

    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(concat_file),
        "-i",
        str(audio_path),
        "-vf",
        vf_chain,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "22",
        "-pix_fmt",
        "yuv420p",
        "-r",
        str(VIDEO_FPS),
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-ar",
        "44100",
        "-movflags",
        "+faststart",
        "-t",
        f"{target_duration:.3f}",
        "-shortest",
        str(output_mp4),
    ]

    logger.info("Renderizando 9:16 con FFmpeg (%d placas, %.1fs) → %s", len(slide_paths), target_duration, output_mp4.name)
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        tail = (proc.stderr or proc.stdout or "")[-600:]
        raise RuntimeError(f"FFmpeg falló (exit {proc.returncode}): {tail}")

    return output_mp4
