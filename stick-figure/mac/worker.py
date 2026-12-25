"""Runs on the user's own computer: Mac with Apple Silicon (MLX), or Windows/Linux with an NVIDIA card (PyTorch). Turns jobs/*.json into a checked, timed Thai voice-over with VoxCPM2 (Apache-2.0).
Whisper large-v3-turbo listens to every sentence: the best of up to 4 takes is kept (right words, and an ending that rings out), and the same model gives the word timings.
job: {"name", "voice": "male" | "female" | "my_voice" | any voices/<x>.wav, "lines": [...], "captions": [[...], ...]}
out: ~/Claude/<name>-voice/audio/{vo.wav, timing.json}, logs/<name>.log (last line starts with DONE or FAILED)"""
import difflib, glob, json, math, os, re, shutil, sys, time, traceback, warnings, zlib; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); TAKES = int(os.environ.get('TAKES', 4))
DESIGN = {'male': 'A Thai man in his late twenties, clear and friendly explainer voice, crisp articulation, medium pace', 'female': 'A Thai woman in her late twenties, clear and friendly explainer voice, crisp articulation, medium pace'}
SAY = {'male': 'สวัสดีครับ วันนี้เรามีเรื่องน่ารู้มาเล่าให้ฟัง รับรองว่าเข้าใจง่าย และสนุกแน่นอน', 'female': 'สวัสดีค่ะ วันนี้เรามีเรื่องน่ารู้มาเล่าให้ฟัง รับรองว่าเข้าใจง่าย และสนุกแน่นอน'}
_m = {}
# ---- the two engines: tts() asr() rate() gen(text, seed) listen(16k audio) words(16k audio, text) peak() ----
if sys.platform == 'darwin':
    import mlx.core as mx
    TTS_ID, ASR_ID, PAUSE = 'mlx-community/VoxCPM2-8bit', 'mlx-community/whisper-large-v3-turbo-asr-fp16', '\n'
    def tts():
        if 'tts' not in _m: from mlx_audio.tts import load_model; _m['tts'] = load_model(TTS_ID)
        return _m['tts']
    def asr():
        if 'asr' not in _m: from mlx_audio.stt import load; _m['asr'] = load(ASR_ID)
        return _m['asr']
    def rate(): return tts().sample_rate
    def gen(text, seed, **k): mx.random.seed(seed); return np.concatenate([np.array(r.audio, dtype=np.float32).reshape(-1) for r in tts().generate(text=text, max_tokens=max(80, len(text) * 2), **k)])
    def listen(x): return asr().generate(x, language='th', temperature=0.0, condition_on_previous_text=False).text
    def words(x, text):
        from mlx_audio.stt.models.whisper.timing import find_alignment
        from mlx_audio.stt.models.whisper.audio import pad_or_trim, N_FRAMES
        m = asr(); tk = m.get_tokenizer(language='th', task='transcribe'); mel, n = m._prepare_audio(x)
        return find_alignment(m, tk, tk.encode(text), pad_or_trim(mel, N_FRAMES, axis=-2).astype(m.dtype if hasattr(m, 'dtype') else mx.float32), int(n))
    def peak(): return mx.get_peak_memory() / 1e9
