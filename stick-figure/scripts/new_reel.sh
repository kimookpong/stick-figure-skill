#!/usr/bin/env bash
# new_reel.sh <name> [parent folder]   makes <parent>/<name> from the template (default parent ~/reels)
set -euo pipefail
S="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; D="${2:-$HOME/reels}/${1:?name}"
[ -e "$D" ] && { echo "$D already exists"; exit 1; }
[ -f "${STICK_HOME:-$HOME/.stick-figure}/env.sh" ] || bash "$S/setup.sh"
mkdir -p "$(dirname "$D")"; cp -r "$S/../template" "$D"; chmod -R u+w "$D"; echo "$D"
