"""Síntesis procedural de texturas táctiles, hojas broadsheet/ledger y Polaroids para VotoClaro (costo $0).

Adaptado del estándar Documentary Collage Motion (v2.0) con fuentes multiplataforma (Linux + Windows):
- 4 hojas alternadas de prensa/registro (`tex_news_swap_1..4.jpg`) para Stop-Motion Background Swap.
- Superficies táctiles reales (`tex_paper_light.jpg`, `tex_paper_parchment.jpg`, `tex_paper_kraft.jpg`, `tex_paper_dark.jpg`)
  — jamás colores planos CSS ni ruido sintético Voronoi en fondos planos.
- Tarjeta Polaroid / Expediente (`polaroid_subject.png`): usa la foto real del personaje si `photo_url` es HTTPS válida,
  o sintetiza una ficha editorial de archivo con monograma, partido y distrito.
"""

from __future__ import annotations

import logging
import math
import os
import tempfile
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
from urllib.request import Request, urlopen

logger = logging.getLogger(__name__)

SERIF_BOLD_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
    "C:/Windows/Fonts/georgiab.ttf",
    "C:/Windows/Fonts/timesbd.ttf",
)
SERIF_ITALIC_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf",
    "C:/Windows/Fonts/georgiai.ttf",
    "C:/Windows/Fonts/timesi.ttf",
)
MONO_BOLD_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
    "C:/Windows/Fonts/courbd.ttf",
    "C:/Windows/Fonts/consolab.ttf",
)


