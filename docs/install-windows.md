# ติดตั้งบน Windows

ตรวจสเปกก่อนที่ [install.md](install.md#สเปกเครื่อง) สรุปสั้นๆ คือเสียงไทย VoxCPM2 ต้องมีการ์ดจอ NVIDIA RTX แรมการ์ดจอ 8 GB ขึ้นไป

## 1. ตัวสกิล

**ใช้แอป Claude** ทำตาม [install.md](install.md) แบบ ก. ได้เลย การวาดและเรนเดอร์ทำบนคลาวด์ของ Claude ไม่ต้องลงโปรแกรมเพิ่มในเครื่อง สร้างไฟล์ ZIP ใน PowerShell ด้วย:

```powershell
git clone https://github.com/kimookpong/stick-figure-skill
cd stick-figure-skill
tar -a -c -f stick-figure.zip stick-figure
```

**ใช้ Claude Code** ลงโปรแกรมที่ต้องใช้ แล้วปิดและเปิดหน้าต่างใหม่หนึ่งครั้ง:

```powershell
winget install Git.Git OpenJS.NodeJS.LTS Python.Python.3.11 Gyan.FFmpeg Google.Chrome
```

จากนั้นรันใน **Git Bash** ถ้าขึ้น `ready` แปลว่าพร้อม:

```bash
git clone https://github.com/kimookpong/stick-figure-skill
mkdir -p ~/.claude/skills && cp -r stick-figure-skill/stick-figure ~/.claude/skills/
bash ~/.claude/skills/stick-figure/scripts/setup.sh
```

สคริปต์ `.sh` ทั้งหมดของสกิลต้องรันใน Git Bash ไม่ใช่ PowerShell และให้ใช้ `python` แทน `python3` เมื่อทำตาม [usage.md](usage.md) เพราะ `python3` บน Windows มักเป็นทางลัดไป Microsoft Store

> SKILL.md เขียนพาธเป็น `$HOME/mnt/Claude` เพราะใช้งานผ่านแอป Claude ถ้ารัน Claude Code บน Windows โดยตรง ให้บอก Claude ว่า "ใช้ `~/Claude` แทน `$HOME/mnt/Claude`"

## 2. เสียงไทย (VoxCPM2)

ต้องมี Python 3.10 ถึง 3.12 (`winget install Python.Python.3.11`) และไดรเวอร์ NVIDIA รุ่นล่าสุด แล้วรันใน PowerShell ธรรมดา ไม่ต้องใช้สิทธิ์ผู้ดูแลระบบ:

```powershell
$K = "$HOME\Claude\voxcpm2-tts"
New-Item -ItemType Directory -Force $K
cd stick-figure-skill
Copy-Item stick-figure\windows\*, stick-figure\mac\worker.py, stick-figure\mac\lines.json $K
powershell -ExecutionPolicy Bypass -File "$K\install.ps1"
```

ตัวติดตั้งจะทำ 5 อย่าง:
1. ตรวจสเปกเครื่อง แล้วบันทึกไว้ที่ `logs\pc.txt`
2. สร้างเครื่องมือ Python ใน `%USERPROFILE%\.voxcpm2-tts`
3. โหลดโมเดล VoxCPM2 และ Whisper
4. ออกแบบเสียงผู้บรรยายชายขึ้นมาใหม่ แล้วอ่านทดสอบ 5 ประโยค
5. ตั้งงานชื่อ `voxcpm2-tts` ใน Task Scheduler ให้ดูโฟลเดอร์ `jobs\` ทุกนาที ไม่มีหน้าต่างเด้ง และไม่ใช้การ์ดจอตอนไม่มีงาน

ติดตั้งสำเร็จเมื่อมีไฟล์ `logs\installed.txt` จากนั้นใช้งานเหมือนบน Mac ทุกอย่าง ทั้งการเลือกเสียง การใช้เสียงตัวเอง และการส่งงานผ่าน `jobs\`

**ไม่มีการ์ดจอ NVIDIA:** เติม `-Cpu` ท้ายคำสั่งติดตั้งได้ แต่ช้ามาก ราว 1 ถึง 2 นาทีต่อประโยคต่อรอบบนซีพียู 4 คอร์ คลิปหนึ่งมี 11 ประโยคและอาจพูดซ้ำถึง 4 รอบ จึงเหมาะแค่ลองเสียง อีกทางคือ[เสียงสำรอง Wayu](../extras/wayu-tts) ซึ่งห้ามใช้เชิงพาณิชย์

## ทดสอบอะไรไปแล้วบ้าง

ทดสอบบน Windows จริงของ GitHub Actions: สร้างคลิปตัวอย่าง ติดตั้งเสียงแบบ `-Cpu` ให้พูดไทย รับงานผ่าน Task Scheduler และถอนการติดตั้ง ผ่านทุกขั้น ([ไฟล์ทดสอบ](../.github/workflows/test.yml)) เครื่องทดสอบไม่มีการ์ดจอ จึงยัง**ไม่ได้ทดสอบกับการ์ดจอ NVIDIA จริง** ถ้าเจอปัญหาแจ้งได้ที่ [Issues](https://github.com/kimookpong/stick-figure-skill/issues)

## ถอนการติดตั้ง

```powershell
powershell -ExecutionPolicy Bypass -File "$HOME\Claude\voxcpm2-tts\uninstall.ps1"
```

## แก้ปัญหา

| อาการ | วิธีแก้ |
|---|---|
| `ไม่พบการ์ดจอ NVIDIA` ทั้งที่มี | ลงไดรเวอร์จาก nvidia.com แล้วเปิด PowerShell ใหม่ คำสั่ง `nvidia-smi` ต้องใช้ได้ |
| `PyTorch cannot use it` | อัปเดตไดรเวอร์ NVIDIA หรือการ์ดเก่ากว่ารุ่น RTX 20 |
| `CUDA out of memory` | ปิดเกม เบราว์เซอร์ และโปรแกรมตัดต่อ การ์ด 8 GB พอดีกับโมเดลมาก |
| `ต้องมี Python 3.10 ถึง 3.12` | ลง Python 3.11 ตามคำสั่งข้างบน รุ่น 3.13 ขึ้นไปยังใช้ไม่ได้ |
| ส่งงานแล้วเกิน 3 นาทียังไม่มี log | เปิด Task Scheduler ดูงาน `voxcpm2-tts` ว่าเปิดอยู่ และดูข้อความใน `logs\worker.txt` |
| `$'\r': command not found` | ไฟล์ `.sh` โดนเปลี่ยนวิธีขึ้นบรรทัด ให้ clone repo ใหม่ อย่าเปิดแก้แล้วบันทึกด้วย Notepad |
