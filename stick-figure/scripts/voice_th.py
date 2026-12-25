"""Thai voice for a stick-figure reel (Wayu-Paxa-TTS-Edge), fitted to a target length, with true timings from the model.
Run in a folder that holds script.json and captions_th.json, with the Wayu venv's python:
  python voice_th.py [voice] [target seconds, default 40] [max seconds, default 45]
Writes audio/vo.wav and audio/timing.json (phrase and word start/end, taken from the model's own phoneme durations)."""
import json, os, sys, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, torch
from wayu_tts import ThaiTTS
from pythainlp.tokenize import word_tokenize
KIT = os.environ.get('WAYU_KIT') or next((p for p in (os.path.dirname(os.path.abspath(__file__)), os.path.expanduser('~/Claude/wayu-tts'), os.path.expanduser('~/mnt/Claude/wayu-tts')) if os.path.isdir(os.path.join(p, 'model'))), None)
MODEL = os.path.join(KIT, 'model') if KIT else 'wayu-ai/wayu-paxa-tts-edge'
voice = sys.argv[1] if len(sys.argv) > 1 else 'm_young_clear'
target = float(sys.argv[2]) if len(sys.argv) > 2 else 40.0
top = float(sys.argv[3]) if len(sys.argv) > 3 else 45.0
lines = json.load(open('script.json')); caps = json.load(open('captions_th.json'))
sq = lambda s: ''.join(s.split())
bad = [i for i, l in enumerate(lines) if i >= len(caps) or sq(''.join(caps[i])) != sq(l)]
if bad or len(caps) != len(lines): sys.exit(f'captions_th.json does not match script.json at line(s) {bad or "count"}')
tts = ThaiTTS.from_pretrained(MODEL, device='cpu'); sr = tts.sample_rate; spk = tts.load_voice(voice); base = tts.config.voice_speed(spk.name)
FR = 600  # samples per duration frame
ph_of = lambda s: ' '.join(tts.phonemize(s))
def cuts(full, parts):
    """character offsets in `full` where each part starts; exact when the parts phonemise to the same symbols, else by share"""
    ps = [ph_of(p) for p in parts]; pos, out, ok = 0, [], True
    for p in ps:
        core = p.replace(' ', '')
        while pos < len(full) and full[pos] == ' ': pos += 1
        out.append(pos); n = 0
        while pos < len(full) and n < len(core):
            if full[pos] != ' ':
                if full[pos] != core[n]: ok = False
                n += 1
            pos += 1
    if ok: return out, True
    tot = sum(max(1, len(p.replace(' ', ''))) for p in ps); c = 0; out = []
    for p in ps: out.append(round(len(full) * c / tot)); c += max(1, len(p.replace(' ', '')))
    return out, False
prep = []
for li, line in enumerate(lines):
    chunks = tts.phonemize(line); full = ' '.join(chunks); pc, e1 = cuts(full, caps[li]); W = []
    for k, p in enumerate(caps[li]):
        a = pc[k]; b = pc[k + 1] if k + 1 < len(pc) else len(full); toks = [w for w in word_tokenize(p, engine='newmm')]
        real = [w for w in toks if w.strip()]; wc, _ = cuts(full[a:b], real); W.append((toks, [a + c for c in wc]))
    prep.append((line, chunks, full, pc, W, e1))
def synth(speed):
    out, T, t = [], [], 0.0
    for li, (line, chunks, full, pc, W, _) in enumerate(prep):
        torch.manual_seed(0); au, starts = [], []; off = 0
        for ch in chunks:
            with torch.no_grad(): o = tts.model(ch, spk.style(tts.g2p.count_tokens(ch)), speed=speed * base, return_output=True)
            d = o.pred_dur.numpy().astype(int); a = o.audio.numpy().astype(np.float32); vocab = [c in tts.config.vocab for c in ch]
            cum = np.concatenate([[0], np.cumsum(d)]); j = 1
            for v in vocab: starts.append(off + int(cum[min(j, len(cum) - 1)]) * FR); j += v
            starts.append(off + len(a)); off += len(a); au.append(a)          # the joining space
        a = np.concatenate(au); idx = np.where(np.abs(a) > .01)[0]; i0 = max(0, idx[0] - int(.02 * sr)); i1 = idx[-1] + int(.05 * sr); a = a[i0:i1]
        at = lambda c: t + min(max(0, starts[min(c, len(starts) - 1)] - i0), len(a)) / sr
        L = []
        for k, p in enumerate(caps[li]):
            s = at(pc[k]); e = at(pc[k + 1]) if k + 1 < len(pc) else t + len(a) / sr; toks, wc = W[k]; w, n = [], 0
            for tok in toks:
                if tok.strip(): w.append([tok, round(at(wc[n]), 3)]); n += 1
                elif w: w[-1][0] += tok
            L.append({'text': p, 's': round(s, 3), 'e': round(e, 3), 'w': w})
        T.append(L); gap = .12 + (.12 if li == 0 or line.rstrip().endswith(('?', '!')) else 0); out += [a, np.zeros(int(gap * sr), np.float32)]; t += len(a) / sr + gap
    return np.concatenate(out), T
sp, tried = 0.9, {}
for _ in range(5):   # length does not follow speed one to one, so measure and correct
    vo, T = synth(sp); n = len(vo) / sr; tried[sp] = n; print(f'speed {sp:.2f}: {n:.2f}s', flush=True)
    if abs(n - target) <= 1.5 or (n < target and sp <= .8) or (n > target and sp >= 1.15): break
    if len(tried) > 1: (s1, n1), (s2, n2) = list(tried.items())[-2:]; nx = s2 + (target - n2) * (s2 - s1) / (n2 - n1) if abs(n2 - n1) > .05 else s2
    else: nx = sp * (1 + .75 * (n / target - 1))
    nx = round(min(1.15, max(.8, nx)), 2)
    if nx in tried: break
    sp = nx
os.makedirs('audio', exist_ok=True); sf.write('audio/vo.wav', vo, sr)
json.dump({'voice': voice, 'speed': sp, 'dur': round(n, 3), 'phrases': T}, open('audio/timing.json', 'w'), ensure_ascii=False)
print(f'exact timing on {sum(p[5] for p in prep)}/{len(prep)} lines')
print(f'DONE {voice} speed {sp:.2f} total {n:.2f}s' + (f'  TOO LONG: cut about {int((n - target) / n * sum(map(len, lines)))} characters' if n > top else f'  SHORT: add about {int((target - n) / n * sum(map(len, lines)))} characters' if n < target - 6 else '  length ok'))
