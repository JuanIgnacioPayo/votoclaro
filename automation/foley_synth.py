"""Síntesis procedural de Foley documental y mezcla broadcast `-14 LUFS` para VotoClaro (costo $0).

Adaptado de `99phx/documentary-collage-motion/scripts/synth_foley.py`:
- Genera en Python (`numpy` + `scipy`) efectos táctiles sincronizados a cada corte/impacto:
  `whoosh`, `paper_rip`, `stamp_slam`, `marker_slash`, `typewriter`, `shutter`, `page_flip`, `thud`, `crinkle`, `pen`, `pop`.
- Añade cama documental sobria y mezcla con la locución `edge-tts` aplicando *sidechain ducking*
  y normalización `loudnorm` a `-14 LUFS` en FFmpeg.
"""

from __future__ import annotations

import logging
import subprocess
import wave
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

SR = 44100


def _bandpass(sig: Any, low: float, high: float, order: int = 2) -> Any:
    import numpy as np

    try:
        from scipy.signal import butter, lfilter

        lo = max(20.0, float(low)) / (SR / 2.0)
        hi = min(SR / 2.0 - 500.0, float(high)) / (SR / 2.0)
        if lo >= hi:
            return sig
        b, a = butter(order, [lo, hi], btype="band")
        return lfilter(b, a, sig)
    except ImportError:
        # Fallback puro en NumPy vía FFT (funciona en cualquier entorno sin scipy)
        freqs = np.fft.rfftfreq(len(sig), d=1.0 / SR)
        spec = np.fft.rfft(sig)
        mask = (freqs >= max(20.0, float(low))) & (freqs <= min(SR / 2.0 - 500.0, float(high)))
        return np.fft.irfft(spec * mask, n=len(sig))


def _lowpass(sig: Any, cutoff: float, order: int = 2) -> Any:
    import numpy as np

    try:
        from scipy.signal import butter, lfilter

        c = min(SR / 2.0 - 500.0, max(30.0, float(cutoff))) / (SR / 2.0)
        b, a = butter(order, c, btype="low")
        return lfilter(b, a, sig)
    except ImportError:
        freqs = np.fft.rfftfreq(len(sig), d=1.0 / SR)
        spec = np.fft.rfft(sig)
        mask = freqs <= min(SR / 2.0 - 500.0, max(30.0, float(cutoff)))
        return np.fft.irfft(spec * mask, n=len(sig))


def _add_event(buf: Any, t_sec: float, sig: Any, gain: float = 1.0) -> None:
    i0 = int(max(0.0, float(t_sec)) * SR)
    i1 = min(len(buf), i0 + len(sig))
    if 0 <= i0 < len(buf) and i1 > i0:
        buf[i0:i1] += sig[: i1 - i0] * float(gain)


def make_whoosh(dur: float = 0.38, f0: float = 180.0, f1: float = 1500.0, seed: int = 101) -> Any:
    import numpy as np

    n = max(1, int(SR * dur))
    t = np.linspace(0.0, 1.0, n)
    noise = np.random.default_rng(seed).normal(0.0, 1.0, n)
    env = np.maximum(np.sin(np.pi * t), 0.0) ** 1.8
    return (_bandpass(noise, f0, f0 * 2.4) * (1.0 - t) + _bandpass(noise, f1 * 0.4, f1) * t) * env


def make_typewriter(seed: int = 1) -> Any:
    import numpy as np

    n = max(1, int(SR * 0.045))
    t = np.linspace(0.0, 0.045, n)
    burst = np.random.default_rng(seed).normal(0.0, 1.0, n) * np.exp(-t * 140.0)
    return _bandpass(burst, 1200, 6500) + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 220.0) * 0.35


def make_thud(dur: float = 0.32, f_start: float = 145.0, f_end: float = 40.0, seed: int = 77) -> Any:
    import numpy as np

    n = max(1, int(SR * dur))
    t = np.linspace(0.0, dur, n)
    freq = f_end + (f_start - f_end) * np.exp(-t * 18.0)
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 11.0)
    slap = _lowpass(np.random.default_rng(seed).normal(0.0, 1.0, n), 450) * np.exp(-t * 55.0) * 0.4
    return body + slap


def make_pop(freq: float = 520.0) -> Any:
    import numpy as np

    n = max(1, int(SR * 0.09))
    t = np.linspace(0.0, 0.09, n)
    f = freq * (1.0 + 0.65 * np.exp(-t * 60.0))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 48.0)


