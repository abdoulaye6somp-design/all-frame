"""Habillage sonore Digitalux : nappe musicale + sons d'interface, mixés sous la voix off.

Usage : python audio.py <info.json> <voix_off.mp3> <sortie.wav>
info.json vient de `node scripts/render.js info` (durée + repères sonores posés dans la timeline).
Tout est synthétisé ici (aucune musique ni banque de sons externe).
"""
import json
import subprocess
import sys

import numpy as np
from scipy import signal

SR = 48000
VO_OFFSET = 0.5
rng = np.random.default_rng(20261204)

info = json.load(open(sys.argv[1]))
DUR = float(info["dur"])
N = int(round(DUR * SR))


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def place(buf, x, t, gain=1.0):
    i0 = int(round(t * SR))
    if i0 < 0:
        x = x[-i0:]
        i0 = 0
    i1 = min(N, i0 + len(x))
    if i1 > i0:
        buf[i0:i1] += x[: i1 - i0] * gain


def pan(mono, p):
    """Panoramique à puissance constante ; p scalaire ou tableau dans [-1, 1]."""
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([mono * np.cos(a), mono * np.sin(a)], axis=1)


def butter(x, kind, f, order=2):
    sos = signal.butter(order, f, btype=kind, fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def sweep_noise(dur, f0, f1, damp=0.9, seed=None):
    """Bruit filtré passe-bande à fréquence centrale glissante (filtre à variables d'état)."""
    n = int(dur * SR)
    x = (rng if seed is None else np.random.default_rng(seed)).standard_normal(n)
    fc = f0 * (f1 / f0) ** np.linspace(0, 1, n)
    fco = 2 * np.sin(np.pi * np.minimum(fc, SR / 6) / SR)
    y = np.empty(n)
    low = band = 0.0
    for i in range(n):
        high = x[i] - low - damp * band
        band += fco[i] * high
        low += fco[i] * band
        y[i] = band
    return y / (np.max(np.abs(y)) + 1e-9)


def env_peak(n, pk=0.6, a=2.0, r=1.6):
    p = np.linspace(0, 1, n)
    return np.where(p < pk, (p / pk) ** a, ((1 - p) / (1 - pk)) ** r)


def decay(n, tau, att=0.002):
    t = np.arange(n) / SR
    e = np.exp(-t / tau)
    na = max(1, int(att * SR))
    e[:na] *= np.linspace(0, 1, na)
    return e


# ── Nappe musicale ──────────────────────────────────────────────────────
DEFAULT_CHORDS = [  # (début en s, notes MIDI) — ré majeur, calme et lumineux
    (0.0, [47, 54, 57, 61, 62]),     # Si m9
    (3.8, [43, 50, 54, 57, 59]),     # Sol maj9
    (6.9, [50, 54, 57, 61, 64]),     # Ré maj9 (apparition du logo)
    (9.4, [50, 57, 62, 64, 66]),     # Ré add9
    (11.55, [49, 57, 61, 64, 69]),   # La/Do#
    (13.7, [47, 54, 59, 62, 66]),    # Si m
    (15.85, [43, 55, 59, 62, 66]),   # Sol maj7
    (18.4, [40, 55, 59, 62, 66]),    # Mi m9
    (20.5, [43, 54, 59, 62, 69]),    # Sol maj7
    (22.6, [42, 57, 62, 64, 66]),    # Ré/Fa#
    (24.7, [45, 57, 62, 64, 69]),    # La sus4
    (25.75, [45, 57, 61, 64, 69]),   # La
    (26.8, [47, 54, 57, 62, 66]),    # Si m7
    (29.35, [43, 54, 59, 62, 67]),   # Sol
    (31.9, [50, 57, 62, 66, 69]),    # Ré
    (34.45, [45, 57, 61, 64, 69]),   # La
    (37.0, [43, 54, 59, 62, 69]),    # Sol maj7
    (38.7, [38, 50, 57, 61, 64, 66]),  # Ré maj9 final
]
# La timeline peut fournir sa propre grille d'accords (window.MUSIC), calée sur ses scènes.
CHORDS = [(float(t), list(n)) for t, n in info["music"]] if info.get("music") else DEFAULT_CHORDS


def pad_note(f, dur, att=0.9, rel=1.5):
    n = int((dur + rel) * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for ch in range(2):
        for det in (-7.0, 0.0, 7.0):
            ff = f * 2 ** ((det + (3.0 if ch else -3.0)) / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            vib = 0.0015 * np.sin(2 * np.pi * rng.uniform(0.15, 0.35) * t + rng.uniform(0, 6))
            for k in range(1, 9):
                if ff * k > 7000:
                    break
                out[:, ch] += np.sin(2 * np.pi * ff * k * t * (1 + vib) + ph * k) / k ** 1.8
    e = np.ones(n)
    na = int(att * SR)
    e[:na] = 0.5 - 0.5 * np.cos(np.pi * np.arange(na) / na)
    nd = int(dur * SR)
    e[nd:] = e[nd - 1] * (0.5 + 0.5 * np.cos(np.pi * np.arange(n - nd) / (n - nd)))
    e *= 1 + 0.07 * np.sin(2 * np.pi * 0.21 * t + rng.uniform(0, 6))
    return out * e[:, None]


pad = np.zeros((N, 2))
for ci, (t0, notes) in enumerate(CHORDS):
    t1 = CHORDS[ci + 1][0] if ci + 1 < len(CHORDS) else DUR - 0.2
    for j, m in enumerate(notes):
        g = 0.55 if j == 0 else 0.32
        place(pad, pad_note(midi(m), t1 - t0 + 0.25, att=0.7 if ci else 1.2), t0 - 0.1, g)
pad = butter(butter(pad, "lowpass", 2300, 4), "highpass", 55, 2)

# Arpèges pincés, très doux, pendant les scènes de démonstration
pl = np.zeros((N, 2))
STEP = 0.29
pattern = [0, 2, 1, 3, 2, 4, 3, 1]


def chord_at(t):
    cur = CHORDS[0][1]
    for t0, notes in CHORDS:
        if t0 <= t:
            cur = notes
    return cur


k = 0
for a, b in [(9.45, 18.3), (18.45, 26.6), (26.85, 36.7)]:
    t = a
    while t < b:
        notes = chord_at(t)[1:]
        m = notes[pattern[k % len(pattern)] % len(notes)] + 12
        n = int(0.9 * SR)
        tt = np.arange(n) / SR
        f = midi(m)
        x = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt) + 0.06 * np.sin(2 * np.pi * 3 * f * tt)) * decay(n, 0.2, 0.004)
        vel = 0.75 + 0.25 * rng.random() if k % 2 else 1.0
        place(pl, pan(x, 0.35 if k % 2 else -0.35), t + rng.normal(0, 0.004), vel)
        k += 1
        t += STEP
pl = butter(pl, "lowpass", 4200, 2)

# ── Sons d'interface ────────────────────────────────────────────────────
sfx = np.zeros((N, 2))
chime_idx, last_chime = 0, -9
CHIME_NOTES = [86, 88, 90, 93, 95, 98]


def s_whoosh(dur=0.6, f0=350, f1=3800, p0=-0.7, p1=0.7):
    n = int(dur * SR)
    x = sweep_noise(dur, f0, f1, damp=1.1) * env_peak(n, 0.58, 2.2, 1.5)
    return pan(x, np.linspace(p0, p1, n))


def s_tick(f=2700):
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) * decay(n, 0.010) + 0.3 * butter(rng.standard_normal(n), "highpass", 3000) * decay(n, 0.003)
    return pan(x, rng.uniform(-0.3, 0.3))


