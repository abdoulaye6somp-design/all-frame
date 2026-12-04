#!/usr/bin/env bash
# Assemblage final : vidéo 4K + mix audio → MP4 4K, version 1080×1920 et image d'aperçu.
set -euo pipefail
cd "$(dirname "$0")/.."
V=out/seg/video_4k_noaudio.mp4; A=out/mix_final.wav
ffmpeg -hide_banner -loglevel error -y -i "$V" -i "$A" -map 0:v -map 1:a -c:v copy \
  -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart \
  -metadata title="Digitalux — Le web, pensé pour vos ambitions." out/Digitalux_presentation_9x16_4K.mp4
ffmpeg -hide_banner -loglevel error -y -i out/Digitalux_presentation_9x16_4K.mp4 \
  -vf "scale=1080:1920:flags=lanczos" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high \
  -c:a aac -b:a 192k -movflags +faststart out/Digitalux_presentation_9x16_1080p.mp4
ffmpeg -hide_banner -loglevel error -y -ss 41.5 -i out/Digitalux_presentation_9x16_4K.mp4 -frames:v 1 out/Digitalux_apercu_fin.png
for f in out/Digitalux_presentation_9x16_4K.mp4 out/Digitalux_presentation_9x16_1080p.mp4; do
  echo "$f : $(ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate -show_entries format=duration,size,bit_rate -of compact=p=0:nk=0 "$f" | tr '\n' ' ')"
done
