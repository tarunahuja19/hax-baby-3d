#!/usr/bin/env python3
"""Offline numpy-only re-implementation of src/lib/audio/sfx.ts.

Renders audition previews / fallbacks for the Kettle & Kitten sound set to
design/sfx-preview/*.wav (44.1 kHz, 16-bit mono), then converts each to .ogg
with ffmpeg (libvorbis, q4). Peaks are normalised to -3 dBFS with 10 ms fades.

The shipped site never loads these files: the real sounds are synthesised live
by sfx.ts. Parameters here mirror that module so the two sound alike
(they are not sample-identical: Web Audio filters/noise differ slightly).

Usage: python3 scripts/render_sfx.py
"""
from __future__ import annotations

import math
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
FLOOR = 1e-4
PEAK_DBFS = -3.0
REVERB_RETURN = 3.0  # keep equal to reverbOut.gain in sfx.ts
FADE_S = 0.010
OUT_DIR = Path(__file__).resolve().parent.parent / "design" / "sfx-preview"

rng = np.random.default_rng(404)


# --------------------------------------------------------------------------
# DSP helpers
# --------------------------------------------------------------------------
def rand(lo: float, hi: float) -> float:
    return float(rng.uniform(lo, hi))


def t_axis(seconds: float) -> np.ndarray:
    return np.arange(int(round(seconds * SR))) / SR


def biquad(x: np.ndarray, kind: str, freq: float, q: float = 0.7071) -> np.ndarray:
    """RBJ biquad (same family Web Audio's BiquadFilterNode uses)."""
    w0 = 2 * math.pi * freq / SR
    cw, sw = math.cos(w0), math.sin(w0)
    alpha = sw / (2 * q)
    if kind == "lowpass":
        b0, b1, b2 = (1 - cw) / 2, 1 - cw, (1 - cw) / 2
    elif kind == "highpass":
        b0, b1, b2 = (1 + cw) / 2, -(1 + cw), (1 + cw) / 2
    elif kind == "bandpass":  # constant 0 dB peak gain
        b0, b1, b2 = alpha, 0.0, -alpha
    else:
        raise ValueError(kind)
    a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    y = np.zeros(len(x))
    x1 = x2 = y1 = y2 = 0.0
    xs = x.tolist()
    out = y  # fill via python floats for speed
    for i, xn in enumerate(xs):
        yn = b0 * xn + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        out[i] = yn
        x2, x1 = x1, xn
        y2, y1 = y1, yn
    return out


def white(n: int) -> np.ndarray:
    return rng.uniform(-1, 1, n)


def brown(n: int) -> np.ndarray:
    """Leaky-integrated white noise, peak-normalised (mirrors sfx.ts)."""
    w = rng.uniform(-1, 1, n) * 0.1
    y = np.zeros(n)
    last = 0.0
    for i, v in enumerate(w.tolist()):
        last = last * 0.985 + v
        y[i] = last
    return y / (np.max(np.abs(y)) or 1.0)


def env_exp(n: int, attack: float, peak: float, decay: float) -> np.ndarray:
    """Linear attack from FLOOR, then exponential decay to FLOOR."""
    t = np.arange(n) / SR
    peak = max(peak, FLOOR * 2)
    e = np.full(n, FLOOR)
    a = t < attack
    e[a] = FLOOR + (peak - FLOOR) * (t[a] / max(attack, 1e-9))
    d = (t >= attack) & (t < attack + decay)
    e[d] = peak * (FLOOR / peak) ** ((t[d] - attack) / decay)
    return e


def sine(freq, n: int) -> np.ndarray:
    """Sine with constant (float) or per-sample (array) frequency."""
    f = np.full(n, freq) if np.isscalar(freq) else np.asarray(freq)
    phase = 2 * math.pi * np.cumsum(f) / SR
    return np.sin(phase)