def make_pen_scratch(dur: float = 0.34, seed: int = 303) -> Any:
    import numpy as np

    n = max(1, int(SR * dur))
    t = np.linspace(0.0, dur, n)
    noise = np.random.default_rng(seed).normal(0.0, 1.0, n)
    return _bandpass(noise, 2400, 7200) * (0.5 + 0.5 * np.sin(2 * np.pi * 16 * t)) * (np.sin(np.pi * t / dur) ** 0.7)


def make_page_flip(dur: float = 0.18, seed: int = 404) -> Any:
    import numpy as np

    n = max(1, int(SR * dur))
    t = np.linspace(0.0, dur, n)
    noise = np.random.default_rng(seed).normal(0.0, 1.0, n)
    return _bandpass(noise, 900, 5200) * np.exp(-((t - dur * 0.35) ** 2) / (2 * (dur * 0.18) ** 2))


def make_paper_crinkle(dur: float = 0.44, seed: int = 606) -> Any:
    import numpy as np

    n = max(1, int(SR * dur))
    t = np.linspace(0.0, dur, n)
    rng = np.random.default_rng(seed)
    noise = _bandpass(rng.normal(0.0, 1.0, n), 1400, 7800)
    mod = np.abs(_lowpass(rng.normal(0.0, 1.0, n), 28))
    return noise * mod * (np.sin(np.pi * t / dur) ** 0.6) * 2.1


def make_paper_rip(dur: float = 0.36, seed: int = 707) -> Any:
    import numpy as np

    n = max(1, int(SR * dur))
    t = np.linspace(0.0, dur, n, endpoint=False)
    env = np.minimum(1.0, t / 0.025) * np.exp(-t * 4.5)
    rip_mod = 0.65 + 0.35 * np.sin(2 * np.pi * 42 * t + 3 * np.sin(2 * np.pi * 11 * t))
    raw = np.random.default_rng(seed).normal(0.0, 1.0, n) * rip_mod * env
    return _bandpass(raw, 900, 5800) * 1.15 + _lowpass(raw, 420) * 0.45


def make_stamp_slam(dur: float = 0.26, seed: int = 909) -> Any:
    th = make_thud(dur, 185, 40, seed=seed)
    cl = make_typewriter(seed=seed + 1)
    th[: len(cl)] += cl * 0.65
    return th


def make_marker_slash(dur: float = 0.28, seed: int = 950) -> Any:
    import numpy as np

    n = max(1, int(SR * dur))
    t = np.linspace(0.0, dur, n, endpoint=False)
    env = np.maximum(np.sin(np.pi * (t / dur)), 0.0) ** 1.1
    return _bandpass(np.random.default_rng(seed).normal(0.0, 1.0, n), 1400, 4800) * env


FOLEY_BUILDERS: dict[str, Any] = {
    "whoosh": lambda ev, i: make_whoosh(ev.get("dur", 0.38), seed=100 + i),
    "typewriter": lambda ev, i: make_typewriter(seed=200 + i),
    "shutter": lambda ev, i: make_typewriter(seed=250 + i),
    "thud": lambda ev, i: make_thud(ev.get("dur", 0.32), seed=300 + i),
    "pop": lambda ev, i: make_pop(ev.get("freq", 520.0)),
    "pen": lambda ev, i: make_pen_scratch(ev.get("dur", 0.34), seed=400 + i),
    "page_flip": lambda ev, i: make_page_flip(ev.get("dur", 0.18), seed=500 + i),
    "crinkle": lambda ev, i: make_paper_crinkle(ev.get("dur", 0.44), seed=700 + i),
    "paper_rip": lambda ev, i: make_paper_rip(ev.get("dur", 0.36), seed=750 + i),
    "stamp_slam": lambda ev, i: make_stamp_slam(ev.get("dur", 0.26), seed=850 + i),
    "marker_slash": lambda ev, i: make_marker_slash(ev.get("dur", 0.28), seed=900 + i),
}


