# Afrique Arc-en-ciel Guinée — animation du logo

Animation de logo de 11 s pour l'ONG Afrique Arc-en-ciel Guinée, réalisée pour Digitalux.
Format 16:9, 3840×2160 (4K) à 30 i/s, plus une version 1920×1080. Elle se termine sur le logo,
le slogan « Où la diversité est respectée et protégée. » et le filet arc-en-ciel de la charte.

## Livrables (`out/`)

| Fichier | Contenu |
|---|---|
| `Afrique-Arc-en-ciel-Guinee_animation-logo_4K.mp4` | 3840×2160, 30 i/s, H.264 BT.709, son AAC 320 kb/s |
| `Afrique-Arc-en-ciel-Guinee_animation-logo_1080p.mp4` | 1920×1080, même animation |
| `Afrique-Arc-en-ciel-Guinee_animation-logo_image-finale_4K.png` | image finale en 4K, sans perte |
| `mix_logo_master.wav` | habillage sonore seul (48 kHz, −14 LUFS) |

## Idée

La charte décrit le logo comme « des couleurs différentes qui convergent vers un même point ».
Les six cercles des arcs se touchent en un même point, à droite du symbole. L'animation part de là :

| Temps | Scène |
|---|---|
| 0 – 1,9 s | Nuit bleue (bleu nuit de la charte) et fines poussières. Six traits de lumière, aux six couleurs, partent d'horizons différents et convergent vers ce point. |
| 1,9 – 2,9 s | Au point de rencontre, la lumière s'ouvre sur le fond blanc. Chaque trait devient son arc, qui se déploie depuis ce point et vient entourer l'Afrique. |
| 2,9 – 4,0 s | L'Afrique apparaît au centre des arcs, d'abord floue, puis nette. |
| 3,8 – 5,6 s | Le symbole glisse vers la gauche. AFRIQUE, Arc-en-ciel et Guinée montent derrière un masque de ligne. Une onde violette part de la Guinée. |
| 5,6 – 7,4 s | Le logo complet se recentre. Le slogan apparaît mot par mot, puis le filet arc-en-ciel se trace. |
| 7,4 – 11 s | Signature finale fixe, sans mouvement. |

## Règles respectées

- **Logo intact.** `scripts/split_logo.py` découpe le fichier fourni en 31 calques, sans redessiner aucun pixel :
  - six arcs ;
  - l'Afrique ;
  - 24 lettres.

  Le script vérifie que les calques recomposés redonnent exactement l'original. L'animation ne fait que révéler et déplacer ces calques. Dans l'image finale, 1 px du fichier vaut 1 px en 4K : le contrôle donne 0 d'écart avec le logo d'origine sur fond blanc.
- **Couleurs officielles.** Les couleurs viennent de la charte :
  - bleu nuit `#0F286B` ;
  - les six couleurs de l'arc-en-ciel ;
  - violet Guinée `#A73DE2`.

  La vidéo est encodée en BT.709 avec la matrice correcte, pour que les couleurs ne dérivent pas à la lecture.
- **Fond blanc.** Le logo couleur est posé sur fond blanc, comme l'exige la charte. Le bleu nuit ne sert qu'à l'introduction, avant l'apparition du logo.
- **Slogan.** Le slogan est repris tel quel, accents et point compris. Il est composé dans la typographie d'accroche de la charte (Open Sans SemiBold), en bleu nuit.
- **Aucun ajout.** Il n'y a pas d'autre texte. Le filet de six bandes est un élément de la charte.

## Fabrication

Prérequis : Node avec Playwright et Chromium, ffmpeg, et Python 3 avec numpy, scipy et Pillow.

```bash
python3 scripts/split_logo.py assets/source/logo_afrique_arc-en-ciel_guinee.webp assets/layers
./scripts/render_all.sh                 # build/logo.html puis rendu 4K en 4 segments parallèles
PY=python3 ./scripts/finalize.sh        # son, mastering, MP4 4K, 1080p, image finale
```

Autres commandes :
- `node scripts/render.js stills <dossier> <échelle> t1 t2 …` produit des images de contrôle.
- `build/logo.html` s'ouvre aussi dans un navigateur. Dans la console, `seek(t)` affiche l'instant `t`.

Fichiers :
- `src/logo.js` contient toute l'animation : une timeline GSAP, plus les masques et la caméra calculés image par image.
- `scripts/sound.py` synthétise tout l'habillage sonore, sans musique ni banque de sons externe :
  - une nappe en ré majeur ;
  - un souffle pour la montée des traits ;
  - six cloches, une par arc ;
  - un impact doux pour l'Afrique ;
  - des pincements pour le filet ;
  - une résolution finale.