else:
    import torch
    TTS_ID, ASR_ID, PAUSE = 'openbmb/VoxCPM2', 'large-v3-turbo', ' ... '   # this engine turns line breaks into spaces, so the pause is asked for with dots
    GPU = torch.cuda.is_available(); BIG = GPU and torch.cuda.mem_get_info()[1] > 11e9   # Whisper shares the card only when there is room for both
    def tts():
        if 'tts' not in _m: from voxcpm import VoxCPM; _m['tts'] = VoxCPM.from_pretrained(TTS_ID, load_denoiser=False, optimize=False, device='cuda' if GPU else 'cpu')   # optimize needs Triton, which often fails on Windows
        return _m['tts']
    def asr():
        if 'asr' not in _m: import whisper; _m['asr'] = whisper.load_model(ASR_ID, device='cuda' if BIG else 'cpu')
        return _m['asr']
    def rate(): return tts().tts_model.sample_rate
    def gen(text, seed, instruct=None, ref_audio=None, inference_timesteps=10):
        torch.manual_seed(seed); a = tts().generate(text=f'({instruct}){text}' if instruct else text, reference_wav_path=ref_audio, inference_timesteps=inference_timesteps, max_len=max(80, len(text) * 2), retry_badcase=False)
        return np.asarray(a, dtype=np.float32).reshape(-1)
    def listen(x): return asr().transcribe(x, language='th', temperature=0.0, condition_on_previous_text=False, fp16=BIG)['text']
    def words(x, text):
        from whisper.audio import N_FRAMES, N_SAMPLES, log_mel_spectrogram, pad_or_trim
        from whisper.timing import find_alignment
        from whisper.tokenizer import get_tokenizer
        m = asr(); tk = get_tokenizer(m.is_multilingual, num_languages=m.num_languages, language='th', task='transcribe'); mel = log_mel_spectrogram(x, m.dims.n_mels, padding=N_SAMPLES)
        return find_alignment(m, tk, tk.encode(text), pad_or_trim(mel, N_FRAMES).to(m.device), mel.shape[-1] - N_FRAMES)
    def peak(): return torch.cuda.max_memory_allocated() / 1e9 if GPU else 0
