#!/usr/bin/env bash
# Mastering : gain vers -14 LUFS intégrés, limiteur à -2 dBFS (crête vraie ≈ -1,8 dBTP).
set -euo pipefail
IN=$1; OUT=$2
I=$(ffmpeg -hide_banner -nostats -i "$IN" -af ebur128 -f null - 2>&1 | sed -n '/Summary/,$p' | awk '/I:/{print $2; exit}')
G=$(python3 -c "print(round(-14.0 - ($I) + 0.9, 2))")
ffmpeg -hide_banner -loglevel error -y -i "$IN" -af "volume=${G}dB,alimiter=limit=0.79:attack=4:release=60:level=disabled:asc=1" -ar 48000 "$OUT"
echo "entrée $I LUFS, gain +$G dB"
ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|Peak:"
