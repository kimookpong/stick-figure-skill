# ติดตั้งเสียงไทย VoxCPM2 บน Windows รันครั้งเดียวใน PowerShell:
#   powershell -ExecutionPolicy Bypass -File "$HOME\Claude\voxcpm2-tts\install.ps1"
# 1) เครื่องมือ Python ใน ~\.voxcpm2-tts  2) โมเดลราว 6 GB  3) ทดสอบอ่าน 5 ประโยค  4) งานใน Task Scheduler ที่รับงานเสียงอัตโนมัติ
# ไม่ต้องใช้สิทธิ์ผู้ดูแลระบบ   ถอนทั้งหมด: uninstall.ps1   ไม่มีการ์ดจอ NVIDIA: เติม -Cpu (ช้ามาก)
param([switch]$Cpu, [switch]$NoTask)
$ErrorActionPreference = 'Stop'
$H = $PSScriptRoot; $V = Join-Path $env:USERPROFILE '.voxcpm2-tts'; $PyExe = Join-Path $V 'Scripts\python.exe'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $env:PYTHONUTF8 = '1'; $env:HF_HUB_DISABLE_SYMLINKS_WARNING = '1'
function Stop-Here($m) { Write-Host $m -ForegroundColor Yellow; exit 1 }
function Run-Py { & $PyExe @args; if ($LASTEXITCODE -ne 0) { Stop-Here "หยุดที่: python $($args -join ' ')   ส่งข้อความด้านบนให้ Claude" } }
foreach ($f in 'worker.py', 'kit.py', 'lines.json') { if (-not (Test-Path (Join-Path $H $f))) { Stop-Here "ไม่พบ $f ใน $H  คัดลอกไฟล์ให้ครบตาม docs/install-windows.md" } }

# --- สเปกเครื่อง
$ram = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB); $gpu = $null; $vram = 0
if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
  $q = & nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits | Select-Object -First 1
  if ($LASTEXITCODE -eq 0 -and $q) { $p = "$q".Split(','); $gpu = $p[0].Trim(); $vram = [math]::Round([double]$p[1] / 1024, 1) }
}
$free = [math]::Round((Get-PSDrive ($env:USERPROFILE.Substring(0, 1))).Free / 1GB)
New-Item -ItemType Directory -Force (Join-Path $H 'logs') | Out-Null
$spec = "แรม $ram GB, การ์ดจอ $(if ($gpu) { "$gpu $vram GB" } else { 'ไม่พบ NVIDIA' }), ที่ว่าง $free GB"
Write-Host "เครื่องนี้: $spec"; [IO.File]::WriteAllText((Join-Path $H 'logs\pc.txt'), $spec)
if (-not $gpu -and -not $Cpu) { Stop-Here 'ไม่พบการ์ดจอ NVIDIA หรือยังไม่ได้ลงไดรเวอร์  ถ้าจะลองใช้ซีพียูแทน (ช้ามาก) ให้รันใหม่โดยเติม -Cpu' }
if ($gpu -and -not $Cpu -and $vram -lt 7.5) { Write-Host "การ์ดจอมี $vram GB น้อยกว่า 8 GB ที่โมเดลต้องใช้ อาจหน่วยความจำไม่พอ" -ForegroundColor Yellow }
if ($ram -lt 15) { Write-Host 'แรมน้อยกว่า 16 GB อาจช้าหรือหยุดกลางทาง ปิดแอปหนักๆ ก่อน' -ForegroundColor Yellow }
if ($free -lt 20 -and -not (Test-Path $PyExe)) { Write-Host "ที่ว่างเหลือ $free GB แนะนำ 20 GB ขึ้นไป" -ForegroundColor Yellow }

Write-Host '1/4 เครื่องมือ Python'
if (-not (Test-Path $PyExe)) {
  $made = $false
  foreach ($n in '3.11', '3.12', '3.10') {
    if (Get-Command py -ErrorAction SilentlyContinue) { $ErrorActionPreference = 'Continue'; & py "-$n" -c 'pass' 2>$null; $ok = $LASTEXITCODE -eq 0; $ErrorActionPreference = 'Stop'; if ($ok) { & py "-$n" -m venv $V; $made = $true; break } }
  }
  if (-not $made -and (Get-Command python -ErrorAction SilentlyContinue)) {
    $ErrorActionPreference = 'Continue'; & python -c 'import sys; sys.exit(not (3, 10) <= sys.version_info[:2] <= (3, 12))' 2>$null; $ok = $LASTEXITCODE -eq 0; $ErrorActionPreference = 'Stop'
    if ($ok) { & python -m venv $V; $made = $true }
  }
  if (-not $made) { Stop-Here 'ต้องมี Python 3.10 ถึง 3.12:  รัน  winget install Python.Python.3.11  ปิดแล้วเปิด PowerShell ใหม่ แล้วรันสคริปต์นี้อีกครั้ง' }
}
$idx = if ($Cpu) { 'https://download.pytorch.org/whl/cpu' } else { 'https://download.pytorch.org/whl/cu128' }
Run-Py -m pip install -q --upgrade pip
Run-Py -m pip install -q 'torch==2.8.0' 'torchaudio==2.8.0' --index-url $idx
Run-Py -m pip install -q 'voxcpm==2.0.3' 'openai-whisper==20250625' pythainlp scipy soundfile setuptools
if (-not $Cpu) { Run-Py -c "import torch, sys; ok = torch.cuda.is_available(); print('   GPU:', torch.cuda.get_device_name(0) if ok else 'PyTorch cannot use it: update the NVIDIA driver'); sys.exit(not ok)" }

Write-Host '2/4 โหลดโมเดล (ครั้งแรกราว 6 GB)'
Run-Py (Join-Path $H 'kit.py') download
Write-Host '3/4 ทดสอบ: ออกแบบเสียงผู้บรรยายและอ่าน 5 ประโยค'
Run-Py (Join-Path $H 'kit.py') test

if (-not $NoTask) {
  Write-Host '4/4 ตั้งให้รับงานอัตโนมัติ'
  $act = New-ScheduledTaskAction -Execute (Join-Path $V 'Scripts\pythonw.exe') -Argument "-X utf8 `"$(Join-Path $H 'kit.py')`"" -WorkingDirectory $H
  $trg = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 1)
  $set = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 6)
  Register-ScheduledTask -TaskName 'voxcpm2-tts' -Action $act -Trigger $trg -Settings $set -Force | Out-Null
}
[IO.File]::WriteAllText((Join-Path $H 'logs\installed.txt'), (Get-Date).ToString('s'))
Write-Host "`nเสร็จแล้ว  กลับไปบอก Claude ว่า ติดตั้งเสร็จแล้ว" -ForegroundColor Green
Write-Host "ฟังเสียงทดสอบได้ที่ $(Join-Path (Split-Path $H) 'voxtest-voice\audio\vo.wav')  และเสียงให้เลือกใน $(Join-Path $H 'voices')"
