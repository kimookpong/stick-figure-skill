# การใช้งาน

## สั่งผ่าน Claude

```
/stick-figure ทำไมฝนตกแล้วมีกลิ่นดิน
```

Claude จะถาม 3 ข้อทุกครั้ง: ภาษาซับไตเติล เสียงพากย์ และผู้บรรยายชายหรือหญิง จากนั้นทำเองจนจบ:

1. ค้นข้อมูลและเก็บแหล่งอ้างอิง ถ้าความเชื่อตั้งต้นผิด จะทำเป็นคลิปจับผิดแทน
2. เขียนบท 10 ถึง 11 ประโยค ส่งให้ดูแล้วทำต่อ แก้บทได้ระหว่างนั้น
3. ส่งบทไปทำเสียงบนเครื่องของคุณ พร้อมวาดภาพไปด้วย
4. ตรวจภาพและเสียง แล้วเรนเดอร์
5. ส่ง mp4 ภาพปก แคปชั่น 3 แพลตฟอร์ม และแหล่งอ้างอิง

### ตัวอย่างคำสั่งแก้

- "ช็อตที่ 4 เปลี่ยนเป็นตลาดกลางคืน"
- "ประโยคที่ 6 เปลี่ยนเป็น ..." (ต้องทำเสียงใหม่)
- "ใช้ดนตรีลึกลับ" เลือกได้: `playful` `curious` `calm` `upbeat` `mystery` `festive` `none`
- "ใช้เสียง my_voice"

แก้เฉพาะภาพจะเรนเดอร์ใหม่แค่ช็อตที่เปลี่ยน

### ก่อนโพสต์

เสียงเป็นเสียงสังเคราะห์ ให้เปิดป้าย AI บน TikTok, Instagram และ Facebook ส่วน YouTube ตอบ "ใช่" ที่คำถามเรื่อง AI

## ทำเองทีละขั้น

บน Windows รันใน Git Bash และใช้ `python` แทน `python3`

```bash
S=~/.claude/skills/stick-figure/scripts
bash $S/setup.sh                    # ครั้งแรกครั้งเดียว
bash $S/new_reel.sh rain            # สร้าง ~/reels/rain
bash $S/check.sh ~/reels/rain       # ตรวจและทำ sheet.jpg ใช้ได้ก่อนมีเสียง
bash $S/build.sh ~/reels/rain       # ได้ rain.mp4 และ cover.jpg ต้องมีเสียงแล้ว
```

ในหนึ่งคลิปแก้แค่ไฟล์เหล่านี้:

| ไฟล์ | เนื้อหา |
|---|---|
| `script.json` | รายการประโยค |
| `captions_th.json` | แต่ละประโยคตัดเป็นวลี 2 ถึง 4 ท่อน ต่อกันแล้วต้องตรงกับประโยคเดิมทุกตัวอักษร |
| `reel.json` | ชื่อเรื่อง ดนตรี สีคำที่กำลังพูด ภาพปก และคำที่ให้แสดงเป็นตัวเลข |
| `web/shots.js` | ภาพแต่ละช็อต |
| `audio/vo.wav`, `audio/timing.json` | เสียงและเวลาของแต่ละคำ |

### ช็อตแบบสั้นที่สุด

```js
SHOTS.push({ start: B(0), end: B(1), tr: 'wipe', draw(ctx, lt, t) {
  scene(ctx, t, lt, 'market');
  title(ctx, 'ทำไม?', 540, 420, 170, ap(t, LS(0) + .1));
  actor(ctx, t, { x: 350, s: 480, as: 'teen', mood: t > PH(0, 1) ? 'wow' : 'think', pose: 'think' });
} });
```

`LS(i)` คือเวลาเริ่มประโยค, `PH(i, k)` คือเวลาเริ่มวลี, `WD(i, 'คำ')` คือเวลาที่พูดคำนั้น คำสั่งทั้งหมดอยู่ใน [api.md](../stick-figure/references/api.md)

### ส่งงานเสียงเอง

```bash
V=~/Claude/voxcpm2-tts
cat > $V/finished/rain.tmp <<'JOB'
{"name": "rain", "voice": "male", "lines": ["ประโยคแรก วลีสอง"], "captions": [["ประโยคแรก ", "วลีสอง"]]}
JOB
mv $V/finished/rain.tmp $V/jobs/rain.json      # ย้ายทีเดียว กันระบบอ่านไฟล์ที่ยังเขียนไม่จบ
tail -f $V/logs/rain.log                       # รอจนขึ้น DONE
```

ผลอยู่ที่ `~/Claude/rain-voice/audio/` คัดลอก `vo.wav` กับ `timing.json` ไปที่ `audio/` ของคลิป แล้วรัน
```bash
python3 $S/fit_voice.py ~/reels/rain           # ปรับความเร็วให้ยาว 36 ถึง 45 วินาที
```

ใน log ให้ดู `match` (Whisper ฟังได้ตรงบทกี่เปอร์เซ็นต์) และ `heard:` (ส่วนที่ฟังได้ไม่ตรง) ชื่อเฉพาะที่ไม่ตรงมักเป็น Whisper ฟังผิดเอง แต่คำธรรมดาที่เพี้ยนควรแก้ตัวสะกดแล้วทำใหม่

## ลองจากตัวอย่าง

```bash
bash $S/new_reel.sh ethos-demo
E=stick-figure-skill/examples/ethos; D=~/reels/ethos-demo
cp $E/script.json $E/captions_th.json $E/reel.json $D/
cp $E/shots.js $D/web/shots.js
mkdir -p $D/audio && cp $E/timing.json $D/audio/
bash $S/check.sh $D                            # เปิด sheet.jpg ดูภาพทุกช็อต
```

ไฟล์เสียงไม่ได้รวมไว้ ถ้าจะเรนเดอร์เป็น mp4 ให้ทำเสียงจาก `script.json` ก่อน
