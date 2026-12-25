"""fit_voice.py <reel> [low 36] [high 45]: VoxCPM2 speaks at its own pace, so nudge the take into the window with ffmpeg atempo (0.92 to 1.12, pitch kept) and move the timings along."""
import json, os, subprocess, sys
os.chdir(sys.argv[1] if len(sys.argv) > 1 else '.'); lo, hi = (float(x) for x in (sys.argv[2:4] + ['36', '45'][len(sys.argv[2:4]):]))
T = json.load(open('audio/timing.json', encoding='utf-8')); d = T['dur']; n = sum(len(p['text']) for l in T['phrases'] for p in l)
f = d / (hi - 1) if d > hi else d / (lo + 1) if d < lo else 1; g = min(1.12, max(.92, f))
if f == 1: sys.exit(print(f'length ok: {d:.1f}s') or 0)
if abs(f - g) > .001: print(f'{d:.1f}s is too far off: ' + (f'cut about {round(n * (1 - (hi - 1) * 1.05 / d))}' if f > 1 else f'add about {round(n * (lo / d - 1))}') + ' characters and make the voice again'); sys.exit(1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'audio/vo.wav', '-af', f'atempo={g:.4f}', 'audio/vo_fit.wav'], check=True); os.replace('audio/vo_fit.wav', 'audio/vo.wav')
r = lambda x: round(x / g, 3)
for l in T['phrases']:
    for p in l: p['s'], p['e'] = r(p['s']), r(p['e']); p['w'] = [[w, r(s)] for w, s in p['w']]
T['dur'] = r(d); json.dump(T, open('audio/timing.json', 'w', encoding='utf-8'), ensure_ascii=False); print(f'length {d:.1f}s -> {T["dur"]:.1f}s (tempo {g:.2f})')
