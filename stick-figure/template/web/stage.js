// ---------- stage: full 9:16 backgrounds with depth, one call per shot ----------
const GY = 1190;                         // where feet and buildings stand
let GRADE = ['rgba(30,20,60,.20)', 1];   // edge tint for the current shot (set by scene, used by main.js)
const THEMES = {
  // outdoor: sky[3], far + mid + near hills, ground[2], detail, cloud, edge tint
  day:    { sky: ['#2f9df0', '#8fd6ff', '#fdf1d2'], hills: ['#a8dfe0', '#7fd0a4', '#5cbd72'], ground: ['#8fdc6c', '#3f9f55'], det: '#5db94f', cloud: '#fff', tint: 'rgba(16,60,110,.22)', sun: [860, 330, 80] },
  sunset: { sky: ['#5b4bb8', '#ff7f7a', '#ffd98a'], hills: ['#c987b5', '#9b5f9e', '#6d4488'], ground: ['#e8955f', '#8f4569'], det: '#b9606a', cloud: '#ffd9c8', tint: 'rgba(60,14,70,.30)', sun: [540, 900, 130] },
  night:  { sky: ['#0d1440', '#2a3380', '#6a5fb8'], hills: ['#2f3a86', '#26306f', '#1e2759'], ground: ['#35508a', '#17234f'], det: '#4b6bab', cloud: '#5865ab', tint: 'rgba(5,5,30,.38)', stars: 1, moon: [840, 350, 82] },
  desert: { sky: ['#ff9d4d', '#ffd08a', '#fff0c9'], hills: ['#f3bd86', '#e79f63', '#d98749'], ground: ['#f6cf83', '#d18a45'], det: '#d99a52', cloud: '#fff3dc', tint: 'rgba(110,40,10,.24)', sun: [820, 360, 95] },
  snow:   { sky: ['#5aa7e6', '#bfe2fa', '#f5f9ff'], hills: ['#cfe4f6', '#b5d3ee', '#98bfe2'], ground: ['#ffffff', '#b9d3ec'], det: '#c6dcf0', cloud: '#fff', tint: 'rgba(20,50,110,.22)' },
  beach:  { sky: ['#1e9be8', '#8adcff', '#fff4d6'], hills: [], ground: ['#fbe3a6', '#e3b469'], det: '#d9a95c', cloud: '#fff', tint: 'rgba(10,60,110,.20)', sun: [850, 320, 85], sea: 1 },
  city:   { sky: ['#3f8ff0', '#a9d8ff', '#ffeed6'], hills: ['#a9c6e8', '#86a9d6'], ground: ['#cfd3da', '#565b6b'], det: '#fff', cloud: '#fff', tint: 'rgba(20,30,90,.24)', skyline: 1, road: 1 },
  citynight: { sky: ['#12123f', '#3c2f80', '#c25a9a'], hills: ['#3a3a86', '#292a66'], ground: ['#4c4f77', '#1e2044'], det: '#ffd86b', cloud: '#5a4c96', tint: 'rgba(8,4,40,.36)', skyline: 1, road: 1, stars: 1, lit: 1 },
  space:  { sky: ['#0a0a2a', '#1d1650', '#4a2a7c'], hills: [], ground: null, cloud: null, tint: 'rgba(4,2,26,.42)', stars: 2 },
  sea:    { sky: ['#1b8fe0', '#7fd2ff', '#e6f8ff'], hills: [], ground: null, cloud: '#fff', tint: 'rgba(4,40,90,.24)', sun: [840, 320, 80], ocean: 1 },
  room:   { wall: ['#ffd9b0', '#ffc48f'], pat: 'rgba(255,255,255,.28)', floor: ['#c98850', '#8f5631'], tint: 'rgba(80,30,10,.24)' },
  office: { wall: ['#cfe6f5', '#a9cfe8'], pat: 'rgba(255,255,255,.35)', floor: ['#8fa3b8', '#5b6d84'], tint: 'rgba(10,30,70,.24)' },
  lab:    { wall: ['#c9f2e6', '#97dcca'], pat: 'rgba(255,255,255,.35)', floor: ['#7fb8b0', '#4c857f'], tint: 'rgba(0,50,50,.24)' },
  // studio: colour backdrop with slow rays, for words, charts and objects: [centre, edge, floor, ray]
  cream:  { st: ['#fff6dd', '#ffd98f', '#f7b955'], tint: 'rgba(120,60,0,.16)' }, sky: { st: ['#dff4ff', '#7cc8f8', '#3a9be0'], tint: 'rgba(0,40,110,.18)' },
  mint:   { st: ['#e6fff2', '#8fe3bf', '#45bb90'], tint: 'rgba(0,70,50,.18)' },    pink: { st: ['#fff0f5', '#ffb0c8', '#f0739b'], tint: 'rgba(110,0,50,.16)' },
  lilac:  { st: ['#f5efff', '#c3a9f7', '#8f6be0'], tint: 'rgba(50,10,110,.18)' },   coral: { st: ['#fff0e8', '#ff9d80', '#ea6249'], tint: 'rgba(110,20,0,.18)' },
  navy:   { st: ['#3a56b8', '#1c2a6e', '#121b4d'], tint: 'rgba(4,4,40,.34)', dark: 1 }, plum: { st: ['#8a4bb0', '#4a2272', '#331552'], tint: 'rgba(20,0,40,.34)', dark: 1 },
};
const CAMS = {   // slow moves; scene() cycles through them so two shots in a row never move the same way
  push: lt => [540, 960, 1.02 + lt * .018], pull: lt => [540, 960, 1.10 - Math.min(.07, lt * .018)], right: lt => [525 + lt * 9, 960, 1.05], left: lt => [555 - lt * 9, 960, 1.05], rise: lt => [540, 985 - lt * 10, 1.05], still: () => [540, 960, 1.02],
};
const CAM_ORDER = ['push', 'right', 'pull', 'left', 'rise'];
let _shotNo = 0;
// scene(ctx, t, lt, 'day', {cam, zoom:[t0,x,y,z], jolt:[t0,amp], hills:false, clouds:false, plants:false, sun:false})
function scene(ctx, t, lt, name = 'day', o = {}) {
  const PL = REEL.people !== 'classic' && PLACES[name], T = PL || THEMES[name] || THEMES.day; DARK = PL ? PL.dark : T.dark || T.stars ? 1 : 0; let [x, y, z] = (CAMS[o.cam] || CAMS[CAM_ORDER[_shotNo % CAM_ORDER.length]])(lt); const h = shake(t * .35, 3, 1, 2);
  if (o.zoom) { const [t0, zx, zy, zz, d = .55] = o.zoom, k = ease(clamp((t - t0) / d)); if (k > 0) snd('whoosh', t0, .5); x = lerp(x, zx, k); y = lerp(y, zy, k); z = lerp(z, zz, k); }
  const j = o.jolt ? jolt(t, o.jolt[0], o.jolt[1] || 16) : [0, 0]; const cam = { x: x + h[0] + j[0], y: y + h[1] + j[1], z };
  GRADE = [T.tint, 1];
  if (PL) place(ctx, cam, t, PL, o, name); else if (T.st) studio(ctx, cam, t, T, o); else if (T.wall) indoor(ctx, cam, t, T, o); else outdoor(ctx, cam, t, T, o);
  applyCam(ctx, cam, 1); return cam;
}
function hill(ctx, y, amp, col, seed, w = 420) { const R = rng(seed * 97 + 5); ctx.beginPath(); ctx.moveTo(-900, 2100); ctx.lineTo(-900, y); let px = -900; while (px < 1980) { const nx = px + w * (.7 + R() * .6), top = y - amp * (.45 + R() * .75); ctx.bezierCurveTo(px + (nx - px) * .3, top, px + (nx - px) * .7, top, nx, y); px = nx; } ctx.lineTo(1980, 2100); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
function stars(ctx, t, n = 90, y1 = 1050) { const R = rng(31); for (let i = 0; i < n; i++) { const x = R() * 1500 - 210, y = R() * y1, r = 1.5 + R() * 3.4; ctx.globalAlpha = .45 + .5 * Math.abs(Math.sin(t * (1 + R() * 2) + i)); circle(ctx, x, y, r); ctx.fillStyle = '#fff'; ctx.fill(); if (i % 12 === 0) { ctx.globalAlpha *= .7; ctx.fillRect(x - r * 3, y - 1, r * 6, 2); ctx.fillRect(x - 1, y - r * 3, 2, r * 6); } } ctx.globalAlpha = 1; }
function moonDisc(ctx, x, y, r) { const g = ctx.createRadialGradient(x, y, r * .5, x, y, r * 3.4); g.addColorStop(0, 'rgba(255,248,210,.5)'); g.addColorStop(1, 'rgba(255,248,210,0)'); ctx.fillStyle = g; circle(ctx, x, y, r * 3.4); ctx.fill(); circle(ctx, x, y, r); ctx.fillStyle = '#fff6d2'; ctx.fill(); ctx.fillStyle = 'rgba(210,190,140,.45)'; for (const [a, b, c] of [[-.3, -.2, .22], [.35, .2, .16], [-.05, .45, .12], [.25, -.45, .1]]) { circle(ctx, x + a * r, y + b * r, c * r); ctx.fill(); } }
function skyline(ctx, base, col, seed, h0, lit) { const R = rng(seed); let x = -700; while (x < 1800) { const w = 70 + R() * 95, h = h0 * (.45 + R() * .75); ctx.fillStyle = col; ctx.fillRect(x, base - h, w + 1, h + 900); if (R() > .7) ctx.fillRect(x + w / 2 - 3, base - h - 45, 6, 50); ctx.fillStyle = lit ? 'rgba(255,220,120,.75)' : 'rgba(255,255,255,.28)'; for (let yy = base - h + 18; yy < base - 20; yy += 34) for (let xx = x + 12; xx < x + w - 16; xx += 25) if (R() > (lit ? .55 : .35)) ctx.fillRect(xx, yy, 12, 17); x += w; } }
function tuft(ctx, x, y, s, col) { ctx.strokeStyle = col; ctx.lineWidth = 5 * s; ctx.lineCap = 'round'; ctx.beginPath(); for (const d of [-1, 0, 1]) { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + d * 5 * s, y - 14 * s, x + d * 15 * s, y - (24 - Math.abs(d) * 6) * s); } ctx.stroke(); }
function outdoor(ctx, cam, t, T, o) {
  applyCam(ctx, cam, .08); const g = ctx.createLinearGradient(0, -100, 0, 1200); T.sky.forEach((c, i) => g.addColorStop(i / 2, c)); ctx.fillStyle = g; ctx.fillRect(-1500, -1000, 4080, 4000);
  if (T.stars) stars(ctx, t, T.stars > 1 ? 220 : 90, T.stars > 1 ? 1950 : 1000);
  if (T.stars > 1) { const n = (x, y, r, c) => { const q = ctx.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = q; ctx.fillRect(x - r, y - r, r * 2, r * 2); }; n(200, 500, 560, 'rgba(255,90,170,.22)'); n(900, 1300, 700, 'rgba(70,140,255,.24)'); }
  if (T.sun && o.sun !== false) drawSun(ctx, T.sun[0], T.sun[1], T.sun[2], t, .5); if (T.moon && o.sun !== false) moonDisc(ctx, ...T.moon);
  if (T.cloud && o.clouds !== false) { applyCam(ctx, cam, .18); for (const [x, y, s, v, sd] of [[130, 330, 95, 9, 1], [900, 520, 62, 6, 2], [470, 200, 48, 5, 3]]) { const cx = ((x + t * v + 300) % 1700) - 300; if (T.cloud === '#fff') drawCloud(ctx, cx, y, s, sd, .95); else { ctx.globalAlpha = .75; cloudShape(ctx, cx, y, s, sd); ctx.fillStyle = T.cloud; ctx.fill(); ctx.globalAlpha = 1; } } }
  if (T.ocean) { applyCam(ctx, cam, .9); drawSea(ctx, o.horizon || 1080, t, 2000, ['#8fe0ea', '#1fa9cc', '#0a5f96']); return; }
  if (!T.ground) return;
  if (T.sea) { applyCam(ctx, cam, .4); ctx.save(); ctx.beginPath(); ctx.rect(-1500, 960, 4080, 400); ctx.clip(); drawSea(ctx, 960, t, 400, ['#9fe6ee', '#2ab3d2', '#0f86b5']); ctx.restore(); }
  if (o.hills !== false) {
    if (T.skyline) { applyCam(ctx, cam, .3); skyline(ctx, GY, T.hills[0], 7, 420, T.lit); applyCam(ctx, cam, .5); skyline(ctx, GY, T.hills[1], 19, 260, T.lit); }
    else T.hills.forEach((c, i) => { applyCam(ctx, cam, .3 + i * .17); hill(ctx, 1080 + i * 62, [230, 150, 85][i], c, i + 3, [520, 420, 360][i]); });
  }
  applyCam(ctx, cam, 1); const q = ctx.createLinearGradient(0, GY, 0, 1960); q.addColorStop(0, T.ground[0]); q.addColorStop(1, T.ground[1]); ctx.fillStyle = q; ctx.fillRect(-700, GY, 2500, 1300);
  ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.fillRect(-700, GY + 4, 2500, 12); line(ctx, -700, GY, 1800, GY, 7);
  if (T.road) { ctx.fillStyle = 'rgba(40,30,60,.13)'; for (let x = -650; x < 1750; x += 150) ctx.fillRect(x, GY + 16, 5, 84); const rd = GY + 104; ctx.fillStyle = '#f0f1f4'; ctx.fillRect(-700, rd, 2500, 22); line(ctx, -700, rd, 1800, rd, 5); const rg = ctx.createLinearGradient(0, rd, 0, 2000); rg.addColorStop(0, T.lit ? '#3b3d61' : '#6a7083'); rg.addColorStop(1, T.lit ? '#1b1c3b' : '#454a5c'); ctx.fillStyle = rg; ctx.fillRect(-700, rd + 22, 2500, 1000); line(ctx, -700, rd + 22, 1800, rd + 22, 6); ctx.fillStyle = T.det; for (let x = -600; x < 1700; x += 270) { path(ctx, [[x, 1625], [x + 150, 1625], [x + 138, 1655], [x - 14, 1655]]); ctx.fill(); } return; }
  const R = rng(12); ctx.globalAlpha = .55; for (let i = 0; i < 9; i++) { const y = GY + 50 + i * 85 + R() * 30, s = .6 + (y - GY) / 480; ellipse(ctx, R() * 1300 - 110, y, 120 * s, 15 * s); ctx.fillStyle = i % 2 ? T.det : T.ground[0]; ctx.fill(); } ctx.globalAlpha = 1;
  if (o.plants === false) return;
  if (T === THEMES.day || T === THEMES.sunset || T === THEMES.night) { for (let i = 0; i < 20; i++) { const y = GY + 34 + R() * 640, s = .8 + (y - GY) / 420; const x = R() * 1240 - 80; if (y > 1262 && y < 1425) continue; tuft(ctx, x, y, s, T.det); if (T === THEMES.day && i % 4 === 0) { for (let k = 0; k < 5; k++) { circle(ctx, x + 22 * s + Math.cos(k * TAU / 5) * 7 * s, y - 22 * s + Math.sin(k * TAU / 5) * 7 * s, 5.5 * s); ctx.fillStyle = ['#fff', '#ffd6e6', '#fff3b0'][i % 3]; ctx.fill(); } circle(ctx, x + 22 * s, y - 22 * s, 4.5 * s); ctx.fillStyle = '#ffb52e'; ctx.fill(); } } }
  applyCam(ctx, cam, 1.7); const fg = mix(T.ground[1], '#10102a', .28); for (const [x, y, s] of [[-30, 1960, 210], [190, 2010, 170], [930, 2005, 180], [1120, 1950, 220]]) { ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = Math.PI + k * Math.PI / 4; ctx.moveTo(x + Math.cos(a) * s * .55 + s * .42, y + Math.sin(a) * s * .5); ctx.arc(x + Math.cos(a) * s * .55, y + Math.sin(a) * s * .5, s * .42, 0, TAU); } ctx.fillStyle = fg; ctx.fill(); }
}
function indoor(ctx, cam, t, T, o) {
  applyCam(ctx, cam, .85); const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, T.wall[0]); g.addColorStop(1, T.wall[1]); ctx.fillStyle = g; ctx.fillRect(-700, -700, 2500, 2000);
  ctx.fillStyle = T.pat; for (let x = -640; x < 1750; x += 160) ctx.fillRect(x, -700, 62, 2000);
  if (o.window !== false) { const wx = o.windowX || 190; box(ctx, wx - 130, 360, 260, 300, 14, '#fff', 7, .05); const s = ctx.createLinearGradient(0, 380, 0, 640); s.addColorStop(0, '#6cc4f7'); s.addColorStop(1, '#dff4ff'); rrect(ctx, wx - 108, 382, 216, 256, 6); fillStroke(ctx, s, 5); ctx.save(); rrect(ctx, wx - 108, 382, 216, 256, 6); ctx.clip(); cloudShape(ctx, wx - 30 + (t * 6) % 60, 480, 40, 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); line(ctx, wx, 382, wx, 638, 8, '#fff'); line(ctx, wx - 108, 510, wx + 108, 510, 8, '#fff'); }
  applyCam(ctx, cam, 1); ctx.fillStyle = '#fff8ee'; ctx.fillRect(-700, GY - 46, 2500, 46); line(ctx, -700, GY - 46, 1800, GY - 46, 5);
  const f = ctx.createLinearGradient(0, GY, 0, 1950); f.addColorStop(0, T.floor[0]); f.addColorStop(1, T.floor[1]); ctx.fillStyle = f; ctx.fillRect(-700, GY, 2500, 1300); line(ctx, -700, GY, 1800, GY, 7);
  ctx.strokeStyle = 'rgba(40,15,20,.22)'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = -9; i <= 9; i++) { ctx.moveTo(540 + i * 110, GY); ctx.lineTo(540 + i * 330, 2300); } for (const y of [1290, 1450, 1690]) { ctx.moveTo(-700, y); ctx.lineTo(1800, y); } ctx.stroke();
}
function studio(ctx, cam, t, T, o) {
  const [c, e, f] = T.st; applyCam(ctx, cam, .25); const cy = o.cy || 720, g = ctx.createRadialGradient(540, cy, 60, 540, cy, 1250); g.addColorStop(0, c); g.addColorStop(1, e); ctx.fillStyle = g; ctx.fillRect(-1200, -1200, 3500, 4600);
  if (o.rays !== false) { ctx.save(); ctx.translate(540, cy); ctx.rotate(t * .05); ctx.fillStyle = T.dark ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.26)'; for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-190, 1900); ctx.lineTo(190, 1900); ctx.closePath(); ctx.fill(); } ctx.restore(); }
  ctx.fillStyle = T.dark ? 'rgba(255,255,255,.08)' : mix(e, f, .5); ctx.globalAlpha = T.dark ? 1 : .35; for (let r = 0; r < 9; r++) for (let k = 0; k < 9 - r; k++) { const R = 11 - r * 1.05 - k * .5; if (R > 1) { circle(ctx, -10 + k * 36 + (r % 2) * 18, 120 + r * 36, R); ctx.fill(); circle(ctx, 1090 - k * 36 - (r % 2) * 18, 1130 - r * 36, R); ctx.fill(); } } ctx.globalAlpha = 1;
  applyCam(ctx, cam, 1); if (o.floor !== false) { ctx.beginPath(); ctx.moveTo(-700, 2300); ctx.lineTo(-700, GY + 8); ctx.quadraticCurveTo(540, GY - 34, 1780, GY + 8); ctx.lineTo(1780, 2300); ctx.closePath(); const q = ctx.createLinearGradient(0, GY, 0, 1950); q.addColorStop(0, f); q.addColorStop(1, mix(f, T.dark ? '#000000' : '#5a1040', .3)); ctx.fillStyle = q; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); ctx.save(); ctx.clip(); ctx.fillStyle = T.dark ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.15)'; for (const [yy, am, v] of [[1500, 46, .5], [1720, 60, -.4]]) { ctx.beginPath(); ctx.moveTo(-700, 2300); for (let xx = -700; xx <= 1800; xx += 50) ctx.lineTo(xx, yy + Math.sin(xx / 210 + t * v + yy) * am); ctx.lineTo(1800, 2300); ctx.closePath(); ctx.fill(); } ctx.restore(); ctx.globalAlpha = .3; ellipse(ctx, 540, GY + 78, 470, 46); ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = 1; }
}
// weather and air
function rain(ctx, t, a = 1, n = 70) { if (a <= 0) return; const R = rng(8); ctx.save(); ctx.globalAlpha *= a * .7; ctx.strokeStyle = '#cfe9ff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < n; i++) { const x = R() * 1300 - 80, y = ((R() * 2000 + t * (1300 + R() * 500)) % 2000) - 60; ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 44); } ctx.stroke(); ctx.restore(); }
function snowfall(ctx, t, a = 1, n = 60) { if (a <= 0) return; const R = rng(9); ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const s = 4 + R() * 9, x = R() * 1240 - 80 + Math.sin(t * 1.2 + i) * 26, y = ((R() * 2000 + t * (90 + s * 14)) % 2000) - 40; circle(ctx, x, y, s); ctx.fill(); } ctx.restore(); }
function confetti(ctx, t, t0, n = 70) { if (t < t0) return; snd('sparkle', t0); const R = rng(17), d = t - t0; ctx.save(); for (let i = 0; i < n; i++) { const a = R() * TAU, v = 500 + R() * 900, x = 540 + Math.cos(a) * v * Math.min(d, .5) * 1.1 + Math.sin(d * 3 + i) * 20, y = 760 + Math.sin(a) * v * Math.min(d, .5) - 250 * Math.min(d, .5) + Math.max(0, d - .3) * (260 + R() * 260); ctx.save(); ctx.translate(x, y); ctx.rotate(d * (3 + R() * 5) + i); ctx.scale(1, Math.cos(d * 7 + i)); ctx.fillStyle = ['#ff5d6c', '#ffd23a', '#49b3f5', '#5bc878', '#b57bee'][i % 5]; ctx.fillRect(-13, -8, 26, 16); ctx.restore(); } ctx.restore(); }
function speedLines(ctx, t, a = 1, col = 'rgba(255,255,255,.85)') { if (a <= 0) return; const R = rng(Math.floor(t * 15) + 3); ctx.save(); ctx.setTransform(1, 0, 0, 1, 540, 860); ctx.globalAlpha *= a; ctx.fillStyle = col; for (let i = 0; i < 42; i++) { const an = R() * TAU, r0 = 560 + R() * 260, w = .006 + R() * .012; path(ctx, [[Math.cos(an) * r0, Math.sin(an) * r0 * 1.35], [Math.cos(an - w) * 1500, Math.sin(an - w) * 1500], [Math.cos(an + w) * 1500, Math.sin(an + w) * 1500]]); ctx.fill(); } ctx.restore(); }
