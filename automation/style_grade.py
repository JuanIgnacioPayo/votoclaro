"""Acabado analógico forense calibrado para VotoClaro (Look A 10fps CRT / Look B 12fps Archivo).

Adaptado de `99phx/documentary-collage-motion/scripts/style_grade.py`:
- Look A (Editorial Archival CRT — 10fps en contenedor 30fps, `--phase 1`):
  micro-suavizado óptico (σ=0.38), aberración cromática RGB sub-píxel, halation suave,
  scanlines sinusoidales 240p y grano 35mm fino.
- Look B (Archivo / Pergamino — 12fps en contenedor 30fps):
  calidez sepia-ámbar, textura de papel en Multiply, vinheta radial acentuada, cero scanlines.
"""

from __future__ import annotations

import logging
import math
import subprocess
from pathlib import Path
from typing import Any

import numpy as np

logger = logging.getLogger(__name__)


def build_look_assets(height: int, width: int) -> tuple[np.ndarray, tuple[np.ndarray, np.ndarray, np.ndarray], np.ndarray, np.ndarray]:
    """Construye máscaras de scanlines 240p, aberración RGB sub-píxel y viñetas calibradas."""
    period = height / 238.0
    y = np.arange(height, dtype=np.float32)[:, None]
    # Profundidad 0.115 conserva la firma CRT 240p manteniendo lectura nítida en móvil
    scan_1d = 1.0 - 0.115 * 0.5 * (1.0 + np.sin(2.0 * math.pi * y / period))
    scan_mask = np.repeat(scan_1d[:, :, None], width, axis=1).astype(np.float32)

    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    nx = (xx - width / 2.0) / (width / 2.0)
    ny = (yy - height / 2.0) / (height / 2.0)
    r = np.sqrt(nx * nx + ny * ny)
    r2 = nx * nx + ny * ny
    scale_w = width / 720.0
    shift_mag = (0.48 + 0.95 * np.clip(r, 0.0, 1.25)) * scale_w
    map_r_x = np.clip(xx + shift_mag, 0, width - 1).astype(np.float32)
    map_b_x = np.clip(xx - shift_mag, 0, width - 1).astype(np.float32)

    vig_a = np.clip(1.0 - 0.06 * r2, 0.88, 1.0)[:, :, None].astype(np.float32)
    vig_b = np.clip(1.0 - 0.44 * (r2 ** 1.12), 0.34, 1.0)[:, :, None].astype(np.float32)
    return scan_mask, (map_r_x, map_b_x, yy), vig_a, vig_b


def apply_look_a(
    frame_bgr: np.ndarray,
    rng: np.random.Generator,
    scan_mask: np.ndarray,
    rgb_maps: tuple[np.ndarray, np.ndarray, np.ndarray],
    vig_a: np.ndarray,
) -> np.ndarray:
    """Look A: Editorial Archival CRT (10fps)."""
    import cv2

    map_r_x, map_b_x, yy = rgb_maps
    f = frame_bgr.astype(np.float32)

    f = cv2.GaussianBlur(f, (0, 0), sigmaX=0.38, sigmaY=0.38)
    b = cv2.remap(f[:, :, 0], map_b_x, yy, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    g = f[:, :, 1]
    r = cv2.remap(f[:, :, 2], map_r_x, yy, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    f = np.stack([b, g, r], axis=2)

    lum = 0.114 * f[:, :, 0] + 0.587 * f[:, :, 1] + 0.299 * f[:, :, 2]
    hi = np.clip((lum - 185.0) / 70.0, 0.0, 1.0)[:, :, None] * f
    bloom = cv2.GaussianBlur(hi, (0, 0), sigmaX=7.0, sigmaY=7.0)
    f = f + bloom * 0.18

    f = f * scan_mask
    f = f * vig_a
    grain = rng.normal(0.0, 3.2, f.shape[:2]).astype(np.float32)[:, :, None]
    return np.clip(f + grain, 0, 255).astype(np.uint8)


def apply_look_b(
    frame_bgr: np.ndarray,
    rng: np.random.Generator,
    vig_b: np.ndarray,
    paper_tex: np.ndarray | None = None,
) -> np.ndarray:
    """Look B: Archivo / Pergamino (12fps, cero scanlines, cero aberración RGB)."""
    f = frame_bgr.astype(np.float32) / 255.0

    gray = (0.114 * f[:, :, 0] + 0.587 * f[:, :, 1] + 0.299 * f[:, :, 2])[:, :, None]
    f = f * 0.80 + gray * 0.20
    gain = np.array([0.85, 0.97, 1.06], dtype=np.float32)[None, None, :]  # BGR
    lift = np.array([0.014, 0.028, 0.038], dtype=np.float32)[None, None, :]
    f = np.clip(f * gain + lift, 0.0, 1.0)
    f = np.clip((f - 0.5) * 1.11 + 0.5, 0.0, 1.0)

    if paper_tex is not None:
        f = f * (0.86 + 0.14 * paper_tex)

    f = f * vig_b
    grain = rng.normal(0.0, 0.011, f.shape[:2]).astype(np.float32)[:, :, None]
    return np.clip((f + grain) * 255.0, 0, 255).astype(np.uint8)


def grade_video(
    inp: Path,
    out: Path,
    *,
    look: str = "A",
    posterize: bool = True,
    paper_path: Path | None = None,
    phase: int = 1,
) -> Path:
    """Aplica el grading analógico calibrado frame por frame y escribe el MP4 sin audio."""
    import cv2

    chosen = "B" if str(look or "A").strip().upper() == "B" else "A"
    cap = cv2.VideoCapture(str(inp))
    if not cap.isOpened():
        raise FileNotFoundError(f"No se pudo abrir video de entrada para grading: {inp}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    scan_mask, rgb_maps, vig_a, vig_b = build_look_assets(height, width)
    paper_tex = None
    if paper_path and paper_path.is_file():
        pt = cv2.imread(str(paper_path))
        if pt is not None:
            paper_tex = cv2.resize(pt, (width, height), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0

    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-s",
        f"{width}x{height}",
        "-pix_fmt",
        "bgr24",
        "-r",
        f"{fps:.6f}",
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "18",
        "-preset",
        "veryfast",
        str(out),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None

    rng = np.random.default_rng(1337)
    target_fps = 10.0 if chosen == "A" else 12.0
    last_held: np.ndarray | None = None
    last_bucket = -1
    idx = 0

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            bucket = int(math.floor(((idx + phase) / fps) * target_fps + 1e-6))
            if (not posterize) or (bucket != last_bucket) or (last_held is None):
                if chosen == "A":
                    last_held = apply_look_a(frame, rng, scan_mask, rgb_maps, vig_a)
                else:
                    last_held = apply_look_b(frame, rng, vig_b, paper_tex)
                last_bucket = bucket
            proc.stdin.write(last_held.tobytes())
            idx += 1
    finally:
        cap.release()
        proc.stdin.close()
        rc = proc.wait()

    if rc != 0:
        raise RuntimeError(f"FFmpeg falló durante style_grade (exit {rc}).")
    logger.info("Grading analógico completado: %d frames (Look %s, %dfps) → %s", idx, chosen, int(target_fps), out.name)
    return out