def s_click():
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    a = np.sin(2 * np.pi * 1900 * t) * decay(n, 0.008) + 0.5 * butter(rng.standard_normal(n), "highpass", 2200) * decay(n, 0.0025)
    b = np.zeros(n)
    i = int(0.03 * SR)
    b[i:] = 0.45 * (np.sin(2 * np.pi * 2400 * t[: n - i]) * decay(n - i, 0.006))
    return pan(a + b, 0.0)


def s_tap():
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 760 * t) * decay(n, 0.025) + 0.3 * butter(rng.standard_normal(n), "lowpass", 3000) * decay(n, 0.005)
    return pan(x, 0.0)


def s_pop():
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    f = 380 + 460 * (1 - np.exp(-t / 0.02))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(n, 0.045)
    return pan(x, rng.uniform(-0.2, 0.2))


def s_snap():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    f = 90 + 80 * np.exp(-t / 0.03)
    x = 0.9 * np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(n, 0.07) + 0.6 * butter(rng.standard_normal(n), "highpass", 1500) * decay(n, 0.012)
    return pan(x, 0.0)


def s_type():
    n = int(0.04 * SR)
    t = np.arange(n) / SR
    x = 0.6 * butter(rng.standard_normal(n), "highpass", 3000) * decay(n, 0.004) + np.sin(2 * np.pi * rng.uniform(1200, 1600) * t) * decay(n, 0.007)
    return pan(x, rng.uniform(-0.3, 0.3))


