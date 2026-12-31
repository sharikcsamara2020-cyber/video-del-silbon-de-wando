#!/bin/bash
# vídeo completo: 12 tramos, 3 a la vez; si se corta, al repetir solo hace los que faltan
cd "$(dirname "$0")"
export NODE_PATH=$(npm root -g) RS=1.0
mkdir -p out/full
TOTAL=4248; N=12; STEP=$((TOTAL / N))
tramo() {
  i=$1; a=$((i * STEP)); b=$((a + STEP))
  [ -f out/full/p$(printf %02d $i).ok ] && return 0
  node render.js video $a $b out/full/p$(printf %02d $i).mp4 > out/full/p$(printf %02d $i).log 2>&1 && touch out/full/p$(printf %02d $i).ok
  echo "tramo $i terminado $(date +%T)"
}
export -f tramo; export STEP
seq 0 $((N - 1)) | xargs -P 3 -I{} bash -c 'tramo {}'
n=$(ls out/full/*.ok | wc -l); [ "$n" = "$N" ] || { echo "FALTAN tramos: $n de $N"; exit 1; }
for i in $(seq -w 0 $((N - 1))); do echo "file 'p$i.mp4'"; done > out/full/lista.txt
python3 audio.py
ffmpeg -y -loglevel error -f concat -safe 0 -i out/full/lista.txt -i data/mix.wav -filter_complex "[0:v]unsharp=5:5:0.55:5:5:0.0[v];[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 21 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart out/El_Silbon_lexisanchez.mp4
echo VIDEO COMPLETO LISTO
