#!/bin/bash
# Run once in Terminal on the Mac:  bash ~/Claude/voxcpm2-tts/install.sh
# 1) Python tools in ~/.voxcpm2-tts  2) models (about 5 GB in ~/.cache/huggingface)  3) a small launchd item that wakes only when a voice job arrives
# 4) a listening test. Undo everything: bash ~/Claude/voxcpm2-tts/uninstall.sh
set -euo pipefail
H="$(cd "$(dirname "$0")" && pwd)"; V="$HOME/.voxcpm2-tts"; A="$HOME/Library/LaunchAgents/local.voxcpm2-tts.plist"; cd "$H"; mkdir -p jobs finished logs voices out
[ "$(uname -s)-$(uname -m)" = "Darwin-arm64" ] || { echo "ต้องรันใน Terminal ของ Mac (Apple Silicon)"; exit 1; }
G=$(( $(sysctl -n hw.memsize) / 1073741824 )); echo "เครื่องนี้: $(sysctl -n machdep.cpu.brand_string) แรม $G GB" | tee logs/mac.txt; [ "$G" -ge 16 ] || echo "แรมน้อยกว่า 16 GB อาจช้า ปิดแอปหนักๆ ก่อน"
echo "1/4 เครื่องมือ Python"
if [ ! -x "$V/bin/python" ]; then PY=""; for p in python3.12 python3.13 python3.11 /opt/homebrew/bin/python3.12 /opt/homebrew/bin/python3.13 /opt/homebrew/bin/python3.11; do command -v $p >/dev/null 2>&1 && PY=$p && break; done
  if [ -n "$PY" ]; then "$PY" -m venv "$V"; elif command -v uv >/dev/null 2>&1; then uv venv --seed --python 3.12 "$V"; else echo "ต้องมี Python 3.11 ขึ้นไป: รัน  brew install python@3.12  แล้วรันสคริปต์นี้ใหม่"; exit 1; fi; fi
"$V/bin/python" -c "import mlx_audio, soundfile, pythainlp" 2>/dev/null || "$V/bin/python" -m pip install -q "mlx-audio==0.6.13" soundfile pythainlp scipy
echo "2/4 โหลดโมเดล (ครั้งแรกประมาณ 5 GB)"
"$V/bin/python" - <<'PY'
from huggingface_hub import snapshot_download
for r in ('mlx-community/VoxCPM2-8bit', 'mlx-community/whisper-large-v3-turbo-asr-fp16'): print('  ', r); snapshot_download(r)
PY
echo "3/4 ทดสอบ: ออกแบบเสียงผู้บรรยายและอ่าน 5 ประโยค"
"$V/bin/python" - <<'PY'
import json
L = json.load(open('lines.json')); json.dump({'name': 'voxtest', 'voice': 'my_voice' if __import__('os').path.exists('voices/my_voice.wav') else 'male', 'lines': L, 'captions': [[l] for l in L]}, open('jobs/voxtest.json', 'w'), ensure_ascii=False)
PY
"$V/bin/python" worker.py; tail -1 logs/voxtest.log | grep -q ^DONE || { echo "ทดสอบไม่ผ่าน ส่งข้อความด้านบนให้ Claude"; exit 1; }
echo "4/4 ตั้งให้รับงานอัตโนมัติ"
mkdir -p "$(dirname "$A")"; cat > "$A" <<X
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>Label</key><string>local.voxcpm2-tts</string><key>ProgramArguments</key><array><string>/bin/bash</string><string>$H/run_jobs.sh</string></array>
<key>WatchPaths</key><array><string>$H/jobs</string></array><key>StartInterval</key><integer>60</integer></dict></plist>
X
launchctl bootout "gui/$(id -u)/local.voxcpm2-tts" 2>/dev/null || true; launchctl bootstrap "gui/$(id -u)" "$A"
date > logs/installed.txt; echo; echo "เสร็จแล้ว  กลับไปบอก Claude ว่า ติดตั้งเสร็จแล้ว"; open voices; open "$H/../voxtest-voice/audio"
