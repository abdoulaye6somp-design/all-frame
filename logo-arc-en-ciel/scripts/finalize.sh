#!/usr/bin/env bash
# Assemblage final : son masterisé + vidéo 4K → MP4 4K, version Full HD et image finale 4K (PNG sans perte).
#   ./scripts/render_all.sh && ./scripts/finalize.sh                        → 16:9
#   FORMAT=9x16 ./scripts/render_all.sh && FORMAT=9x16 ./scripts/finalize.sh → 9:16
set -euo pipefail
cd "$(dirname "$0")/.."
PY=${PY:-python3}          # Python avec numpy + scipy
export FORMAT=${FORMAT:-16x9}
case "$FORMAT" in
  16x9) NAME=Afrique-Arc-en-ciel-Guinee_animation-logo; HD=1920:1080 ;;
  9x16) NAME=Afrique-Arc-en-ciel-Guinee_animation-logo_9x16; HD=1080:1920 ;;
  *) echo "format inconnu : $FORMAT" >&2; exit 1 ;;
esac
TITLE="Afrique Arc-en-ciel Guinée — Où la diversité est respectée et protégée."
VID=out/seg/$FORMAT/video_4k_noaudio.mp4

# 1. Son : synthèse, puis mastering (-14 LUFS intégrés, crête vraie ≤ -1,5 dBTP)
node scripts/render.js info > out/info.json
$PY scripts/sound.py out/info.json out/mix_logo.wav
I=$(ffmpeg -hide_banner -nostats -i out/mix_logo.wav -af ebur128 -f null - 2>&1 | sed -n '/Summary/,$p' | awk '/I:/{print $2; exit}')
G=$(python3 -c "print(round(-14.0 - ($I), 2))")
ffmpeg -hide_banner -loglevel error -y -i out/mix_logo.wav \
  -af "volume=${G}dB,alimiter=limit=0.84:attack=3:release=80:level=disabled" -ar 48000 out/mix_logo_master.wav
echo "son : entrée $I LUFS, gain $G dB"
ffmpeg -hide_banner -nostats -i out/mix_logo_master.wav -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|Peak:"

# 2. MP4 4K (vidéo copiée telle quelle) + son AAC
TAGS=(-color_primaries bt709 -color_trc bt709 -colorspace bt709)
ffmpeg -hide_banner -loglevel error -y -i "$VID" -i out/mix_logo_master.wav -map 0:v -map 1:a -c:v copy \
  -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart -metadata title="$TITLE" out/${NAME}_4K.mp4

# 3. Version Full HD (réduction lanczos depuis la 4K ; YUV → YUV, matrice BT.709 conservée)
ffmpeg -hide_banner -loglevel error -y -i out/${NAME}_4K.mp4 \
  -vf "scale=$HD:flags=lanczos+accurate_rnd+full_chroma_int" -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p \
  -profile:v high "${TAGS[@]}" -c:a aac -b:a 256k -movflags +faststart -metadata title="$TITLE" out/${NAME}_1080p.mp4

# 4. Image finale 4K, rendue directement par le navigateur (sans compression vidéo)
D=out/seg/$FORMAT/final_png
node scripts/render.js stills $D 2 10.9
cp $D/t10.90.png out/${NAME}_image-finale_4K.png

for f in out/${NAME}_4K.mp4 out/${NAME}_1080p.mp4; do
  echo "$f : $(ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate,color_space -show_entries format=duration,size -of compact=p=0:nk=0 "$f" | tr '\n' ' ')"
done
