#!/usr/bin/env bash
# Rendu 4K complet (30 i/s) en segments parallèles, puis concaténation sans réencodage.
#   ./scripts/render_all.sh            → 16:9, 3840×2160
#   FORMAT=9x16 ./scripts/render_all.sh → 9:16, 2160×3840
set -euo pipefail
cd "$(dirname "$0")/.."
export FORMAT=${FORMAT:-16x9}
node scripts/build.js
S=out/seg/$FORMAT
TOTAL=$(node scripts/render.js info | python3 -c "import sys,json; d=json.load(sys.stdin); print(round(d['dur']*30))")
N=${WORKERS:-4}
CH=$(( (TOTAL + N - 1) / N ))
mkdir -p $S
: > $S/list.txt
for k in $(seq 0 $((N-1))); do
  A=$((k*CH)); B=$(( (k+1)*CH < TOTAL ? (k+1)*CH : TOTAL ))
  node scripts/render.js video $S/part$k.mp4 2 $A $B > $S/log$k.txt 2>&1 &
  echo "file 'part$k.mp4'" >> $S/list.txt
done
wait
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i $S/list.txt -c copy $S/video_4k_noaudio.mp4
echo "OK $FORMAT : $TOTAL images"
