"""Rendu 3D en relief du logo LAGUINEDJE à partir du vectoriel.

Chaque composant (arcs, poisson, texte) reçoit :
  - un biseau arrondi (relief bombé sur les bords, dessus plat) ;
  - une épaisseur (extrusion) visible en bas à droite ;
  - un éclairage studio : lumière principale haut-gauche, contre-jour bleu, reflets spéculaires ;
  - une ombre de contact + une ombre douce portée sur le fond.
Le dessin (formes, couleurs, positions) n'est pas modifié : seul le volume est ajouté.

Usage : python3 render3d.py <variante: clair|sombre> <sortie.png> [echelle]
"""
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_svg as B

PAD = 70  # marge (unités du logo) pour l'épaisseur et l'ombre
NARROW = 6.0  # demi-largeur max (unités) d'une découpe considérée comme « fine »


def hex2rgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def srgb2lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def lin2srgb(c):
    c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


def norm(v): v = np.asarray(v, np.float32); return v / np.linalg.norm(v)


# Matériaux : couleur de face, couleur des flancs, brillance, intensité spéculaire, reflet d'environnement
MAT = {
    'bleu':   dict(face='#3AB6FF', side='#1678B8', shin=60, ks=0.55, env=0.10),
    'marine': dict(face='#031C69', side='#020C33', shin=70, ks=0.75, env=0.30),
    'noir':   dict(face='#000000', side='#0A0A0C', shin=80, ks=0.70, env=0.22),
    'blanc':  dict(face='#FFFFFF', side='#B8C4D6', shin=60, ks=0.35, env=0.05),
}
# Géométrie par composant (en unités du logo, x1) : largeur du biseau, épaisseur
GEO = {'lb': dict(bevel=6.5, depth=6.0), 'nv': dict(bevel=6.5, depth=6.0),
       'fish': dict(bevel=8.0, depth=7.0), 'text': dict(bevel=4.2, depth=5.0)}

VARIANTES = {
    'clair':  [('lb', 'bleu'), ('nv', 'marine'), ('fish', 'noir'), ('text', 'bleu')],
    'sombre': [('lb', 'bleu'), ('nv', 'marine'), ('fish', 'blanc'), ('text', 'blanc')],
}


def layer_mask(key, scale, vb):
    x, y, w, h = vb
    W, H = int(round(w * scale)), int(round(h * scale))
    s = B.svg([(key, '#000000')], vb=vb, size=W)
    with tempfile.TemporaryDirectory() as td:
        p = os.path.join(td, 'l.svg'); o = os.path.join(td, 'l.png')
        open(p, 'w').write(s)
        subprocess.run(['rsvg-convert', '-w', str(W), '-h', str(H), p, '-o', o], check=True)
        a = np.array(Image.open(o).convert('RGBA'))[..., 3].astype(np.float32) / 255
    return a


def shift(a, dx, dy):
    """Décalage sous-pixel (bilinéaire) d'une image 2D."""
    return ndi.shift(a, (dy, dx), order=1, mode='constant', cval=0.0, prefilter=False)


