"""Construit le pack logo 2D : SVG / PDF / EPS / PNG + avatars réseaux sociaux."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_svg as B

ROOT = os.path.abspath(os.path.join(HERE, '..'))
VEC = os.path.join(ROOT, '01-vectoriel')
PNG = os.path.join(ROOT, '02-png')
SOC = os.path.join(ROOT, '04-reseaux-sociaux')
SIZES = [800, 2000, 4000]   # largeur en px

def run(*a): subprocess.run(a, check=True)

for d in ('SVG', 'PDF', 'EPS'): os.makedirs(os.path.join(VEC, d), exist_ok=True)
os.makedirs(PNG, exist_ok=True); os.makedirs(SOC, exist_ok=True)

for name, (layers, sh) in B.VARIANTS.items():
    svgp = os.path.join(VEC, 'SVG', name + '.svg')
    open(svgp, 'w').write(B.svg(layers, shadow=sh, title=f'LAGUINEDJE – {name}'))
    run('rsvg-convert', '-f', 'pdf', svgp, '-o', os.path.join(VEC, 'PDF', name + '.pdf'))
    run('rsvg-convert', '-f', 'eps', svgp, '-o', os.path.join(VEC, 'EPS', name + '.eps'))
    sub = os.path.join(PNG, name); os.makedirs(sub, exist_ok=True)
    for w in SIZES:
        run('rsvg-convert', '-w', str(w), svgp, '-o', os.path.join(sub, f'{name}-{w}px.png'))

# Avatars carrés 1080 x 1080 (logo centré, 82 % de la hauteur)
def avatar(variant, bg, out):
    layers, sh = B.VARIANTS[variant]
    x, y, w, h = B.VB_FULL
    side = h / 0.82; cx = x + w / 2; cy = y + h / 2
    vb = (cx - side / 2, cy - side / 2, side, side)
    s = B.svg(layers, vb=vb, shadow=sh, bg=bg, size=1080)
    p = os.path.join(SOC, out + '.svg'); open(p, 'w').write(s)
    run('rsvg-convert', '-w', '1080', '-h', '1080', p, '-o', os.path.join(SOC, out + '.png'))
    os.remove(p)
avatar('laguinedje-couleur-fond-clair-ombre', '#FFFFFF', 'avatar-1080-fond-blanc')
avatar('laguinedje-couleur-fond-sombre', '#0B0F19', 'avatar-1080-fond-noir')
print('pack 2D ok')