def render_foley_track(
    duration_sec: float,
    events: list[dict[str, Any]],
    out_wav: Path,
    *,
    underscore: bool = True,
    bpm: float = 108.0,
) -> Path:
    """Renderiza una pista WAV mono (44.1kHz) con Foley sincronizado + cama documental sutil."""
    import numpy as np

    dur = max(1.0, float(duration_sec))
    n_samples = int(SR * dur)
    buf = np.zeros(n_samples, dtype=np.float64)

    if underscore:
        t_all = np.arange(n_samples) / SR
        # Cama documental grave sobria y discreta (Re menor neutro, sin melodrama)
        pad = 0.032 * np.sin(2 * np.pi * 73.42 * t_all) + 0.018 * np.sin(2 * np.pi * 110.0 * t_all)
        pad *= np.clip(t_all / 0.5, 0.0, 1.0) * np.clip((dur - t_all) / 0.8, 0.0, 1.0)
        buf += pad
        # Pulso periodístico muy suave (tipo reloj/redacción)
        notes = (293.66, 329.63, 261.63, 293.66, 349.23, 329.63, 293.66, 220.00)
        beat = 60.0 / max(60.0, float(bpm))
        for b in range(int(dur / beat)):
            tt = np.linspace(0.0, 0.24, int(SR * 0.24))
            f = notes[b % len(notes)]
            pluck = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)) * np.exp(-tt * 16.0)
            _add_event(buf, b * beat, pluck, gain=0.055)

    for i, ev in enumerate(events or []):
        fn = FOLEY_BUILDERS.get(str(ev.get("type") or "").strip().lower())
        if fn:
            _add_event(buf, float(ev.get("t", 0.0)), fn(ev, i), gain=float(ev.get("gain", 0.26)))

    buf = np.nan_to_num(buf, nan=0.0, posinf=0.0, neginf=0.0)
    buf = np.tanh(buf * 1.1)
    peak = float(np.max(np.abs(buf))) + 1e-6
    pcm = (buf / peak * 0.82 * 32767.0).astype(np.int16)

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    logger.info("Foley procedural generado: %.2fs, %d eventos → %s", dur, len(events or []), out_wav.name)
    return out_wav


def mix_voice_and_foley(
    voice_path: Path,
    foley_wav: Path,
    out_m4a: Path,
    *,
    target_duration: float,
    foley_volume: float = 0.24,
    radial_mastering: bool = True,
) -> Path:
    """Mezcla locución (con masterización radial documental) + Foley con sidechain ducking y `-14 LUFS`."""
    out_m4a.parent.mkdir(parents=True, exist_ok=True)
    # Cadena radial/documental sobre la voz: limpia subgraves, suma calidez grave, quita encajonamiento,
    # realza presencia vocal, suaviza sibilancias y comprime con pegada broadcast.
    voice_chain = (
        "highpass=f=75,"
        "equalizer=f=135:t=q:w=1.1:g=2.8,"
        "equalizer=f=320:t=q:w=1.3:g=-2.0,"
        "equalizer=f=3200:t=q:w=1.2:g=2.6,"
        "equalizer=f=6800:t=q:w=2.0:g=-1.8,"
        "acompressor=threshold=-18dB:ratio=3.2:attack=10:release=140:makeup=2.2,"
        if radial_mastering
        else ""
    )
    # Voz siempre protagonista; Foley + cama bajan suavemente cuando hay voz (`sidechaincompress`)
    fc = (
        f"[0:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,"
        f"{voice_chain}"
        f"apad=whole_dur={target_duration:.3f},asplit=2[vo_mix][vo_sc];"
        f"[1:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,"
        f"volume={foley_volume:.3f},apad=whole_dur={target_duration:.3f}[bed];"
        f"[bed][vo_sc]sidechaincompress=threshold=0.03:ratio=4.5:attack=15:release=220[bed_duck];"
        f"[vo_mix][bed_duck]amix=inputs=2:duration=first:normalize=0,"
        f"loudnorm=I=-14:TP=-1.5:LRA=9[outa]"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-i",
        str(voice_path),
        "-i",
        str(foley_wav),
        "-filter_complex",
        fc,
        "-map",
        "[outa]",
        "-t",
        f"{target_duration:.3f}",
        "-c:a",
        "aac",
        "-b:a",
        "160k",
        "-ar",
        "44100",
        str(out_m4a),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        logger.warning("Mix sidechain falló (%s); usando voz directa normalizada.", (proc.stderr or "")[-250:])
        fallback = [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(voice_path),
            "-af",
            "loudnorm=I=-14:TP=-1.5:LRA=11",
            "-t",
            f"{target_duration:.3f}",
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            "-ar",
            "44100",
            str(out_m4a),
        ]
        subprocess.run(fallback, check=True, capture_output=True, text=True)
    return out_m4a
