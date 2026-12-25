# การติดตั้ง

มีสองส่วน: **ตัวสกิล** (จำเป็น) และ **เสียงไทย VoxCPM2** ที่รันบนเครื่องของคุณ (จำเป็นถ้าจะใช้เสียงพากย์ไทย)

**ใช้ Windows ให้ไปที่ [install-windows.md](install-windows.md)** หน้านี้เป็นคำสั่งของ macOS และ Linux

## สเปกเครื่อง

### ตัวสกิล (วาดภาพและเรนเดอร์)

| ใช้ผ่าน | ต้องมี |
|---|---|
| แอป Claude | เครื่องอะไรก็ได้ที่เปิดแอปได้ เพราะเรนเดอร์บนคลาวด์ |
| Claude Code | Windows 10/11, macOS หรือ Linux, ซีพียู 4 คอร์, แรม 8 GB, ที่ว่าง 2 GB, Node.js, Python 3.9 ขึ้นไป, ffmpeg และ Chrome ไม่ต้องมีการ์ดจอแยก |

คลิป 45 วินาทีเรนเดอร์เสร็จใน 91 ถึง 100 วินาทีบนเครื่องทดสอบ 3 ถึง 4 คอร์ ทั้ง Windows, macOS และ Linux

### เสียงไทย VoxCPM2

| | Mac | Windows |
|---|---|---|
| ระบบ | macOS บนชิป Apple Silicon (M1 ขึ้นไป) | Windows 10/11 แบบ 64 บิต |
| การ์ดจอ | ใช้ของในชิป | NVIDIA RTX 20 ขึ้นไป |
| แรมการ์ดจอ ขั้นต่ำ | ใช้ร่วมกับแรมเครื่อง | 8 GB |
| แรมการ์ดจอ แนะนำ | ใช้ร่วมกับแรมเครื่อง | 12 GB ขึ้นไป |
| แรมเครื่อง | 16 GB ขึ้นไป | 16 GB ขึ้นไป |
| ที่ว่าง | 10 GB | 20 GB |
| Python | 3.11 ขึ้นไป | 3.10 ถึง 3.12 |
| ใช้ไม่ได้ | Mac ชิป Intel | การ์ดจอ AMD, Intel และ GTX 10 ลงไป |

- **ทำไม 12 GB:** VoxCPM2 ใช้แรมการ์ดจอราว 8 GB ตามเอกสารของผู้พัฒนา ถ้าการ์ดมีมากกว่า 11 GB ตัวตรวจเสียง Whisper จะใช้การ์ดจอด้วย ถ้าน้อยกว่านั้น Whisper จะไปใช้ซีพียู ซึ่งช้ากว่า
- **ที่วัดจริงบน Mac:** M4 Pro ใช้หน่วยความจำสูงสุด 8.1 GB และทำเสียงคลิป 40 วินาทีเสร็จในราว 2 นาที
- **เครื่องไม่ถึงสเปก:** ใช้[เสียงสำรอง Wayu](../extras/wayu-tts) (ห้ามใช้เชิงพาณิชย์) เสียงอังกฤษ Kokoro หรืออัดเสียงเอง

## 1. ตัวสกิล

### แบบ ก. แอป Claude (เว็บหรือเดสก์ท็อป)

