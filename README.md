# stick-figure skill

สกิลสำหรับ Claude ที่ทำคลิปอธิบายเรื่องต่างๆ แบบการ์ตูนหัวกลมสีขาว แนวตั้ง 9:16 ยาว 36 ถึง 45 วินาที จากคำถามหรือหัวข้อเดียว ได้ไฟล์ mp4 ภาพปก และแคปชั่นสำหรับ TikTok, Reels และ YouTube Shorts

![ตัวอย่าง: คลิป Rhetorical Triangle](examples/ethos/sheet.jpg)

- ภาพทุกเฟรมวาดด้วยโค้ดภายใน Claude ไม่ใช้ AI สร้างภาพ ไม่ใช้รูปสต็อก
- เสียงพากย์ไทยสร้างบน Mac ของคุณเองด้วย VoxCPM2 แล้วใช้ Whisper ฟังตรวจทุกประโยค
- ซับไตเติลเน้นทีละคำตามเสียง พร้อมดนตรีและเสียงประกอบ
- มีตัวตรวจอัตโนมัติ: ข้อความล้นจอ ตัวหนังสือทับกัน หน้าโดนบัง และท้ายประโยคที่ฟังเหมือนโดนตัด

## เริ่มเร็ว

1. ติดตั้งสกิล ตาม [docs/install.md](docs/install.md)
2. ติดตั้งเสียงไทยบน Mac (Apple Silicon) ครั้งเดียว
3. พิมพ์ใน Claude: `/stick-figure ทำไมหาวแล้วติดกัน`

วิธีสั่งงาน แก้คลิป และทำเองทีละขั้น อยู่ใน [docs/usage.md](docs/usage.md)

## ใน repo นี้มีอะไร

| ที่ | คืออะไร |
|---|---|
| [`stick-figure/`](stick-figure) | ตัวสกิลทั้งชุด โฟลเดอร์นี้คือสิ่งที่ต้องติดตั้ง |
| [`stick-figure/SKILL.md`](stick-figure/SKILL.md) | ขั้นตอนที่ Claude ทำตาม ตั้งแต่ถาม ค้นข้อมูล เขียนบท จนส่งงาน |
| [`stick-figure/references/`](stick-figure/references) | คำสั่งวาดทั้งหมด (`api.md`) ภาพรวมชุด ท่าทาง ฉาก ของประกอบ และคู่มือเสียง |
| [`stick-figure/template/`](stick-figure/template) | ตัววาดภาพ ฟอนต์ แผนที่ และโครงคลิปเปล่า |
| [`stick-figure/scripts/`](stick-figure/scripts) | เครื่องมือตรวจ เรนเดอร์ และผสมเสียง |
| [`stick-figure/mac/`](stick-figure/mac) | ตัวสร้างเสียง VoxCPM2 สำหรับ Mac |
| [`examples/ethos/`](examples/ethos) | ไฟล์ต้นฉบับของคลิปตัวอย่างข้างบน |
| [`extras/wayu-tts/`](extras/wayu-tts) | เสียงสำรอง Wayu (ห้ามใช้เชิงพาณิชย์) |
| [`docs/how-it-works.md`](docs/how-it-works.md) | ระบบทำงานอย่างไร และจะต่อเติมตรงไหน |
| [`docs/lessons.md`](docs/lessons.md) | สิ่งที่เรียนรู้ระหว่างพัฒนา และเหตุผลของกฎแต่ละข้อ |

## สัญญาอนุญาต

งานใน repo นี้ใช้ [MIT](LICENSE) นำไปใช้ ดัดแปลง และใช้เชิงพาณิชย์ได้ โดยคงข้อความลิขสิทธิ์ไว้ ยกเว้นส่วนประกอบของผู้อื่นด้านล่าง ซึ่งใช้สัญญาอนุญาตของตัวเอง

| ส่วน | สัญญาอนุญาต |
|---|---|
| ตัววาดภาพ ต่อยอดจาก [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) | MIT ([ข้อความเต็ม](stick-figure/LICENSE-engine-MIT.txt)) |
| ฟอนต์ Kanit และ Poppins | SIL Open Font License ([Kanit](stick-figure/template/web/fonts/OFL-kanit.txt), [Poppins](stick-figure/template/web/fonts/OFL-poppins.txt)) |
| แผนที่ Natural Earth | สาธารณสมบัติ |
| เสียง VoxCPM2 (โหลดแยกตอนติดตั้ง) | Apache-2.0 ใช้เชิงพาณิชย์ได้ |
| เสียงสำรอง Wayu (ไม่ได้รวมโมเดลไว้) | CC-BY-NC-4.0 **ห้ามใช้เชิงพาณิชย์** |
