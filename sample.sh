#!/bin/bash
# muestra corta: el pueblo (15.3-19.45 s) + la aparición de la Tunda (62.85-74.2 s)
set -e
cd "$(dirname "$0")"
export NODE_PATH=$(npm root -g) RS=1.0
mkdir -p out
node render.js video 367 467 out/m1.mp4 > out/m1.log 2>&1 &
p1=$!
node render.js video 1508 1781 out/m2.mp4 > out/m2.log 2>&1 &
p2=$!
wait $p1; wait $p2
ffmpeg -y -loglevel error -i out/m1.mp4 -i out/m2.mp4 -i data/mix.wav -filter_complex \
 "[0:v][1:v]concat=n=2:v=1:a=0,unsharp=5:5:0.55:5:5:0.0[v];[2:a]atrim=15.2917:19.4583,asetpts=PTS-STARTPTS,afade=t=out:st=4.0:d=0.16[a1];[2:a]atrim=62.8333:74.2083,asetpts=PTS-STARTPTS,afade=t=in:d=0.12[a2];[a1][a2]concat=n=2:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/muestra_tunda.mp4
echo MUESTRA LISTA
