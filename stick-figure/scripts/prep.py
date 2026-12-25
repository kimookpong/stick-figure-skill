"""script.json + captions + timing -> web/data.js. Run by build.sh and check.sh. No voice yet? Timing is estimated so shots can be drawn first."""
import json, os, re, sys
J = lambda p, d=None: json.load(open(p, encoding='utf-8')) if os.path.exists(p) else d
lines = J('script.json'); reel = J('reel.json', {}); caps = reel.get('captions') or ['th']; vl = reel.get('voice_lang', 'th'); sq = lambda s: ''.join(s.split())
tr = {l: J(f'captions_{l}.json') for l in {*caps, vl}}
for l, c in tr.items():
    if c is None: sys.exit(f'captions_{l}.json is missing')
    if len(c) != len(lines): sys.exit(f'captions_{l}.json has {len(c)} lines, script.json has {len(lines)}')
    if l == vl:
        for i, (a, b) in enumerate(zip(lines, c)):
            if sq(a) != sq(''.join(b)): sys.exit(f'captions_{l}.json line {i} does not join back to the sentence:\n  {a}\n  {" | ".join(b)}')
T = J('audio/timing.json'); est = False
if T and [[p['text'] for p in l] for l in T['phrases']] != tr[vl]: sys.exit('audio/timing.json was made from other captions: make the voice again')
if T: P = T['phrases']
elif vl == 'en' and os.path.exists('audio/words_new.json'):        # English: words timed by the aligner
    W = J('audio/words_new.json'); P = []
    for i, c in enumerate(tr['en']):
        ws = [w for w in W if w['line'] == i]; k = 0; L = []
        for p in c:
            n = len(p.split()); seg = ws[k:k + n] or ws[-1:]; k += n; parts = re.findall(r'\S+\s*', p)
            L.append({'text': p, 's': seg[0]['s'], 'e': seg[-1]['e'], 'w': [[x, seg[min(j, len(seg) - 1)]['s']] for j, x in enumerate(parts)]})
        P.append(L)
else:                                                              # estimate from length
    est = True; P = []; t = 0; cps = 14.2 if vl == 'th' else 15.5
    for c in tr[vl]:
        L = []
        for p in c: d = len(sq(p)) / cps; L.append({'text': p, 's': round(t, 3), 'e': round(t + d, 3), 'w': [[p, round(t, 3)]]}); t += d
        P.append(L); t += .16
show = reel.get('show', {})                                        # spoken spelling -> what the caption shows, e.g. {"สองพันสี่ร้อยแปดสิบสาม": "2483"}
def shown(p):
    p = {**p, 'w': [list(w) for w in p.get('w', [])]}
    for k, v in show.items():
        while k in p['text']:
            i = p['text'].index(k); j = i + len(k); p['text'] = p['text'][:i] + v + p['text'][j:]; q, W = 0, []
            for w, s in p['w']:
                a, b = q, q + len(w); q = b
                if b <= i or a >= j: W.append([w, s]); continue
                head, tail = w[:max(0, i - a)], w[max(0, j - a):] if b > j else ''
                if a <= i: W.append([head + v, s])
                if b >= j and tail: W[-1][0] += tail
            p['w'] = W
    return p
SP = P; P = [[shown(p) for p in l] for l in P]                       # PH, LS and WD keep working; WD looks for the shown text
tracks = {vl: P}
for l, c in tr.items():
    if l == vl: continue
    tracks[l] = []
    for i, ph in enumerate(c):
        s, e = P[i][0]['s'], P[i][-1]['e']; tot = sum(len(sq(p)) for p in ph); a = 0; L = []
        for p in ph: n = len(sq(p)); L.append({'text': p, 's': round(s + (e - s) * a / tot, 3), 'e': round(s + (e - s) * (a + n) / tot, 3)}); a += n
        tracks[l].append(L)
words = [{'w': w[0].strip(), 's': w[1], 'line': i} for i, l in enumerate(P) for p in l for w in p['w']]
new = 'const DATA=' + json.dumps({'reel': reel, 'phrases': P, 'words': words, 'tracks': {l: tracks[l] for l in caps}}, ensure_ascii=False) + ';'
if not os.path.exists('web/data.js') or open('web/data.js', encoding='utf-8').read() != new: open('web/data.js', 'w', encoding='utf-8').write(new)
print(('ESTIMATED timing (no voice yet)  ' if est else '') + 'lines start at ' + ' '.join(f'{i}:{l[0]["s"]:.1f}' for i, l in enumerate(P)) + f'  end {P[-1][-1]["e"]:.1f}')
