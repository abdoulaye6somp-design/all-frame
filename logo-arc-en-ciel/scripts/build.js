// Assemble les pages d'animation : gabarit + animation + GSAP + police Open Sans (base64) + calques du logo officiel.
//   node scripts/build.js   → build/logo.html (16:9) et build/logo_9x16.html (9:16)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const rd = (p, enc = 'utf8') => fs.readFileSync(path.join(root, p), enc);
const b64 = (p) => rd(p, null).toString('base64');

// Formats : scène en px CSS (rendue ×2), échelle du logo K, caméra de départ S0, slogan, filet, trajets des filets de lumière
const FORMATS = {
  '16x9': {
    file: 'logo.html', ratio: '16:9', W: 1920, H: 1080, K: 0.5, S0: 0.965,
    full: 'assets/source/logo_afrique_arc-en-ciel_guinee.png', FULL_PX: null,   // fichier d'origine (PNG sans perte), 1:1 en 4K
    SL_SIZE: 40, SL_LH: 50, GAP1: 64, GAP2: 34, FIL_W: 216,
    BG: 'ellipse 75% 80% at 50% 46%', NIGHT_ELL: 'ellipse 72% 78%',
    ROUTES: [
      [[1990, -70], [1790, 820], 430], [[2020, 650], [1660, 1010], 330], [[1830, 1160], [1560, 930], 270],
      [[1300, 1160], [1290, 1010], 220], [[990, 1160], [1060, 930], 300], [[620, 1130], [860, 1060], 400],
    ],
  },
  // 9:16 : le logo garde sa composition horizontale d'origine, réduit à 90 % (0,45 px CSS par px du fichier)
  // pour laisser plus que la zone de protection (≈ 100 px du fichier) de chaque côté.
  '9x16': {
    file: 'logo_9x16.html', ratio: '9:16', W: 1080, H: 1920, K: 0.45, S0: 1.06,
    full: 'assets/source/logo_afrique_arc-en-ciel_guinee_90pc.png', FULL_PX: [1800, 946],   // scripts/resize_logo.py, 1:1 en 4K
    SL_SIZE: 38, SL_LH: 48, GAP1: 60, GAP2: 32, FIL_W: 204,
    BG: 'ellipse 95% 60% at 50% 48%', NIGHT_ELL: 'ellipse 110% 70%',
    ROUTES: [
      [[1170, 360], [1090, 1520], 470], [[1180, 1380], [990, 1720], 360], [[1010, 2010], [905, 1660], 300],
      [[690, 2020], [765, 1700], 250], [[330, 2010], [525, 1650], 320], [[-90, 1720], [300, 1610], 430],
    ],
  },
};

const fontsCss = `@font-face{font-family:'Open Sans';font-style:normal;font-weight:600;
  src:url(data:font/woff2;base64,${b64('assets/fonts/open-sans-latin-600.woff2')}) format('woff2');}`;

// Calques issus de scripts/split_logo.py (pixels du logo officiel, non retouchés) + le logo entier pour la fin
const manifest = JSON.parse(rd('assets/layers/manifest.json'));
const layers = {};
for (const e of manifest.layers) layers[e.name] = 'data:image/png;base64,' + b64(`assets/layers/${e.name}.png`);

fs.mkdirSync(path.join(root, 'build'), { recursive: true });
for (const [key, f] of Object.entries(FORMATS)) {
  let html = rd('src/template.html');
  html = html.replaceAll('/*__W__*/', String(f.W)).replaceAll('/*__H__*/', String(f.H));
  html = html.replace('/*__BG__*/', f.BG).replace('/*__RATIO__*/', f.ratio);
  html = html.replace('/*__FONTS__*/', () => fontsCss);
  html = html.replace('/*__GSAP__*/', () => rd('src/gsap.min.js'));
  const full = `data:image/${path.extname(f.full).slice(1)};base64,` + b64(f.full);
  html = html.replace('/*__DATA__*/', () => `window.FORMAT=${JSON.stringify({ key, ...f })};window.MANIFEST=${JSON.stringify(manifest)};` +
    `window.LAYERS=${JSON.stringify(layers)};window.FULL=${JSON.stringify(full)};`);
  html = html.replace('/*__MAIN__*/', () => rd('src/logo.js'));
  fs.writeFileSync(path.join(root, 'build', f.file), html);
  console.log(`build/${f.file}`, (html.length / 1024).toFixed(0) + ' Ko', f.ratio, `${f.W * 2}×${f.H * 2}`);
}