# ---- compare what was heard with what was written ----
D = 'ศูนย์ หนึ่ง สอง สาม สี่ ห้า หก เจ็ด แปด เก้า'.split(); U = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน']
def num(n):
    if n >= 10**6: return num(n // 10**6) + 'ล้าน' + (num(n % 10**6) if n % 10**6 else '')
    if n == 0: return D[0]
    s, o = str(n), ''
    for i, c in enumerate(s):
        p, d = len(s) - 1 - i, int(c)
        if d: o += ('' if p == 1 and d == 1 else 'ยี่' if p == 1 and d == 2 else 'เอ็ด' if p == 0 and d == 1 and len(s) > 1 else D[d]) + U[p]
    return o
def norm(s):
    s = re.sub(r'(?<=\d),(?=\d)', '', s).replace('%', 'เปอร์เซ็นต์')
    s = re.sub(r'(\d+)\.(\d+)', lambda m: num(int(m[1])) + 'จุด' + ''.join(D[int(c)] for c in m[2]), s); s = re.sub(r'\d+', lambda m: num(int(m[0])), s)
    s = re.sub(r'(.{2,12}?)\s*ๆ', r'\1', s); s = re.sub(r'หนึ่ง(ร้อย|พัน|หมื่น|แสน|ล้าน)', r'\1', s); return re.sub(r'[^\u0E01-\u0E4Ea-z]', '', s.lower())
def cer(ref, hyp):
    a, b = norm(ref), norm(hyp); prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(b, 1): cur.append(min(prev[j] + 1, cur[-1] + 1, prev[j - 1] + (x != y)))
        prev = cur
    return prev[-1] / max(1, len(a))
# ---- one sentence ----
def env(a, sr, w=.02): n = int(w * sr); return np.sqrt(signal.fftconvolve(a ** 2, np.ones(n) / n, 'same').clip(0))
def tidy(a, sr):
    """cut the silence off both ends, never the sound: a soft first consonant and the ring of the last syllable stay"""
    a = np.asarray(a, dtype=np.float32).reshape(-1)
    if not len(a) or not np.isfinite(a).all(): return a[:0]
    e = env(a, sr); on = np.where(e > max(.0012, e.max() * .008))[0]; loud = np.where(e > e.max() * .06)[0]
    if not len(on) or not len(loud): return a[:0]
    a0, a1 = max(0, on[0] - int(.06 * sr), loud[0] - int(.35 * sr)), min(len(a), on[-1] + int(.06 * sr), loud[-1] + int(.42 * sr)); a = a[a0:a1].copy()
    f, g = int(.008 * sr), min(int(.05 * sr), len(a) // 4); a[:f] *= np.linspace(0, 1, f); a[-g:] *= np.cos(np.linspace(0, np.pi / 2, g)) ** 2
    v = a[np.abs(a) > .02]; r = np.sqrt(np.mean(v ** 2)) if len(v) else 1; return np.clip(a * min(4, .11 / max(r, 1e-4)), -.97, .97)
def say(text, seed, **k): return gen(text, seed, **k), rate()
def speak(text, seed, **k): a, sr = say(text, seed, **k); return tidy(a, sr)
# VoxCPM2 goes from a ringing last syllable to dead silence the moment its text ends, which sounds cut off. Pauses inside a text fade naturally,
# so every sentence is spoken with a few throwaway words after it, and the cut is made in the pause between the two.
AFTER = os.environ.get('AFTER', PAUSE + 'ต่อไปนะครับ')
def speak_line(line, seed, after=None, **k):
    """-> (audio, how quiet the cut point is in dB under the speech, None when the throwaway words could not be found; seconds of real pause kept)"""
    after = AFTER if after is None else after; a, sr = say(line + after, seed, **k); a = np.asarray(a, dtype=np.float32); full = line + after
    try: t = align(a, sr, full)
    except Exception: t = None
    if t is None: return speak(line, seed, **k), None, 0
    n = len(line.rstrip()); m = len(full) - len(after.lstrip(' .\n,')); e = env(a, sr, .03); lo, hi = int((t[n - 1] + .04) * sr), int(min(len(a) / sr, t[m] + .12) * sr)
    if hi - lo < int(.06 * sr): return speak(line, seed, **k), None, 0
    v = a[:lo]; v = v[np.abs(v) > .02]; ref = float(np.sqrt(np.mean(v ** 2))) if len(v) else .1; w = e[lo:hi]; low = lo + np.where(w < max(w.min() * 1.5, ref * .02))[0][0]
    # keep the real pause: the breath and room after the last syllable, up to .26 s of it, stopping short of the throwaway words
    up = np.where(e[low:] > ref * .28)[0]; stop = low + up[0] - int(.045 * sr) if len(up) else len(a); cut = max(low + int(.02 * sr), min(low + int(.26 * sr), stop)); b = a[:cut].copy()
    on = np.where(e[:cut] > max(.0012, e[:cut].max() * .008))[0]; loud = np.where(e[:cut] > e[:cut].max() * .06)[0]; b = b[max(0, on[0] - int(.06 * sr), loud[0] - int(.35 * sr)):]
    f, g = int(.008 * sr), min(max(int(.05 * sr), int((cut - low) * .8)), len(b) // 4); b[:f] *= np.linspace(0, 1, f); b[-g:] *= np.cos(np.linspace(0, np.pi / 2, g)) ** 2
    return np.clip(b * min(4, .11 / max(ref, 1e-4)), -.97, .97), 20 * math.log10((float(w.min()) + 1e-6) / ref), (cut - low) / sr
def to16(a, sr): return signal.resample_poly(a, 16000 // math.gcd(16000, sr), sr // math.gcd(16000, sr)).astype(np.float32)
def hear(a, sr): return listen(to16(a, sr)).strip()
def align(a, sr, text):
    """start time of every character of `text`, or None when the alignment can't be trusted"""
    W = words(to16(a, sr), text); t = np.full(len(text), np.nan); p = 0
    for w in W:
        s = w.word; q = text.find(s, p) if s else -1
        if q < 0: continue
        for i in range(len(s)): t[q + i] = w.start + (w.end - w.start) * i / len(s)
        p = q + len(s)
    ok = ~np.isnan(t); dur = len(a) / sr
    if ok.mean() < .9: return None
    t = np.interp(np.arange(len(text)), np.where(ok)[0], t[ok]); t = np.maximum.accumulate(t)
    if t[0] > .7 or t[-1] < dur * .6 or t[-1] > dur + .05: return None
    return t
def share(a, sr, text, cuts):
    """fallback: time by letters, with phrase starts pulled to the nearest pause"""
    dur = len(a) / sr; vis = np.array([0 if c.isspace() else 1 for c in text]); t = np.concatenate([[0], np.cumsum(vis)[:-1]]) / vis.sum() * dur
    e = np.sqrt(signal.fftconvolve(a ** 2, np.ones(int(.05 * sr)) / int(.05 * sr), 'same').clip(0)); q = e < np.percentile(e, 90) * .12; X, Y = [0], [0.0]
    for c in cuts[1:]:
        k = np.where(q[int(max(0, t[c] - .3) * sr): int((t[c] + .3) * sr)])[0]; v = max(0, t[c] - .3) + k[np.argmin(np.abs(k / sr - .3))] / sr if len(k) else t[c]
        if v > Y[-1] + .15: X.append(c); Y.append(v)
    return np.interp(np.arange(len(text)), X + [len(text)], Y + [dur])
# ---- voices ----
def voice_file(v):
    p = os.path.join(HERE, 'voices', f'{v}.wav')
    if os.path.exists(p): return p
    if v not in DESIGN: raise SystemExit(f'voices/{v}.wav ไม่มี')
    os.makedirs(os.path.dirname(p), exist_ok=True); C = []
    for i in range(3):   # three invented people; the one Whisper understands best becomes the narrator, the others stay to choose from
        a = speak(SAY[v], 11 + i * 7, instruct=DESIGN[v], inference_timesteps=10); sr = rate()
        if len(a) < sr: continue
        q = os.path.join(HERE, 'voices', f'{v}_{i + 1}.wav'); sf.write(q, a, sr); C.append((cer(SAY[v], hear(a, sr)), q))
    if not C: raise RuntimeError('voice design gave no sound')
    shutil.copy(min(C)[1], p); return p
def word_cut(p):
    from pythainlp.tokenize import word_tokenize
    return word_tokenize(p, engine='newmm')
def run(job, log):
    if job.get('listen'):   # only judge existing recordings: {"name", "listen": [[wav, text], ...]}
        R = []
        for w, x in job['listen']:
            b, r = sf.read(os.path.join(ROOT, w), dtype='float32'); h = hear(tidy(b, r), r); R.append(cer(x, h)); log(f'{100 * (1 - min(1, R[-1])):.0f}%  {w}  heard: {h}')
        log(f'DONE mean match {100 * (1 - np.mean(R)):.1f}%'); return
    if job.get('probe'):   # try throwaway endings: {"name", "probe": [after, ...], "lines": [...]}
        ref = voice_file(job.get('voice', 'male')); sr = rate(); d = os.path.join(ROOT, f"{job['name']}-voice", 'audio'); os.makedirs(d, exist_ok=True)
        for x, after in enumerate(job['probe']):
            for i, line in enumerate(job['lines']):
                t0 = time.time(); a, q, tail = speak_line(line, 100 + i, after, ref_audio=ref); h = hear(a, sr); sf.write(os.path.join(d, f'p{x}_{i}.wav'), a, sr); b, _ = say(line + after, 100 + i, ref_audio=ref); sf.write(os.path.join(d, f'raw{x}_{i}.wav'), b, sr); T = align(np.asarray(b, dtype=np.float32), sr, line + after); log(f'   last letter {T[len(line) - 1]:.2f}  throwaway from {T[len(line) + len(after) - len(after.lstrip(chr(10) + " .!,"))]:.2f} of {len(b) / sr:.2f}s' if T is not None else '   not aligned'); log(f'{x} {after!r} line {i}: {len(a) / sr:.2f}s  cut at {"none" if q is None else round(q)} dB, pause kept {tail:.2f}s  match {100 * (1 - min(1, cer(line, h))):.0f}%  {time.time() - t0:.1f}s  {h[-24:]}')
        log('DONE'); return
    name, lines, caps = job['name'], job['lines'], job['captions']; sq = lambda s: ''.join(s.split())
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,60}', name): raise ValueError('bad job name')
    for i, l in enumerate(lines):
        if i >= len(caps) or sq(''.join(caps[i])) != sq(l): raise ValueError(f'captions line {i} does not join back to the sentence')
    ref = voice_file(job.get('voice', 'male')); sr = rate(); out, T, t, exact, weak = [], [], 0.0, 0, []; base = 100 + zlib.crc32(name.encode()) % 9000 * 200   # another name gives fresh takes
    for li, line in enumerate(lines):
        best = None
        for k in range(TAKES):
            a, q, tail = speak_line(line, base + li * 10 + k, ref_audio=ref, inference_timesteps=10 if k == 0 else 20); d = len(a) / sr; cps = len(sq(line)) / max(d, .01)
            if not 7 < cps < 26: log(f'  {li} take {k + 1}: {d:.1f}s, wrong length'); c, h = 1 + abs(cps - 15), ''
            else: h = hear(a, sr); c = cer(line, h)
            if not len(a): continue
            score = c + (.3 if q is None else max(0, q + 24) * .02 + max(0, .1 - tail))   # a chopped ending costs as much as misheard words
            if best is None or score < best[3]: best = (c, a, h, score, q, tail)
            if c <= .02 and q is not None and q < -24 and tail > .1: break
        if best is None: raise RuntimeError(f'line {li}: no sound')
        c, a, h, _, quiet, tail = best; text = ''; cuts = []
        for p in caps[li]: text += ' ' if text and line[len(text):len(text) + 1] == ' ' else ''; cuts.append(len(text)); text += p
        ct = None
        try: ct = align(a, sr, text)
        except Exception as e: log(f'  {li} align: {type(e).__name__} {e}')
        exact += ct is not None; ct = share(a, sr, text, cuts) if ct is None else ct; dur = len(a) / sr; L = []
        for k, p in enumerate(caps[li]):
            s = t + (0 if k == 0 else float(ct[cuts[k]])); e = t + (float(ct[cuts[k + 1]]) if k + 1 < len(cuts) else dur); w, q = [], cuts[k]
            for tok in word_cut(p):
                if tok.strip(): w.append([tok, round(max(s, t + float(ct[min(q, len(ct) - 1)])), 3)])
                elif w: w[-1][0] += tok
                q += len(tok)
            L.append({'text': p, 's': round(s, 3), 'e': round(e, 3), 'w': w})
        T.append(L); gap = max(.06, .3 - tail) + (.12 if li == 0 or line.rstrip().endswith(('?', '!')) else 0); out += [a, np.zeros(int(gap * sr), np.float32)]; t += dur + gap
        chop = quiet is None or quiet > -18
        if c > .12 or chop: weak.append(li)
        log(f'{li}: {dur:.2f}s  match {100 * (1 - min(1, c)):.0f}%' + ('  ENDING MAY SOUND CUT' if chop else '') + (f'  heard: {h}' if c > .04 else ''))
    vo = np.concatenate(out); d = os.path.join(ROOT, f'{name}-voice', 'audio'); os.makedirs(d, exist_ok=True); sf.write(os.path.join(d, 'vo.wav'), vo, sr)
    json.dump({'engine': 'voxcpm2', 'voice': job.get('voice', 'male'), 'dur': round(len(vo) / sr, 3), 'weak': weak, 'phrases': T}, open(os.path.join(d, 'timing.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    log(f'DONE total {len(vo) / sr:.2f}s  timed by listening {exact}/{len(lines)}' + (f'  CHECK lines {weak}' if weak else ''))
def main():
    J = os.path.join(HERE, 'jobs'); [os.makedirs(os.path.join(HERE, x), exist_ok=True) for x in ('jobs', 'finished', 'logs')]
    while True:
        js = sorted(glob.glob(os.path.join(J, '*.json')), key=os.path.getmtime)
        if not js: return
        p = js[0]; base = os.path.basename(p)[:-5]; lp = os.path.join(HERE, 'logs', base + '.log'); f = open(lp, 'w', encoding='utf-8')
        def log(s): print(s, flush=True); f.write(s + '\n'); f.flush()
        t0 = time.time()
        try: log('started'); run(json.load(open(p, encoding='utf-8')), log); print(f'{time.time() - t0:.0f}s, peak {peak():.1f} GB')
        except (Exception, SystemExit) as e: log(''.join(traceback.format_exc().splitlines(True)[-4:]).strip()); log(f'FAILED {type(e).__name__}: {e}')
        finally: f.close(); shutil.move(p, os.path.join(HERE, 'finished', os.path.basename(p)))
if __name__ == '__main__': main()
