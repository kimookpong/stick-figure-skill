# เสียงสำรอง: Wayu

ใช้เมื่อ VoxCPM2 ใช้ไม่ได้ รันบน CPU ได้ โมเดลขนาด 82M ออกเสียงชื่อและคำทับศัพท์อ่อนกว่า

**น้ำหนักโมเดลเป็น CC-BY-NC-4.0 ห้ามใช้เชิงพาณิชย์** และต้องให้เครดิต "Wayu-Paxa-TTS-Edge by Wayu Research" repo นี้จึงไม่ได้รวมโมเดลไว้

จัดโฟลเดอร์ `~/Claude/wayu-tts/` ให้มี:

| ไฟล์ | มาจาก |
|---|---|
| `setup.sh` | โฟลเดอร์นี้ |
| `model/` | Hugging Face `wayu-ai/wayu-paxa-tts-edge` รุ่น `8196688` และวาง `SHA256SUMS` จากโฟลเดอร์นี้ไว้ข้างใน |
| `wayu-tts-inference/` | GitHub `wayu-research/wayu-tts-inference` รุ่น `07ab898` (Apache-2.0) |
| `voice_th.py` | [`stick-figure/scripts/voice_th.py`](../../stick-figure/scripts/voice_th.py) |

คำสั่งรันและรายชื่อเสียงอยู่ในหัวข้อ Fallback ของ [voice.md](../../stick-figure/references/voice.md)