ต้องเปิด code execution ในบัญชีก่อน ดู[คู่มือของ Anthropic](https://support.claude.com/en/articles/12512180-use-skills-in-claude)

1. ทำไฟล์ ZIP จากโฟลเดอร์ `stick-figure`
   ```bash
   git clone https://github.com/kimookpong/stick-figure-skill
   cd stick-figure-skill
   zip -r stick-figure.zip stick-figure -x '*.DS_Store'
   ```
2. เปิด [claude.ai/plugins](https://claude.ai/plugins) กด **Add** แล้วเลือก **Upload plugin** ช่องนี้รับ ZIP ของสกิลด้วย ถ้าบัญชียังเห็นเมนู **Customize** ให้ไปที่ Customize > Skills > + > Create skill > Upload a skill
3. เลือกไฟล์ `stick-figure.zip` และเปิดใช้งาน

> อย่าใช้ปุ่ม **Code > Download ZIP** ของ GitHub อัปโหลดตรงๆ เพราะข้างในเป็นทั้ง repo ไม่ใช่โฟลเดอร์สกิล ต้องแตกไฟล์แล้วบีบเฉพาะโฟลเดอร์ `stick-figure` ใหม่

ให้ Claude ส่งงานเสียงไปที่ Mac ได้ ต้องเปิดแชตในแอป Claude บนเครื่อง Mac นั้น แล้วเชื่อมโฟลเดอร์ `~/Claude` ผ่านปุ่ม **+ > Add folder**

### แบบ ข. Claude Code

```bash
git clone https://github.com/kimookpong/stick-figure-skill
mkdir -p ~/.claude/skills
cp -r stick-figure-skill/stick-figure ~/.claude/skills/
```

ถ้าต้องการใช้เฉพาะโปรเจกต์เดียว ให้วางที่ `.claude/skills/stick-figure` ในโปรเจกต์นั้นแทน ([เอกสาร](https://code.claude.com/docs/en/skills))

เครื่องที่รันต้องมี:

| โปรแกรม | ใช้ทำอะไร | macOS (Homebrew) |
|---|---|---|
| Node.js | สั่ง Chrome วาดภาพ | `brew install node` |
| Google Chrome | วาดเฟรม | ถ้าไม่มี สคริปต์จะลองโหลด Chromium ให้ |
| ffmpeg | รวมภาพกับเสียง | `brew install ffmpeg` |
| Python 3 | ผสมเสียงและจับเวลา | `brew install python@3.12` |

จากนั้นรันครั้งเดียว ถ้าขึ้น `ready` แปลว่าพร้อม
```bash
bash ~/.claude/skills/stick-figure/scripts/setup.sh
```

> SKILL.md เขียนพาธของ Mac เป็น `$HOME/mnt/Claude` เพราะใช้งานผ่านแอป Claude ถ้ารัน Claude Code บน Mac โดยตรง ให้บอก Claude ว่า "ใช้ `~/Claude` แทน `$HOME/mnt/Claude`" 

## 2. เสียงไทยบน Mac (VoxCPM2)

**สกิลติดตั้งเสียงให้เองไหม?** มีตัวติดตั้งมาให้ครบ แต่คุณต้องรัน `install.sh` ใน Terminal เองหนึ่งครั้ง เพราะ Claude สั่งงานบน Mac ผ่านระบบ Linux จำลองที่ติดตั้งโปรแกรมฝั่ง macOS ไม่ได้ ถ้าเชื่อมโฟลเดอร์ `~/Claude` กับแอปไว้แล้ว Claude จะวางไฟล์ให้ เหลือแค่รันบรรทัดสุดท้ายข้างล่าง ตัวโมเดลไม่ได้อยู่ใน repo จะโหลดตอนติดตั้ง

ดูสเปกที่ต้องมีใน[ตารางข้างบน](#เสียงไทย-voxcpm2) ส่วน Windows ใช้ตัวติดตั้งคนละตัว ดู [install-windows.md](install-windows.md#2-เสียงไทย-voxcpm2)

```bash
mkdir -p ~/Claude/voxcpm2-tts
cp stick-figure-skill/stick-figure/mac/* ~/Claude/voxcpm2-tts/
bash ~/Claude/voxcpm2-tts/install.sh
```

ตัวติดตั้งจะทำ 4 อย่าง:
1. สร้างเครื่องมือ Python ใน `~/.voxcpm2-tts`
2. โหลดโมเดล VoxCPM2 และ Whisper
3. ออกแบบเสียงผู้บรรยายชายขึ้นมาใหม่ แล้วอ่านทดสอบ 5 ประโยค
4. ตั้งให้รับงานอัตโนมัติเมื่อมีไฟล์ลงโฟลเดอร์ `jobs/` ไม่กินแรมตอนไม่มีงาน

ติดตั้งสำเร็จเมื่อมีไฟล์ `~/Claude/voxcpm2-tts/logs/installed.txt`

**เลือกเสียง:** มีเสียงชายให้เลือก 3 แบบใน `voices/` เช่น `cp voices/male_2.wav voices/male.wav`
**ใช้เสียงตัวเอง:** อัดเสียงชัดๆ 5 ถึง 15 วินาที บันทึกเป็น `voices/my_voice.wav` แล้วบอก Claude ว่าใช้เสียง `my_voice` ใช้ได้เฉพาะเสียงของคนที่ยินยอม

## อัปเดต

```bash
cd stick-figure-skill && git pull
```
แล้วติดตั้งโฟลเดอร์ `stick-figure` ซ้ำตามวิธีเดิม ถ้า `mac/worker.py` เปลี่ยน ให้คัดลอกไปทับที่ `~/Claude/voxcpm2-tts/worker.py` ด้วย ไม่ต้องติดตั้งใหม่

## ถอนการติดตั้ง

```bash
bash ~/Claude/voxcpm2-tts/uninstall.sh    # ลบโมเดล เครื่องมือ และตัวรับงานอัตโนมัติ
rm -rf ~/.claude/skills/stick-figure      # เฉพาะ Claude Code
```

## แก้ปัญหา

| อาการ | วิธีแก้ |
|---|---|
| `ต้องรันใน Terminal ของ Mac (Apple Silicon)` | `install.sh` ใช้ได้เฉพาะ Mac ชิป M บน Windows ใช้ [`install.ps1`](install-windows.md) เครื่องอื่นใช้[เสียงสำรอง](../extras/wayu-tts)หรือเสียงอังกฤษแทน |
| `No Chrome found` | ติดตั้ง Chrome หรือกำหนด `CHROME=/path/to/chrome` |
| `ffmpeg is missing` | ติดตั้ง ffmpeg |
| ส่งงานเสียงแล้วเกิน 3 นาทียังไม่มี log | Mac หลับอยู่ หรือตัวรับงานปิด ให้รัน `bash ~/Claude/voxcpm2-tts/run_jobs.sh` |
| ท้ายประโยคเหมือนโดนตัด | อัปเดต `worker.py` บน Mac ให้ตรงกับใน repo แล้วสั่งทำเสียงใหม่ด้วยชื่องานใหม่ |

อาการอื่นๆ ของฝั่งเสียงอยู่ใน [voice.md](../stick-figure/references/voice.md)
