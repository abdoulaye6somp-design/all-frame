"""Habillage sonore de l'animation du logo Afrique Arc-en-ciel Guinée (sans voix).

Usage : python sound.py <info.json> <sortie.wav>
info.json vient de `node scripts/render.js info` (durée + repères sonores posés dans la timeline).
Tout est synthétisé ici : aucune musique ni banque de sons externe.

Repères (src/logo.js) :
  amb      nappe grave de la nuit bleue          stream   montée des six traits de lumière
  bloom    convergence : éclat, souffle, accord    note ×6  six cloches ascendantes, une par arc
  africa   apparition de l'Afrique (impact doux)  slide    glissement du symbole
  letters  AFRIQUE (frappes légères)              letters2 Arc-en-ciel (ondulation fine)
  guinee   onde violette (cloche aiguë)           slogan   souffle aérien sous le slogan
  filet    six pincements rapides (filet)         final    résolution, extinction avant la fin
"""
import json
import sys
import wave

import numpy as np
from scipy import signal

SR = 48000
rng = np.random.default_rng(20261209)

info = json.load(open(sys.argv[1]))
DUR = float(info["dur"])
N = int(round(DUR * SR))
CUE = {}
for c in info["sfx"]:
    CUE.setdefault(c["name"], []).append(c)


def T(name):
    return CUE[name][0]["t"]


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
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([mono * np.cos(a), mono * np.sin(a)], axis=1)


def butter(x, kind, f, order=2):
    sos = signal.butter(order, f, btype=kind, fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def sweep_noise(dur, f0, f1, damp=0.9, curve=1.0):
    """Bruit filtré passe-bande à fréquence centrale glissante (filtre à variables d'état)."""
    n = int(dur * SR)
    x = rng.standard_normal(n)
    fc = f0 * (f1 / f0) ** (np.linspace(0, 1, n) ** curve)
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


def fade_env(n, att, rel):
    e = np.ones(n)
    na, nr = int(att * SR), int(rel * SR)
    if na:
        e[:na] = 0.5 - 0.5 * np.cos(np.pi * np.arange(na) / na)
    if nr:
        e[n - nr:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(nr) / nr)
    return e


# ── Timbres ─────────────────────────────────────────────────────────────
def pad_note(f, dur, att=0.9, rel=1.5, bright=8):
    """Nappe douce : trois voix désaccordées par canal, harmoniques en 1/k^1.8."""
    n = int((dur + rel) * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for ch in range(2):
        for det in (-6.0, 0.0, 6.0):
            ff = f * 2 ** ((det + (3.0 if ch else -3.0)) / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            vib = 0.0012 * np.sin(2 * np.pi * rng.uniform(0.15, 0.3) * t + rng.uniform(0, 6))
            for k in range(1, bright + 1):
                if ff * k > 7000:
                    break
                out[:, ch] += np.sin(2 * np.pi * ff * k * t * (1 + vib) + ph * k) / k ** 1.8
    return out * fade_env(n, att, rel)[:, None]


def bell(m, tau=1.2, bright=1.0):
    n = int(tau * 4.5 * SR)
    t = np.arange(n) / SR
    f = midi(m)
    x = (np.sin(2 * np.pi * f * t)
         + 0.32 * bright * np.sin(2 * np.pi * 2.0 * f * t + 0.3) * np.exp(-t / (tau / 3))
         + 0.14 * bright * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / (tau / 5))
         + 0.05 * bright * np.sin(2 * np.pi * 4.17 * f * t) * np.exp(-t / (tau / 8)))
    return x * decay(n, tau, 0.002)


def pluck(m, tau=0.35):
    n = int(tau * 5 * SR)
    t = np.arange(n) / SR
    f = midi(m)
    x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.06) + 0.08 * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.03)
    return x * decay(n, tau, 0.003)


def tick(f, tau=0.012):
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) * decay(n, tau) + 0.25 * butter(rng.standard_normal(n), "highpass", 2500) * decay(n, 0.003)
    return x


