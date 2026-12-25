// ---------- timing from the voice (seconds). DATA comes from data.js, written by scripts/prep.py ----------
const WORDS = DATA.words, PHR = DATA.phrases, REEL = DATA.reel;      // PHR[line] = [{text,s,e}, ...]
const NL = PHR.length;
const LS = i => PHR[i][0].s;                                          // line i starts
const LE = i => PHR[i][PHR[i].length - 1].e;                          // line i ends
const PH = (i, k) => PHR[i][Math.min(k, PHR[i].length - 1)].s;        // phrase k of line i starts
const WD = (i, str) => { const w = WORDS.filter(w => w.line === i); let acc = '', full = w.map(x => x.w).join(''), p = full.indexOf(str.replace(/\s/g, '')); if (p < 0) { console.log(`WD: "${str}" is not in line ${i}`); return LS(i); } for (const x of w) { if (acc.length + x.w.length > p) return x.s; acc += x.w; } return LS(i); }; // the moment a word is spoken
const B = i => i <= 0 ? 0 : LS(i) - .08;                              // cut point before line i
const END = LE(NL - 1) + 1.1;
// ---------- sound cues: every pop-in on screen names its own sound, audio.py places them ----------
window.CUES = null;
function snd(kind, t0, g = 1) { if (window.CUES && kind) window.CUES[kind + '@' + t0.toFixed(2)] = { kind, t: +t0.toFixed(3), g }; }
const pop = (t, t0, d = .35, s = 'pop') => { snd(s, t0); return backOut(clamp((t - t0) / d)); };   // 0 -> 1 with overshoot, for scale
const ap = (t, t0, d = .25) => clamp((t - t0) / d);                                              // 0 -> 1 straight, silent, for alpha
const go = (t, t0, d = .6) => ease(clamp((t - t0) / d));                                         // 0 -> 1 smooth, silent, for moves
const slam = (t, t0, d = .22) => { snd('thud', t0 + d * .7); const k = clamp((t - t0) / d); return k <= 0 ? 0 : 1 + 1.4 * Math.pow(1 - k, 2); }; // big -> 1, for stamps
const count = (t, t0, d, a, b) => { for (let i = 0; i < 8; i++) snd('tick', t0 + i * d / 8, .6); return Math.round(lerp(a, b, easeOut(clamp((t - t0) / d)))); };
const jolt = (t, t0, amp = 14) => t < t0 || t > t0 + .4 ? [0, 0] : shake(t, amp * (1 - (t - t0) / .4), 4, 5);
