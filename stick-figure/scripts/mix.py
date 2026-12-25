"""audio/vo.wav + audio/cues.json + reel.json -> audio/mix.wav. Everything but the voice is synthesised here.
reel.json: "music": playful | curious | calm | upbeat | mystery | festive | none,  "music_gain", "sfx_gain", "extra_sfx": [["boing", 12.3, 1]]
Synth voices adapted from artemnovitckii/claude-animation-skills (MIT)."""
import json, os, numpy as np, soundfile as sf
from scipy import signal
SR = 44100; rng = np.random.default_rng(3)
reel = json.load(open('reel.json', encoding='utf-8')) if os.path.exists('reel.json') else {}
cues = json.load(open('audio/cues.json', encoding='utf-8')) if os.path.exists('audio/cues.json') else []
cues += [{'kind': k, 't': t, 'g': g[0] if g else 1} for k, t, *g in reel.get('extra_sfx', [])]
vo, vsr = sf.read('audio/vo.wav'); vo = vo.mean(1) if vo.ndim > 1 else vo
vo = signal.resample_poly(vo, SR, vsr); END = len(vo) / SR + 1.0; N = int((END + .3) * SR)
T = lambda n: np.arange(n) / SR
def filt(x, f, kind): b, a = signal.butter(2, np.clip(np.array(f) / (SR / 2), 0, .99), kind); return signal.lfilter(b, a, x)
lp, hp, bp = lambda x, f: filt(x, f, 'low'), lambda x, f: filt(x, f, 'high'), lambda x, a, b: filt(x, [a, b], 'band')
noise = lambda n: rng.standard_normal(n); sweep = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
def place(buf, x, at, g=1.0):
    i = int(at * SR); i, x = (0, x[-i:]) if i < 0 else (i, x); j = min(len(buf), i + len(x))
    if i < len(buf): buf[i:j] += x[:j - i] * g
# ---- effects ----
def whoosh(d=.36): n = int(d * SR); x = noise(n); k = np.linspace(0, 1, n); return (bp(x, 250, 1200) * (1 - k) + bp(x, 1500, 6000) * k) * np.sin(np.pi * k) ** 1.5 * 1.6
def thud(f0=70, d=.35): n = int(d * SR); t = T(n); return sweep(f0 * (1 + 1.5 * np.exp(-t * 30))) * np.exp(-t * 12) + lp(noise(n), 900) * np.exp(-t * 40) * .6
def chime(f=1760, d=.8): t = T(int(d * SR)); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.01 * t) + .3 * np.sin(2 * np.pi * f * 3 * t)) * np.exp(-t * 6) * np.minimum(1, t / .003) * .5
def popn(f=600): n = int(.12 * SR); t = T(n); return sweep(f * (1 + 20 * t)) * np.exp(-t * 40)
def boing(f=220, d=.5): n = int(d * SR); t = T(n); return sweep(f * (1 + .35 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 3)) * (1 + t)) * np.exp(-t * 5) * .6
def tick(): n = int(.04 * SR); t = T(n); return hp(noise(n), 3000) * np.exp(-t * 200) * .8 + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 150) * .4
def sparkle():
    o = np.zeros(int(.7 * SR)); [place(o, chime(f, .5) * .5, i * .05) for i, f in enumerate([2093, 2637, 3136, 4186])]; return o
def step():
    o = np.zeros(int(.5 * SR)); [place(o, thud(150, .08), i * .11, .5) for i in range(4)]; return o
