#!/bin/bash
# comprobaciones de un video terminado: uso verify.sh <parte>
cd "$(dirname "$0")"
f=out/La_Candileja_parte$1_lexisanchez.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -show_entries format=duration,size,bit_rate -of default=nw=1 $f
ffmpeg -hide_banner -nostats -i $f -filter_complex "[0:a]ebur128=peak=true[a]" -map "[a]" -f null - 2>&1 | grep -A18 "Summary" | grep -E "I:|Peak:|LRA:"
ffmpeg -hide_banner -nostats -i $f -vf "blackdetect=d=0.4:pix_th=0.06" -an -f null - 2>&1 | grep black_start || echo "sin tramos negros largos"
ffmpeg -v error -i $f -f null - 2>&1 | head -3; echo "decodificado completo"
rm -rf out/ver$1; mkdir -p out/ver$1
ffmpeg -v error -i $f -vf "fps=1/6,scale=270:480,tile=8x4" -frames:v 1 out/ver$1/hoja.jpg
