---
name: "stick-figure"
description: Makes a code-animated 9:16 stick-figure explainer reel (30 to 45 s) from a question or topic. Use when the user runs /stick-figure or asks for a stick-figure, stickman or cartoon "what if" explainer.
---
# /stick-figure

A bright cartoon explainer: people with a round white stick-figure head and a properly dressed, jointed body, in detailed places with depth, word-lit captions, music and sounds, all drawn in code and timed to the voice. This folder is complete: engine, props, maps and fonts are in `template/`, tools in `scripts/`. Don't clone anything or write your own helpers for what is here.

Every picture is drawn in code, here, by Claude. No AI image generator, no stock or web picture, no outside art service, and none of them suggested, even for a cover or a background.

## The loop
```bash
S=<this skill's folder>/scripts
bash $S/setup.sh                 # once per workspace, seconds
bash $S/new_reel.sh <name>       # makes ~/reels/<name>
bash $S/check.sh ~/reels/<name>  # layout rules + sheet.jpg, 5 s, works before the voice exists
bash $S/build.sh ~/reels/<name>  # <name>.mp4 + cover.jpg, about a minute; later runs redraw only changed shots
```
In a reel you write five files and nothing else: `script.json`, `captions_th.json`, `reel.json`, `web/shots.js`, and the voice in `audio/`.

## 1. Ask, every time
One AskUserQuestion with all three, even if the request seems to answer them. Put the first option first, it is what this user normally picks:
1. ซับไตเติล: ไทยอย่างเดียว / อังกฤษอย่างเดียว / ทั้งสองภาษา
2. เสียงพากย์: ไทย (VoxCPM2) / อังกฤษ (Kokoro)
3. ผู้บรรยาย: ผู้ชาย / ผู้หญิง

Unattended: use the first option of each and say so. Any English voice or second caption line: read `references/english.md`.

## 2. Facts, then script
Look up every claim and keep the links. If the premise of the topic is wrong, say so and make the clip a fact check. Hedge what experts still argue about.

`script.json`: 10 or 11 sentences, 580 to 650 Thai characters in all counting spaces (about 40 s), one idea each. Hook (a question or a surprise, under 4 s) → what people assume → the turn → 3 or 4 examples or steps → how it works → a payoff that answers the hook. Write it the way it is said aloud.

`captions_th.json`: each sentence cut into 2 to 4 phrases of up to about 28 characters that join back to exactly that sentence. Cut between words, where a speaker would breathe. These cuts are also your timing marks (`PH`).

Send the script to the user with SendUserMessage and carry on without waiting.

## 3. Voice (Thai, VoxCPM2) while you draw
VoxCPM2 runs on the user's own computer (a Mac with Apple Silicon, or a Windows PC with an NVIDIA card), which picks up voice jobs from a folder. Whisper then listens to every sentence, keeps the best of 4 takes and times each word. With device_bash (`~/Claude` is `$HOME/mnt/Claude` there), first look: `cd $HOME/mnt/Claude/voxcpm2-tts; ls logs/installed.txt; md5sum worker.py`. If the file is missing, read `references/voice.md`. If the sum differs from this skill's `mac/worker.py`, the computer has an older worker (the same file serves Mac and Windows): copy it to `worker_old.py` there and send this one over with `device_commit_files`.

Hand in the job. Write to a temporary name, then move it, so a half-written job is never read:
```bash
V=$HOME/mnt/Claude/voxcpm2-tts; cat > $V/finished/<name>.tmp <<'JOB'
{"name": "<name>", "voice": "male", "lines": [ ...script.json... ], "captions": [ ...captions_th.json... ]}
JOB
python3 -m json.tool $V/finished/<name>.tmp > /dev/null && mv $V/finished/<name>.tmp $V/jobs/<name>.json
```
It starts within a minute. Draw the shots meanwhile, on estimated timing. Look in now and then: `sleep 40; tail -3 $V/logs/<name>.log`, until the last line starts with `DONE` or `FAILED`. `started` but nothing new for 10 minutes, or no log after 3 minutes: see `references/voice.md`.

Read the whole log. `match` is how much of the sentence Whisper heard as written, and `heard:` shows the difference. Whisper itself errs on names, so judge: a changed everyday word means respell it the way it sounds (in script and captions) and send the job again under a new name; a rare name alone can stay. `ENDING MAY SOUND CUT` means no clean pause was found after that sentence: send the job again under a new name, which gives fresh takes. Tell the user which lines the log lists under `CHECK`.

Then `device_stage_files` for `~/Claude/<name>-voice/audio/vo.wav` and `.../audio/timing.json`, copy both into the reel's `audio/`, and run `python3 $S/fit_voice.py ~/reels/<name>`: it nudges the pace into 36 to 45 s, or says how many characters to cut or add.

`voice` is `male`, `female`, or the name of any wav in `voxcpm2-tts/voices/`. Only use a recording of a person who agreed to it: the user's own voice is fine, a public figure's never is.

If the computer can't be reached after one retry, finish the picture on estimated timing, then tell the user what is waiting on the voice.

