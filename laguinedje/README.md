# LAGUINEDJE — Pack logo (vectoriel + 3D)

Logo d'origine vectorisé à l'identique, décliné pour tous les usages, et rendu en 3D avec des composants en relief.
Le design n'a pas été modifié : mêmes formes, mêmes couleurs, mêmes positions.

## Quel fichier utiliser ?

| Besoin | Fichier |
|---|---|
| Imprimeur, enseigne, broderie, gravure, gros formats | `01-vectoriel/PDF/` ou `01-vectoriel/EPS/` |
| Site web, éditeur (Illustrator, Figma, Inkscape, Canva) | `01-vectoriel/SVG/` |
| Bureautique, réseaux sociaux, documents | `02-png/` (fond transparent) |
| Logo en relief 3D (de face ou en perspective) | `03-3d/` (PNG transparent et maquettes) |
| Photo de profil | `04-reseaux-sociaux/` |
| Présenter le travail au client | `05-presentation/` (planche PNG et PDF) |

## 01 · Vectoriel (SVG · PDF · EPS)

| Déclinaison | Usage |
|---|---|
| `laguinedje-couleur-fond-clair` | Version principale : fonds blancs ou clairs |
| `laguinedje-couleur-fond-clair-ombre` | Idem avec l'ombre grise d'origine sous les arcs |
| `laguinedje-couleur-fond-sombre` | Poisson et texte blancs : fonds foncés |
| `laguinedje-couleur-fond-sombre-ombre` | Idem avec l'ombre d'origine |
| `laguinedje-monochrome-noir` | Une couleur : fax, tampon, gravure, marquage |
| `laguinedje-monochrome-blanc` | Une couleur en réserve : fonds foncés ou photos |
| `laguinedje-monochrome-marine` | Une couleur en bleu marine |
| `laguinedje-symbole-fond-clair` | Arcs et poisson sans le texte : favicon, icône d'application, tampon |
| `laguinedje-symbole-fond-sombre` | Symbole pour fonds foncés |

Les SVG ont des calques nommés : `arc-bleu-clair`, `arc-bleu-marine`, `poisson`, `texte-LAGUINEDJE`.
Le lettrage est vectorisé en formes : aucune police n'est nécessaire pour ouvrir ou imprimer les fichiers.
Les versions « ombre » utilisent un effet d'ombre portée : dans un PDF ou un EPS, cet effet est intégré sous forme d'image. Pour l'impression, utilisez de préférence les versions sans ombre (100 % vectorielles).

## 02 · PNG

Chaque déclinaison en PNG transparent, en 800, 2000 et 4000 px de large.

## 03 · 3D en relief

| Fichier | Description |
|---|---|
| `laguinedje-3d-fond-clair-transparent.png` | Version 3D principale (poisson noir, texte bleu), 3420 × 4380 px |
| `laguinedje-3d-fond-sombre-transparent.png` | Version 3D poisson et texte blancs, 3420 × 4380 px |
| `…-1200px.png` | Les mêmes en 1200 px de large pour le web |
| `apercu-3d-…-sur-6-fonds.jpg` | Tests de lisibilité : blanc, gris, bleu, marine, noir, dégradé |

Chaque composant reçoit :

- un biseau arrondi sur les bords ;
- une épaisseur visible en bas à droite ;
- un éclairage studio : lumière haut-gauche, reflets brillants et léger contre-jour bleuté ;
- une ombre portée douce.

Les fines lignes blanches du poisson et son œil restent ouverts, comme sur l'original.
Grâce aux reflets sur les arêtes, chaque élément reste lisible sur n'importe quel fond, même un fond noir ou de la couleur d'un élément.

### Vue en perspective (`03-3d/perspective/`)

Les tracés vectoriels sont extrudés en volume réel (three.js) : épaisseur, biseaux, finition laquée, logo fixé à quelques centimètres du mur avec ombre portée. Le poisson ressort davantage que les arcs et le texte. Le logo est tourné d'environ 24° pour montrer le volume.

| Fichier | Description |
|---|---|
| `laguinedje-3d-perspective-fond-clair-transparent.png` | Version principale, PNG transparent 2400 × 2800 px (ombre incluse) |
| `laguinedje-3d-perspective-fond-sombre-transparent.png` | Poisson et texte blancs, PNG transparent 2400 × 2800 px |
| `maquette-mur-clair.jpg` | Mise en situation sur mur clair |
| `maquette-mur-sombre.jpg` | Version blanche sur mur sombre |
| `maquette-mur-sombre-poisson-noir.jpg` | Version principale sur mur sombre |

## Couleurs

| Couleur | HEX | RVB | CMJN (indicatif) |
|---|---|---|---|
| Bleu clair | `#3AB6FF` | 58 · 182 · 255 | 77 · 29 · 0 · 0 |
| Bleu marine | `#031C69` | 3 · 28 · 105 | 97 · 73 · 0 · 59 |
| Noir | `#000000` | 0 · 0 · 0 | 0 · 0 · 0 · 100 |
| Blanc | `#FFFFFF` | 255 · 255 · 255 | 0 · 0 · 0 · 0 |

Les valeurs CMJN sont calculées depuis le RVB : faites-les valider par l'imprimeur (épreuve couleur) avant impression.

## Régénérer le pack (`_build/`)

Le dossier `_build/` contient les fichiers d'origine (`source/`) et les scripts utilisés :

1. `segment.py` sépare les couches (arcs, poisson, texte, ombre) ;
2. `trace.py` vectorise chaque couche avec potrace, après lissage des contours (les angles sont conservés), et écrit `paths.json` ;
3. `build_pack.py` génère SVG, PDF, EPS, PNG et avatars ;
4. `render3d.py clair|sombre <sortie.png> [échelle]` calcule le rendu 3D ;
5. `perspective/build_perspective.py` calcule la vue en perspective et les maquettes (après `npm install` dans `perspective/`) ;
6. `render_planche.js` produit la planche de présentation.

Dépendances : Python 3 (numpy, scipy, scikit-image, Pillow, svgelements), potrace, rsvg-convert, Node.js avec Playwright et three.js.
Lancez les scripts depuis le dossier `_build/`.
