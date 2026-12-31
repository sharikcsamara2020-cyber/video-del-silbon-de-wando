#!/bin/bash
# vídeo completo de una parte: 12 tramos, 3 a la vez; si se corta, al repetir solo hace los que faltan
# uso: ./full.sh 1|2|3
cd "$(dirname "$0")"
export NODE_PATH=$(npm root -g) RS=1.0 PART=$1 QS="part=$1"
export D=out/full$PART
mkdir -p $D
TOTAL=4272; N=12; STEP=$((TOTAL / N))
tramo() {
  i=$1; a=$((i * STEP)); b=$((a + STEP)); p=$D/p$(printf %02d $i)
  [ -f $p.ok ] && return 0
  node render.js video $a $b $p.mp4 > $p.log 2>&1 && touch $p.ok
  echo "tramo $i terminado $(date +%T)"
}
export -f tramo; export STEP
seq 0 $((N - 1)) | xargs -P 3 -I{} bash -c 'tramo {}'
n=$(ls $D/*.ok | wc -l); [ "$n" = "$N" ] || { echo "FALTAN tramos: $n de $N"; exit 1; }
for i in $(seq -w 0 $((N - 1))); do echo "file 'p$i.mp4'"; done > $D/lista.txt
python3 audio.py $PART
ffmpeg -y -loglevel error -f concat -safe 0 -i $D/lista.txt -i data/mix$PART.wav -filter_complex "[0:v]unsharp=5:5:0.55:5:5:0.0[v];[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 21 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart out/La_Candileja_parte${PART}_lexisanchez.mp4 && rm $D/p*.mp4 $D/p*.ok
echo VIDEO COMPLETO LISTO