def render(variant, scale=3.0):
    x, y, w, h = B.VB_FULL
    vb = (x - PAD, y - PAD, w + 2 * PAD, h + 2 * PAD)
    layers = VARIANTES[variant]
    L_key = norm([-0.55, -0.75, 0.75])      # lumière principale (haut-gauche) ; y vers le bas
    L_rim = norm([0.70, 0.55, 0.35])        # contre-jour (bas-droite)
    rim_col = srgb2lin(hex2rgb('#B4E2FF'))
    V = np.array([0, 0, 1], np.float32)
    ext_dir = norm([0.38, 0.92])            # direction de l'épaisseur (vers le bas, légèrement à droite)

    masks = {k: layer_mask(k, scale, vb) for k, _ in layers}
    Hh, Ww = next(iter(masks.values())).shape
    yy = (np.arange(Hh, dtype=np.float32)[:, None] / Hh)  # 0 en haut, 1 en bas
    xx = (np.arange(Ww, dtype=np.float32)[None, :] / Ww)
    sheen = np.clip(1.15 - 1.25 * (0.55 * xx + 0.45 * yy) * 1.6, 0, 1) ** 2   # reflet doux venant du haut-gauche

    face_rgb = np.zeros((Hh, Ww, 3), np.float32); face_a = np.zeros((Hh, Ww), np.float32)
    wall_rgb = np.zeros((Hh, Ww, 3), np.float32); wall_a = np.zeros((Hh, Ww), np.float32)
    total = np.zeros((Hh, Ww), np.float32)

    for key, matname in layers:
        m = masks[key]; mat = MAT[matname]; geo = GEO[key]
        base = srgb2lin(hex2rgb(mat['face'])); side = srgb2lin(hex2rgb(mat['side']))
        bevel = geo['bevel'] * scale; depth = geo['depth'] * scale
        # ---------- relief de la face (biseau arrondi) ----------
        d = ndi.distance_transform_edt(m > 0.5).astype(np.float32)
        t = np.clip(d / bevel, 0, 1)
        hgt = np.sqrt(1 - (1 - t) ** 2) * bevel * 0.95
        hgt = ndi.gaussian_filter(hgt, max(0.9 * scale, 0.32 * bevel))
        gy, gx = np.gradient(hgt)
        N = np.stack([-gx, -gy, np.ones_like(gx)], -1)
        N /= np.linalg.norm(N, axis=-1, keepdims=True)
        ndl = np.clip(N @ L_key, 0, 1)
        Hv = norm(L_key + V); spec = np.clip(N @ Hv, 0, 1) ** mat['shin']
        rim = np.clip(N @ L_rim, 0, 1) ** 3
        # reflet d'environnement : studio (boîte à lumière en haut), Fresnel sur les pentes
        R = 2 * N[..., 2:3] * N - V
        sky = np.clip(0.5 - 0.5 * R[..., 1], 0, 1) ** 2          # plus clair quand le reflet regarde vers le haut
        fres = (1 - np.clip(N[..., 2], 0, 1)) ** 2
        slope = 1 - N[..., 2]
        grad = (1.08 - 0.22 * yy)                                 # léger dégradé haut→bas de l'éclairage
        col = base * (0.50 + 0.70 * ndl[..., None]) * grad[..., None]
        slopeF = np.clip(slope / 0.3, 0, 1) ** 0.8
        col += (mat['env'] * (0.03 + 0.97 * slopeF) * (0.25 + 0.75 * sky) + 0.5 * fres)[..., None] * np.array([0.92, 0.96, 1.0], np.float32)
        col += (mat['ks'] * spec)[..., None]
        col += (0.035 * sheen * (1 - slopeF))[..., None] * np.array([0.9, 0.95, 1.0], np.float32)
        col += (0.30 * rim * np.clip(slope * 6, 0, 1))[..., None] * rim_col
        face_rgb = face_rgb * (1 - m[..., None]) + col * m[..., None]
        face_a = np.maximum(face_a, m)
        # ---------- épaisseur (flancs) ----------
        # normale 2D sortante du contour (champ lissé), utilisée pour éclairer les flancs
        sm = ndi.gaussian_filter(m, 1.5 * scale)
        ny, nx = np.gradient(-sm)
        nl = np.hypot(nx, ny) + 1e-6; nx /= nl; ny /= nl
        steps = int(np.ceil(depth))
        hit = np.zeros((Hh, Ww), np.float32)           # couverture déjà attribuée (flanc le plus proche)
        lrgb = np.zeros((Hh, Ww, 3), np.float32)
        for i in range(1, steps + 1):
            dx, dy = ext_dir[0] * i, ext_dir[1] * i
            mi = shift(m, dx, dy)
            sx = shift(nx, dx, dy); sy = shift(ny, dx, dy)
            # éclairage du flanc : normale (nx, ny, 0)
            wn = np.stack([sx, sy, np.zeros_like(sx)], -1)
            dif = np.clip(wn @ L_key, 0, 1)
            rimw = np.clip(wn @ L_rim, 0, 1) ** 2
            depthf = i / steps
            wc = side * (0.55 + 0.75 * dif[..., None]) * (1.0 - 0.45 * depthf)
            wc += (0.35 * rimw * (1 - depthf))[..., None] * rim_col
            # liseré clair à l'arête avant
            if i <= max(1, int(0.12 * steps)):
                wc += 0.06
            add = np.clip(mi - hit, 0, 1)
            lrgb += wc * add[..., None]; hit += add
        wall_rgb = wall_rgb + lrgb
        wall_a = np.clip(wall_a + hit, 0, 1)
        total = np.maximum(total, np.maximum(m, hit))

    # ---------- fines découpes (lignes blanches, interstices) : on les garde ouvertes ----------
    faces = np.zeros((Hh, Ww), np.float32)
    for k in masks: faces = np.maximum(faces, masks[k])
    bg = faces < 0.5
    r = NARROW * scale
    eroded = ndi.distance_transform_edt(bg) > r
    opened = ndi.distance_transform_edt(~eroded) <= r
    narrow = ndi.gaussian_filter((bg & ~opened).astype(np.float32), 0.8 * scale)
    wall_a = wall_a * (1 - narrow)
    wall_rgb = wall_rgb * (1 - narrow)[..., None]

    # ---------- ombres ----------
    sh_dir = norm([0.45, 1.0])
    contact = shift(ndi.gaussian_filter(total, 2.5 * scale), sh_dir[0] * 4 * scale, sh_dir[1] * 4 * scale)
    soft = shift(ndi.gaussian_filter(total, 11 * scale), sh_dir[0] * 16 * scale, sh_dir[1] * 16 * scale)
    shadow_a = np.clip(0.42 * contact + 0.30 * soft, 0, 0.75) * (1 - 0.85 * narrow)

    # ---------- composition (prémultipliée) ----------
    wall_c = wall_rgb / np.maximum(wall_a, 1e-6)[..., None]
    out_a = shadow_a
    out_c = np.zeros((Hh, Ww, 3), np.float32)  # ombre noire
    # flancs au-dessus de l'ombre
    out_c = wall_c * wall_a[..., None] + out_c * out_a[..., None] * (1 - wall_a[..., None])
    out_a = wall_a + out_a * (1 - wall_a)
    out_c = out_c / np.maximum(out_a, 1e-6)[..., None]
    # faces au-dessus
    fc = face_rgb
    out_c2 = fc * face_a[..., None] + out_c * out_a[..., None] * (1 - face_a[..., None])
    out_a2 = face_a + out_a * (1 - face_a)
    out_c2 = out_c2 / np.maximum(out_a2, 1e-6)[..., None]
    rgb = lin2srgb(out_c2)
    img = np.dstack([rgb, out_a2])
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)


if __name__ == '__main__':
    variant = sys.argv[1]; out = sys.argv[2]; scale = float(sys.argv[3]) if len(sys.argv) > 3 else 3.0
    Image.fromarray(render(variant, scale), 'RGBA').save(out, optimize=True)
    print('ok', out)