def s_bell(m, tau=0.9):
    n = int(tau * 4 * SR)
    t = np.arange(n) / SR
    f = midi(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.01 * f * t) * np.exp(-t / (tau / 3)) + 0.12 * np.sin(2 * np.pi * 3.0 * f * t) * np.exp(-t / (tau / 5))
    return x * decay(n, tau, 0.003)


def s_rise(dur=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 480 * (2.1 ** (t / dur))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 2
    x += 0.5 * sweep_noise(dur, 800, 6000, damp=1.3) * env_peak(n, 0.7, 2, 1.5)
    return pan(x, np.linspace(-0.3, 0.3, n))


def s_swell(dur=1.0):
    n = int(dur * SR)
    x = sweep_noise(dur, 200, 4200, damp=1.0) * env_peak(n, 0.75, 2.4, 1.2)
    return pan(x, np.linspace(-0.4, 0.4, n))


def s_morph():
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    f = 300 * (2.4 ** (t / 0.5))
    x = 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.5) ** 2
    return pan(x, 0.0) + 0.8 * s_whoosh(0.5, 600, 2600, 0.4, -0.4)


GAIN_SCALE = 0.72
GAIN = {"whoosh": 0.20, "whoosh_s": 0.10, "tick": 0.10, "grid": 0.05, "snap": 0.26, "click": 0.22,
        "pop": 0.15, "tap": 0.15, "chime": 0.06, "type": 0.07, "rise": 0.05, "swell": 0.12, "morph": 0.14}

for c in info["sfx"]:
    name, t, g = c["name"], c["t"], c["gain"]
    G = GAIN.get(name, 0.1) * g * GAIN_SCALE
    if name == "whoosh":
        place(sfx, s_whoosh(), t - 0.05, G)
    elif name == "whoosh_s":
        place(sfx, s_whoosh(0.4, 700, 3500, -0.8, 0.2), t, G)
    elif name == "tick":
        place(sfx, s_tick(rng.uniform(2400, 3000)), t, G)
    elif name == "grid":
        for i in range(12):
            place(sfx, s_tick(1800 + i * 140), t + i * 0.025, G)
    elif name == "snap":
        place(sfx, s_snap(), t, G)
    elif name == "click":
        place(sfx, s_click(), t, G)
    elif name == "pop":
        place(sfx, s_pop(), t, G)
    elif name == "tap":
        place(sfx, s_tap(), t, G)
    elif name == "type":
        for i in range(2):
            place(sfx, s_type(), t + i * 0.06, G)
    elif name == "chime":
        chime_idx = chime_idx + 1 if t - last_chime < 0.35 else 0
        last_chime = t
        place(sfx, pan(s_bell(CHIME_NOTES[min(chime_idx, 5)], 0.6), 0.25 * (chime_idx % 2 * 2 - 1)), t, G)
    elif name == "rise":
        place(sfx, s_rise(), t, G)
    elif name == "swell":
        place(sfx, s_swell(), t - 0.25, G)
    elif name == "morph":
        place(sfx, s_morph(), t, G)
    elif name == "logo":
        n = int(0.75 * SR)
        place(sfx, pan(sweep_noise(0.75, 500, 7000, damp=1.2) * env_peak(n, 0.97, 2.6, 1.0), np.linspace(-0.5, 0.0, n)), t - 0.72, 0.09 * g * GAIN_SCALE)
        nb = int(1.8 * SR)
        tb = np.arange(nb) / SR
        fb = 52 + 18 * np.exp(-tb / 0.2)
        boom = (np.sin(2 * np.pi * np.cumsum(fb) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(fb) / SR)) * decay(nb, 0.40, 0.006)
        place(sfx, pan(boom, 0.0), t, 0.16 * g * GAIN_SCALE)
        notes = [86, 90, 93, 95] if t > 30 else [86, 90, 93, 97]
        for i, m in enumerate(notes):
            place(sfx, pan(s_bell(m, 1.4), [-0.5, 0.5, -0.2, 0.3][i]), t + 0.06 + i * 0.05, 0.045 * g * GAIN_SCALE)

