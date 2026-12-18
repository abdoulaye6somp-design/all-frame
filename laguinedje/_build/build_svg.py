"""Génère toutes les déclinaisons SVG du logo LAGUINEDJE à partir des tracés vectoriels (paths.json)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(os.path.join(HERE, 'paths.json')))

BLEU = '#3AB6FF'      # bleu clair (arc + texte)
MARINE = '#031C69'    # bleu marine (arc)
NOIR = '#000000'
BLANC = '#FFFFFF'
OMBRE = '#757575'

VB_FULL = (264, 120, 1000, 1320)      # logo complet
VB_ICON = (264, 120, 1000, 1320)

def svg(layers, vb=VB_FULL, shadow=False, bg=None, title='LAGUINEDJE', size=None):
    x, y, w, h = vb
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}" width="{size or w}" height="{(size or w)*h/w:.0f}">',
           f'<title>{title}</title>']
    if shadow:
        out.append('<defs><filter id="ombre" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">'
                   f'<feDropShadow dx="12" dy="16" stdDeviation="12" flood-color="{OMBRE}" flood-opacity="0.61"/></filter></defs>')
    if bg:
        out.append(f'<rect id="fond" x="{x}" y="{y}" width="{w}" height="{h}" fill="{bg}"/>')
    arcs = [l for l in layers if l[0] in ('lb', 'nv')]
    rest = [l for l in layers if l[0] not in ('lb', 'nv')]
    names = {'lb': 'arc-bleu-clair', 'nv': 'arc-bleu-marine', 'fish': 'poisson', 'text': 'texte-LAGUINEDJE'}
    if arcs:
        out.append('<g id="arcs"' + (' filter="url(#ombre)"' if shadow else '') + '>')
        for key, col in arcs:
            out.append(f'<path id="{names[key]}" fill="{col}" fill-rule="evenodd" d="{P[key]}"/>')
        out.append('</g>')
    for key, col in rest:
        out.append(f'<path id="{names[key]}" fill="{col}" fill-rule="evenodd" d="{P[key]}"/>')
    out.append('</svg>')
    return '\n'.join(out) + '\n'

VARIANTS = {
    # nom: (couches, ombre)
    'laguinedje-couleur-fond-clair':        ([('lb', BLEU), ('nv', MARINE), ('fish', NOIR), ('text', BLEU)], False),
    'laguinedje-couleur-fond-clair-ombre':  ([('lb', BLEU), ('nv', MARINE), ('fish', NOIR), ('text', BLEU)], True),
    'laguinedje-couleur-fond-sombre':       ([('lb', BLEU), ('nv', MARINE), ('fish', BLANC), ('text', BLANC)], False),
    'laguinedje-couleur-fond-sombre-ombre': ([('lb', BLEU), ('nv', MARINE), ('fish', BLANC), ('text', BLANC)], True),
    'laguinedje-monochrome-noir':           ([('lb', NOIR), ('nv', NOIR), ('fish', NOIR), ('text', NOIR)], False),
    'laguinedje-monochrome-blanc':          ([('lb', BLANC), ('nv', BLANC), ('fish', BLANC), ('text', BLANC)], False),
    'laguinedje-monochrome-marine':         ([('lb', MARINE), ('nv', MARINE), ('fish', MARINE), ('text', MARINE)], False),
    'laguinedje-symbole-fond-clair':        ([('lb', BLEU), ('nv', MARINE), ('fish', NOIR)], False),
    'laguinedje-symbole-fond-sombre':       ([('lb', BLEU), ('nv', MARINE), ('fish', BLANC)], False),
}

if __name__ == '__main__':
    outdir = sys.argv[1]
    os.makedirs(outdir, exist_ok=True)
    for name, (layers, sh) in VARIANTS.items():
        with open(os.path.join(outdir, name + '.svg'), 'w') as f:
            f.write(svg(layers, shadow=sh, title=f'LAGUINEDJE – {name}'))
    print('ok', len(VARIANTS))
