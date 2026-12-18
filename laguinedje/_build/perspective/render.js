// Rend la vue 3D en perspective (scene.html) en PNG via Chromium headless.
// Usage : node render.js <variant clair|sombre> <wall none|clair|sombre> <sortie.png> [largeur] [hauteur] [ry] [rx]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');   // dossier _build (pour ../paths.json)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const [variant = 'clair', wall = 'none', out = 'perspective.png', w = '2400', h = '2800', ry, rx] = process.argv.slice(2);

const server = http.createServer((req, res) => {
  const p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split('?')[0])));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.log('[erreur]', e.message));
  const params = new URLSearchParams({ variant, wall, w, h });
  if (ry) params.set('ry', ry); if (rx) params.set('rx', rx);
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/perspective/scene.html?${params}`);
  await page.waitForFunction(() => window.__done === true, null, { timeout: 600000 });
  const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
  fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  console.log('ok', out, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  await browser.close(); server.close();
});
