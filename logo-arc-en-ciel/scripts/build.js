// Assemble build/logo.html : gabarit + animation + GSAP + police Open Sans (base64) + calques du logo officiel.
//   node scripts/build.js
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const rd = (p, enc = 'utf8') => fs.readFileSync(path.join(root, p), enc);
const b64 = (p) => rd(p, null).toString('base64');

const fontsCss = `@font-face{font-family:'Open Sans';font-style:normal;font-weight:600;
  src:url(data:font/woff2;base64,${b64('assets/fonts/open-sans-latin-600.woff2')}) format('woff2');}`;

// Calques issus de scripts/split_logo.py (pixels du logo officiel, non retouchés)
const manifest = JSON.parse(rd('assets/layers/manifest.json'));
const layers = {};
for (const e of manifest.layers) layers[e.name] = 'data:image/png;base64,' + b64(`assets/layers/${e.name}.png`);

let html = rd('src/template.html');
html = html.replace('/*__FONTS__*/', () => fontsCss);
html = html.replace('/*__GSAP__*/', () => rd('src/gsap.min.js'));
html = html.replace('/*__DATA__*/', () => `window.MANIFEST=${JSON.stringify(manifest)};window.LAYERS=${JSON.stringify(layers)};`);
html = html.replace('/*__MAIN__*/', () => rd('src/logo.js'));

fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, 'build/logo.html'), html);
console.log('build/logo.html', (html.length / 1024).toFixed(0) + ' Ko', manifest.layers.length, 'calques');
