# stick-figure skill

สกิลสำหรับ Claude ที่ทำคลิปอธิบายเรื่องต่างๆ แบบการ์ตูนหัวกลมสีขาว แนวตั้ง 9:16 ยาว 36 ถึง 45 วินาที จากคำถามหรือหัวข้อเดียว ได้ไฟล์ mp4 ภาพปก และแคปชั่นสำหรับ TikTok, Reels และ YouTube Shorts

**ดูช่องที่ใช้สกิลนี้ทำคลิป: [@stickyman_th บน TikTok](https://www.tiktok.com/@stickyman_th)**

![ภาพปก 5 คลิปที่ทำด้วยสกิลนี้](docs/img/covers.jpg)

- ภาพทุกเฟรมวาดด้วยโค้ดภายใน Claude ไม่ใช้ AI สร้างภาพ ไม่ใช้รูปสต็อก
- ใช้ได้ทั้ง Windows, macOS และ Linux
- เสียงพากย์ไทยสร้างบนเครื่องของคุณเอง (Mac ชิป M หรือ Windows ที่มีการ์ดจอ NVIDIA) ด้วย VoxCPM2 แล้วใช้ Whisper ฟังตรวจทุกประโยค
- ซับไตเติลเน้นทีละคำตามเสียง พร้อมดนตรีและเสียงประกอบ
- มีตัวตรวจอัตโนมัติ: ข้อความล้นจอ ตัวหนังสือทับกัน หน้าโดนบัง และท้ายประโยคที่ฟังเหมือนโดนตัด

## เริ่มเร็ว

1. เช็ก[สเปกเครื่อง](docs/install.md#สเปกเครื่อง)
2. ติดตั้งสกิลและเสียงไทยครั้งเดียว: [Mac และ Linux](docs/install.md) หรือ [Windows](docs/install-windows.md)
3. พิมพ์ใน Claude: `/stick-figure ทำไมหาวแล้วติดกัน`

## ตัวอย่างการใช้แบบง่าย

ตัวอย่างนี้มาจากการทำคลิปจริง

**1. พิมพ์หัวข้อที่อยากเล่า**

```
/stick-figure ทำคลิปเกี่ยวกับ Rhetorical Triangle
```

**2. ตอบ 3 คำถาม**

| Claude ถาม | คำตอบในตัวอย่าง |
|---|---|
| ซับไตเติลภาษาอะไร | ไทยอย่างเดียว |
| เสียงพากย์แบบไหน | ไทย (VoxCPM2) |
| ผู้บรรยายเป็นใคร | ผู้ชาย |

**3. อ่านบทที่ Claude ส่งมา** ไม่ต้องกดอนุมัติ ถ้าอยากแก้ก็พิมพ์บอกได้เลย

> ทำไมบางคนพูดนิดเดียว เราก็ยอมทำตามเลย?  
> หลายคนคิดว่าเป็นพรสวรรค์ แต่จริงๆ แล้ว มันมีสูตร  
> อริสโตเติลสอนไว้ เมื่อ 2,000 กว่าปีก่อน ว่าการโน้มน้าวใจ มีสามทาง ...  

**4. รับงาน** ได้คลิป mp4 ภาพปก แคปชั่นสำหรับ TikTok, Reels และ YouTube พร้อมแหล่งอ้างอิง

![ทุกช็อตในคลิป Rhetorical Triangle](examples/ethos/sheet.jpg)

**5. อยากแก้ก็สั่งเป็นคำพูด** เช่น "ช็อตที่ 4 เปลี่ยนเป็นตลาดกลางคืน" หรือ "เปลี่ยนดนตรีเป็นแนวลึกลับ"

### หัวข้อที่ลองได้

```
/stick-figure ทำไมฝนตกแล้วมีกลิ่นดิน
/stick-figure ทำไมเราเรียกคนแปลกหน้าว่าลุงป้า
/stick-figure ทำไมปีใหม่ต้องนับถอยหลัง
```

วิธีทำเองทีละขั้นโดยไม่ผ่าน Claude อยู่ใน [docs/usage.md](docs/usage.md)

ใช้สกิลนี้ทำคลิปแล้ว แวะมาดูตัวอย่างอื่นหรือทักทายกันได้ที่ [@stickyman_th](https://www.tiktok.com/@stickyman_th)

## ใน repo นี้มีอะไร

| ที่ | คืออะไร |
|---|---|
| [`stick-figure/`](stick-figure) | ตัวสกิลทั้งชุด โฟลเดอร์นี้คือสิ่งที่ต้องติดตั้ง |
| [`stick-figure/SKILL.md`](stick-figure/SKILL.md) | ขั้นตอนที่ Claude ทำตาม ตั้งแต่ถาม ค้นข้อมูล เขียนบท จนส่งงาน |
| [`stick-figure/references/`](stick-figure/references) | คำสั่งวาดทั้งหมด (`api.md`) ภาพรวมชุด ท่าทาง ฉาก ของประกอบ และคู่มือเสียง |
| [`stick-figure/template/`](stick-figure/template) | ตัววาดภาพ ฟอนต์ แผนที่ และโครงคลิปเปล่า |
| [`stick-figure/scripts/`](stick-figure/scripts) | เครื่องมือตรวจ เรนเดอร์ และผสมเสียง |
| [`stick-figure/mac/`](stick-figure/mac) | ตัวสร้างเสียง VoxCPM2 และตัวติดตั้งบน Mac |
| [`stick-figure/windows/`](stick-figure/windows) | ตัวติดตั้งและตัวรับงานเสียงบน Windows |
| [`examples/ethos/`](examples/ethos) | ไฟล์ต้นฉบับของคลิป Rhetorical Triangle |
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
