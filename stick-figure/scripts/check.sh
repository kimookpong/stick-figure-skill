#!/usr/bin/env bash
# check.sh <reel>   timing + sentence endings + layout rules + sheet.jpg (two frames per shot). Works before the voice exists.
set -euo pipefail; HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; . "${STICK_HOME:-$HOME/.stick-figure}/env.sh"; export SF="$HERE"; cd "${1:-.}"
"$SPY" "$SF/prep.py"; for f in web/shots.js; do node --check $f; done; "$SPY" "$SF/ends.py" .; node "$SF/render.js" check
