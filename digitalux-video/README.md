# Digitalux — vidéo de présentation 9:16 (4K)

Vidéo motion design de 43 s, verticale 2160×3840 à 30 i/s, construite sur la voix off fournie et la charte graphique Digitalux v1.0.

## Fichiers livrés (`out/`)

| Fichier | Contenu |
|---|---|
| `Digitalux_presentation_9x16_4K.mp4` | Master 2160×3840, H.264 High 5.2, AAC 320 kb/s, −14 LUFS |
| `Digitalux_presentation_9x16_1080p.mp4` | Version 1080×1920 pour le partage (WhatsApp, réseaux) |
| `Digitalux_apercu_fin.png` | Image de l'écran final (logo + contact WhatsApp) |
| `mix_final.wav` | Mix audio masterisé (voix off + nappe + sons d'interface), 48 kHz |

## Structure

- `src/template.html`, `src/main.js` : scène HTML/CSS 1080×1920 animée avec GSAP (timeline pilotée image par image via `window.seek(t)`).
- `assets/` : logos officiels du kit (tracés non modifiés), motif de fond Digitalux (`bg/motif_fond.webp`, utilisé sur toutes les scènes bleues), polices Archivo et Inter, icônes Lucide.
- `scripts/build.js` : assemble `build/index.html` autonome (polices, logos, motif, icônes et GSAP intégrés).
- `scripts/render.js` : rendu Playwright, image par image (`info`, `stills`, `video`).
- `scripts/audio.py` : habillage sonore entièrement synthétisé (nappe, sons d'interface, ducking sous la voix).
- `scripts/master.sh` : mastering à −14 LUFS avec limiteur.
- `scripts/finalize.sh` : assemblage vidéo + audio, version 1080p et image d'aperçu.
- `scripts/vo_timings.json` : transcription mot à mot de la voix off, qui sert à caler les animations.

## Refaire le rendu

Prérequis : Node 18+, Chromium avec Playwright, ffmpeg, Python 3 avec numpy et scipy. La voix off (MP3 ElevenLabs) n'est pas versionnée : indiquez son chemin à l'étape audio.

```bash
npm install
```

```bash
node scripts/build.js
```

```bash
./scripts/render_all.sh
```

```bash
node scripts/render.js info > out/info.json
```

```bash
python3 scripts/audio.py out/info.json /chemin/vers/voix_off.mp3 out/mix_raw.wav
```

```bash
./scripts/master.sh out/mix_raw.wav out/mix_final.wav
```

```bash
./scripts/finalize.sh
```

Contrôle rapide de quelques instants (PNG 1080×1920) :

```bash
node scripts/render.js stills /tmp/controle 1 3.5 9.5 20 30 41.5
```
