"""ends.py <reel> [-v]: does every sentence ring out before the silence? Chopped = still at speaking level 40 ms before it stops."""
import json, os, sys, numpy as np, soundfile as sf
os.chdir(sys.argv[1] if len(sys.argv) > 1 else '.')
if not os.path.exists('audio/vo.wav') or not os.path.exists('audio/timing.json'): sys.exit()
a, sr = sf.read('audio/vo.wav'); a = a if a.ndim == 1 else a.mean(1); P = json.load(open('audio/timing.json', encoding='utf-8'))['phrases']; n = int(.01 * sr); bad = []
lv = 10 * np.log10(np.add.reduceat(np.r_[a, np.zeros(sr // 2)] ** 2, np.arange(0, len(a) + sr // 2, n)) / n + 1e-9)
for i, l in enumerate(P):
    s, e = int(l[0]['s'] * 100), int(l[-1]['e'] * 100) + 4; pk = np.percentile(lv[s:e], 90); on = np.where(lv[s:e] > pk - 45)[0]; end = s + (on[-1] if len(on) else 0)      # last frame with any sound
    d = 10 * np.log10(np.mean(10 ** (lv[max(s, end - 6):end - 2] / 10))) - pk
    if '-v' in sys.argv: print(i, round(d), end='  ')
    if d > -19: bad.append(i)
print('voice: ' + (f'sentences {bad} stop before they fade out and may sound cut off, see references/voice.md' if bad else 'every sentence fades out'))
