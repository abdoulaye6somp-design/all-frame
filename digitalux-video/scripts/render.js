// Rendu image par image de build/<vidéo>.html (variable d'environnement VIDEO, par défaut presentation).
//   node scripts/render.js stills <dossier> <scale> t1 t2 ...    → PNG aux instants donnés (contrôle)
//   node scripts/render.js video <fichier.mp4> <scale> <i0> <i1> → images i0..i1-1, encodées en H.264
//   node scripts/render.js info                                   → durée + repères sonores (JSON)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const FPS = 30;
const VIDEO = process.env.VIDEO || 'presentation';
const page_url = 'file://' + path.resolve(__dirname, `../build/${VIDEO}.html`);

async function open(scale) {
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--font-render-hinting=none'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  page.on('pageerror', (e) => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
  page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(page_url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  return { browser, page };
}

(async () => {
  const [mode, a1, a2, ...rest] = process.argv.slice(2);
  if (mode === 'info') {
    const { browser, page } = await open(1);
    const info = await page.evaluate(() => ({ dur: window.DUR, fps: 30, sfx: window.SFX, music: window.MUSIC || null }));
    console.log(JSON.stringify(info));
    await browser.close();
    return;
  }
  const scale = Number(a2);
  const { browser, page } = await open(scale);

  if (mode === 'stills') {
    fs.mkdirSync(a1, { recursive: true });
    let last = 0;
    for (const ts of rest.map(Number).sort((x, y) => x - y)) {
      for (let t = last; t < ts; t += 1 / FPS) await page.evaluate((v) => window.seek(v), t); // avance séquentielle
      await page.evaluate((v) => window.seek(v), ts);
      last = ts;
      await page.screenshot({ path: path.join(a1, `t${ts.toFixed(2).padStart(6, '0')}.png`) });
    }
  } else if (mode === 'video') {
    const [i0, i1] = rest.map(Number);
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p',
      '-profile:v', 'high', '-level', '5.2', '-g', '60', '-bf', '2', '-x264-params', 'threads=2',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', a1],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    for (let f = 0; f < i0; f++) await page.evaluate((v) => window.seek(v), f / FPS); // état cohérent avant la 1re image
    const t0 = Date.now();
    for (let f = i0; f < i1; f++) {
      await page.evaluate((v) => window.seek(v), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if ((f - i0) % 60 === 0) console.log(`[${path.basename(a1)}] image ${f}/${i1} — ${((f - i0 + 1) / ((Date.now() - t0) / 1000)).toFixed(2)} img/s`);
    }
    ff.stdin.end();
    await done;
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
