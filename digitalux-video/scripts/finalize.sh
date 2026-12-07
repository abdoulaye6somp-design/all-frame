#!/usr/bin/env bash
# Assemblage final : vidéo 4K + mix audio → MP4 4K, version 1080×1920 et image d'aperçu.
#   ./scripts/finalize.sh [presentation|janvier|priorites|rseg|nimba|arc]   (par défaut : presentation)
set -euo pipefail
cd "$(dirname "$0")/.."
V=${1:-presentation}
case "$V" in
  presentation) NAME=Digitalux_presentation_9x16; PNG=Digitalux_apercu_fin.png; AT=41.5
                TITLE="Digitalux — Le web, pensé pour vos ambitions." ;;
  janvier)      NAME=Digitalux_janvier_9x16; PNG=Digitalux_janvier_apercu_fin.png; AT=40.6
                TITLE="Digitalux — Votre projet web en janvier" ;;
  priorites)    NAME=Digitalux_priorites_2027_9x16; PNG=Digitalux_priorites_2027_apercu_fin.png; AT=43.0
                TITLE="Digitalux — 5 priorités digitales pour 2027" ;;
  rseg)         NAME=Digitalux_projet_RSEG_9x16; PNG=Digitalux_projet_RSEG_apercu_fin.png; AT=42.5
                TITLE="Digitalux — Projet site web RSEG" ;;
  nimba)        NAME=Digitalux_projet_Nimba_9x16; PNG=Digitalux_projet_Nimba_apercu_fin.png; AT=64.5
                TITLE="Digitalux — Projet site web Group Nimba Ressources Company SA" ;;
  arc)          NAME=Digitalux_projet_Arc-en-ciel_Guinee_9x16; PNG=Digitalux_projet_Arc-en-ciel_Guinee_apercu_fin.png; AT=67.0
                TITLE="Digitalux — Projet site web Afrique Arc-en-ciel Guinée" ;;
  *) echo "vidéo inconnue : $V" >&2; exit 1 ;;
esac
VID=out/seg/$V/video_4k_noaudio.mp4; A=out/mix_$V.wav
ffmpeg -hide_banner -loglevel error -y -i "$VID" -i "$A" -map 0:v -map 1:a -c:v copy \
  -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart \
  -metadata title="$TITLE" out/${NAME}_4K.mp4
ffmpeg -hide_banner -loglevel error -y -i out/${NAME}_4K.mp4 \
  -vf "scale=1080:1920:flags=lanczos" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high \
  -c:a aac -b:a 192k -movflags +faststart out/${NAME}_1080p.mp4
ffmpeg -hide_banner -loglevel error -y -ss $AT -i out/${NAME}_4K.mp4 -frames:v 1 out/$PNG
for f in out/${NAME}_4K.mp4 out/${NAME}_1080p.mp4; do
  echo "$f : $(ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate -show_entries format=duration,size,bit_rate -of compact=p=0:nk=0 "$f" | tr '\n' ' ')"
done
