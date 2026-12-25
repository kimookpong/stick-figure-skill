#!/usr/bin/env bash
# One-time per workspace, a few seconds. Finds Chrome + Playwright, makes the audio venv. Prints "ready".
# Linux, macOS, and Windows in Git Bash (there every path is written as C:/..., which both bash and Windows programs understand).
set -euo pipefail
WIN=""; case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) WIN=1;; esac
P() { if [ -n "$WIN" ]; then cygpath -m "$1"; else printf '%s' "$1"; fi; }
S="$(P "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)")"; RT="${STICK_HOME:-$HOME/.stick-figure}"; mkdir -p "$RT"
if [ -n "$WIN" ]; then VP="$RT/venv/Scripts/python.exe"; else VP="$RT/venv/bin/python"; fi
if [ ! -x "$VP" ]; then PY=""; for p in python3 python "py -3"; do $p -c 'import sys; sys.exit(sys.version_info < (3, 9))' >/dev/null 2>&1 && PY="$p" && break; done   # on Windows python3 can be a Store shortcut that does nothing
  [ -n "$PY" ] || { echo "Python 3.9 or newer is missing"; exit 1; }; $PY -m venv "$(P "$RT/venv")"; fi
"$VP" -c 'import numpy,scipy,soundfile' 2>/dev/null || "$VP" -m pip install -q numpy scipy soundfile
command -v node >/dev/null || { echo "Node.js is missing"; exit 1; }
NP=""; for d in "$(npm root -g 2>/dev/null)" "$RT/node_modules" "$HOME/claude-animation-skills/kit/node_modules"; do [ -d "$d/playwright" ] && NP="$d" && break; done
[ -n "$NP" ] || { (cd "$RT" && echo '{"private": true}' > package.json && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --silent playwright); NP="$RT/node_modules"; }
CH="${CHROME:-}"; [ -n "$CH" ] || for c in google-chrome chromium chromium-browser; do command -v $c >/dev/null && CH="$(command -v $c)" && break; done
[ -n "$CH" ] || for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/c/Program Files/Google/Chrome/Application/chrome.exe" "/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" "$HOME/AppData/Local/Google/Chrome/Application/chrome.exe" "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"; do [ -x "$c" ] && CH="$c" && break; done
[ -n "$CH" ] || { NODE_PATH="$(P "$NP")" node "$(P "$NP")/playwright/cli.js" install chromium >/dev/null 2>&1 || { echo "No Chrome found: set CHROME=/path/to/chrome"; exit 1; }; }
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing"; exit 1; }
[ -z "$CH" ] || CH="$(P "$CH")"
printf 'export NODE_PATH="%s"\nexport CHROME="%s"\nexport SPY="%s"\nexport SF="%s"\nexport PYTHONUTF8=1\n' "$(P "$NP")" "$CH" "$(P "$VP")" "$S" > "$RT/env.sh"
echo "ready ($(nproc 2>/dev/null || sysctl -n hw.ncpu) cores)"