def _find_font(candidates: tuple[str, ...], size: int) -> Any:
    from PIL import ImageFont

    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def _make_paper_base(
    width: int,
    height: int,
    base_rgb: tuple[int, int, int],
    *,
    grain_amp: float = 8.0,
    warmth_grad: bool = True,
    striations: bool = False,
    seed: int = 42,
) -> Any:
    """Genera textura orgánica multi-escala de papel/cartulina sin patrones artificiales."""
    import numpy as np
    from PIL import Image, ImageFilter

    rng = np.random.default_rng(seed)
    arr = np.zeros((height, width, 3), dtype=np.float32)
    arr[:, :] = base_rgb

    # Ruido suave de baja frecuencia (fibras/manchas sutiles de papel)
    lo_h, lo_w = max(4, height // 24), max(4, width // 24)
    low = rng.normal(0.0, 1.0, (lo_h, lo_w)).astype(np.float32)
    low_img = Image.fromarray(np.clip((low * 40.0) + 128.0, 0, 255).astype(np.uint8), mode="L")
    low_img = low_img.resize((width, height), Image.BICUBIC).filter(ImageFilter.GaussianBlur(radius=14))
    low_norm = (np.asarray(low_img, dtype=np.float32) - 128.0) / 40.0
    for c in range(3):
        arr[:, :, c] += low_norm * (grain_amp * 1.15)

    # Grano fino de papel
    arr += rng.normal(0.0, grain_amp * 0.52, (height, width, 1)).astype(np.float32)

    # Estrías verticales sutiles (papel oscuro mate de estudio)
    if striations:
        cols = rng.normal(0.0, grain_amp * 0.28, (1, width, 1)).astype(np.float32)
        arr += cols

    if warmth_grad:
        yy, xx = np.mgrid[0:height, 0:width]
        dist = np.hypot((xx - width * 0.5) / (width * 0.65), (yy - height * 0.5) / (height * 0.65))
        vig = np.clip(1.0 - 0.16 * (dist ** 2), 0.78, 1.0)
        arr *= vig[:, :, None]

    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB")


def generate_broadsheet_swaps(
    out_dir: Path,
    topic: str = "POLÍTICA ARGENTINA",
    personaje_nombre: str = "VOTOCLARO",
) -> list[Path]:
    """Genera 4 hojas alternadas de diario/registro rotadas (sin esquinas negras) para Stop-Motion Swap."""
    from PIL import Image, ImageDraw, ImageEnhance

    out_dir.mkdir(parents=True, exist_ok=True)
    clean_topic = (topic or "POLÍTICA ARGENTINA").upper()[:22]
    clean_name = (personaje_nombre or "ARCHIVO").upper()[:24]

    configs = [
        (1, (226, 218, 200), -5.0, "ARCHIVO CÍVICO", "EDICIÓN VERIFICABLE", "broadsheet"),
        (2, (214, 206, 188), 4.5, "REGISTRO PÚBLICO", "MATRIZ DE POSTURAS", "ledger"),
        (3, (230, 224, 212), -3.0, "HEMEROTECA ARGENTINA", "DECLARACIONES EN VIDEO", "broadsheet"),
        (4, (206, 198, 182), 5.8, "BOLETÍN ELECTORAL", "CONTROL DE ARCHIVO", "ledger"),
    ]
    paths: list[Path] = []
    for idx, bg_rgb, angle_deg, headline, subhead, style in configs:
        W, H = 980, 1540
        img = _make_paper_base(W, H, bg_rgb, grain_amp=8.5, seed=100 + idx)
        d = ImageDraw.Draw(img)
        ink = (34, 30, 26)
        ink_mid = (72, 64, 54)
        ink_faint = (124, 114, 100)
        red_ink = (146, 38, 32)
        f_mast = _find_font(SERIF_BOLD_CANDIDATES, 44)
        f_sub = _find_font(MONO_BOLD_CANDIDATES, 18)
        f_body = _find_font(SERIF_ITALIC_CANDIDATES if style == "ledger" else MONO_BOLD_CANDIDATES, 15)

        d.line((60, 86, W - 60, 86), fill=ink, width=5)
        d.line((60, 96, W - 60, 96), fill=ink, width=2)
        d.text((W // 2, 130), headline, font=f_mast, fill=ink, anchor="mm")
        d.line((60, 166, W - 60, 166), fill=ink_mid, width=2)
        d.text((70, 182), subhead, font=f_sub, fill=ink_mid)
        d.text((W - 70, 182), f"EXP. {2026 + idx * 17}", font=f_sub, fill=ink_mid, anchor="ra")
        d.line((60, 210, W - 60, 210), fill=ink, width=3)

        if style == "broadsheet":
            cols = (70, 360, 650)
            d.line((342, 226, 342, H - 80), fill=ink_faint, width=1)
            d.line((632, 226, 632, H - 80), fill=ink_faint, width=1)
            for ci, cx in enumerate(cols):
                y = 240
                sec_lbl = clean_name[:16] if ci == 1 else f"SECCIÓN 0{ci + 1}"
                d.text((cx, y), sec_lbl, font=f_sub, fill=red_ink if ci == 1 else ink)
                y += 30
                d.line((cx, y, cx + 250, y), fill=ink_mid, width=1)
                y += 18
                for li in range(44):
                    if y > H - 100:
                        break
                    d.text(
                        (cx, y),
                        f"REG {(li + 1):02d} · {clean_topic[:11]}",
                        font=f_body,
                        fill=ink_mid if li % 3 else ink,
                    )
                    y += 24
        else:
            for rx in (60, 285, 500, 705, W - 60):
                d.line((rx, 214, rx, H - 80), fill=red_ink if rx in (285, 705) else ink_faint, width=2)
            y, r_idx = 244, 0
            while y < H - 90:
                d.line((60, y, W - 60, y), fill=(138, 152, 166) if r_idx % 4 else red_ink, width=1)
                d.text((78, y - 24), f"EJE {(r_idx % 6) + 1:02d} · {clean_topic[:11]}", font=f_sub, fill=ink_mid)
                d.text((480, y - 24), f"DOC #{110 + r_idx * 7}", font=f_sub, fill=ink, anchor="ra")
                d.text((685, y - 24), f"{((r_idx * 13 + idx * 9) % 89) + 10}%", font=f_sub, fill=red_ink, anchor="ra")
                y += 42
                r_idx += 1

        rot = img.rotate(angle_deg, resample=Image.BICUBIC, fillcolor=bg_rgb)
        left, top = (rot.width - 768) // 2, (rot.height - 1328) // 2
        cropped = rot.crop((left, top, left + 768, top + 1328))
        out_img = ImageEnhance.Contrast(cropped).enhance(0.84)
        out_path = out_dir / f"tex_news_swap_{idx}.jpg"
        out_img.save(out_path, format="JPEG", quality=90)
        paths.append(out_path)
    return paths


def _download_photo_safely(photo_url: str, max_bytes: int = 4 * 1024 * 1024) -> Path | None:
    """Descarga una foto HTTPS verificada con timeout y límite de tamaño."""
    raw = str(photo_url or "").strip()
    if not raw:
        return None
    try:
        parsed = urlparse(raw)
        if parsed.scheme != "https" or not parsed.netloc:
            return None
        req = Request(raw, headers={"User-Agent": "VotoClaro-Studio/2.0"})
        with urlopen(req, timeout=12) as resp:
            data = resp.read(max_bytes + 1)
        if not data or len(data) > max_bytes:
            return None
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".img")
        tmp.write(data)
        tmp.close()
        return Path(tmp.name)
    except Exception as exc:
        logger.debug("No se pudo descargar foto del perfil (%s): %s", raw, exc)
        return None


def generate_subject_polaroid(
    out_path: Path,
    personaje_nombre: str,
    personaje_subtitulo: str,
    photo_url: str = "",
    tag: str = "EXPEDIENTE · VOTOCLARO",
    seed: int = 42,
) -> Path:
    """Genera una Polaroid envejecida mate (con foto real si existe o ficha de archivo con monograma)."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageEnhance

    PW, PH = 520, 624
    card = _make_paper_base(PW, PH, (240, 234, 220), grain_amp=5.0, warmth_grad=False, seed=seed).convert("RGBA")
    win_w, win_h = 460, 444
    x_in, y_in = 30, 32

    photo_tmp = _download_photo_safely(photo_url) if photo_url else None
    photo_graded = None
    if photo_tmp is not None:
        try:
            photo = Image.open(photo_tmp).convert("RGB")
            pw, ph = photo.size
            scale = max(win_w / max(1, pw), win_h / max(1, ph))
            photo = photo.resize((max(1, int(pw * scale)), max(1, int(ph * scale))), Image.LANCZOS)
            cx, cy = max(0, (photo.width - win_w) // 2), max(0, (photo.height - win_h) // 2)
            photo = photo.crop((cx, cy, cx + win_w, cy + win_h))
            photo = ImageEnhance.Contrast(photo).enhance(1.18)
            photo = ImageEnhance.Color(photo).enhance(0.84)
            p_arr = np.asarray(photo, dtype=np.float32)
            for c, factor in enumerate((1.02, 0.96, 0.88)):
                p_arr[:, :, c] = np.clip(p_arr[:, :, c] * factor, 0, 255)
            yy, xx = np.mgrid[0:win_h, 0:win_w]
            dist = np.hypot((xx - win_w * 0.5) / (win_w * 0.62), (yy - win_h * 0.5) / (win_h * 0.62))
            p_arr *= np.clip(1.0 - 0.24 * (dist ** 2.2), 0.65, 1.0)[:, :, None]
            photo_graded = Image.fromarray(p_arr.astype(np.uint8), mode="RGB").convert("RGBA")
        except Exception as exc:
            logger.debug("Foto inválida para Polaroid, usando ficha de archivo: %s", exc)
            photo_graded = None
        finally:
            photo_tmp.unlink(missing_ok=True)

    if photo_graded is None:
        # Ficha editorial fotográfica de archivo con monograma y retícula de prensa
        base = _make_paper_base(win_w, win_h, (28, 34, 46), grain_amp=7.5, striations=True, seed=seed + 7).convert("RGBA")
        bd = ImageDraw.Draw(base)
        # Retícula técnica sutil
        for gx in range(36, win_w, 46):
            bd.line((gx, 0, gx, win_h), fill=(52, 64, 84, 70), width=1)
        for gy in range(36, win_h, 46):
            bd.line((0, gy, win_w, gy), fill=(52, 64, 84, 70), width=1)
        # Doble marco editorial
        bd.rectangle((24, 24, win_w - 24, win_h - 24), outline=(201, 162, 75, 190), width=2)
        bd.rectangle((34, 34, win_w - 34, win_h - 34), outline=(148, 163, 184, 90), width=1)
        initials = "".join(w[0].upper() for w in (personaje_nombre or "VC").split()[:2] if w) or "VC"
        bd.text((win_w // 2, 185), initials, font=_find_font(SERIF_BOLD_CANDIDATES, 138), fill=(236, 232, 222, 245), anchor="mm")
        bd.line((76, 282, win_w - 76, 282), fill=(201, 162, 75, 220), width=3)
        sub_parts = [p.strip().upper() for p in (personaje_subtitulo or "FIGURA POLÍTICA · ARGENTINA").split("·") if p.strip()]
        line1 = (sub_parts[0] if sub_parts else "FIGURA POLÍTICA")[:26]
        line2 = (sub_parts[1] if len(sub_parts) > 1 else "ARGENTINA")[:26]
        bd.text((win_w // 2, 316), line1, font=_find_font(MONO_BOLD_CANDIDATES, 16), fill=(215, 224, 236, 240), anchor="mm")
        bd.text((win_w // 2, 344), line2, font=_find_font(MONO_BOLD_CANDIDATES, 16), fill=(201, 162, 75, 240), anchor="mm")
        bd.text((win_w // 2, 384), "ARCHIVO PÚBLICO VERIFICABLE", font=_find_font(MONO_BOLD_CANDIDATES, 14), fill=(163, 180, 204, 210), anchor="mm")
        photo_graded = base

    draw = ImageDraw.Draw(card)
    draw.rectangle((x_in - 2, y_in - 2, x_in + win_w + 2, y_in + win_h + 2), outline=(145, 136, 122, 255), width=2)
    card.paste(photo_graded, (x_in, y_in))
    draw.line((x_in, y_in, x_in + win_w, y_in), fill=(24, 20, 16, 160), width=3)
    draw.line((x_in, y_in, x_in, y_in + win_h), fill=(24, 20, 16, 130), width=2)
    draw.rectangle((0, 0, PW - 1, PH - 1), outline=(176, 166, 148, 255), width=2)

    draw.text((34, 496), tag[:36].upper(), font=_find_font(MONO_BOLD_CANDIDATES, 19), fill=(104, 92, 78, 255))
    caption = (personaje_nombre or "VotoClaro")[:24]
    draw.text((34, 528), caption, font=_find_font(SERIF_ITALIC_CANDIDATES, 34), fill=(28, 24, 20, 255))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    card.save(out_path, format="PNG")
    return out_path


def generate_tactile_pack(
    assets_dir: Path,
    *,
    topic: str = "POLÍTICA ARGENTINA",
    personaje_nombre: str = "VotoClaro",
    personaje_subtitulo: str = "",
    photo_url: str = "",
) -> dict[str, Path]:
    """Genera todo el set de texturas táctiles + 4 hojas swap + Polaroid en `assets_dir`."""
    assets_dir.mkdir(parents=True, exist_ok=True)

    # Superficies sobredimensionadas (960x1600) para rotaciones Z-Sweep sin exponer esquinas negras
    W, H = 960, 1600
    light_path = assets_dir / "tex_paper_light.jpg"
    _make_paper_base(W, H, (194, 192, 186), grain_amp=7.5, warmth_grad=True, seed=11).save(light_path, quality=90)

    parchment_path = assets_dir / "tex_paper_parchment.jpg"
    _make_paper_base(W, H, (224, 214, 194), grain_amp=8.5, warmth_grad=True, seed=22).save(parchment_path, quality=90)

    kraft_path = assets_dir / "tex_paper_kraft.jpg"
    _make_paper_base(W, H, (134, 126, 114), grain_amp=9.0, warmth_grad=True, seed=33).save(kraft_path, quality=90)

    dark_path = assets_dir / "tex_paper_dark.jpg"
    _make_paper_base(W, H, (14, 17, 24), grain_amp=6.0, warmth_grad=True, striations=True, seed=44).save(dark_path, quality=90)

    swaps = generate_broadsheet_swaps(assets_dir, topic=topic, personaje_nombre=personaje_nombre)
    polaroid_path = generate_subject_polaroid(
        assets_dir / "polaroid_subject.png",
        personaje_nombre=personaje_nombre,
        personaje_subtitulo=personaje_subtitulo,
        photo_url=photo_url,
    )

    return {
        "paper_light": light_path,
        "paper_parchment": parchment_path,
        "paper_kraft": kraft_path,
        "paper_dark": dark_path,
        "polaroid": polaroid_path,
        "swap_1": swaps[0],
        "swap_2": swaps[1],
        "swap_3": swaps[2],
        "swap_4": swaps[3],
    }
