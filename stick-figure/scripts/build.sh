#!/usr/bin/env bash
# build.sh <reel>   -> <reel>/<name>.mp4 + cover.jpg. Re-run after any edit: only changed shots are drawn again.
set -euo pipefail; HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; . "${STICK_HOME:-$HOME/.stick-figure}/env.sh"; export SF="$HERE"; cd "${1:-.}"; N="$(basename "$PWD")"
[ -f audio/vo.wav ] || { echo "no voice yet: audio/vo.wav"; exit 1; }
"$SPY" "$SF/prep.py"; node "$SF/render.js" cues; "$SPY" "$SF/mix.py" & A=$!
node "$SF/render.js" shots "$@"; wait $A; node "$SF/render.js" cover
ffmpeg -v error -y -f concat -safe 0 -i seg/list.txt -i audio/mix.wav -map 0:v -map 1:a -c:v copy -af "alimiter=limit=0.8:attack=2:release=60,loudnorm=I=-14:TP=-1.5:LRA=9" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$N.part.mp4"; mv "$N.part.mp4" "$N.mp4"
V=$(ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 "$N.mp4"); L=$(ffmpeg -nostats -i "$N.mp4" -vn -af ebur128 -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
echo "done: $PWD/$N.mp4  ${V}s  ${L} LUFS"
