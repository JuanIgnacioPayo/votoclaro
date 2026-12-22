"""Síntesis procedural de texturas táctiles, hojas broadsheet/ledger y Polaroids para VotoClaro (costo $0).

Adaptado del estándar Documentary Collage Motion (v2.0) con fuentes multiplataforma (Linux + Windows):
- 4 hojas alternadas de prensa/registro (`tex_news_swap_1..4.jpg`) para Stop-Motion Background Swap.
- Superficies táctiles reales (`tex_paper_light.jpg`, `tex_paper_parchment.jpg`, `tex_paper_kraft.jpg`, `tex_paper_dark.jpg`)
  — jamás colores planos CSS ni ruido sintético Voronoi en fondos planos.
- Tarjeta Polaroid / Expediente (`polaroid_subject.png`): usa la foto real del personaje si `photo_url` es HTTPS válida,
  o sintetiza una ficha editorial de archivo con monograma, partido y distrito.
"""

from __future__ import annotations

import json
import logging
import math
import os
import tempfile
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus, urlparse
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


_BAD_IMAGE_KEYWORDS = (
    "flag",
    "bandera",
    "logo",
    "escudo",
    "coat_of_arms",
    "signature",
    "firma",
    "mapa",
    "map_",
    "icon",
    "symbol",
    "emblem",
    "seal",
    "svg",
    "chart",
    "graph",
)


def _is_usable_photo_title(title: str) -> bool:
    low = str(title or "").lower()
    if any(bad in low for bad in _BAD_IMAGE_KEYWORDS):
        return False
    return low.endswith((".jpg", ".jpeg", ".png", ".webp"))


def _fetch_json_safely(url: str, timeout: int = 8) -> dict[str, Any]:
    try:
        req = Request(
            url,
            headers={
                "User-Agent": "VotoClaro-Studio/2.0 (https://votoclaro-app.web.app; journalism archive)",
                "Accept": "application/json",
            },
        )
        with urlopen(req, timeout=timeout) as resp:
            raw = resp.read(512 * 1024)
        data = json.loads(raw.decode("utf-8", errors="replace"))
        return data if isinstance(data, dict) else {}
    except Exception as exc:
        logger.debug("No se pudo consultar API de fotos libres (%s): %s", url[:80], exc)
        return {}


def fetch_free_candidate_photos(
    personaje_nombre: str,
    *,
    primary_photo_url: str = "",
    limit: int = 4,
) -> list[str]:
    """Busca fotos gratuitas con licencia libre (Wikipedia ES + Wikimedia Commons) de un candidato."""
    urls: list[str] = []
    seen: set[str] = set()

    def _add(u: str) -> None:
        clean = str(u or "").strip()
        if not clean:
            return
        parsed = urlparse(clean)
        if parsed.scheme != "https" or not parsed.netloc:
            return
        dedup_key = f"{parsed.netloc}{parsed.path}"
        if dedup_key in seen:
            return
        seen.add(dedup_key)
        urls.append(clean)

    _add(primary_photo_url)

    clean_name = str(personaje_nombre or "").strip()
    if len(clean_name) < 3 or len(urls) >= limit:
        return urls[:limit]

    q = quote_plus(clean_name)

    # 1. Retrato principal desde Wikipedia en español (CC / Dominio Público)
    wiki_url = (
        "https://es.wikipedia.org/w/api.php?action=query&format=json"
        f"&generator=search&gsrsearch={q}&gsrlimit=2&prop=pageimages&piprop=thumbnail&pithumbsize=900"
    )
    wiki_data = _fetch_json_safely(wiki_url)
    for page in (wiki_data.get("query") or {}).get("pages", {}).values():
        thumb = str((page.get("thumbnail") or {}).get("source") or "")
        if thumb and not any(bad in thumb.lower() for bad in _BAD_IMAGE_KEYWORDS):
            _add(thumb)
        if len(urls) >= limit:
            return urls[:limit]

    # 2. Galería adicional desde Wikimedia Commons (namespace 6 = File)
    commons_url = (
        "https://commons.wikimedia.org/w/api.php?action=query&format=json"
        f"&generator=search&gsrnamespace=6&gsrsearch={q}&gsrlimit=14"
        "&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=900"
    )
    commons_data = _fetch_json_safely(commons_url)
    pages = list((commons_data.get("query") or {}).get("pages", {}).values())
    # Ordenar por relevancia del índice de búsqueda si existe
    pages.sort(key=lambda p: int(p.get("index") or 999))
    for page in pages:
        title = str(page.get("title") or "")
        if not _is_usable_photo_title(title):
            continue
        infos = page.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        mime = str(info.get("mime") or "").lower()
        if mime not in ("image/jpeg", "image/png", "image/webp"):
            continue
        w = int(info.get("width") or 0)
        h = int(info.get("height") or 0)
        if w < 280 or h < 280:
            continue
        _add(info.get("thumburl") or info.get("url") or "")
        if len(urls) >= limit:
            break

    logger.info("Fotos libres encontradas para '%s': %d", clean_name, len(urls))
    return urls[:limit]