## 4. Shots
Read `references/api.md` and look at `references/outfits.jpg`, `actors.jpg`, `scenes.jpg` and `props.jpg` before the first shot of a session. Then write `web/shots.js`, one `SHOTS.push({start, end, tr, draw(ctx, lt, t)})` per idea, 10 to 12 in all. `start`/`end` are `B(i)`, or `PH(i, k)` to split a long line.

What makes it look good:
- **One idea, one picture.** Show the thing itself, not a caption of it. If the voice says "owned together", four people hold hands under one building.
- **Fill the frame.** A lead figure is 430 to 520 px tall, the main object 350 px or more. Something is on screen from the first frame of a shot, and something changes every 1 to 1.5 s, on the word that names it (`PH`, `WD`).
- **Cast real people.** Give everyone an `as` that fits who they are in the sentence, then change a colour, the hair or an accessory so no two look alike. The same person keeps the same outfit through the reel. Put something in their hands (`hold`) and vary the legs (`stance`): nobody just stands there twice.
- **People react.** Change `mood` and `pose` when the news lands.
- **Put them somewhere.** At least two shots in three happen in a real place that says where or when the sentence is. Studio colours are only for words, charts and one big object, at most 3 a reel. Neighbouring shots never share a backdrop; include a dark one for a twist. If the topic needs a place that isn't in `scenes.jpg`, paint it with the parts in `api.md`, with a far, a middle and a near layer.
- **Vary the shot.** Mix a wide view, a close pair, one big object, a map or chart, a `split`. Use 3 or more kinds of transition.
- **Few words on the art.** At most 3 at a time, 1 to 4 words each, 44 px or more; the caption already carries the sentence.
- **Keep clear:** words between x 60 and 1020 and y 180 and 1260. Captions sit at 1300 to 1390; app buttons are below 1425.

Never draw known characters, real logos or brands, or a likeness of a real person. An invented name on a sign gets a small ชื่อสมมติ tag if it could be taken for a real place.

Numbers: write them as words in the script and captions so the voice reads them right, and let `reel.json` show digits: `"show": {"สองพันสี่ร้อยแปดสิบสาม": "2483"}`.

`reel.json`: `title`, `music` (`playful curious calm upbeat mystery festive none`), `accent` (colour of the spoken word), `cover: {t, title: "บรรทัดแรก\nบรรทัดสอง", sub, y}`.

## 5. Check, then build
Run `check.sh`, fix every line it prints (`voice: sentences [..] stop before they fade out` means a sentence sounds chopped: never ship that, make the voice again), and look at `sheet.jpg` once (two frames per shot). It measures clipping, clashes, covered faces, hidden words and tiny text; you judge whether each picture says its sentence, whether any half of a frame is empty, whether the clothes and the place are right for the time and country, and whether the facts and spellings are right. Two rounds are normally enough. `stills` for a closer look: `cd <reel> && . ~/.stick-figure/env.sh && node $SF/render.js stills 3.4,12.6`.

Run `build.sh`. It should end near -14 LUFS with a length of the voice plus about 1 s. Look at `cover.jpg` and two frames of the mp4.

## 6. Hand over
Send `<name>.mp4` and `cover.jpg` with SendUserFile. In the message, in the user's language: one line on the clip, the three post captions below, the AI label reminder, and the sources with links.

Three captions, each in its own code block so it copies in one tap. Write them separately, never the same text twice:
- **TikTok:** 1 or 2 short lines, playful, a question that invites comments, then 6 to 8 hashtags.
- **Reels (Instagram and Facebook):** the first line carries the hook and the topic's main search words in under about 100 characters, because the rest is folded behind "more". Blank line, then 2 or 3 short lines that give the answer or a fact worth saving. Blank line, then one call to action: save it, or send it to someone. End with 3 to 5 hashtags about the topic: Instagram allows 5 at most, and generic ones such as #reels or #explore don't help.
- **YouTube Shorts:** two blocks. Title: under 60 characters (100 is the hard limit), the question people would type into search first, no hashtag. Description: 2 or 3 sentences that answer the question with the search words in them, a line naming the sources, one line inviting a comment or a subscribe, then 3 hashtags, because YouTube shows at most 3 next to the title.

AI label: the voice is synthetic, so remind the user to switch on the AI label on every platform: TikTok's AI-generated label, and "Add AI label" on Instagram and Facebook, where a realistic AI voiceover must be labelled and an unlabelled clip can lose its place in recommendations. On YouTube a cartoon doesn't normally need it, but the voice sounds real and disclosing costs no reach or earnings, so suggest answering Yes to the AI question at upload.

Voice licence: VoxCPM2 is Apache-2.0, so commercial use is fine; if the Wayu fallback was used, say its voice is non-commercial (CC-BY-NC-4.0).

Changes later: edit the file, `check.sh`, `build.sh`. New words mean a new voice take in a new folder; the shots re-time themselves as long as the number of lines and phrases stays the same.

Engine based on artemnovitckii/claude-animation-skills (MIT). Fonts Kanit and Poppins (OFL). Maps Natural Earth (public domain). Voice VoxCPM2 by OpenBMB (Apache-2.0).
