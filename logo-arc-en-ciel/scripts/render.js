// Rendu image par image des pages d'animation (facteur 2) :
//   FORMAT=16x9 (défaut) → build/logo.html, scène 1920×1080 → 3840×2160
//   FORMAT=9x16          → build/logo_9x16.html, scène 1080×1920 → 2160×3840
//   node scripts/render.js stills <dossier> <scale> t1 t2 ...    → PNG aux instants donnés (contrôle)
//   node scripts/render.js video <fichier.mp4> <scale> <i0> <i1> → images i0..i1-1, encodées en H.264
//   node scripts/render.js info                                   → durée + repères sonores (JSON)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const FPS = 30;
const FMT = { '16x9': ['logo.html', 1920, 1080], '9x16': ['logo_9x16.html', 1080, 1920] }[process.env.FORMAT || '16x9'];
if (!FMT) throw new Error('FORMAT inconnu : ' + process.env.FORMAT);
const page_url = 'file://' + path.resolve(__dirname, '../build', FMT[0]);

async function open(scale) {
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--font-render-hinting=none'] });
  const page = await browser.newPage({ viewport: { width: FMT[1], height: FMT[2] }, deviceScaleFactor: scale });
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
    const info = await page.evaluate(() => ({ dur: window.DUR, fps: 30, sfx: window.SFX }));
    console.log(JSON.stringify(info));
    await browser.close();
    return;
  }
  const scale = Number(a2);
  const { browser, page } = await open(scale);
  if (mode === 'stills') {
    fs.mkdirSync(a1, { recursive: true });
    for (const ts of rest.map(Number).sort((x, y) => x - y)) {
      await page.evaluate((v) => window.seek(v), ts);
      await page.screenshot({ path: path.join(a1, `t${ts.toFixed(2).padStart(5, '0')}.png`) });
    }
  } else if (mode === 'video') {
    const [i0, i1] = rest.map(Number);
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int', // RVB → YUV en BT.709 (sinon BT.601 par défaut)
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-pix_fmt', 'yuv420p',
      '-profile:v', 'high', '-level', '5.2', '-g', '30', '-bf', '2', '-x264-params', 'threads=2',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', a1],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    const t0 = Date.now();
    for (let f = i0; f < i1; f++) {
      await page.evaluate((v) => window.seek(v), f / FPS);
      const buf = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if ((f - i0) % 30 === 0) console.log(`[${path.basename(a1)}] image ${f}/${i1} — ${((f - i0 + 1) / ((Date.now() - t0) / 1000)).toFixed(2)} img/s`);
    }
    ff.stdin.end();
    await done;
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