def scribble(d=.5): n = int(d * SR); t = T(n); return bp(noise(n), 1500, 6000) * (.5 + .5 * np.sin(2 * np.pi * 14 * t)) * np.sin(np.pi * t / d) * .5
def riser(d=1.4): n = int(d * SR); t = T(n); return (sweep(200 * 2 ** (t / d * 2.5)) * .3 + bp(noise(n), 800, 5000) * .3 * t / d) * (t / d) ** 2
def buzz(d=.35): t = T(int(d * SR)); return lp(np.sign(np.sin(2 * np.pi * 116 * t)) + np.sign(np.sin(2 * np.pi * 123 * t)), 1400) * np.minimum(1, (d - t) / .05) * .22
def ding(): o = np.zeros(int(.9 * SR)); place(o, chime(1318, .7), 0); place(o, chime(1760, .8), .11); return o
def cash(): o = np.zeros(int(.8 * SR)); [place(o, chime(f, .3), i * .06, .6) for i, f in enumerate([2400, 3100, 2700, 3500])]; return o
pops = iter([520, 600, 680, 580, 740, 640] * 99)
SFX = {'pop': lambda: popn(next(pops)), 'thud': thud, 'whoosh': whoosh, 'whip': whoosh, 'iris': lambda: boing(160, .5), 'sparkle': sparkle, 'boing': boing, 'tick': tick, 'step': step, 'scribble': scribble, 'riser': riser, 'buzz': buzz, 'ding': ding, 'chime': chime, 'coin': cash}
GAIN = {'pop': .16, 'thud': .22, 'whoosh': .24, 'whip': .28, 'iris': .12, 'sparkle': .14, 'boing': .12, 'tick': .1, 'step': .2, 'scribble': .14, 'riser': .3, 'buzz': .22, 'ding': .15, 'chime': .13, 'coin': .13}
sfx = np.zeros(N); last = {}; used = 0
for c in sorted(cues, key=lambda c: c['t']):
    k, t = c['kind'], c['t']
    if k not in SFX: print('unknown sound', k); continue
    if t - last.get(k, -9) < (.09 if k == 'tick' else .13) or (k in ('pop', 'tick') and t - last.get('*', -9) < .05): continue   # no machine-gun pops
    place(sfx, SFX[k](), t - (.02 if k != 'riser' else 1.4), GAIN[k] * c.get('g', 1)); last[k] = last['*'] = t; used += 1
# ---- music ----
hz = lambda m: 440 * 2 ** ((m - 69) / 12); _c = {}
def memo(f):
    def g(*a):
        if (f, a) not in _c: _c[f, a] = f(*a)
        return _c[f, a]
    return g
@memo
def pizz(m, d=.45):
    n = int(d * SR); p = int(SR / hz(m)); e = np.zeros(n); e[:p] = rng.uniform(-1, 1, p); a = np.zeros(p + 2); a[0] = 1; a[p] = a[p + 1] = -.4975
    x = signal.lfilter([1], a, e); t = T(n); x = bp(x, 180, 3500) * np.exp(-t * 7) + bp(noise(n), 1500, 5000) * np.exp(-t * 300) * .15; return x / (np.abs(x).max() + 1e-9)
@memo
def glock(m, d=1.1): t = T(int(d * SR)); f = hz(m); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + .15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)) * np.exp(-t * 3.5) * np.minimum(1, t / .002) * .5
@memo
def reed(m, d=.22): t = T(int(d * SR)); ph = hz(m) * t % 1; return lp(np.sign(np.sin(2 * np.pi * ph)) * .6 + (2 * ph - 1) * .4, 900) * np.minimum(1, t / .015) * np.exp(-t * 6) * np.minimum(1, (d - t) / .03) * .5
@memo
def pad(ms, d):
    n = int(d * SR); t = T(n); x = sum(2 * (np.cumsum(hz(m) * (1 + e) * (1 + .003 * np.sin(2 * np.pi * 5 * t))) / SR % 1) - 1 for m in ms for e in (-.004, 0, .005)); return lp(x / (len(ms) * 3), 1100) * np.minimum(1, t / .5) * np.minimum(1, (d - t) / .5)
