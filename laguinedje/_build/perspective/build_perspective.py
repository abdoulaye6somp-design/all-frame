"""Vue 3D en perspective : rendus three.js (sur-échantillonnés x2) + maquettes murales.

Usage (depuis _build/perspective, après `npm install`) : python3 build_perspective.py
"""
import os, subprocess
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', '03-3d', 'perspective'))
W, H = 2400, 2800
os.makedirs(OUT, exist_ok=True)


def render(variant):
    tmp = os.path.join(OUT, f'_tmp_{variant}.png')
    subprocess.run(['node', os.path.join(HERE, 'render.js'), variant, 'none', tmp, str(2 * W), str(2 * H)], check=True, cwd=HERE)
    im = Image.open(tmp).convert('RGBA').resize((W, H), Image.LANCZOS)   # sur-échantillonnage : bords lisses
    os.remove(tmp)
    return im


def wall(top, bottom, glow, glow_pos, glow_amt, seed):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = (yy / H)[..., None]
    c = np.array(top, np.float32) * (1 - t) + np.array(bottom, np.float32) * t
    gx, gy = glow_pos
    r = np.hypot((xx - gx * W) / W, (yy - gy * H) / H)[..., None]
    c = c + (np.array(glow, np.float32) - c) * glow_amt * np.exp(-(r / 0.45) ** 2)
    vig = np.hypot((xx / W - 0.5) / 0.75, (yy / H - 0.5) / 0.75)[..., None]
    c = c * (1 - 0.18 * np.clip(vig, 0, 1) ** 2)
    rng = np.random.default_rng(seed)
    grain = rng.normal(0, 1.2, (H, W, 1)).astype(np.float32)    # grain léger façon enduit
    c = np.clip(c + grain, 0, 255).astype(np.uint8)
    return Image.fromarray(c, 'RGB').convert('RGBA')


def save_jpg(img, name):
    img.convert('RGB').save(os.path.join(OUT, name), quality=92, subsampling=0)


clair = render('clair')
sombre = render('sombre')
clair.save(os.path.join(OUT, 'laguinedje-3d-perspective-fond-clair-transparent.png'), optimize=True)
sombre.save(os.path.join(OUT, 'laguinedje-3d-perspective-fond-sombre-transparent.png'), optimize=True)

mur_clair = wall((240, 243, 247), (214, 221, 230), (255, 255, 255), (0.32, 0.25), 0.55, 1)
mur_sombre = wall((22, 34, 66), (6, 10, 22), (40, 62, 112), (0.42, 0.36), 0.6, 2)

m = mur_clair.copy(); m.alpha_composite(clair); save_jpg(m, 'maquette-mur-clair.jpg')
m = mur_sombre.copy(); m.alpha_composite(sombre); save_jpg(m, 'maquette-mur-sombre.jpg')
m = mur_sombre.copy(); m.alpha_composite(clair); save_jpg(m, 'maquette-mur-sombre-poisson-noir.jpg')
print('perspective ok ->', OUT)
