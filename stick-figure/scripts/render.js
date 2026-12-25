// run in a reel folder:  render.js check | stills 1.5,3.2 | cues | cover | shots [--all]
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), crypto = require('crypto');
const mode = process.argv[2], arg = process.argv[3];
const jpg = (f, d) => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
async function open(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = [];
  page.on('console', m => errs.push(m.text())); page.on('pageerror', e => errs.push('ERROR ' + e.message + ' ' + ((e.stack || '').match(/[a-z]+\.js:\d+/) || [''])[0]));
  await page.goto(require('url').pathToFileURL(require('path').resolve('web', process.env.PAGE || 'index.html')).href); await page.evaluate(() => Promise.all(['Poppins', 'Kanit'].map(f => document.fonts.load(`700 40px ${f}`, 'กA')))); page.errs = errs; return page;
}
const fail = p => { const e = [...new Set(p.errs)]; if (e.length) console.log(e.join('\n')); return e.some(x => x.startsWith('ERROR')); };
(async () => {
  const t0 = Date.now(), browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--allow-file-access-from-files', '--disable-background-networking', '--disable-component-update', '--disable-sync'] });
  const page = await open(browser);
  if (fail(page) || !(await page.evaluate(() => typeof renderFrame === 'function'))) { await browser.close(); process.exit(1); }
  if (mode === 'stills') { fs.mkdirSync('stills', { recursive: true }); for (const t of arg.split(',').map(Number)) jpg(`stills/s_${t.toFixed(2)}.jpg`, await page.evaluate(f => { renderFrame(f); return grab(.9); }, Math.round(t * 30))); }
  else if (mode === 'cover') jpg('cover.jpg', await page.evaluate(() => { renderCover(); return grab(.93); }));
  else if (mode === 'cues') { const c = await page.evaluate(() => collectCues()); fs.mkdirSync('audio', { recursive: true }); fs.writeFileSync('audio/cues.json', JSON.stringify(c)); console.log(c.length + ' sound cues'); }
  else if (mode === 'check') {
    // 1) one sheet: two moments per shot (45% and 92%)   2) layout rules on 7 moments per second; a clash must last .4 s to count, so entrances don't trip it
    const r = await page.evaluate(() => {
      const n = SHOTS.length, cols = 6, rows = Math.ceil(n * 2 / cols), w = 300, h = 533, c = document.createElement('canvas'); c.width = cols * w; c.height = rows * h; const x = c.getContext('2d'); let k = 0;
      SHOT_SPANS.forEach(([a, b], i) => { const e = i === n - 1 ? .5 : .28; for (const t of [a + (b - a) * .45, Math.max(a + .1, b - e)]) { renderFrame(Math.round(t * 30)); const X = (k % cols) * w, Y = Math.floor(k / cols) * h; x.drawImage(canvas, X, Y, w, h); x.fillStyle = 'rgba(0,0,0,.65)'; x.fillRect(X, Y, 104, 26); x.fillStyle = '#fff'; x.font = '18px Poppins'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(`#${i} ${t.toFixed(1)}s`, X + 5, Y + 14); k++; } });
      const bad = {}, add = (s, t, m, hard) => { const q = s + '|' + m.replace(/\([^)]*\)/g, ''); if (!bad[q]) bad[q] = { s, m, a: t, b: t, n: 0, hard }; bad[q].b = t; bad[q].n++; };
      for (let t = 0; t < DUR; t += .15) { const { shot, items } = probeAt(t), [a, b] = SHOT_SPANS[shot]; if (t < a + .2 || t > b - .2) continue; const T = items.filter(p => p.kind === 'text' && p.str.trim()), F = items.filter(p => p.kind === 'face'), Q = items.map((p, i) => ({ ...p, i })), D = Q.filter(p => p.kind === 'body');
        for (const p of Q) if (p.kind === 'text' && p.str.trim()) for (const d of D) if (d.i > p.i) { const ox = Math.min(p.x1, d.x1) - Math.max(p.x0, d.x0), oy = Math.min(p.y1, d.y1) - Math.max(p.y0, d.y0); if (ox > (p.x1 - p.x0) * .16 && oy > (p.y1 - p.y0) * .35) add(shot, t, `"${p.str}" is hidden behind a figure: move it or draw it after the figure`); }
        for (const p of T) { const q = `"${p.str}"`; if (p.x0 < 45 || p.x1 > 1035) add(shot, t, `${q} runs off the side (x ${p.x0 | 0} to ${p.x1 | 0}, keep 60 to 1020)`); if (p.y0 < 170) add(shot, t, `${q} is under the app's top bar (y ${p.y0 | 0}, keep below 180)`); if (p.y1 > 1268 && p.y0 < 1425) add(shot, t, `${q} is in the caption band (y ${p.y0 | 0} to ${p.y1 | 0}, keep above 1260)`); if (p.y0 >= 1425) add(shot, t, `${q} is under the app's buttons (y ${p.y0 | 0})`); if (p.px < 27) add(shot, t, `${q} is too small to read on a phone (${p.px | 0} px, use 34+)`); }
        for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const p = T[i], q = T[j], ox = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), oy = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); if (ox > 10 && oy > Math.min(p.y1 - p.y0, q.y1 - q.y0) * .25) add(shot, t, `"${p.str}" and "${q.str}" overlap`); }
        for (const f of F) { const cx = (f.x0 + f.x1) / 2; if (cx < 25 || cx > 1055) { if (f.x1 > 0 && f.x0 < 1080) add(shot, t, `a face is cut by the side of the frame (x ${cx | 0})`); } if (f.y1 > 1268 && f.y0 < 1425) add(shot, t, 'a face is in the caption band'); for (const p of T) { const ox = Math.min(p.x1, f.x1) - Math.max(p.x0, f.x0), oy = Math.min(p.y1, f.y1) - Math.max(p.y0, f.y0); if (ox > (f.x1 - f.x0) * .25 && oy > (f.y1 - f.y0) * .25) add(shot, t, `"${p.str}" covers a face`); } } }
      SHOT_SPANS.forEach(([a, b], i) => { if (b - a > 1 && !probeAt(a + .45).items.some(p => p.kind !== 'body')) add(i, a + .45, 'no figure or word on screen .45 s in: unless a prop fills it, start something earlier', 1); if (b - a > 6.5) add(i, a, `lasts ${(b - a).toFixed(1)}s: add a second beat or split it`, 1); if (b - a < 1) add(i, a, `lasts only ${(b - a).toFixed(1)}s`, 1); if (Math.abs(a - SHOTS[i].start) > .01 || (i < n - 1 && Math.abs(SHOTS[i].end - b) > .01)) add(i, a, 'start/end leave a gap or overlap with the next shot', 1); });
      return { img: c.toDataURL('image/jpeg', .85), bad: Object.values(bad).filter(b => b.hard || b.n > 2) };
    });
    jpg('sheet.jpg', r.img); fail(page); if (!r.bad.length) console.log('layout: ok'); else { console.log(`layout: ${r.bad.length} to fix`); r.bad.sort((a, b) => a.s - b.s).forEach(b => console.log(`  shot ${b.s} @${b.a.toFixed(1)}${b.b > b.a ? '-' + b.b.toFixed(1) : ''}s  ${b.m}`)); } console.log('look at sheet.jpg');
  } else if (mode === 'shots') {
    // only shots whose code, timing or captions changed are drawn again
    const sh = crypto.createHash('sha1'); for (const f of ['lib', 'timing', 'chars', 'stage', 'props', 'people', 'places', 'main'].filter(f => fs.existsSync(`web/${f}.js`))) sh.update(fs.readFileSync(`web/${f}.js`)); sh.update(fs.readFileSync('web/shots.js', 'utf8').split('SHOTS.push')[0]);
    const base = sh.digest('hex'), sig = await page.evaluate(() => SHOTS.map((s, i) => shotSig(i))), spans = await page.evaluate(() => SHOT_SPANS), total = await page.evaluate(() => TOTAL_FRAMES); fs.mkdirSync('seg', { recursive: true });
    const jobs = spans.map(([a, b], i) => ({ i, f0: Math.round(a * 30), f1: i === spans.length - 1 ? total : Math.round(b * 30), h: crypto.createHash('sha1').update(base + sig[i]).digest('hex').slice(0, 12) })).map(j => ({ ...j, file: `seg/${String(j.i).padStart(2, '0')}_${j.h}.mp4` }));
    for (const f of fs.readdirSync('seg')) if (!jobs.some(j => 'seg/' + j.file.slice(4) === 'seg/' + f)) fs.rmSync('seg/' + f, { force: true });
    const todo = jobs.filter(j => process.argv.includes('--all') || !fs.existsSync(j.file)).sort((a, b) => (b.f1 - b.f0) - (a.f1 - a.f0)); const nW = Math.min(todo.length, +process.env.WORKERS || Math.max(2, os.cpus().length)); let bad = false;
    const work = async w => { const b = w ? await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--allow-file-access-from-files'] }) : browser, p = w ? await open(b) : page;
      while (todo.length) { const j = todo.shift(), tmp = j.file.replace('.mp4', '.part.mp4'); const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-color_range', 'tv', '-r', '30', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
        for (let f = j.f0; f < j.f1; f++) { const d = await p.evaluate(f => { renderFrame(f); return grab(.95); }, f); if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
        ff.stdin.end(); if (await new Promise(r => ff.on('close', r)) === 0) fs.renameSync(tmp, j.file); else bad = true; }
      if (fail(p)) bad = true; if (w) await b.close(); };
    const n = todo.length; await Promise.all(Array.from({ length: nW }, (_, w) => work(w))); fs.writeFileSync('seg/list.txt', jobs.map(j => `file '${process.cwd().replace(/\\/g, '/')}/${j.file}'`).join('\n') + '\n'); console.log(`drew ${n} of ${jobs.length} shots in ${((Date.now() - t0) / 1000).toFixed(0)}s`); if (bad) { await browser.close(); process.exit(1); }
  }
  await browser.close();
})();
