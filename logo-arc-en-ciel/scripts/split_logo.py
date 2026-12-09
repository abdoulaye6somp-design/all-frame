"""Découpe le logo officiel (fichier fourni, fond transparent) en calques animables, sans retoucher un seul pixel.

Chaque pixel non transparent du logo est attribué à exactement un calque :
  - arc_0 … arc_5 : les six arcs, de l'extérieur (rouge) vers l'intérieur (violet) ;
  - afrique       : la carte de l'Afrique (avec Madagascar et la Guinée) ;
  - une image par lettre du logotype (« AFRIQUE », « Arc-en-ciel », « Guinée »).
Les calques recomposés redonnent l'image d'origine à l'identique (contrôle en fin de script).

Usage : python split_logo.py <logo.webp|png> <dossier_sortie>
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
im = np.array(Image.open(src).convert("RGBA"))
H, W = im.shape[:2]
a = im[..., 3].astype(int)
rgb = im[..., :3].astype(float)
yy, xx = np.mgrid[0:H, 0:W]

# ── Séparation symbole / logotype : colonnes vides entre les deux ────────
col = (a > 0).sum(0)
gap, s = None, None
for x in range(W // 3, 2 * W // 3):
    if col[x] == 0 and s is None:
        s = x
    if col[x] != 0 and s is not None:
        if x - s >= 15:                       # première bande vide assez large
            gap = (s, x); break
        s = None
SPLIT = (gap[0] + gap[1]) // 2                # milieu de la bande vide
SYM_W = gap[0]                                # largeur utile du symbole

# ── Cercles des six arcs (ajustement par moindres carrés sur les pixels de couleur pure) ──
PAL = [("rouge", (255, 22, 22)), ("magenta", (236, 5, 142)), ("jaune", (239, 209, 9)),
       ("vert", (45, 207, 66)), ("bleu_ciel", (56, 182, 255)), ("violet", (167, 61, 226))]


def fit_circle(x, y):
    A = np.c_[2 * x, 2 * y, np.ones_like(x)]
    c = np.linalg.lstsq(A, x ** 2 + y ** 2, rcond=None)[0]
    return c[0], c[1], float(np.sqrt(c[2] + c[0] ** 2 + c[1] ** 2))


circles = []
for name, c in PAL:
    d = np.sqrt(((rgb - np.array(c)) ** 2).sum(-1))
    m = (a > 250) & (d < 45) & (xx < 0.75 * SYM_W)
    circles.append(fit_circle(xx[m].astype(float), yy[m].astype(float)))

# ── Afrique : composantes sombres (bleu nuit) situées à l'intérieur du cercle violet ──
sym = (a > 0) & (xx < SPLIT)
lab, n = nd.label(sym)
cxv, cyv, rv = circles[-1]
africa = np.zeros_like(sym)
for L in range(1, n + 1):
    m = lab == L
    if m.sum() < 200:
        continue
    mean = rgb[m & (a > 200)].mean(0)
    ys, xs = np.where(m)
    inside = np.hypot(xs.mean() - cxv, ys.mean() - cyv) < rv * 0.85
    if inside and mean[2] > mean[0] + 40 and mean.sum() < 300:   # bleu nuit
        africa |= m

# ── Arcs : chaque pixel restant du symbole va à l'arc dont la ligne médiane est la plus proche ──
rest = sym & ~africa
dist = np.stack([np.abs(np.hypot(xx - cx, yy - cy) - r) for cx, cy, r in circles])
owner = np.argmin(dist, axis=0)

layers = {}
manifest = {"width": W, "height": H, "split": int(SPLIT), "layers": []}


def save(name, mask, kind, extra=None):
    ys, xs = np.where(mask)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = np.zeros((y1 - y0, x1 - x0, 4), np.uint8)
    sub = mask[y0:y1, x0:x1]
    crop[sub] = im[y0:y1, x0:x1][sub]
    Image.fromarray(crop).save(os.path.join(out, name + ".png"), optimize=True)
    layers[name] = (mask, x0, y0)
    e = {"name": name, "kind": kind, "x": int(x0), "y": int(y0), "w": int(x1 - x0), "h": int(y1 - y0)}
    if extra:
        e.update(extra)
    manifest["layers"].append(e)


for i, (name, _) in enumerate(PAL):
    m = rest & (owner == i)
    cx, cy, r = circles[i]
    # angles des extrémités (repère écran : 0° = droite, sens horaire positif car y vers le bas)
    ang = np.degrees(np.arctan2(yy[m] - cy, xx[m] - cx))
    # l'arc est ouvert à droite (autour de 0°) : extrémité haute = angle négatif le plus proche de 0
    top_end = float(ang[ang < 0].max())      # ex. -20° : départ en haut à droite
    bot_end = float(ang[ang > 0].min())      # ex. +20° : arrivée en bas à droite
    save(f"arc_{i}", m, "arc", {"color": name, "cx": round(float(cx), 2), "cy": round(float(cy), 2), "r": round(float(r), 2),
                                  "top_end": round(top_end, 2), "bot_end": round(bot_end, 2)})
cy_af = yy[africa].mean()
cx_af = xx[africa].mean()
save("afrique", africa, "afrique", {"cx": round(float(cx_af), 1), "cy": round(float(cy_af), 1)})

# ── Logotype : deux lignes, découpées en lettres (suites de colonnes non vides) ──
txt = (a > 0) & (xx >= SPLIT)
rows = txt.any(1)
# coupe entre les deux lignes : la plus longue suite de rangées vides
runs, start = [], None
for y in range(H + 1):
    v = rows[y] if y < H else False
    if v and start is None:
        start = y
    if not v and start is not None:
        runs.append((start, y)); start = None
lines = runs  # [(y0, y1), ...] de haut en bas
assert len(lines) == 2, lines
LINE_NAMES = ["afrique_mot", "ligne2"]
for li, (y0, y1) in enumerate(lines):
    band = txt & (yy >= y0) & (yy < y1)
    cols = band.any(0)
    letters, s = [], None
    for x in range(W + 1):
        v = cols[x] if x < W else False
        if v and s is None:
            s = x
        if not v and s is not None:
            letters.append((s, x)); s = None
    for k, (x0, x1) in enumerate(letters):
        m = band & (xx >= x0) & (xx < x1)
        rgbm = rgb[m & (a > 200)].mean(0)
        color = "violet" if rgbm[0] > 120 else "bleu_nuit"
        save(f"t{li}_{k:02d}", m, "lettre", {"line": li, "index": k, "color": color, "line_y0": int(y0), "line_y1": int(y1)})

# ── Contrôle : la recomposition doit être identique à l'original ─────────
cover = np.zeros((H, W), int)
recon = np.zeros_like(im)
for name, (mask, x0, y0) in layers.items():
    cover += mask
    recon[mask] = im[mask]
assert cover.max() == 1, "un pixel appartient à deux calques"
assert ((cover == 1) == (a > 0)).all(), "un pixel du logo n'a pas de calque"
assert (recon == im)[a > 0].all()
print(f"{len(layers)} calques — recomposition identique à l'original ({int((a > 0).sum())} pixels)")
for e in manifest["layers"][:7]:
    print(" ", e)
json.dump(manifest, open(os.path.join(out, "manifest.json"), "w"), indent=1, ensure_ascii=False)
