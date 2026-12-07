# Digitalux — vidéos motion design 9:16 (4K)

Six vidéos verticales 2160×3840 à 30 i/s, construites sur les voix off fournies et la charte graphique Digitalux v1.0 :

- **presentation** (43 s) : présentation de Digitalux, de ses solutions, de son expertise et de sa méthode, avec un écran final WhatsApp.
- **janvier** (42 s) : vidéo conseil « Votre projet web en janvier », avec l'offre de diagnostic offert. L'écran final n'affiche aucun contact, à la demande du client.
- **priorites** (44 s) : vidéo conseil « 5 priorités digitales pour 2027 » (site web, référencement naturel, expérience client, e-commerce, outils et applications), avec le bouton « Demandez votre devis » et le WhatsApp sur l'écran final.
- **rseg** (44 s) : présentation du site web réalisé pour le RSEG (r-seg.org), avec visite guidée des vraies pages (captures du site) et le bouton « Demandez votre devis », sans coordonnées. Pas de motif sur les scènes bleues, à la demande du client.
- **nimba** (66 s) : présentation du site web réalisé pour Group Nimba Ressources Company SA (group.nimba-ressources-company.com) : visite guidée des vraies pages (accueil, cinq piliers, version anglaise, À propos et page Nos piliers, sur ordinateur, tablette et mobile), logo avec le slogan « Le web, pensé pour vos ambitions. » puis le bouton « Demandez votre devis », sans coordonnées ni motif.
- **arc** (68 s) : présentation du site web réalisé pour l'ONG Afrique Arc-en-ciel Guinée (www.arcenciel-guinee.org) : visite guidée des vraies pages (accueil, texte de présentation, compteurs, domaines d'intervention, activités, pied de page « Designed by Digitalux Group », page À propos, sur ordinateur, tablette et mobile), puis le logo et le bouton « Demandez votre devis », sans coordonnées ni motif.

## Fichiers livrés (`out/`)