def generate_tactile_pack(
    assets_dir: Path,
    *,
    topic: str = "POLÍTICA ARGENTINA",
    personaje_nombre: str = "VotoClaro",
    personaje_subtitulo: str = "",
    photo_url: str = "",
    extra_photo_urls: list[str] | None = None,
    auto_fetch_free_photos: bool = True,
) -> dict[str, Any]:
    """Genera todo el set de texturas táctiles + 4 hojas swap + galería Polaroid en `assets_dir`."""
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

    # Pool de fotos: explícitas + búsqueda gratuita en Wikipedia/Wikimedia Commons
    photo_pool: list[str] = []
    for u in [photo_url, *(extra_photo_urls or [])]:
        clean = str(u or "").strip()
        if clean and clean not in photo_pool:
            photo_pool.append(clean)
    if auto_fetch_free_photos and len(photo_pool) < 4:
        for u in fetch_free_candidate_photos(personaje_nombre, primary_photo_url=photo_url, limit=4):
            if u not in photo_pool:
                photo_pool.append(u)

    tags = (
        "EXPEDIENTE · VOTOCLARO",
        "ARCHIVO FOTOGRÁFICO",
        "REGISTRO PÚBLICO",
        "COBERTURA DE PRENSA",
    )
    polaroids: list[Path] = []
    if photo_pool:
        for i, p_url in enumerate(photo_pool[:4]):
            fname = "polaroid_subject.png" if i == 0 else f"polaroid_subject_{i + 1}.png"
            pol_path = generate_subject_polaroid(
                assets_dir / fname,
                personaje_nombre=personaje_nombre,
                personaje_subtitulo=personaje_subtitulo,
                photo_url=p_url,
                tag=tags[i % len(tags)],
                seed=42 + i * 13,
            )
            polaroids.append(pol_path)
    else:
        polaroids.append(
            generate_subject_polaroid(
                assets_dir / "polaroid_subject.png",
                personaje_nombre=personaje_nombre,
                personaje_subtitulo=personaje_subtitulo,
                photo_url="",
            )
        )

    return {
        "paper_light": light_path,
        "paper_parchment": parchment_path,
        "paper_kraft": kraft_path,
        "paper_dark": dark_path,
        "polaroid": polaroids[0],
        "polaroids": polaroids,
        "photo_urls": photo_pool[:4],
        "swap_1": swaps[0],
        "swap_2": swaps[1],
        "swap_3": swaps[2],
        "swap_4": swaps[3],
    }


SANS_BOLD_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "C:/Windows/Fonts/impact.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "C:/Windows/Fonts/segoeuib.ttf",
)


def _wrap_thumbnail_headline(text: str, max_words: int = 9, max_chars_per_line: int = 14) -> list[str]:
    """Envuelve el titular completo (hasta 9 palabras, máx. 4 líneas) sin cortar palabras clave."""
    clean = " ".join(str(text or "").replace("#Shorts", "").replace("#shorts", "").split()).strip()
    words = clean.split()[:max_words]
    if not words:
        return ["ARCHIVO", "VERIFICABLE"]
    lines: list[str] = []
    cur: list[str] = []
    for w in words:
        cand = " ".join([*cur, w])
        if cur and len(cand) > max_chars_per_line and len(lines) < 3:
            lines.append(" ".join(cur).upper())
            cur = [w]
        else:
            cur.append(w)
    if cur:
        lines.append(" ".join(cur).upper())
    return lines[:4]