@memo
def shaker(): n = int(.07 * SR); return hp(noise(n), 6000) * np.exp(-T(n) * 70) * .35
@memo
def kick(): return thud(58, .22)
MAJ = [(38, (62, 66, 69)), (43, (62, 67, 71)), (45, (61, 64, 69)), (38, (62, 66, 69))]; POP = [(38, (62, 66, 69)), (45, (61, 64, 69)), (47, (62, 66, 71)), (43, (62, 67, 71))]
MIN = [(38, (62, 65, 69)), (43, (62, 67, 70)), (46, (62, 65, 70)), (45, (61, 64, 67))]; TUNE = [(0, 74), (.5, 78), (1, 81), (2, 79), (2.5, 78), (3, 76)]; TMIN = [(0, 74), (1, 77), (1.5, 76), (2, 74), (3, 69)]; TCALM = [(0, 81), (2, 78)]
MOOD = {'playful': (104, MAJ, TUNE, 'pizz'), 'curious': (96, MIN, TMIN, 'pizz'), 'calm': (76, POP, TCALM, 'pad'), 'upbeat': (118, POP, TUNE, 'beat'), 'mystery': (84, MIN, TMIN, 'reed'), 'festive': (112, MAJ, TUNE, 'bells')}
music = np.zeros(N); mood = reel.get('music', 'playful')
if mood != 'none':
    bpm, prog, tune, kind = MOOD.get(mood, MOOD['playful']); Q = 60 / bpm; t, bar, stop = 0.0, 0, END - 1.2
    while t < stop - .1:
        root, ch = prog[bar % 4]; on = lambda b: t + b * Q < stop; lift = 1.12 if t > stop * .72 else 1   # a little fuller for the payoff
        for b, m in ((0, root), (2, root + 7)):
            if on(b): place(music, pizz(m, .5), t + b * Q, .85 * lift); kind == 'reed' and place(music, reed(m + 12), t + b * Q, .7)
        for b in (1, 3):
            if on(b): [place(music, pizz(m - 12, .3), t + b * Q, .28 * lift) for m in ch]
        if bar % 2 == 0 or lift > 1 or kind == 'bells': [place(music, glock(m + (12 if kind == 'bells' else 0)), t + b * Q, .33) for b, m in tune if on(b)]
        if kind in ('pad', 'reed') and on(3.5): place(music, pad(tuple(m - 12 for m in ch), 4.4 * Q), t, .4)
        if kind == 'beat': [place(music, shaker(), t + b * Q / 2, .5 if b % 2 else .3) for b in range(8) if on(b / 2)]; [place(music, kick(), t + b * Q, .35) for b in (0, 2) if on(b)]
        if kind == 'bells': [place(music, glock(98, .25), t + b * Q / 2, .1) for b in range(8) if on(b / 2)]
        t += 4 * Q; bar += 1
    last_ch = prog[0][1]; place(music, pad(tuple(m - 12 for m in last_ch), 1.4), stop - .05, .45); [(place(music, pizz(m - 12, .8), stop, .5), place(music, glock(m + 12, 1.3), stop, .22)) for m in last_ch]
    music = lp(music, 6000)
# ---- voice and mix ----
vo = hp(vo, 90); e = lp(np.abs(signal.hilbert(vo)), 20); vo *= np.where(e > .15, (.15 / np.maximum(e, 1e-6)) ** .4, 1); vo *= .9 / np.abs(vo).max()
VO = np.zeros(N); VO[:min(N, len(vo))] = vo[:N]; duck = 1 - .55 * np.clip(lp(np.abs(VO), 6) / .05, 0, 1)
mix = VO + music * .22 * reel.get('music_gain', 1) * duck + sfx * .2 * reel.get('sfx_gain', 1)
f = int(.5 * SR); mix[-f:] *= np.linspace(1, 0, f); mix *= .89 / np.abs(mix).max(); sf.write('audio/mix.wav', np.stack([mix, mix], 1), SR)
print(f'mix: {mood} music, {used} effects, {END:.1f}s')
