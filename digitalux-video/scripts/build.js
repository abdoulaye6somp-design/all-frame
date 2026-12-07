// Assemble build/<vidéo>.html : template + animation + GSAP + polices (base64) + logos officiels + icônes Lucide.
//   node scripts/build.js [presentation|janvier|priorites|rseg|nimba]   (par défaut : presentation)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const VIDEOS = { presentation: 'src/main.js', janvier: 'src/janvier.js', priorites: 'src/priorites.js', rseg: 'src/rseg.js', nimba: 'src/nimba.js', arc: 'src/arc.js' };
// Images propres à une vidéo (captures d'écran), intégrées en base64 dans window.IMGS
const IMAGES = { rseg: 'assets/rseg', nimba: 'assets/nimba', arc: 'assets/arc' };
const video = process.argv[2] || 'presentation';
if (!VIDEOS[video]) throw new Error('vidéo inconnue : ' + video + ' (' + Object.keys(VIDEOS).join(', ') + ')');
const rd = (p, enc = 'utf8') => fs.readFileSync(path.join(root, p), enc);

// Icônes Lucide : on garde uniquement le contenu interne du <svg>
const icons = {};
for (const f of fs.readdirSync(path.join(root, 'assets/icons'))) {
  const s = rd('assets/icons/' + f).replace(/<!--[\s\S]*?-->/g, '').trim();
  icons[f.replace(/\.svg$/, '')] = s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim();
}

// Logos officiels du kit : viewBox + chemins, sans aucune modification du tracé
function logo(file) {
  const s = rd('assets/logo/' + file);
  const vb = s.match(/viewBox="([^"]+)"/)[1];
  const paths = [...s.matchAll(/<path\b[^>]*?(?:\/>|>\s*<\/path>)/g)].map((m) => m[0]);
  return { vb, paths };
}
const logos = {
  neg: logo('Digitalux_logo_principal_negatif.svg'),
  pos: logo('Digitalux_logo_principal_couleur.svg'),
  sym: logo('Digitalux_symbole_couleur.svg'),
};

const font = (f) => 'data:font/woff2;base64,' + rd('assets/fonts/' + f, null).toString('base64');
const fontsCss = `
@font-face{font-family:'Archivo';font-style:normal;font-weight:100 900;font-stretch:62% 125%;
  src:url(${font('archivo-latin-wdth-normal.woff2')}) format('woff2');}
@font-face{font-family:'Inter';font-style:normal;font-weight:100 900;
  src:url(${font('inter-latin-wght-normal.woff2')}) format('woff2');}
`;

// Motif de fond fourni par Digitalux (scènes sombres)
const patternCss = `.pat{background-image:url(data:image/webp;base64,${rd('assets/bg/motif_fond.webp', null).toString('base64')})}`;

let html = rd('src/template.html');
html = html.replace('/*__FONTS__*/', () => fontsCss + patternCss);
html = html.replace('/*__GSAP__*/', () => rd('src/gsap.min.js'));
const imgs = {};
if (IMAGES[video]) {
  const mime = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };
  for (const f of fs.readdirSync(path.join(root, IMAGES[video]))) {
    const ext = f.split('.').pop();
    if (mime[ext]) imgs[f.replace(/\.[^.]+$/, '')] = `data:${mime[ext]};base64,` + rd(IMAGES[video] + '/' + f, null).toString('base64');
  }
}
html = html.replace('/*__DATA__*/', () => `window.ICONS=${JSON.stringify(icons)};window.LOGOS=${JSON.stringify(logos)};window.IMGS=${JSON.stringify(imgs)};`);
html = html.replace('/*__MAIN__*/', () => rd(VIDEOS[video]));

fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, `build/${video}.html`), html);
console.log(`build/${video}.html`, (html.length / 1024).toFixed(0) + ' Ko', Object.keys(icons).length, 'icônes', logos.neg.paths.length, 'chemins logo', Object.keys(imgs).length, 'images');
