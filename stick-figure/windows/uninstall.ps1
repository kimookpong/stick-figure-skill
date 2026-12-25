# ถอนชุดเสียง VoxCPM2 ออกจาก Windows
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Unregister-ScheduledTask -TaskName 'voxcpm2-tts' -Confirm:$false -ErrorAction SilentlyContinue
$hub = if ($env:HF_HOME) { Join-Path $env:HF_HOME 'hub' } else { Join-Path $env:USERPROFILE '.cache\huggingface\hub' }
foreach ($p in (Join-Path $env:USERPROFILE '.voxcpm2-tts'), (Join-Path $hub 'models--openbmb--VoxCPM2'), (Join-Path $env:USERPROFILE '.cache\whisper\large-v3-turbo.pt')) { if (Test-Path $p) { Remove-Item -Recurse -Force $p } }
Write-Host "ลบแล้ว (ไฟล์ใน $PSScriptRoot ยังอยู่ ลบเองได้)"
