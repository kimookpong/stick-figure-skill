// ---------- compositor: shots, transitions, captions, grade ----------
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const out = canvas.getContext('2d', { alpha: false });
const buf = document.createElement('canvas'); buf.width = W; buf.height = H; const bctx = buf.getContext('2d', { alpha: false });
const DUR = SHOTS[SHOTS.length - 1].end, TOTAL_FRAMES = Math.round(DUR * FPS);
window.SHOT_SPANS = SHOTS.map((s, i) => [s.start, i === SHOTS.length - 1 ? DUR : SHOTS[i + 1].start]);
const ACC = REEL.accent || '#ffd23a';
const _vig = {}; function vignette(col) { if (!_vig[col]) { const c = document.createElement('canvas'); c.width = 270; c.height = 480; const x = c.getContext('2d'), g = x.createRadialGradient(135, 225, 120, 135, 240, 310); g.addColorStop(0, col.replace(/[\d.]+\)$/, '0)')); g.addColorStop(1, col); x.fillStyle = g; x.fillRect(0, 0, 270, 480); _vig[col] = c; } return _vig[col]; }

// ---------- captions ----------
const CAPS = REEL.captions || ['th'];
const phraseAt = (tr, t) => tr.find(c => t >= c.s && t < c.e);
const flat = trk => { const a = trk.flat(); return a.map((p, i) => ({ ...p, e: a[i + 1] && a[i + 1].s - p.e < .6 ? a[i + 1].s : p.e + .3 })); };
const TRACKS = Object.fromEntries(Object.entries(DATA.tracks).map(([k, v]) => [k, flat(v)]));
function capLine(ctx, c, t, y, size, font, lit) {
  if (!c) return; const w = textW(ctx, c.text, size, font); if (w > 880) size *= 880 / w; const k = clamp((t - c.s) / .13), sc = .86 + .14 * backOut(k);
  ctx.save(); ctx.translate(540, y); ctx.scale(sc, sc); ctx.globalAlpha = clamp((t - c.s) / .06 + .25); ctx.font = `700 ${size}px ${font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const W_ = ctx.measureText(c.text).width, x0 = -W_ / 2, by = size * fontMid(ctx, font); probe(ctx, 'caption', c.text, x0, -size * .5, x0 + W_, size * .5);
  ctx.strokeStyle = 'rgba(20,10,30,.45)'; ctx.lineWidth = size * .24; ctx.strokeText(c.text, x0, by + size * .08); ctx.strokeStyle = INK; ctx.lineWidth = size * .22; ctx.strokeText(c.text, x0, by); ctx.fillStyle = '#fff'; ctx.fillText(c.text, x0, by);
  if (lit && REEL.highlight !== false && c.w) { const n = c.w.findIndex((w, i) => t >= w[1] && (i === c.w.length - 1 || t < c.w[i + 1][1])); if (n >= 0) { const pre = c.w.slice(0, n).map(w => w[0]).join(''), cur = c.w[n][0], a = x0 + ctx.measureText(pre).width, b = x0 + ctx.measureText(pre + cur).width; ctx.save(); ctx.beginPath(); ctx.rect(a, -size * 1.2, b - a, size * 2.4); ctx.clip(); ctx.fillStyle = ACC; ctx.fillText(c.text, x0, by); ctx.restore(); } }
  ctx.restore();
}
function drawCaptions(ctx, t) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const two = CAPS.length > 1;
  CAPS.forEach((l, i) => { const tr = TRACKS[l]; if (tr) capLine(ctx, phraseAt(tr, t), t, two ? (i ? 1372 : 1285) : 1345, i ? 50 : 72, l === 'th' ? 'Kanit' : 'Poppins', i === 0); }); ctx.restore();
}

// ---------- transitions: whip | cut | wipe | iris | zoom | push ----------
const HALF = { whip: .2, wipe: .24, iris: .3, zoom: .17, push: .2, cut: 0 };
const TRC = ['#ffd23a', '#ff6b6b', '#49b3f5', '#5bc878', '#b57bee'];
function renderShot(ctx, i, t) { const s = SHOTS[i]; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); _shotNo = i; ctx.save(); s.draw(ctx, t - s.start, t); ctx.restore(); }
function smear(dx, dy, blur) { const n = blur > 2 ? 9 : 1; for (let k = 0; k < n; k++) { const off = n > 1 ? (k / (n - 1) - .5) * blur : 0, x = dx ? dx + off : 0, y = dy ? dy + off : 0; out.globalAlpha = 1 / (k + 1); out.drawImage(buf, x, y); if (x > 0) out.drawImage(buf, x - W, 0); if (x < 0) out.drawImage(buf, x + W, 0); if (y > 0) out.drawImage(buf, 0, y - H); if (y < 0) out.drawImage(buf, 0, y + H); } out.globalAlpha = 1; }
function renderFrame(f) {
  const t = Math.min(f / FPS, DUR - 1e-3); let i = SHOTS.findIndex((s, k) => t < SHOT_SPANS[k][1]); if (i < 0) i = SHOTS.length - 1; const s = SHOTS[i], [a, b] = SHOT_SPANS[i], prev = SHOTS[i - 1];
  renderShot(bctx, i, t); out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = 'source-over';
  let kind = 'cut', p = 0, side = 0; const ht = HALF[s.tr] || 0, hp_ = prev ? HALF[prev.tr] || 0 : 0;
  if (i < SHOTS.length - 1 && ht && t > b - ht) { kind = s.tr; p = clamp((t - (b - ht)) / ht); side = -1; } else if (hp_ && t < a + hp_) { kind = prev.tr; p = 1 - clamp((t - a) / hp_); side = 1; }
  const e = p * p * p;
  if (kind === 'whip') smear(side * e * 420, 0, e * 260); else if (kind === 'push') smear(0, side * e * 520, e * 300);
  else if (kind === 'zoom') { const z = side < 0 ? 1 + e * 1.1 : 1 + e * .45; for (let k = 0; k < 5; k++) { const q = z * (1 + k * .035 * e); out.globalAlpha = 1 / (k + 1); out.drawImage(buf, 540 - 540 * q, 900 - 900 * q, W * q, H * q); } out.globalAlpha = 1; }
  else out.drawImage(buf, 0, 0);
  const trI = side < 0 ? i : i - 1, tc = TRC[(trI + 5) % 5];
  if (kind === 'wipe') { const q = ease(p); out.save(); const x = side < 0 ? lerp(-W - 420, -160, q) : lerp(W + 260, -160, q); out.transform(1, 0, -.12, 1, 120, 0); out.fillStyle = INK; out.fillRect(x - 16, -10, W + 432, H + 20); out.fillStyle = tc; out.fillRect(x, -10, W + 400, H + 20); out.fillStyle = 'rgba(255,255,255,.35)'; out.fillRect(side < 0 ? x + W + 300 : x + 40, -10, 60, H + 20); out.restore(); }
  if (kind === 'iris') { const f0 = (side < 0 ? s.iris : s.irisIn) || [540, 860], r = (1 - ease(p)) * 1250; out.save(); out.beginPath(); out.rect(0, 0, W, H); out.arc(f0[0], f0[1], Math.max(.1, r), 0, TAU, true); out.fillStyle = INK; out.fill(); out.beginPath(); out.arc(f0[0], f0[1], Math.max(.1, r), 0, TAU); out.lineWidth = 26; out.strokeStyle = tc; out.stroke(); out.restore(); }
  out.drawImage(vignette(GRADE[0]), 0, 0, W, H);
  drawCaptions(out, t);
}
// cover for TikTok / Reels: REEL.cover = {t, title, sub, y}
function renderCover() { const c = REEL.cover || {}, t = c.t != null ? c.t : 1.5; let i = SHOT_SPANS.findIndex(s => t < s[1]); renderShot(bctx, Math.max(0, i), t); out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.drawImage(buf, 0, 0); out.drawImage(vignette(GRADE[0]), 0, 0, W, H);
  const L = String(c.title || REEL.title || '').split('\n'), y0 = c.y || 1330, sz = 128; L.forEach((l, k) => { out.save(); out.translate(540, y0 + k * 160); out.rotate(-.025); word(out, l, 0, 0, sz, { fill: k % 2 ? '#fff' : ACC, max: 900 }); out.restore(); }); if (c.sub) tag(out, c.sub, 540, y0 + L.length * 160 + 5, 52); }
// ---------- tools used by scripts/render.js ----------
window.collectCues = () => { window.CUES = {}; SHOTS.forEach((s, i) => { const [a, b] = SHOT_SPANS[i]; for (let t = a; t < b; t += 1 / 6) renderShot(bctx, i, t); if (i < SHOTS.length - 1 && s.tr && s.tr !== 'cut') CUES['tr' + i] = { kind: s.tr === 'iris' ? 'iris' : s.tr === 'zoom' ? 'whoosh' : 'whip', t: b - .2, g: 1 }; }); const r = Object.values(window.CUES).filter(c => c.t >= 0 && c.t < DUR).sort((x, y) => x.t - y.t); window.CUES = null; return r; };
window.probeAt = t => { window.PROBE = []; let i = SHOT_SPANS.findIndex(s => t < s[1]); renderShot(bctx, i, t); const r = window.PROBE; window.PROBE = null; return { shot: i, items: r.filter(p => p.a > .5) }; };
window.shotSig = i => JSON.stringify([SHOTS[i].draw.toString(), SHOT_SPANS[i], SHOTS[i].tr, SHOTS[i].iris, SHOTS[i].irisIn, i ? SHOTS[i - 1].tr : '', i, i === SHOTS.length - 1, REEL.accent, REEL.captions, REEL.highlight, Object.values(TRACKS).map(tr => tr.filter(c => c.e > SHOT_SPANS[i][0] - .1 && c.s < SHOT_SPANS[i][1] + .1)), PHR.filter((p, k) => SHOTS[i].draw.toString().includes('(' + k))]);
window.renderFrame = renderFrame; window.TOTAL_FRAMES = TOTAL_FRAMES; window.DUR = DUR;
window.grab = (q = .93) => canvas.toDataURL('image/jpeg', q);
