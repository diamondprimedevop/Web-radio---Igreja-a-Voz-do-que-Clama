#!/bin/sh
# Uso: ./scripts/normalizar.sh pasta_original audio/musicas
mkdir -p "$2"
for f in "$1"/*; do
  n=$(basename "${f%.*}")
  ffmpeg -nostdin -i "$f" -vn -af loudnorm=I=-16:TP=-1.5:LRA=11 \
     -ar 44100 -b:a 128k "$2/$n.mp3"
done
