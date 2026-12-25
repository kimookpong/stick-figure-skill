# English voice, or two languages

**Two caption lines.** `reel.json`: `"captions": ["th", "en"]`, voice language first. Write `captions_en.json` with the same number of lines as the script; 2 or 3 phrases a line, in the voice's order. It is spread over each line by itself.

**English voice (Kokoro).** `reel.json`: `"voice_lang": "en"`, `"captions": ["en"]` or `["en", "th"]`. `captions_en.json` must join back to `script.json` with single spaces between phrases; split it into 1 to 3 word phrases.
```bash
git clone -q https://github.com/artemnovitckii/claude-animation-skills ~/claude-animation-skills && git -C ~/claude-animation-skills checkout -q 5dbea55
K=~/claude-animation-skills/kit; bash $K/setup.sh --voice      # about 1 GB, once
cd <reel>; T=~/claude-animation-skills/skills/stick-figure/engine/tools
$K/.venv/bin/python $T/tts_kokoro.py am_michael && cp audio/vo_kokoro.wav audio/vo.wav   # female: af_heart
$K/.venv/bin/python $T/align.py audio/vo.wav                    # writes audio/words_new.json
```
Male `am_michael` (default), `am_adam`, British `bm_george`. Female `af_heart` (default), `af_bella`, British `bf_emma`. The user's own recording works too: save it as `audio/vo.wav` and run `align.py`. The aligner only understands English. About 110 words is 40 s.

A Thai recording by the user: save it as `audio/vo.wav` and write `audio/timing.json` by hand from the pauses: `{"phrases": [[{"text", "s", "e", "w": [["word", start]]}]]}`.