def generate_youtube_thumbnail(
    out_path: Path,
    *,
    personaje_nombre: str,
    headline: str,
    badge: str = "ARCHIVO VERIFICABLE",
    photo_url: str = "",
    accent_rgb: tuple[int, int, int] = (250, 204, 21),
) -> Path:
    """Genera una portada YouTube 1280x720 siguiendo mejores prácticas de alto CTR:
    - Regla de tercios: rostro/foto grande a la derecha + titular gigante (3-6 palabras) a la izquierda.
    - Alto contraste, borde de texto legible en pantallas chicas y esquina inferior derecha libre (timestamp).
    """
    import numpy as np
    from PIL import Image, ImageDraw, ImageEnhance

    W, H = 1280, 720
    canvas = Image.new("RGB", (W, H), (10, 14, 24))

    # Fondo con gradiente direccional + brillo sutil detrás del candidato
    yy, xx = np.mgrid[0:H, 0:W]
    arr = np.zeros((H, W, 3), dtype=np.float32)
    arr[:, :] = (11, 15, 26)
    glow = np.exp(-(((xx - W * 0.74) / 380.0) ** 2 + ((yy - H * 0.45) / 320.0) ** 2))
    for c in range(3):
        arr[:, :, c] += glow * (accent_rgb[c] * 0.24)
    canvas = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB").convert("RGBA")

    # Foto del candidato (explícita o buscada gratis en Wikipedia/Wikimedia Commons)
    chosen_url = str(photo_url or "").strip()
    if not chosen_url:
        found = fetch_free_candidate_photos(personaje_nombre, limit=1)
        chosen_url = found[0] if found else ""

    photo_tmp = _download_photo_safely(chosen_url) if chosen_url else None
    if photo_tmp is not None:
        try:
            photo = Image.open(photo_tmp).convert("RGB")
            pw, ph = photo.size
            target_w, target_h = 680, H
            scale = max(target_w / max(1, pw), target_h / max(1, ph))
            photo = photo.resize((max(1, int(pw * scale)), max(1, int(ph * scale))), Image.LANCZOS)
            # Encuadre priorizando el tercio superior (rostro)
            cx = max(0, (photo.width - target_w) // 2)
            cy = max(0, min(photo.height - target_h, int((photo.height - target_h) * 0.18)))
            photo = photo.crop((cx, cy, cx + target_w, cy + target_h))
            photo = ImageEnhance.Contrast(photo).enhance(1.18)
            photo = ImageEnhance.Sharpness(photo).enhance(1.15)

            # Máscara de fundido suave hacia el lado izquierdo para integrar con el texto
            mask_x = np.linspace(0.0, 1.0, target_w, dtype=np.float32)
            alpha_1d = np.clip((mask_x - 0.04) / 0.34, 0.0, 1.0) ** 1.35
            alpha = np.tile((alpha_1d * 255.0).astype(np.uint8), (target_h, 1))
            photo_rgba = photo.convert("RGBA")
            photo_rgba.putalpha(Image.fromarray(alpha, mode="L"))
            canvas.alpha_composite(photo_rgba, (W - target_w, 0))
        except Exception as exc:
            logger.debug("No se pudo procesar foto para portada YouTube: %s", exc)
        finally:
            photo_tmp.unlink(missing_ok=True)

    draw = ImageDraw.Draw(canvas)

    # Franja lateral de acento (identidad visual)
    draw.rectangle((0, 0, 16, H), fill=(*accent_rgb, 255))

    # Pill superior izquierda: VOTOCLARO + categoría
    badge_font = _find_font(MONO_BOLD_CANDIDATES, 22)
    badge_text = f"VOTOCLARO · {badge[:22].upper()}"
    bbox = draw.textbbox((0, 0), badge_text, font=badge_font)
    bw, bh = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.rounded_rectangle((56, 52, 56 + bw + 34, 52 + bh + 20), radius=12, fill=(*accent_rgb, 255))
    draw.text((73, 61), badge_text, font=badge_font, fill=(12, 16, 26, 255))

    # Titular gigante de alto impacto (sin cortar palabras, tamaño adaptativo a 2-4 líneas)
    lines = _wrap_thumbnail_headline(headline)
    font_size = 92 if len(lines) <= 2 else (76 if len(lines) == 3 else 64)
    head_font = _find_font(SANS_BOLD_CANDIDATES, font_size)
    y_cursor = 165 if len(lines) <= 2 else (148 if len(lines) == 3 else 138)
    line_step = int(font_size * 1.16)
    for idx, line in enumerate(lines):
        fill_col = (*accent_rgb, 255) if idx == len(lines) - 1 and len(lines) >= 2 else (255, 255, 255, 255)
        draw.text(
            (56, y_cursor),
            line,
            font=head_font,
            fill=fill_col,
            stroke_width=6,
            stroke_fill=(8, 11, 18, 255),
        )
        y_cursor += line_step

    # Etiqueta inferior izquierda con nombre del candidato (esquina derecha libre para duración YouTube)
    name_font = _find_font(SANS_BOLD_CANDIDATES, 34)
    name_txt = (personaje_nombre or "VotoClaro").upper()[:28]
    nb = draw.textbbox((0, 0), name_txt, font=name_font)
    nw, nh = nb[2] - nb[0], nb[3] - nb[1]
    draw.rounded_rectangle(
        (56, H - 108, 56 + nw + 40, H - 108 + nh + 24),
        radius=14,
        fill=(18, 24, 38, 235),
        outline=(255, 255, 255, 55),
        width=2,
    )
    draw.text((76, H - 96), name_txt, font=name_font, fill=(242, 245, 250, 255))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(out_path, format="JPEG", quality=92, optimize=True)
    return out_path
