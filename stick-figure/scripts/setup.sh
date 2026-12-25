#!/usr/bin/env bash
# One-time per workspace, a few seconds. Finds Chrome + Playwright, makes the audio venv. Prints "ready".
set -euo pipefail
S="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; RT="${STICK_HOME:-$HOME/.stick-figure}"; mkdir -p "$RT"
[ -x "$RT/venv/bin/python" ] || python3 -m venv "$RT/venv"
"$RT/venv/bin/python" -c 'import numpy,scipy,soundfile' 2>/dev/null || "$RT/venv/bin/python" -m pip install -q numpy scipy soundfile
NP=""; for d in "$(npm root -g 2>/dev/null)" "$RT/node_modules" "$HOME/claude-animation-skills/kit/node_modules"; do [ -d "$d/playwright" ] && NP="$d" && break; done
[ -n "$NP" ] || { (cd "$RT" && npm init -y >/dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --silent playwright); NP="$RT/node_modules"; }
CH="${CHROME:-}"; [ -n "$CH" ] || for c in google-chrome chromium chromium-browser; do command -v $c >/dev/null && CH="$(command -v $c)" && break; done
[ -n "$CH" ] || for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do [ -x "$c" ] && CH="$c"; done
[ -n "$CH" ] || { NODE_PATH="$NP" npx playwright install chromium >/dev/null 2>&1 || { echo "No Chrome found: set CHROME=/path/to/chrome"; exit 1; }; }
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing"; exit 1; }
printf 'export NODE_PATH="%s"\nexport CHROME="%s"\nexport SPY="%s"\nexport SF="%s"\n' "$NP" "$CH" "$RT/venv/bin/python" "$S" > "$RT/env.sh"
echo "ready ($(nproc 2>/dev/null || sysctl -n hw.ncpu) cores)"
