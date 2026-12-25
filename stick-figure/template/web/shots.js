// Starter: replace every shot. One SHOTS.push per idea; t = seconds of the voice, lt = seconds inside the shot.
const SHOTS = [];

SHOTS.push({ start: B(0), end: B(1), tr: 'wipe', draw(ctx, lt, t) {
  scene(ctx, t, lt, 'market');
  title(ctx, 'ทำไม?', 540, 420, 170, ap(t, LS(0) + .1), { fill: '#ff5d55', rot: -.04 }); const k = t > PH(0, 1);
  actor(ctx, t, { x: 350, s: 480, as: 'teen', mood: k ? 'wow' : 'think', pose: k ? 'shrug' : 'think', in: [0, 'rise'] });
  actor(ctx, t, { x: 760, s: 470, as: 'vendor', mood: k ? 'laugh' : 'calm', pose: 'carry', hold: { R: 'bag' }, in: [.15, 'rise'], seed: 3 });
} });

SHOTS.push({ start: B(1), end: B(2), tr: 'iris', draw(ctx, lt, t) {
  scene(ctx, t, lt, 'sky', { floor: false });
  const P = thaiMap(ctx, 540, 720, 960, { fill: (name, p) => p.reg === 'Southern' && t > PH(1, 1) ? '#ff9d7a' : null });
  const [x, y] = P(100.5, 13.75); flagPin(ctx, x, y, .7 * pop(t, PH(1, 0) + .3)); tag(ctx, 'กรุงเทพฯ', x + 190, y - 60, 46, ap(t, PH(1, 0) + .45));
} });

SHOTS.push({ start: B(2), end: END, tr: 'cut', draw(ctx, lt, t) {
  scene(ctx, t, lt, 'classroom', { board: false });
  title(ctx, 'ตัวเลขบอกทุกอย่าง', 540, 290, 92, ap(t, PH(2, 0)), { fill: '#2f63c9' });
  box(ctx, 330, 380, 640, 560, 24, '#fffdf7', 8, .04); bars(ctx, 650, 860, 520, 400, [['ก', 30], ['ข', 55], ['ค', 90]], go(t, PH(2, 1), 1)); snd('ding', PH(2, 1) + .8);
  actor(ctx, t, { x: 200, s: 480, as: 'scientist', mood: 'happy', pose: 'pointR', talk: [LS(2), LE(2)] });
} });
