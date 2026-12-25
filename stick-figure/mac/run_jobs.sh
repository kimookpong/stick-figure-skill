#!/bin/bash
# launchd starts this when something lands in jobs/, and once a minute as a safety net. It exits at once when there is nothing to do.
H="$(cd "$(dirname "$0")" && pwd)"; ls "$H"/jobs/*.json >/dev/null 2>&1 || exit 0
L="$HOME/.voxcpm2-tts/lock"; if ! mkdir "$L" 2>/dev/null; then P="$(cat "$L/pid" 2>/dev/null || true)"; [ -n "$P" ] && kill -0 "$P" 2>/dev/null && exit 0; rm -rf "$L"; mkdir "$L" || exit 0; fi
echo $$ > "$L/pid"; trap 'rm -rf "$L"' EXIT
caffeinate -i "$HOME/.voxcpm2-tts/bin/python" "$H/worker.py" >> "$H/logs/worker.txt" 2>&1