def bl_wave(kind: str, freq, n: int) -> np.ndarray:
    """Band-limited square / triangle via odd-harmonic sum (<= 9 kHz)."""
    f = np.full(n, freq) if np.isscalar(freq) else np.asarray(freq)
    phase = 2 * math.pi * np.cumsum(f) / SR
    fmax = float(np.max(f))
    y = np.zeros(n)
    k = 1
    while k * fmax < 9000:
        if kind == "square":
            y += np.sin(k * phase) / k
        else:  # triangle
            y += ((-1) ** ((k - 1) // 2)) * np.sin(k * phase) / (k * k)
        k += 2
    return y * (4 / math.pi if kind == "square" else 8 / (math.pi ** 2))


class Buf:
    """Mono mix buffer with offset-mixing."""

    def __init__(self, seconds: float):
        self.x = np.zeros(int(round(seconds * SR)))

    def add(self, sig: np.ndarray, at: float = 0.0) -> None:
        i = int(round(at * SR))
        j = min(len(self.x), i + len(sig))
        if i < len(self.x) and j > i:
            self.x[i:j] += sig[: j - i]


_impulse_cache: np.ndarray | None = None


def impulse() -> np.ndarray:
    """Short warm noise impulse, ~1.3 s (mirrors makeImpulse in sfx.ts)."""
    global _impulse_cache
    if _impulse_cache is None:
        n = int(SR * 1.3)
        w = rng.uniform(-1, 1, n)
        lp, out = 0.0, np.zeros(n)
        for i in range(n):
            tt = i / n
            k = 0.55 - 0.4 * tt
            lp += k * (w[i] - lp)
            out[i] = lp * (1 - tt) ** 3.2
        # Web Audio's ConvolverNode (normalize = true) rescales the impulse to an
        # rms of ~0.00125 at 44.1 kHz; mirror that so wet levels match the browser.
        rms = float(np.sqrt(np.mean(out ** 2)))
        _impulse_cache = out * (0.00125 / rms)
    return _impulse_cache


def with_reverb(x: np.ndarray, wet: float) -> np.ndarray:
    """dry + conv(dry * wet) * REVERB_RETURN (the shared reverb return level)."""
    if wet <= 0:
        return x
    ir = impulse()
    n = len(x) + len(ir)
    nfft = 1 << (n - 1).bit_length()
    wetsig = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[:n]
    out = np.zeros(n)
    out[: len(x)] += x
    out += wetsig * wet * REVERB_RETURN
    return out


def fit(x: np.ndarray, seconds: float) -> np.ndarray:
    n = int(round(seconds * SR))
    y = np.zeros(n)
    m = min(n, len(x))
    y[:m] = x[:m]
    return y


# --------------------------------------------------------------------------
# Sounds (mirror sfx.ts)
# --------------------------------------------------------------------------
def purr(duration: float = 2.5) -> np.ndarray:
    n = int(round(duration * SR))
    t = np.arange(n) / SR
    half, low, high = 0.9, 0.45, 1.0
    fade_out_start = duration - 0.5

    # breathing control points (time, loudness, lfo Hz, tone Hz) as in sfx.ts
    pts = [(0.0, 0.0, 24, 48), (0.25, low, 24, 48)]
    tt, inhale = 0.25, True
    while tt + half < fade_out_start:
        tt += half
        pts.append((tt, high if inhale else low, 27 if inhale else 24, 53 if inhale else 48))
        inhale = not inhale
    pts.append((duration, 0.0, pts[-1][2], pts[-1][3]))
    pt, pl, pf, pn = (np.array(c, dtype=float) for c in zip(*pts))
    loud = np.interp(t, pt, pl)
    lfo_f = np.interp(t, pt, pf)
    tone_f = np.interp(t, pt, pn)

    lfo = sine(lfo_f, n)
    am = 0.55 + 0.45 * lfo
    body = biquad(biquad(brown(n), "highpass", 35), "lowpass", 170, 0.7) * 3.2
    air = biquad(white(n), "bandpass", 300, 0.6) * 0.08
    tone = sine(tone_f, n) * 0.25 + sine(tone_f * 2, n) * 0.14
    y = (body + air + tone) * am * loud
    y = with_reverb(y, 0.06)
    return fit(y, duration)


def rustle() -> np.ndarray:
    buf = Buf(0.5)
    count = int(rng.integers(3, 7))
    for i in range(count):
        start = (i / count) * 0.2 + rand(0, 0.035)
        ln = rand(0.02, 0.06)
        m = int((ln + 0.05) * SR)
        s = biquad(white(m), "highpass", 1500)
        s = biquad(s, "bandpass", rand(2500, 7000), rand(0.8, 1.8))
        s *= env_exp(m, 0.002, rand(0.35, 0.8), ln)
        buf.add(s, start)
    return fit(with_reverb(buf.x, 0.1), 0.34)


def thunk() -> np.ndarray:
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    f = np.where(t < 0.12, 140 * (55 / 140) ** (t / 0.12), 55.0)
    body = sine(f, n) * env_exp(n, 0.004, 0.95, 0.18)
    m = int(0.08 * SR)
    click = biquad(white(m), "lowpass", 900) * env_exp(m, 0.001, 0.35, 0.03)
    y = body.copy()
    y[:m] += click
    return fit(with_reverb(y, 0.08), 0.24)


def ding() -> np.ndarray:
    base = 1850.0
    ratios = [1, 2.76, 5.4, 8.93]
    amps = [0.5, 0.28, 0.14, 0.06]
    decays = [1.5, 1.2, 0.8, 0.45]
    n = int(2.0 * SR)
    y = np.zeros(n)
    for r, a, d in zip(ratios, amps, decays):
        m = int((d + 0.1) * SR)
        for cents in (-4, 4):
            f = base * r * 2 ** ((cents + rand(-1.5, 1.5)) / 1200)
            y[:m] += sine(f, m) * env_exp(m, 0.002, a * 0.5, d)
    m = int(0.03 * SR)
    y[:m] += biquad(white(m), "highpass", 5000) * env_exp(m, 0.001, 0.12, 0.008)
    return fit(with_reverb(y, 0.2), 1.9)


MB_NOTES = [1046.5, 1318.51, 1567.98, 1975.53]  # C6 E6 G6 B6
MB_LOW = 523.25
LULLABY = [659.25, 783.99, 880.0, 783.99, 659.25, 783.99, 587.33, 523.25]


def tine(freq: float, vol: float) -> np.ndarray:
    wobble = rand(-7, 7)  # cents per note
    out = np.zeros(int(1.4 * SR))
    for mul, amp, decay in [(1, 1.0, 1.2), (3, 0.22, 0.6), (4, 0.1, 0.35)]:
        m = int((decay + 0.1) * SR)
        tt = np.arange(m) / SR
        cents = wobble + 9 * np.clip(1 - tt / 0.06, 0, 1)
        f = freq * mul * 2 ** (cents / 1200)
        out[:m] += sine(f, m) * env_exp(m, 0.002, vol * amp, decay)
    return out


def musicbox_chord() -> np.ndarray:
    buf = Buf(3.0)
    for i, f in enumerate(MB_NOTES):
        buf.add(tine(f, 0.34), i * 0.14)
    buf.add(tine(MB_LOW, 0.42), 0.14 * 3 + 0.3)
    return fit(with_reverb(buf.x, 0.3), 2.6)


def musicbox_melody() -> np.ndarray:
    buf = Buf(5.0)
    step = 0.34
    for i, f in enumerate(LULLABY):
        buf.add(tine(f, 0.42 if i == len(LULLABY) - 1 else 0.34), i * step)
    return fit(with_reverb(buf.x, 0.3), 4.2)


def blip_samples(ch: str, pitch_base: float = 520.0) -> np.ndarray | None:
    if not ch:
        return None
    question = ch == "?"
    if not question and not ch.isalnum():
        return None
    dur = 0.07 if question else 0.045
    n = int((dur + 0.02) * SR)
    f = pitch_base * (1 + ((ord(ch) % 9) - 4) * 0.025) * rand(0.9, 1.1)
    if question:
        tt = np.arange(n) / SR
        f = f * 1.5 ** np.clip(tt / dur, 0, 1)
    wavekind = "triangle" if ch in "aeiouAEIOU" else "square"
    s = biquad(bl_wave(wavekind, f, n), "lowpass", 3200)
    t = np.arange(n) / SR
    g = np.full(n, 0.13)
    g[t < 0.004] = FLOOR + (0.13 - FLOOR) * t[t < 0.004] / 0.004
    tail = t >= dur * 0.4
    g[tail] = 0.13 * (FLOOR / 0.13) ** np.clip((t[tail] - dur * 0.4) / (dur * 0.6), 0, 1)
    return s * g


def blip_phrase(text: str = "Hello, Mochi? Mew! Nyaa~") -> np.ndarray:
    cps = 15.0  # characters per second, like a typewriter caption
    buf = Buf(len(text) / cps + 0.4)
    for i, ch in enumerate(text):
        s = blip_samples(ch)
        if s is not None:
            buf.add(s, i / cps)
    return fit(with_reverb(buf.x * 1.0, 0.05), len(text) / cps + 0.25)


# --------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------
def finalize(x: np.ndarray) -> np.ndarray:
    x = x - np.mean(x)  # remove DC (purr/thunk sub-bass can carry offset)
    nf = int(FADE_S * SR)
    ramp = np.linspace(0.0, 1.0, nf)
    x = x.copy()
    x[:nf] *= ramp
    x[-nf:] *= ramp[::-1]
    peak = float(np.max(np.abs(x)))
    if peak > 0:
        x *= 10 ** (PEAK_DBFS / 20) / peak
    return x


def write_wav(path: Path, x: np.ndarray) -> None:
    pcm = np.clip(np.round(x * 32767), -32768, 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def stats(path: Path) -> tuple[float, float, float]:
    with wave.open(str(path), "rb") as w:
        data = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(float) / 32768
    peak = float(np.max(np.abs(data)))
    rms = float(np.sqrt(np.mean(data ** 2)))
    db = lambda v: 20 * math.log10(v) if v > 0 else float("-inf")
    return len(data) / SR, db(peak), db(rms)


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sounds = {
        "purr": purr(2.5),
        "rustle": rustle(),
        "thunk": thunk(),
        "ding": ding(),
        "musicbox_chord": musicbox_chord(),
        "musicbox_melody": musicbox_melody(),
        "blip_phrase": blip_phrase(),
    }
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        print("warning: ffmpeg not found, skipping .ogg conversion", file=sys.stderr)

    print(f"{'file':<22}{'dur(s)':>8}{'peak dBFS':>11}{'rms dBFS':>10}")
    for name, sig in sounds.items():
        wav = OUT_DIR / f"{name}.wav"
        write_wav(wav, finalize(sig))
        if ffmpeg:
            ogg = wav.with_suffix(".ogg")
            subprocess.run(
                [ffmpeg, "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "libvorbis", "-q:a", "4", str(ogg)],
                check=True,
            )
        dur, pk, rms = stats(wav)
        print(f"{wav.name:<22}{dur:>8.3f}{pk:>11.2f}{rms:>10.2f}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