def boom(f0=48, f1=72, tau=0.6, dur=2.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * np.exp(-t / 0.12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.25 * np.sin(2 * ph)) * decay(n, tau, 0.008)


# ── 1. Nappe musicale (ré majeur) ──────────────────────────────────────
pad = np.zeros((N, 2))
# Nuit : bourdon grave ré–la, filtre qui s'ouvre jusqu'à la convergence
t_bloom = T("bloom")
night = (pad_note(midi(38), t_bloom + 0.4, att=1.4, rel=0.9, bright=6) * 0.26
         + pad_note(midi(45), t_bloom + 0.4, att=1.8, rel=0.9, bright=6) * 0.22
         + pad_note(midi(50), t_bloom + 0.4, att=2.0, rel=0.9, bright=6) * 0.16)
nn = len(night)
cut = 380 * (3200 / 380) ** np.clip(np.arange(nn) / SR / (t_bloom + 0.1), 0, 1) ** 2
# filtre passe-bas glissant par blocs (fenêtres de 20 ms)
blk = int(0.02 * SR)
zi = None
out = np.zeros_like(night)
for i in range(0, nn, blk):
    sos = signal.butter(2, cut[i], btype="lowpass", fs=SR, output="sos")
    if zi is None:
        zi = np.zeros((sos.shape[0], 2, 2))
    seg, zi = signal.sosfilt(sos, night[i:i + blk], axis=0, zi=zi)
    out[i:i + blk] = seg
place(pad, out, 0.0, 1.6)

CHORDS = [  # (début, notes MIDI, gain)
    (t_bloom - 0.05, [38, 50, 57, 62, 64, 66], 1.0),    # Ré add9 : le monde s'éclaire
    (T("slide") - 0.1, [43, 50, 55, 59, 62, 66], 0.9),  # Sol maj7 : le nom se compose
    (T("slogan") - 0.15, [45, 52, 57, 61, 64, 69], 0.9),  # La (sus2) : le slogan
    (T("final") - 0.1, [38, 50, 57, 62, 66, 69], 1.0),  # Ré : signature
]
for ci, (t0, notes, g) in enumerate(CHORDS):
    t1 = CHORDS[ci + 1][0] if ci + 1 < len(CHORDS) else DUR - 1.9
    rel = 1.6 if ci + 1 < len(CHORDS) else 1.7
    for j, m in enumerate(notes):
        gj = (0.34 if j == 0 else 0.30) * g
        place(pad, pad_note(midi(m), t1 - t0 + 0.2, att=0.5 if ci else 0.25, rel=rel), t0, gj)
pad = butter(butter(pad, "lowpass", 4800, 2), "highpass", 60, 2)

# Scintillement : l'accord deux octaves plus haut, très doux, pendant la phase lumineuse
glow = np.zeros((N, 2))
for ci, (t0, notes, g) in enumerate(CHORDS):
    t1 = CHORDS[ci + 1][0] if ci + 1 < len(CHORDS) else DUR - 1.9
    for j, m in enumerate(notes[2:]):
        place(glow, pad_note(midi(m + 24), t1 - t0 + 0.2, att=0.6, rel=1.6, bright=3), t0 + 0.05 * j, 0.22 * g)
trem = 1 + 0.25 * np.sin(2 * np.pi * 5.5 * np.arange(N) / SR)
glow = butter(glow, "highpass", 1500, 2) * trem[:, None]

# ── 2. Effets ───────────────────────────────────────────────────────────
fx = np.zeros((N, 2))
air = np.zeros((N, 2))   # couche « air » (souffles), réverbérée davantage

# Souffle de nuit (très discret)
n = int(t_bloom * SR)
breath = butter(rng.standard_normal(n), "bandpass", [300, 1800], 2) * fade_env(n, 1.0, 0.3) * 0.25
place(air, pan(breath, 0.0), 0.0, 0.10)

# Montée des traits de lumière : de la droite vers le centre
t0 = T("stream")
d = t_bloom - t0 + 0.05
n = int(d * SR)
rise = sweep_noise(d, 220, 5200, damp=1.15, curve=1.6) * env_peak(n, 0.985, 2.6, 1.0)
place(air, pan(rise, np.linspace(0.7, 0.0, n)), t0, 0.30)
tt = np.arange(n) / SR
gl = midi(62) * 2 ** np.linspace(-1, 0, n)      # glissando discret (une octave) vers ré
sh = np.sin(2 * np.pi * np.cumsum(gl) / SR) * (tt / d) ** 3 * 0.5
sh += np.sin(2 * np.pi * np.cumsum(gl * 1.5) / SR) * (tt / d) ** 4 * 0.25
place(fx, pan(sh, np.linspace(0.5, 0.0, n)), t0, 0.05)

# Convergence : éclat lumineux (souffle qui retombe + impact doux + scintillement)
n = int(2.4 * SR)
burst = butter(rng.standard_normal(n), "highpass", 1800, 2) * decay(n, 0.55, 0.004)
place(air, pan(burst, 0.0), t_bloom, 0.20)
place(fx, pan(boom(46, 80, 0.55), 0.0), t_bloom, 0.20)
for i, m in enumerate([98, 102, 105, 110]):
    place(fx, pan(bell(m, 0.9, 0.6), [-0.6, 0.6, -0.3, 0.3][i]), t_bloom + 0.015 * i, 0.022)

# Six cloches ascendantes, une par arc (pentatonique de ré)
NOTES = [74, 76, 78, 81, 83, 86]
for c in CUE["note"]:
    i = int(c["gain"])
    place(fx, pan(bell(NOTES[i], 1.3, 1.4), 0.45 - 0.18 * i), c["t"], 0.085)

# Afrique : impact chaud
ta = T("africa")
place(fx, pan(boom(40, 62, 0.75, 3.0), 0.0), ta, 0.17)
n = int(1.2 * SR)
place(air, pan(sweep_noise(1.2, 3200, 400, damp=1.3) * decay(n, 0.35, 0.01), 0.0), ta, 0.05)

# Glissement du symbole vers la gauche
ts = T("slide")
n = int(1.3 * SR)
place(air, pan(sweep_noise(1.3, 300, 1600, damp=1.25) * env_peak(n, 0.45, 2.0, 1.8), np.linspace(0.2, -0.4, n)), ts, 0.10)

# AFRIQUE : sept frappes légères (même cadence que les lettres)
for k in range(7):
    place(fx, pan(tick(1350 + 60 * k, 0.010), -0.25 + 0.08 * k), T("letters") + 0.06 * k + 0.12, 0.05)
# Arc-en-ciel : ondulation fine, onze grains aigus
for k in range(11):
    place(fx, pan(tick(2600 + 90 * k, 0.006), -0.2 + 0.04 * k), T("letters2") + 0.03 * k + 0.12, 0.022)

# Guinée : cloche aiguë, à gauche (onde violette)
tg = T("guinee")
place(fx, pan(bell(93, 1.6), -0.3), tg, 0.06)
place(fx, pan(bell(100, 1.0, 0.5), -0.45), tg + 0.02, 0.018)

# Slogan : souffle aérien qui s'élève, mots en très légers grains
tsl = T("slogan")
n = int(1.4 * SR)
place(air, pan(sweep_noise(1.4, 600, 6500, damp=1.35, curve=0.8) * env_peak(n, 0.55, 1.8, 2.0), np.linspace(-0.3, 0.3, n)), tsl - 0.05, 0.07)
for i in range(7):
    place(fx, pan(tick(3000 + 140 * i, 0.005), -0.35 + 0.1 * i), tsl + 0.075 * i + 0.1, 0.012)

# Filet : six pincements rapides ascendants
tf = T("filet")
for i, m in enumerate([86, 88, 90, 93, 95, 98]):
    place(fx, pan(pluck(m, 0.28), -0.35 + 0.14 * i), tf + 0.06 * i + 0.05, 0.05)

# Signature : impact très doux + accord de cloches, puis extinction
tfi = T("final")
place(fx, pan(boom(38, 56, 0.9, 3.2), 0.0), tfi, 0.13)
for i, m in enumerate([74, 78, 81, 86]):
    place(fx, pan(bell(m, 1.9, 0.8), [-0.4, 0.4, -0.15, 0.2][i]), tfi + 0.04 * i, 0.045)

# ── 3. Réverbération (réponse impulsionnelle synthétique) ──────────────
def make_ir(rt, lp):
    nir = int((rt + 0.4) * SR)
    tir = np.arange(nir) / SR
    ir = rng.standard_normal((nir, 2)) * np.exp(-tir * 6.9 / rt)[:, None]
    ir = butter(ir, "lowpass", lp, 2)
    ir[: int(0.02 * SR)] = 0
    return ir / np.sqrt(np.sum(ir ** 2) / 2)


def reverb(x, ir, wet):
    y = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[:N] for c in range(2)], axis=1)
    return x + wet * y


IR_L, IR_M = make_ir(3.2, 7000), make_ir(2.0, 9000)
mix = reverb(pad * 0.30 + glow * 0.30, IR_L, 0.35) + reverb(fx, IR_M, 0.30) + reverb(air, IR_L, 0.55)
mix = butter(mix, "highpass", 30, 2)

# Extinction : silence complet sur la dernière demi-seconde
tail = np.clip((DUR - 0.5 - np.arange(N) / SR) / 2.6, 0, 1) ** 1.6
mix *= tail[:, None]
mix[: int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))[:, None]

peak = np.max(np.abs(mix))
print(f"crête avant normalisation : {20 * np.log10(peak):.1f} dBFS")
mix *= 0.5 / peak
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("écrit", sys.argv[2], f"{N / SR:.2f} s")