| Fichier | Contenu |
|---|---|
| `Digitalux_presentation_9x16_4K.mp4` | Présentation : master 2160×3840, H.264 High 5.2, AAC 320 kb/s, −14 LUFS |
| `Digitalux_presentation_9x16_1080p.mp4` | Présentation : version 1080×1920 pour le partage |
| `Digitalux_apercu_fin.png` | Présentation : image de l'écran final |
| `Digitalux_janvier_9x16_4K.mp4` | Janvier : master 2160×3840, H.264 High 5.2, AAC 320 kb/s, −14 LUFS |
| `Digitalux_janvier_9x16_1080p.mp4` | Janvier : version 1080×1920 pour le partage |
| `Digitalux_janvier_apercu_fin.png` | Janvier : image de l'écran final |
| `Digitalux_priorites_2027_9x16_4K.mp4` | Priorités 2027 : master 2160×3840, H.264 High 5.2, AAC 320 kb/s, −14 LUFS |
| `Digitalux_priorites_2027_9x16_1080p.mp4` | Priorités 2027 : version 1080×1920 pour le partage |
| `Digitalux_priorites_2027_apercu_fin.png` | Priorités 2027 : image de l'écran final |
| `Digitalux_projet_RSEG_9x16_4K.mp4` | Projet RSEG : master 2160×3840, H.264 High 5.2, AAC 320 kb/s, −14 LUFS |
| `Digitalux_projet_RSEG_9x16_1080p.mp4` | Projet RSEG : version 1080×1920 pour le partage |
| `Digitalux_projet_RSEG_apercu_fin.png` | Projet RSEG : image de l'écran final |
| `Digitalux_projet_Nimba_9x16_4K.mp4` | Projet Group Nimba : master 2160×3840, H.264 High 5.2, AAC 320 kb/s, −14 LUFS |
| `Digitalux_projet_Nimba_9x16_1080p.mp4` | Projet Group Nimba : version 1080×1920 pour le partage |
| `Digitalux_projet_Nimba_apercu_fin.png` | Projet Group Nimba : image de l'écran final |
| `Digitalux_projet_Arc-en-ciel_Guinee_9x16_4K.mp4` | Projet Afrique Arc-en-ciel Guinée : master 2160×3840, H.264 High 5.2, AAC 320 kb/s, −14 LUFS |
| `Digitalux_projet_Arc-en-ciel_Guinee_9x16_1080p.mp4` | Projet Afrique Arc-en-ciel Guinée : version 1080×1920 pour le partage |
| `Digitalux_projet_Arc-en-ciel_Guinee_apercu_fin.png` | Projet Afrique Arc-en-ciel Guinée : image de l'écran final |
| `mix_presentation.wav`, `mix_janvier.wav`, `mix_priorites.wav`, `mix_rseg.wav`, `mix_nimba.wav`, `mix_arc.wav` | Mix audio masterisés (voix off + nappe + sons d'interface), 48 kHz |

## Structure

- `src/template.html` : scène HTML/CSS 1080×1920 commune, couleurs et typographies de la charte.
- `src/main.js` (presentation), `src/janvier.js` (janvier), `src/priorites.js` (priorites), `src/rseg.js` (rseg), `src/nimba.js` (nimba) et `src/arc.js` (arc) : animations GSAP, timeline pilotée image par image via `window.seek(t)`.
- `assets/` : logos officiels du kit (tracés non modifiés), motif de fond Digitalux (`bg/motif_fond.webp`, utilisé sur les scènes bleues des vidéos presentation, janvier et priorites), polices Archivo et Inter, icônes Lucide, captures du site r-seg.org (`rseg/` : pages mobiles capturées en ×3, page À propos bureau fournie par le client), captures du site de Group Nimba (`nimba/` : pages bureau en ×2, en-têtes en ×6 pour les gros plans, tablette et mobile), captures du site d'Afrique Arc-en-ciel Guinée (`arc/` : accueil et À propos sur ordinateur, accueil sur tablette et mobile, vignette de la section « Domaines d'intervention »).
- `scripts/build.js` : assemble `build/<vidéo>.html` autonome (polices, logos, motif, icônes et GSAP intégrés).
- `scripts/render.js` : rendu Playwright, image par image (`info`, `stills`, `video`) ; la vidéo se choisit avec la variable `VIDEO`.
- `scripts/audio.py` : habillage sonore entièrement synthétisé (nappe, sons d'interface, ducking sous la voix). La grille d'accords et les repères sonores viennent de la timeline.
- `scripts/master.sh` : mastering à −14 LUFS avec limiteur.
- `scripts/finalize.sh` : assemblage vidéo + audio, version 1080p et image d'aperçu.
- `scripts/vo_presentation.json`, `scripts/vo_janvier.json`, `scripts/vo_priorites.json`, `scripts/vo_rseg.json`, `scripts/vo_nimba.json`, `scripts/vo_arc.json` : transcriptions mot à mot des voix off, qui servent à caler les animations.

## Refaire le rendu

Prérequis : Node 18+, Chromium avec Playwright, ffmpeg, Python 3 avec numpy et scipy. Les voix off (MP3 ElevenLabs) ne sont pas versionnées : indiquez leur chemin à l'étape audio. Exemple pour la vidéo janvier (remplacez `janvier` par `presentation`, `priorites`, `rseg`, `nimba` ou `arc` pour les autres) :

```bash
npm install
```

```bash
node scripts/build.js janvier
```

```bash
VIDEO=janvier ./scripts/render_all.sh
```

```bash
VIDEO=janvier node scripts/render.js info > out/info_janvier.json
```

```bash
python3 scripts/audio.py out/info_janvier.json /chemin/vers/voix_off_janvier.mp3 out/mix_raw_janvier.wav
```

```bash
./scripts/master.sh out/mix_raw_janvier.wav out/mix_janvier.wav
```

```bash
./scripts/finalize.sh janvier
```

Contrôle rapide de quelques instants (PNG 1080×1920) :

```bash
VIDEO=janvier node scripts/render.js stills /tmp/controle 1 3.5 12 20 30 41
```
