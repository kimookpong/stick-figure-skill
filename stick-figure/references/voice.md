# Thai voice: setup and repairs

**VoxCPM2 kit**, `~/Claude/voxcpm2-tts/` on the user's computer. Mac (this skill's `mac/`): `install.sh`, `worker.py`, `run_jobs.sh`, `uninstall.sh`. Windows (`windows/*` plus `mac/worker.py` and `mac/lines.json`): `install.ps1`, `kit.py`, `worker.py`, `uninstall.ps1`. Both: `jobs/`, `finished/`, `logs/`, `voices/`. On the Mac a launchd item (`local.voxcpm2-tts`) wakes the worker when a job lands; on Windows a Task Scheduler task (`voxcpm2-tts`) looks every minute. Nothing stays in memory between jobs. The models need the computer's GPU, so device_bash (a small Linux box) can hand in jobs but can't run them.

| What you see | What to do |
|---|---|
| `logs/installed.txt` missing | The user runs `bash ~/Claude/voxcpm2-tts/install.sh` in Terminal once. Ask for it, and use Wayu for this reel if they can't now |
| kit folder missing | Zip this skill's `mac/` folder as `voxcpm2-tts/`, SendUserFile, `device_commit_files` into `~/Claude/`, unzip with device_bash, then as above |
| no log 3 minutes after the job was moved | Mac asleep, or the launchd item is off: the user runs `bash ~/Claude/voxcpm2-tts/run_jobs.sh` in Terminal and sends any error from `logs/worker.txt` |
| `FAILED ...` | Read the lines above it. Bad captions: fix and send again. Memory: ask the user to close heavy apps |
| `ENDING MAY SOUND CUT`, or `check.sh` says sentences stop before they fade out | Old worker on the Mac (compare `md5sum` with this skill's `mac/worker.py`), or an unlucky take: send the job again under a new name |
| many lines under 85% match | Wrong voice file or a broken take: send the job again under a new name |

**Windows differs only here.** Needs an NVIDIA RTX card (20 series or newer) with 8 GB of video memory, better 12, plus 16 GB of memory, 20 GB of disk and Python 3.10 to 3.12; `logs/pc.txt` holds what the installer found. No such card: Wayu, or `install.ps1 -Cpu`, which takes 1 to 2 minutes a sentence and take.

| What you see on Windows | What to do |
|---|---|
| `logs/installed.txt` missing | The user runs `powershell -ExecutionPolicy Bypass -File "$HOME\Claude\voxcpm2-tts\install.ps1"` in PowerShell once |
| kit folder missing | Put `windows/*`, `mac/worker.py` and `mac/lines.json` together into `~/Claude/voxcpm2-tts/` with `device_commit_files`, then as above |
| no log 3 minutes after the job was moved | PC asleep or the user signed out, or the task is off: they check `voxcpm2-tts` in Task Scheduler and send any error from `logs/worker.txt` |
| `CUDA out of memory` | Close games, browsers and video editors, then send the job again |

**Judge a recording** without making one: job `{"name": "x", "listen": [["folder/file.wav", "what it should say"], ...]}`, paths from `~/Claude`. On the same 11 sentences Wayu scored 91% and VoxCPM2 94%; everyday Thai scores 98 to 100%, loanwords and foreign names about 88%, so prefer Thai words where the script has a choice.

**Sentence endings.** Left alone, VoxCPM2 drops from a ringing last syllable to dead silence the moment its text ends, and it sounds as if the speaker was cut off. So the worker speaks each sentence with three throwaway words after it, cuts in the pause between, and keeps up to a quarter second of that real pause. Don't trim, gate or splice `vo.wav` afterwards. To compare other throwaway words: job `{"name": "x", "probe": ["\nต่อไปนะครับ", ...], "lines": [...]}`, which saves the cut (`p*.wav`) and the uncut (`raw*.wav`) takes.

**Voices.** The installer invents three men and keeps the clearest as `voices/male.wav`; `male_1.wav` to `male_3.wav` stay to choose from. To switch: `cp voices/male_2.wav voices/male.wav`. `female` is made the first time it is asked for. The user's own voice: a clean 5 to 15 s recording saved as `voices/my_voice.wav`, then `"voice": "my_voice"`.

**Fallback: Wayu**, an 82M model that runs inside device_bash. Weaker on names and loanwords; weights CC-BY-NC-4.0, **non-commercial only: say so in the hand-over**.
```bash
mkdir -p /tmp/wh && HOME=/tmp/wh TMPDIR=/tmp WAYU_VENV=/tmp/wh/venv timeout 44 bash $HOME/mnt/Claude/wayu-tts/setup.sh 2>&1 | tail -2     # run again if cut off
D=$HOME/mnt/Claude/<name>-voice; mkdir -p $D && cd $D     # write script.json and captions_th.json here with heredocs, then:
setsid nohup env HOME=/tmp/wh TMPDIR=/tmp /tmp/wh/venv/bin/python $HOME/mnt/Claude/wayu-tts/voice_th.py m_young_clear 40 > /tmp/wh/<name>.log 2>&1 < /dev/null &
for i in $(seq 40); do sleep 1; grep -qE "DONE|Error|does not" /tmp/wh/<name>.log && break; done; tail -4 /tmp/wh/<name>.log
```
It fits the length by itself, so skip `fit_voice.py`. Male `m_young_clear m_mid_warm m_teen_bright m_elderly_deep`, female `f_young_clear f_young_warm f_young_bright f_mid_clear f_elderly_soft`. If `voice_th.py` is missing from the kit, send `scripts/voice_th.py` there the same way. Nothing can be deleted in `~/Claude`: a new take gets a new folder.
