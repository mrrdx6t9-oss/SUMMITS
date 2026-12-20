#!/bin/sh
set -eu
bin=$(mktemp)
trap 'rm -f "$bin"' EXIT
g++ -O3 -fopenmp tools/terrain.cpp -l:libwebp.so.7 -o "$bin"
"$bin"
for i in 0 1 2 3 4 5 6 7 8 9 dawn; do
  convert "public/art/$i.webp" -resize 1050 -quality 73 "public/art/$i-sm.webp"
done
