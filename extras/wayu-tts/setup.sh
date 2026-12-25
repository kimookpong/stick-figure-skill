#!/usr/bin/env bash
# Wayu-Paxa-TTS-Edge local kit: Python setup for this machine/session.
# - The venv lives in the session's home ($HOME), because pip must delete temp files and a connected folder doesn't allow deleting.
# - Wheels are cached once in this kit (wheels-<arch>-py<ver>/), so later sessions install offline in about a minute.
# Re-runnable: finished steps are skipped, so a step cut off by a timeout can simply be run again.
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TAG="$(uname -m)-py$(python3 -c 'import sys;print(f"{sys.version_info[0]}{sys.version_info[1]}")')"
V="${WAYU_VENV:-$HOME/.wayu-venv-$TAG}"; P="$V/bin/python"; WH="$KIT/wheels-$TAG"
[ -x "$P" ] || python3 -m venv "$V"
mkdir -p "$WH"
# torch: CPU only. PyPI's aarch64 torch 2.5.1 is CPU-only (newer aarch64 PyPI wheels are CUDA builds that fail without GPU libs).
TORCH="torch==2.5.1"; TORCH_IDX=()
[ "$(uname -m)" = "x86_64" ] && { TORCH="torch==2.5.1+cpu"; TORCH_IDX=(--index-url https://download.pytorch.org/whl/cpu); }
# transformers 4.46 is the last that accepts torch 2.5; sklearn 1.5 matches numpy 2
DEPS=("transformers==4.46.3" huggingface-hub loguru scipy "numpy<2.3" soundfile num2words phonemizer-fork espeakng-loader
      spacy pythainlp tltk pandas "scikit-learn>=1.5,<1.6" sklearn-crfsuite nltk requests gensim matplotlib addict regex filelock
      typing-extensions sympy networkx jinja2 fsspec)
NODEPS=("kokoro==0.9.4" "misaki==0.9.4")
pipq() { "$P" -m pip "$1" -q --progress-bar off "${@:2}"; }
# pip needs to delete partial downloads, which a connected folder forbids: download into the session home ($DL),
# then copy finished wheels into the kit cache ($WH). Later sessions seed $DL from $WH and install offline.
DL="$HOME/.wayu-wheels-$TAG"; mkdir -p "$DL"
for w in "$WH"/*.whl; do [ -f "$w" ] && [ ! -f "$DL/$(basename "$w")" ] && "$P" -m zipfile -t "$w" >/dev/null 2>&1 && cp "$w" "$DL/"; done
for w in "$WH"/*.tar.gz; do [ -f "$w" ] && [ ! -f "$DL/$(basename "$w")" ] && tar -tzf "$w" >/dev/null 2>&1 && cp "$w" "$DL/"; done
if [ ! -f "$WH/.complete" ]; then
  pipq download -d "$DL" --no-deps "$TORCH" "${TORCH_IDX[@]}" || pipq download -d "$DL" --no-deps "torch==2.5.1"
  pipq download -d "$DL" "${DEPS[@]}"
  pipq download -d "$DL" --no-deps "${NODEPS[@]}"
  for w in "$DL"/*.whl "$DL"/*.tar.gz; do [ -f "$w" ] && cp "$w" "$WH/"; done
  touch "$WH/.complete"
fi
"$P" -c 'import torch' 2>/dev/null || pipq install --no-index --find-links "$DL" --no-deps torch
"$P" -c 'import transformers, spacy, tltk.nlp, pythainlp, soundfile' 2>/dev/null || pipq install --no-index --find-links "$DL" "${DEPS[@]}"
"$P" -c 'import wayu_tts, kokoro' 2>/dev/null || { pipq install --no-index --find-links "$DL" --no-deps "${NODEPS[@]}"; cp -r "$KIT/wayu-tts-inference" "$V/src-wayu" 2>/dev/null || true; pipq install --no-deps "$V/src-wayu"; }
(cd "$KIT/model" && sha256sum -c --quiet SHA256SUMS)
"$P" - <<PY
from wayu_tts import ThaiTTS
t = ThaiTTS.from_pretrained("$KIT/model", device="cpu")
a = t("ทดสอบเสียง", voice="f_young_clear", seed=0)
print("wayu ok", round(len(a) / t.sample_rate, 2), "s")
PY
echo "PYTHON=$P"