# ── Réverbération (réponse impulsionnelle synthétique, ~2,2 s) ──────────
nir = int(2.6 * SR)
tir = np.arange(nir) / SR
ir = rng.standard_normal((nir, 2)) * np.exp(-tir * 6.9 / 2.2)[:, None]
ir = butter(ir, "lowpass", 5500, 2)
ir[: int(0.018 * SR)] = 0
ir /= np.sqrt(np.sum(ir ** 2) / 2)


def reverb(x, wet):
    y = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[:N] for c in range(2)], axis=1)
    return x + wet * y


music = reverb(pad * 0.55 + pl * 0.10, 0.32)
music *= np.clip((DUR - np.arange(N) / SR) / 1.6, 0, 1)[:, None] ** 1.5   # extinction douce à la fin
fx = reverb(sfx, 0.16)

# ── Voix off ────────────────────────────────────────────────────────────
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[2], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                     check=True, capture_output=True).stdout
vo_src = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
vo_src = butter(vo_src, "highpass", 70, 2)
vo = np.zeros((N, 2))
place(vo, vo_src, VO_OFFSET, 1.0)

# Ducking de la musique sous la voix
lvl = np.sqrt(signal.lfilter([1], [1, -0.999], np.mean(vo ** 2, axis=1)) * 0.001)
lvl /= lvl.max() + 1e-9
duck = 1 - 0.42 * np.clip(lvl * 2.2, 0, 1)
duck = signal.filtfilt([0.002], [1, -0.998], duck)


def lufs_like(x):
    """Approximation pondérée K de l'intensité (comparaisons relatives uniquement)."""
    b = butter(butter(x, "highpass", 100, 2), "lowpass", 8000, 2)
    return 10 * np.log10(np.mean(b ** 2) + 1e-12)


l_vo = lufs_like(vo[int(VO_OFFSET * SR):int((VO_OFFSET + 40) * SR)])
l_mu = lufs_like(music)
target_mu = l_vo - 12.0   # nappe environ 12 dB sous la voix (−17 dB pendant la parole)
music *= 10 ** ((target_mu - l_mu) / 20)

mix = vo + music * duck[:, None] + fx
peak = np.max(np.abs(mix))
pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
print(f"crêtes : voix {pk(vo):.1f} · musique {pk(music * duck[:, None]):.1f} · effets {pk(fx):.1f} dBFS")
print(f"voix {l_vo:.1f} dB · musique {lufs_like(music):.1f} dB · effets {lufs_like(fx):.1f} dB · crête {20*np.log10(peak):.1f} dBFS")
mix /= max(1.0, peak / 0.89)

import wave
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(sys.argv[3], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("écrit", sys.argv[3], f"{N / SR:.2f} s")
