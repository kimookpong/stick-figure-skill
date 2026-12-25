# การติดตั้ง

มีสองส่วน: **ตัวสกิล** (จำเป็น) และ **เสียงไทยบน Mac** (จำเป็นถ้าจะใช้เสียงพากย์ไทย VoxCPM2)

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

> SKILL.md เขียนพาธของ Mac เป็น `$HOME/mnt/Claude` เพราะใช้งานผ่านแอป Claude ถ้ารัน Claude Code บน Mac โดยตรง ให้บอก Claude ว่า "ใช้ `~/Claude` แทน `$HOME/mnt/Claude`" การวาดและเรนเดอร์ทดสอบแล้วบน Linux ส่วนการเรนเดอร์บน macOS ยังไม่ได้ทดสอบ

## 2. เสียงไทยบน Mac (VoxCPM2)

**สกิลติดตั้งเสียงให้เองไหม?** มีตัวติดตั้งมาให้ครบ แต่คุณต้องรัน `install.sh` ใน Terminal เองหนึ่งครั้ง เพราะ Claude สั่งงานบน Mac ผ่านระบบ Linux จำลองที่ติดตั้งโปรแกรมฝั่ง macOS ไม่ได้ ถ้าเชื่อมโฟลเดอร์ `~/Claude` กับแอปไว้แล้ว Claude จะวางไฟล์ให้ เหลือแค่รันบรรทัดสุดท้ายข้างล่าง ตัวโมเดลไม่ได้อยู่ใน repo จะโหลดตอนติดตั้ง

ต้องมี Mac ชิป Apple Silicon, Python 3.11 ขึ้นไป และที่ว่างราว 5 GB สำหรับโมเดล แนะนำแรม 16 GB ขึ้นไป (วัดได้สูงสุดราว 8 GB ตอนทำงาน บน M4 Pro)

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
| `ต้องรันใน Terminal ของ Mac (Apple Silicon)` | VoxCPM2 ชุดนี้ใช้ได้เฉพาะชิป M ใช้[เสียงสำรอง](../extras/wayu-tts)หรือเสียงอังกฤษแทน |
| `No Chrome found` | ติดตั้ง Chrome หรือกำหนด `CHROME=/path/to/chrome` |
| `ffmpeg is missing` | ติดตั้ง ffmpeg |
| ส่งงานเสียงแล้วเกิน 3 นาทียังไม่มี log | Mac หลับอยู่ หรือตัวรับงานปิด ให้รัน `bash ~/Claude/voxcpm2-tts/run_jobs.sh` |
| ท้ายประโยคเหมือนโดนตัด | อัปเดต `worker.py` บน Mac ให้ตรงกับใน repo แล้วสั่งทำเสียงใหม่ด้วยชื่องานใหม่ |

อาการอื่นๆ ของฝั่งเสียงอยู่ใน [voice.md](../stick-figure/references/voice.md)
