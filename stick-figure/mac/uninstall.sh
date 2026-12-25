#!/bin/bash
launchctl bootout "gui/$(id -u)/local.voxcpm2-tts" 2>/dev/null; rm -f "$HOME/Library/LaunchAgents/local.voxcpm2-tts.plist"; rm -rf "$HOME/.voxcpm2-tts"; rm -rf "$HOME"/.cache/huggingface/hub/models--mlx-community--VoxCPM2-8bit "$HOME"/.cache/huggingface/hub/models--mlx-community--whisper-large-v3-turbo-asr-fp16
echo "ลบแล้ว (ไฟล์ใน ~/Claude/voxcpm2-tts ยังอยู่ ลบเองได้)"
