/* Digitalux — présentation du projet site web de Group Nimba Ressources Company SA (GNRC-SA) réalisé par Digitalux,
   9:16 (1080×1920 CSS px, rendu ×2 = 2160×3840).
   Toute l'animation tient dans une timeline GSAP en pause : window.seek(t) affiche l'image exacte à t secondes.
   Les temps "VO" proviennent de la transcription mot à mot de la voix off (scripts/vo_nimba.json).
   Les écrans montrés sont des captures réelles du site group.nimba-ressources-company.com (assets/nimba/), intégrées sans retouche. */
(async () => {
  await Promise.all([
    document.fonts.load('800 100px Archivo'), document.fonts.load('700 100px Archivo'),
    document.fonts.load('400 40px Inter'), document.fonts.load('500 40px Inter'),
    document.fonts.load('600 40px Inter'), document.fonts.load('700 40px Inter'),
  ]);
  await document.fonts.ready;

  // ── Palette de la charte ───────────────────────────────────────────────
  const NAVY = '#102766', NIGHT = '#0F1A3D', GREEN = '#4CFFA9', GDEEP = '#0B7A54', MINT = '#E9FFF4';
  const CLOUD = '#EEF1F6', BORDER = '#D9DFE9', SLATE = '#5B6478', WHITE = '#FFFFFF', ALERT = '#F5A524';
  const W = (a) => `rgba(255,255,255,${a})`;
  const SL = (a) => `rgba(91,100,120,${a})`;

  const stage = document.getElementById('stage');
  const O = 0.5;                 // la voix off démarre à 0,5 s dans la vidéo
  const T = (t) => t + O;        // temps VO → temps vidéo
  const DUR = T(65.4);
  const tl = gsap.timeline({ paused: true });
  const SFX = [];
  const sfx = (name, t, gain = 1) => SFX.push({ name, t: Math.round(t * 1000) / 1000, gain });

  // ── Petits constructeurs ───────────────────────────────────────────────
  function D(p, cls, css, html) {
    const e = document.createElement('div');
    if (cls) e.className = cls;
    if (css) e.style.cssText = css;
    if (html != null) e.innerHTML = html;
    p.appendChild(e);
    return e;
  }
  const G = (p, x, y, w, h, css = '') => D(p, 'a', `left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}`);
  const R = (p, x, y, w, h, bg, r = 10, css = '') =>
    D(p, 'r', `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};border-radius:${r}px;${css}`);
  function I(p, name, x, y, size, color, sw = 2, css = '', fill = 'none') {
    const e = D(p, 'ic', `left:${x}px;top:${y}px;width:${size}px;height:${size}px;color:${color};${css}`);
    e.innerHTML = `<svg viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
    return e;
  }
  const iconSvg = (name, size, color, sw = 2) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="display:block">${ICONS[name]}</svg>`;
  function SVG(p, x, y, w, h, inner, css = '') {
    const d = G(p, x, y, w, h, css);
    d.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible;display:block">${inner}</svg>`;
    return d;
  }
  function prepDraw(path) {
    const L = path.getTotalLength();
    path.style.strokeDasharray = `${L} ${L + 20}`;
    path.style.strokeDashoffset = L;
    return L;
  }
  // Scènes : fonds unis de la charte (sans motif, à la demande du client pour cette vidéo)
  const scene = (cls, css = '') => D(stage, 'scene ' + cls, css);

  // Logo officiel (négatif) : symbole et mot-symbole animés séparément, tracés intacts.
  let clipN = 0;
  function logoNeg(p, x, y, w, key = 'neg') {
    const L = LOGOS[key];
    const [vx, vy, vw, vh] = L.vb.split(/\s+/).map(Number);
    const h = (w * vh) / vw;
    const id = 'lgclip' + ++clipN;
    const e = D(p, 'logo a', `left:${x}px;top:${y}px;width:${w}px;height:${h}px`);
    e.innerHTML = `<svg viewBox="${L.vb}" style="overflow:visible"><defs><clipPath id="${id}"><rect class="lg-clip" x="${vx}" y="${vy}" width="0" height="${vh}"/></clipPath></defs>` +
      L.paths[0].replace('<path', '<path class="lg-sym"') +
      `<g clip-path="url(#${id})">` + L.paths[1].replace('<path', '<path class="lg-word"') + '</g></svg>';
    const sym = e.querySelector('.lg-sym'), word = e.querySelector('.lg-word'), rect = e.querySelector('.lg-clip');
    const bb = word.getBBox();
    rect.setAttribute('x', bb.x - 4); rect.setAttribute('y', bb.y - 6); rect.setAttribute('height', bb.height + 12);
    gsap.set(sym, { opacity: 0, scale: 0.88, transformOrigin: '50% 50%' });
    gsap.set(word, { x: -26 });
    return { e, sym, word, rect, ww: bb.width + 8 };
  }
  function logoReveal(L, t) {
    tl.to(L.sym, { opacity: 1, scale: 1, duration: 1.0, ease: 'expo.out' }, t);
    tl.to(L.rect, { attr: { width: L.ww }, duration: 0.85, ease: 'power3.inOut' }, t + 0.22);
    tl.to(L.word, { x: 0, duration: 1.05, ease: 'expo.out' }, t + 0.22);
    sfx('logo', t, 1);
  }
  // Titres en mots masqués
  function title(p, x, y, size, lines, o = {}) {
    const e = D(p, 'a ' + (o.base || 'disp'), `left:${x}px;top:${y}px;font-size:${size}px;width:${o.w || 920}px;color:${o.color || WHITE};${o.css || ''}`);
    lines.forEach((line) => {
      const l = D(e, 'line');
      line.forEach((w, i) => {
        const [txt, cls] = Array.isArray(w) ? w : [w, ''];
        const s = document.createElement('span');
        s.className = 'word ' + cls;
        s.textContent = txt;
        l.appendChild(s);
        if (i < line.length - 1) l.appendChild(document.createTextNode(' '));
      });
    });
    const words = [...e.querySelectorAll('.word')];
    gsap.set(words, { yPercent: 118 });
    return { e, words };
  }
  function wordsIn(t, times, dur = 0.7) {
    t.words.forEach((w, i) => tl.to(w, { yPercent: 0, duration: dur, ease: 'expo.out' }, Array.isArray(times) ? times[i] : times + i * 0.08));
  }
  const wordsOut = (t, at) => tl.to(t.words, { yPercent: -118, duration: 0.36, ease: 'power3.in', stagger: 0.025 }, at);

  // Transition « élan » : découpe inclinée à 12° (inclinaison du D) + filet vert
  function wipe(sc, t, dur = 0.62) {
    const band = D(stage, 'band');
    const o = { x: 1600 };
    tl.to(o, {
      x: -90, duration: dur, ease: 'power3.inOut',
      onUpdate: () => {
        sc.style.setProperty('--x', o.x.toFixed(2));
        band.style.transform = `translateX(${(o.x - 204 - 15).toFixed(2)}px) skewX(-12deg)`;
      },
    }, t);
    sfx('whoosh', t, 1);
  }
  const hideAfter = (sc, t) => tl.set(sc, { display: 'none' }, t);


  // ── Briques propres à cette vidéo ──────────────────────────────────────
  const ERROR = '#E5484D';

  // Bulle d'annotation centrée sur cx
  function tip(p, cx, y, html, css) {
    const e = D(p, 'a', `top:${y}px;display:flex;align-items:center;gap:10px;height:56px;padding:0 22px;border-radius:28px;white-space:nowrap;font:600 26px Inter;${css}`, html);
    e.style.left = (cx - e.offsetWidth / 2).toFixed(1) + 'px';
    return e;
  }
  const popIn = (e, t, s = 0.4) => { gsap.set(e, { scale: s, opacity: 0 }); tl.to(e, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2.2)' }, t); };
  const fadeUp = (e, t, d = 0.7) => { gsap.set(e, { opacity: 0, y: 20 }); tl.to(e, { opacity: 1, y: 0, duration: d, ease: 'expo.out' }, t); };
  const fadeOut = (e, t) => tl.to(e, { opacity: 0, y: -16, duration: 0.35, ease: 'power2.in' }, t);
  function smooth(pts) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)}, ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)}, ${p2[0]} ${p2[1]}`;
    }
    return d;
  }
  // ── Captures réelles du site du client ─────────────────────────────────
  const DECODES = [];
  // Image d'une capture : largeur w, hauteur proportionnelle (ou imposée)
  function shot(p, name, x, y, w, css = '') {
    const im = document.createElement('img');
    im.src = IMGS[name];
    im.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:auto;display:block;${css}`;
    p.appendChild(im);
    DECODES.push(im.decode());
    return im;
  }
  // Téléphone générique : écran de sw × sh px, coins arrondis, îlot central
  function phone(p, x, y, sw, sh) {
    const b = 13;
    const e = G(p, x, y, sw + 2 * b, sh + 2 * b, `background:${NIGHT};border-radius:${sw * 0.16 + b}px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.10),0 40px 90px rgba(10,20,50,.35),0 8px 24px rgba(10,20,50,.2)`);
    const scr = G(e, b, b, sw, sh, `background:#fff;border-radius:${sw * 0.16}px;overflow:hidden`);
    R(e, b + sw / 2 - sw * 0.15, b + 14, sw * 0.3, sw * 0.075, NIGHT, sw * 0.04, 'z-index:5');
    return { e, scr, sw, sh };
  }
  // Fenêtre de navigateur : barre d'adresse, zone de page de w × h px
  function browser(p, x, y, w, h, url = 'group.nimba-ressources-company.com') {
    const bar = 64;
    const e = G(p, x, y, w, h + bar, `background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 30px 80px rgba(10,20,50,.28),0 6px 20px rgba(10,20,50,.14)`);
    const tb = G(e, 0, 0, w, bar, `background:${CLOUD};border-bottom:1px solid ${BORDER}`);
    ['#E5484D', ALERT, GDEEP].forEach((c, i) => R(tb, 24 + i * 24, 25, 14, 14, c, 7));
    const ub = G(tb, 112, 13, Math.min(640, w - 150), 38, 'background:#fff;border-radius:19px;display:flex;align-items:center;gap:10px;padding:0 18px');
    ub.innerHTML = iconSvg('lock', 18, SLATE, 2.2) + `<span style="font:500 21px Inter;color:${NAVY}">${url}</span>`;
    const page = G(e, 0, bar, w, h, 'overflow:hidden;background:#fff');
    return { e, page, w, h };
  }

  // ── Mise en page commune ───────────────────────────────────────────────
  // Téléphone qui affiche la capture mobile `name` (390 px CSS de large), défilée à `y0` (px CSS de la page).
  // `cont` défile avec la page : les repères qu'on y pose suivent le défilement (coordonnées de page × k).
  function phonePage(p, name, x, y, sw, y0 = 0) {
    const sh = Math.round(sw * 844 / 390);
    const P = phone(p, x, y, sw, sh);
    const k = sw / 390;                    // px CSS de page → px écran
    const SB = 46 * k;                     // barre d'état
    const cont = G(P.scr, 0, SB, sw, 10);
    const im = shot(cont, name, 0, 0, sw);
    gsap.set(cont, { y: -y0 * k });
    const sb = G(P.scr, 0, 0, sw, SB, 'background:#101010;z-index:4');
    D(sb, 'a', `left:${30 * k}px;top:${14 * k}px;font:600 ${15 * k}px Inter;color:#fff`, '9:41');
    R(sb, sw - 52 * k, 17 * k, 26 * k, 12 * k, '#fff', 3 * k);
    return { ...P, cont, im, k, scrollTo: (yy, t, d = 0.9, ease = 'power3.inOut') => tl.to(cont, { y: -yy * k, duration: d, ease }, t) };
  }
  // Tablette qui affiche la capture tablette `name` (834 px CSS de large)
  function tabletPage(p, name, x, y, sw, y0 = 0) {
    const sh = Math.round(sw * 1194 / 834), b = 12;
    const e = G(p, x, y, sw + 2 * b, sh + 2 * b, `background:${NIGHT};border-radius:${sw * 0.06 + b}px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.10),0 40px 90px rgba(10,20,50,.35),0 8px 24px rgba(10,20,50,.2)`);
    const scr = G(e, b, b, sw, sh, `background:#101010;border-radius:${sw * 0.06}px;overflow:hidden`);
    const k = sw / 834;
    const cont = G(scr, 0, 0, sw, 10);
    shot(cont, name, 0, 0, sw);
    gsap.set(cont, { y: -y0 * k });
    return { e, scr, cont, k, sw, sh, scrollTo: (yy, t, d = 0.9, ease = 'power3.inOut') => tl.to(cont, { y: -yy * k, duration: d, ease }, t) };
  }
  // Navigateur qui affiche la capture ordinateur `name` (1440 px CSS de large), défilée à `y0`.
  // `cam` porte les zooms (vx, vy : coin haut gauche visé, en px CSS de la fenêtre), `cont` défile.
  function browserPage(p, name, x, y, w, h, y0 = 0, url) {
    const B = browser(p, x, y, w, h, url);
    const k = w / 1440;
    const cam = G(B.page, 0, 0, w, h);
    gsap.set(cam, { transformOrigin: '0 0' });
    const cont = G(cam, 0, 0, w, 10);
    const im = shot(cont, name, 0, 0, w);
    gsap.set(cont, { y: -y0 * k });
    return {
      ...B, cam, cont, im, k,
      scrollTo: (yy, t, d = 0.9, ease = 'power3.inOut') => tl.to(cont, { y: -yy * k, duration: d, ease }, t),
      zoom: (vx, vy, s, t, d = 0.9, ease = 'power3.inOut') => tl.to(cam, { scale: s, x: -vx * k * s, y: -vy * k * s, duration: d, ease }, t),
    };
  }
  // Nouvelle page affichée dans le même navigateur (fondu), avec bandeau d'en-tête net en option
  function pageLayer(BP, name, hdr) {
    const lay = G(BP.cam, 0, 0, BP.w, 10);
    shot(lay, name, 0, 0, BP.w);
    if (hdr) shot(lay, hdr, 0, 0, BP.w);
    gsap.set(lay, { opacity: 0 });
    return lay;
  }
  // Cadre de mise en avant (anneau vert) posé sur une zone de l'écran
  function ring(p, x, y, w, h, r = 18) {
    const e = G(p, x, y, w, h, `border-radius:${r}px;box-shadow:0 0 0 4px ${GREEN},0 0 0 12px rgba(76,255,169,.22);z-index:6`);
    gsap.set(e, { opacity: 0, scale: 1.06 });
    return e;
  }
  const ringIn = (e, t) => tl.to(e, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, t);
  const ringOut = (e, t) => tl.to(e, { opacity: 0, duration: 0.3 }, t);
  // Surlignage vert translucide (marqueur) qui se déroule de gauche à droite (fonds clairs)
  function mark(p, x, y, w, h) {
    const e = R(p, x, y, w, h, 'rgba(76,255,169,.42)', 4, 'transform-origin:0 50%;mix-blend-mode:multiply;z-index:3');
    gsap.set(e, { scaleX: 0 });
    return e;
  }
  const markIn = (e, t, d = 0.45) => tl.to(e, { scaleX: 1, duration: d, ease: 'power2.inOut' }, t);
  // Soulignement vert (fonds sombres du site)
  function uline(p, x, y, w, h = 4) {
    const e = R(p, x, y, w, h, GREEN, h / 2, `transform-origin:0 50%;z-index:3;box-shadow:0 0 10px rgba(76,255,169,.55)`);
    gsap.set(e, { scaleX: 0 });
    return e;
  }
  // Étiquette arrondie (icône + texte)
  function tag(p, x, y, ic, txt, onDark, right, size = 30) {
    const h = size * 2.4;
    const e = D(p, 'a', `top:${y}px;display:flex;align-items:center;gap:12px;height:${h}px;padding:0 ${size * 0.9}px;border-radius:${h / 2}px;white-space:nowrap;font:600 ${size}px Inter;` +
      (onDark ? `background:${GREEN};color:${NAVY};box-shadow:0 12px 30px rgba(0,0,0,.28)` : `background:#fff;color:${NAVY};box-shadow:0 0 0 2px ${BORDER},0 14px 34px rgba(16,39,102,.12)`),
      iconSvg(ic, size * 1.15, onDark ? NAVY : GDEEP, 2.2) + txt);
    e.style.left = (right ? x - e.offsetWidth : x) + 'px';
    return e;
  }
  // Étiquette « verre » pour fonds sombres : fond translucide, icône verte, texte blanc
  function glassTag(p, y, ic, txt, size = 30) {
    const h = size * 2.4;
    return D(p, 'a', `top:${y}px;display:flex;align-items:center;gap:12px;height:${h}px;padding:0 ${size * 0.85}px;border-radius:${h / 2}px;white-space:nowrap;font:600 ${size}px Inter;color:#fff;background:${W(0.1)};box-shadow:inset 0 0 0 2px ${W(0.16)}`,
      iconSvg(ic, size * 1.15, GREEN, 2.2) + txt);
  }
  // Centre horizontalement une rangée d'éléments déjà créés
  function centerRow(els, gap = 18) {
    const tw = els.reduce((s, e) => s + e.offsetWidth, 0) + gap * (els.length - 1);
    let x = (1080 - tw) / 2;
    els.forEach((e) => { e.style.left = x + 'px'; x += e.offsetWidth + gap; });
    return els;
  }
  // Pointeur de souris (pointe en x, y) et onde de clic
  function cursor(p, x, y, size = 58) {
    const e = I(p, 'mouse-pointer-2', x - size * 0.18, y - size * 0.18, size, NIGHT, 1.5, 'z-index:30;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))', WHITE);
    gsap.set(e, { opacity: 0 });
    e.moveTo = (xx, yy, t, d = 0.7) => tl.to(e, { left: xx - size * 0.18, top: yy - size * 0.18, duration: d, ease: 'power3.inOut' }, t);
    return e;
  }
  function clickAt(p, x, y, t) {
    const c = D(p, 'a', `left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;border:4px solid ${GREEN};z-index:29`);
    gsap.set(c, { opacity: 0 });
    tl.fromTo(c, { opacity: 1, scale: 0.3 }, { opacity: 0, scale: 1.7, duration: 0.6, ease: 'power2.out', immediateRender: false }, t);
    sfx('click', t, 0.9);
  }

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 1 — « Transformer les ressources en opportunités, construire aujourd'hui
  //            les fondations du développement de demain. »
  // ═════════════════════════════════════════════════════════════════════
  const s1 = scene('dark', '--x:-100');
  const h1 = D(s1, 'halo', 'left:-200px;top:700px;width:1480px;height:1480px');
  tl.fromTo(h1, { x: 0, y: 0, scale: 0.9 }, { x: 60, y: -60, scale: 1, duration: 6, ease: 'none' }, 0);
  const tA = title(s1, 80, 190, 74, [['Transformer', 'les'], ['ressources', 'en'], [['opportunités,', 'g']]]);
  wordsIn(tA, [T(0.0), T(0.6), T(0.7), T(1.18), T(1.42)], 0.7);
  const tA2 = title(s1, 80, 470, 44, [['construire', "aujourd'hui", 'les'], ['fondations', 'du', 'développement'], ['de', ['demain.', 'g']]], { base: 'h2' });
  wordsIn(tA2, [T(2.54), T(3.08), T(3.72), T(3.94), T(4.40), T(4.60), T(5.04), T(5.24)], 0.6);
  // Ressources (alvéoles) qui deviennent des opportunités
  const HR = 60, HC = [540, 880], HD = HR * Math.sqrt(3);
  const HEX = [[0, 0], [HD, 0], [-HD, 0], [HD / 2, HR * 1.5], [-HD / 2, HR * 1.5], [HD / 2, -HR * 1.5], [-HD / 2, -HR * 1.5]];
  const hexPath = (cx, cy, r) => 'M' + [0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' L') + ' Z';
  const hx = SVG(s1, 0, 0, 1080, 1920, HEX.map(([dx, dy]) => `<path class="hx" d="${hexPath(HC[0] + dx, HC[1] + dy, HR - 6)}" fill="rgba(76,255,169,0)" stroke="${W(0.4)}" stroke-width="4" stroke-linejoin="round"/>`).join(''));
  const hxs = [...hx.querySelectorAll('.hx')];
  hxs.forEach((h, i) => { prepDraw(h); tl.to(h, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out' }, 0.2 + i * 0.12); });
  [0.3, 0.7, 1.0].forEach((t) => sfx('tick', t, 0.3));
  sfx('swell', 0.05, 0.45);
  tl.to(hxs, { stroke: GREEN, fill: 'rgba(76,255,169,.16)', duration: 0.45, stagger: 0.06, ease: 'power1.out' }, T(1.42));
  const spk = I(s1, 'sparkles', HC[0] - 34, HC[1] - 34, 68, GREEN, 2);
  popIn(spk, T(1.5), 0.3);
  sfx('chime', T(1.45), 0.6);
  // Construire : axe, fondations, développement, croissance
  const ax = SVG(s1, 0, 0, 1080, 1920, `<line class="ax" x1="540" y1="${HC[1] + 150}" x2="540" y2="1540" stroke="${W(0.35)}" stroke-width="3" stroke-dasharray="10 12"/>`);
  gsap.set(ax, { clipPath: 'inset(0 0 100% 0)' });
  tl.to(ax, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'power2.inOut' }, T(2.54));
  sfx('whoosh_s', T(2.54), 0.4);
  const slabA = R(s1, 170, 1580, 740, 34, W(0.16), 10);
  const slabB = R(s1, 210, 1548, 660, 30, GREEN, 8);
  gsap.set([slabA, slabB], { scaleX: 0 });
  tl.to(slabA, { scaleX: 1, duration: 0.6, ease: 'expo.out' }, T(3.94));
  tl.to(slabB, { scaleX: 1, duration: 0.6, ease: 'expo.out' }, T(4.04));
  sfx('snap', T(3.96), 0.5);
  const BARS = [[262, 96], [382, 150], [502, 206], [622, 268], [742, 340]];
  BARS.forEach(([x, hh], i) => {
    const b = R(s1, x, 1548 - hh, 76, hh, i === 4 ? GREEN : W(0.88), 10, 'transform-origin:50% 100%');
    gsap.set(b, { scaleY: 0 });
    tl.to(b, { scaleY: 1, duration: 0.6, ease: 'expo.out' }, T(4.6) + i * 0.08);
  });
  sfx('pop', T(4.62), 0.5);
  const arw = SVG(s1, 0, 0, 1080, 1920,
    `<path class="ar" d="${smooth([[230, 1400], [420, 1338], [560, 1278], [700, 1204], [860, 1104]])}" fill="none" stroke="${GREEN}" stroke-width="9" stroke-linecap="round"/>` +
    `<path class="ah" d="M820 1098 L866 1100 L852 1144" fill="none" stroke="${GREEN}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`);
  const ar = arw.querySelector('.ar'), ah = arw.querySelector('.ah');
  prepDraw(ar);
  gsap.set(ah, { opacity: 0 });
  tl.to(ar, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, T(5.2));
  tl.to(ah, { opacity: 1, duration: 0.15 }, T(5.72));
  sfx('rise', T(5.0), 0.6);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 2 — « Découvrez Group Nimba Ressources Company SA, une société guinéenne
  //            portée par une vision souveraine et panafricaine. » (accueil réel du site)
  // ═════════════════════════════════════════════════════════════════════
  const s2 = scene('light');
  const sur2 = D(s2, 'a sur', `left:80px;top:150px;color:${GDEEP}`, 'Projet web · Réalisation Digitalux');
  fadeUp(sur2, T(5.95), 0.6);
  const tB = title(s2, 80, 196, 76, [['Découvrez']], { color: NAVY });
  wordsIn(tB, [T(6.0)]);
  const nm = title(s2, 80, 300, 50, [['Group', ['Nimba', 'gd'], 'Ressources'], ['Company', 'SA']], { base: 'h2', color: NAVY });
  wordsIn(nm, [T(6.5), T(6.78), T(7.26), T(7.52), T(7.86)], 0.6);
  const BP2 = browserPage(s2, 'd_home', 60, 470, 960, 740, 0);
  gsap.set(BP2.e, { opacity: 0, y: 160 });
  tl.to(BP2.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(6.0));
  gsap.set(BP2.cam, { transformOrigin: '50% 40%' });
  tl.fromTo(BP2.cam, { scale: 1 }, { scale: 1.035, duration: 6.4, ease: 'none', immediateRender: false }, T(6.2));
  sfx('whoosh_s', T(6.0), 0.5);
  const k2 = BP2.k;
  // Le nom, la localisation et la vision soulignés dans la page réelle
  markIn(uline(BP2.cont, 156 * k2, 180 * k2, 309 * k2, 3), T(6.5), 1.5);
  markIn(uline(BP2.cont, 128 * k2, 990 * k2, 208 * k2, 3), T(8.96), 0.7);
  markIn(uline(BP2.cont, 240 * k2, 607 * k2, 284 * k2, 4), T(10.66), 1.2);
  sfx('tick', T(8.96), 0.4); sfx('tick', T(10.66), 0.4);
  const t2a = tag(s2, 0, 1330, 'map-pin', 'Société guinéenne', false, false, 30);
  const t2b = tag(s2, 0, 1440, 'landmark', 'Vision souveraine', false, false, 30);
  const t2c = tag(s2, 0, 1440, 'globe', 'Panafricaine', false, false, 30);
  centerRow([t2a]); centerRow([t2b, t2c], 20);
  [[t2a, T(9.24)], [t2b, T(10.86)], [t2c, T(11.68)]].forEach(([e, t]) => { popIn(e, t, 0.5); sfx('pop', t, 0.6); });
  wipe(s2, T(5.75));
  hideAfter(s1, T(6.45));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 3 — « À travers 5 secteurs stratégiques, le groupe ambitionne de contribuer à la transformation
  //            de l'économie : industries et transformations, mines et ressources naturelles, énergies et
  //            infrastructures, agro-industries, technologies et innovations. »
  //            (section réelle « Cinq piliers » de la page d'accueil)
  // ═════════════════════════════════════════════════════════════════════
  const s3 = scene('dark');
  const h3 = D(s3, 'halo', 'left:-260px;top:900px;width:1500px;height:1500px');
  tl.fromTo(h3, { x: 0, y: 0 }, { x: 100, y: -80, duration: 14, ease: 'none' }, T(12.6));
  const t3a = title(s3, 80, 118, 40, [['À', 'travers']], { base: 'h2' });
  wordsIn(t3a, [T(12.76), T(12.88)], 0.6);
  const five = D(s3, 'a disp', `left:72px;top:150px;font-size:300px;line-height:1;color:${GREEN}`, '5');
  gsap.set(five, { opacity: 0, scale: 0.55, transformOrigin: '40% 70%' });
  tl.to(five, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.7)' }, T(13.14));
  sfx('pop', T(13.14), 0.9);
  const t3b = title(s3, 330, 222, 64, [['secteurs'], ['stratégiques']]);
  wordsIn(t3b, [T(13.44), T(13.82)]);
  const sur3 = D(s3, 'a sur', `left:80px;top:478px;color:${GREEN}`, "L'ambition du groupe");
  fadeUp(sur3, T(14.78), 0.6);
  const t3c = title(s3, 80, 520, 40, [['Contribuer', 'à', 'la', 'transformation'], ['de', ["l'économie", 'g']]], { base: 'h2' });
  wordsIn(t3c, [T(15.52), T(16.04), T(16.18), T(16.28), T(16.68), T(17.04)], 0.6);
  const BP3 = browserPage(s3, 'd_home', 60, 680, 960, 600, 2300);
  gsap.set(BP3.e, { opacity: 0, y: 140 });
  tl.to(BP3.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(12.9));
  BP3.scrollTo(2640, T(13.15), 1.1);
  sfx('whoosh_s', T(12.9), 0.5);
  const k3 = BP3.k;
  const PIL = [
    ['I', 'factory', 'Industries et<br>transformations', [104, 2871, 400, 304], T(18.04)],
    ['II', 'mountain', 'Mines et ressources<br>naturelles', [520, 2871, 400, 304], T(19.84)],
    ['III', 'zap', 'Énergies et<br>infrastructures', [936, 2871, 400, 304], T(21.68)],
    ['IV', 'leaf', 'Agro-industries', [104, 3192, 608, 304], T(23.6)],
    ['V', 'cpu', 'Technologies et<br>innovations', [728, 3192, 608, 304], T(25.2)],
  ];
  // Cartouche lisible sous le navigateur : numéro, icône et nom du pilier cité
  const cap = G(s3, 60, 1380, 960, 210, `background:${W(0.07)};border-radius:30px;box-shadow:inset 0 0 0 2px ${W(0.12)}`);
  gsap.set(cap, { opacity: 0, y: 30 });
  tl.to(cap, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(17.6));
  const dots = PIL.map(([n], i) => {
    const d = D(s3, 'a', `left:${268 + i * 112}px;top:1636px;width:96px;height:64px;border-radius:32px;display:flex;align-items:center;justify-content:center;font:800 28px Archivo;font-stretch:125%;color:${W(0.55)};background:${W(0.08)}`, n);
    gsap.set(d, { opacity: 0, y: 20 });
    tl.to(d, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' }, T(17.7) + i * 0.05);
    return d;
  });
  const rings3 = [];
  PIL.forEach(([n, ic, name, [x, y, w, h], t], i) => {
    const rg = ring(BP3.cont, x * k3, y * k3, w * k3, h * k3, 16);
    ringIn(rg, t);
    if (i < 4) ringOut(rg, PIL[i + 1][4] - 0.05);
    rings3.push(rg);
    const c = G(cap, 0, 0, 960, 210, 'overflow:hidden');
    const inner = G(c, 0, 0, 960, 210);
    D(inner, 'a disp', `left:40px;top:0;height:210px;width:170px;display:flex;align-items:center;justify-content:center;font-size:96px;line-height:1;color:${GREEN}`, n);
    R(inner, 226, 50, 2, 110, W(0.18), 1);
    const ib = R(inner, 262, 59, 92, 92, GREEN, 26);
    I(ib, ic, 20, 20, 52, NAVY, 2);
    D(inner, 'a h2', `left:384px;top:0;height:210px;width:550px;display:flex;align-items:center;font-size:42px;color:#fff`, name);
    gsap.set(inner, { yPercent: 100 });
    tl.to(inner, { yPercent: 0, duration: 0.55, ease: 'expo.out' }, t);
    if (i < 4) tl.to(inner, { yPercent: -100, duration: 0.35, ease: 'power3.in' }, PIL[i + 1][4] - 0.32);
    tl.to(dots[i], { background: GREEN, color: NAVY, duration: 0.3 }, t);
    sfx('pop', t, 0.6); sfx('tick', t + 0.08, 0.35);
  });
  // « … et innovations » : les cinq piliers s'allument ensemble
  rings3.slice(0, 4).forEach((rg) => ringIn(rg, T(25.98)));
  sfx('chime', T(26.0), 0.5);
  wipe(s3, T(12.6));
  hideAfter(s2, T(13.3));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 4 — « Pour donner à cette vision une dimension digitale, Digitalux a conçu une plateforme web
  //            institutionnelle moderne, professionnelle et accessible en français et en anglais. »
  // ═════════════════════════════════════════════════════════════════════
  const s4 = scene('light');
  const tC = title(s4, 80, 150, 60, [['Pour', 'donner', 'à'], ['cette', 'vision', 'une'], [['dimension', 'gd'], ['digitale', 'gd']]], { color: NAVY });
  wordsIn(tC, [T(26.94), T(27.08), T(27.3), T(27.42), T(27.56), T(27.82), T(28.04), T(28.36)]);
  wordsOut(tC, T(28.92));
  const L4 = logoNeg(s4, 80, 148, 330, 'pos');
  logoReveal(L4, T(29.31));
  const tC2 = title(s4, 80, 326, 54, [['a', 'conçu', 'une', 'plateforme'], ['web', ['institutionnelle', 'gd']]], { color: NAVY });
  wordsIn(tC2, [T(29.86), T(30.08), T(30.36), T(30.5), T(30.9), T(31.08)]);
  const BP4 = browserPage(s4, 'd_home', 60, 520, 960, 640, 0);
  gsap.set(BP4.e, { opacity: 0, y: 140 });
  tl.to(BP4.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(27.0));
  sfx('whoosh_s', T(27.0), 0.5);
  const k4 = BP4.k;
  const en4 = pageLayer(BP4, 'd_en');
  const T4 = [['sparkles', 'Moderne', 1290, T(31.98)], ['briefcase', 'Professionnelle', 1395, T(32.74)], ['languages', 'Accessible en français et en anglais', 1500, T(33.58)]];
  T4.forEach(([ic, txt, y, t]) => {
    const e = tag(s4, 60, y, ic, txt, false, false, 30);
    gsap.set(e, { opacity: 0, x: -40 });
    tl.to(e, { opacity: 1, x: 0, duration: 0.5, ease: 'expo.out' }, t);
    sfx('pop', t, 0.6);
  });
  // Sélecteur de langue FR / EN, agrandi dans une loupe
  const rgT = ring(BP4.cont, 1098 * k4, 35 * k4, 91 * k4, 33 * k4, 12);
  ringIn(rgT, T(33.62));
  const LX = 590, LY = 690, LW = 420, LH = 160, LZ = 3;
  const lens = G(s4, LX, LY, LW, LH, `border-radius:26px;box-shadow:0 0 0 6px #fff,0 0 0 9px ${GREEN},0 26px 60px rgba(10,20,50,.35);z-index:8`);
  const ptr = R(lens, 1144 * k4 + 60 - LX - 16, -22, 32, 32, '#fff', 4, `transform:rotate(45deg);box-shadow:-3px -3px 0 0 ${GREEN}`);
  const lin = G(lens, 0, 0, LW, LH, 'border-radius:26px;overflow:hidden;background:#101010');
  shot(lin, 'l_fr', -(1074 - 1040) * LZ, -25.5 * LZ, 220 * LZ);
  const lenEn = G(lin, 0, 0, LW, LH);
  shot(lenEn, 'l_en', -(1103 - 1069) * LZ, -25.5 * LZ, 220 * LZ);
  gsap.set(lenEn, { opacity: 0 });
  gsap.set(lens, { opacity: 0, scale: 0.6, transformOrigin: `${1144 * k4 + 60 - LX}px 0px` });
  tl.to(lens, { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.7)' }, T(33.72));
  sfx('pop', T(33.72), 0.7);
  const rgFR = G(lin, 93, 34, 108, 90, `border-radius:45px;box-shadow:0 0 0 4px ${GREEN},0 0 0 10px rgba(76,255,169,.25)`);
  gsap.set(rgFR, { opacity: 0, scale: 1.15 });
  tl.to(rgFR, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2)' }, T(34.36));
  tl.to(rgFR, { opacity: 0, duration: 0.25 }, T(34.85));
  sfx('tick', T(34.36), 0.5);
  const cur4 = cursor(s4, 960, 900);
  tl.to(cur4, { opacity: 1, duration: 0.25 }, T(34.4));
  cur4.moveTo(LX + 270, LY + 92, T(34.45), 0.55);
  clickAt(s4, LX + 270, LY + 92, T(35.04));
  tl.to([en4, lenEn], { opacity: 1, duration: 0.35, ease: 'power1.inOut' }, T(35.1));
  tl.to(cur4, { opacity: 0, duration: 0.25 }, T(35.5));
  wipe(s4, T(26.75));
  hideAfter(s3, T(27.45));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 5 — « Un espace pensé pour présenter l'identité du groupe, sa vision, ses missions,
  //            ses engagements et son positionnement stratégique. » (page réelle « À propos »)
  // ═════════════════════════════════════════════════════════════════════
  const s5 = scene('dark');
  const h5 = D(s5, 'halo', 'left:-300px;top:500px;width:1400px;height:1400px');
  tl.fromTo(h5, { x: 0, y: 0 }, { x: 120, y: -40, duration: 7, ease: 'none' }, T(35.6));
  const tD = title(s5, 80, 150, 58, [['Un', 'espace', 'pensé'], ['pour', 'présenter'], [["l'identité", 'g'], 'du', 'groupe']]);
  wordsIn(tD, [T(35.8), T(35.96), T(36.28), T(36.66), T(36.8), T(37.18), T(37.74), T(37.88)]);
  const BP5 = browserPage(s5, 'd_apropos', 60, 420, 960, 800, 0, 'group.nimba-ressources-company.com/fr/a-propos');
  gsap.set(BP5.e, { opacity: 0, y: 140 });
  tl.to(BP5.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(35.75));
  sfx('whoosh_s', T(35.75), 0.5);
  const k5 = BP5.k;
  BP5.scrollTo(700, T(37.05), 0.8);
  const rgId = ring(BP5.cont, 760 * k5, 1249 * k5, 576 * k5, 414 * k5, 16);
  ringIn(rgId, T(37.45)); ringOut(rgId, T(38.5));
  markIn(mark(BP5.cont, 326 * k5, 1012 * k5, 260 * k5, 24 * k5), T(38.56), 0.7);
  BP5.scrollTo(1860, T(39.12), 0.62, 'expo.inOut');
  const rgMi = ring(BP5.cont, 96 * k5, 2105 * k5, 1248 * k5, 286 * k5, 20);
  ringIn(rgMi, T(39.55)); ringOut(rgMi, T(40.3));
  BP5.scrollTo(5780, T(39.95), 0.75, 'expo.inOut');
  const rgEn = ring(BP5.cont, 96 * k5, 6030 * k5, 1248 * k5, 303 * k5, 20);
  ringIn(rgEn, T(40.55)); ringOut(rgEn, T(41.0));
  BP5.scrollTo(4600, T(40.85), 0.65, 'expo.inOut');
  const rgPo = ring(BP5.cont, 96 * k5, 4851 * k5, 1248 * k5, 640 * k5, 20);
  ringIn(rgPo, T(41.4));
  [T(37.1), T(39.12), T(39.95), T(40.85)].forEach((t) => sfx('whoosh_s', t, 0.3));
  const CH = [['id-card', 'Identité', T(37.38)], ['eye', 'Vision', T(38.56)], ['target', 'Missions', T(39.34)], ['shield-check', 'Engagements', T(40.14)], ['compass', 'Positionnement stratégique', T(41.04)]];
  const ch = CH.map(([ic, txt], i) => glassTag(s5, i < 3 ? 1330 : 1428, ic, txt, 28));
  centerRow(ch.slice(0, 3), 18); centerRow(ch.slice(3), 18);
  ch.forEach((e, i) => {
    gsap.set(e, { opacity: 0, y: 24 });
    tl.to(e, { opacity: 0.5, y: 0, duration: 0.5, ease: 'expo.out' }, T(36.4) + i * 0.06);
    const t = CH[i][2];
    tl.to(e, { opacity: 1, background: GREEN, color: NAVY, duration: 0.25 }, t);
    tl.to(e.querySelector('svg'), { attr: { stroke: NAVY }, duration: 0.25 }, t);
    if (i < 4) {
      tl.to(e, { background: W(0.1), color: '#fff', duration: 0.35 }, CH[i + 1][2] - 0.05);
      tl.to(e.querySelector('svg'), { attr: { stroke: GREEN }, duration: 0.35 }, CH[i + 1][2] - 0.05);
    }
    sfx('pop', t, 0.55);
  });
  wipe(s5, T(35.6));
  hideAfter(s4, T(36.3));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 6 — « Grâce à une navigation structurée, une expérience utilisateur optimisée et une adaptation
  //            aux différents écrans, le site facilite l'accès à l'information et renforce la présence
  //            digitale de l'entreprise. »
  // ═════════════════════════════════════════════════════════════════════
  const s6 = scene('light');
  const tE = title(s6, 80, 150, 60, [['Grâce', 'à', 'une'], ['navigation', ['structurée', 'gd']]], { color: NAVY });
  wordsIn(tE, [T(42.6), T(42.92), T(43.02), T(43.12), T(43.46)]);
  const BP6 = browserPage(s6, 'd_home', 60, 340, 960, 640, 0);
  shot(BP6.cont, 'h_fr', 0, 0, 960);                       // en-tête net pour le zoom
  gsap.set(BP6.e, { opacity: 0, y: 140, transformOrigin: '0 0' });
  tl.to(BP6.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(42.55));
  sfx('whoosh_s', T(42.55), 0.5);
  const k6 = BP6.k, ZX = 392, ZS = 2.55;
  BP6.zoom(ZX, 0, ZS, T(43.12), 0.9);
  // Survol du menu, entrée par entrée
  const NAV = [[409, 59], [497, 70], [595, 87], [710, 48], [785, 67], [881, 53]];
  const pill = G(BP6.cont, (NAV[0][0] - 10) * k6, 40 * k6, (NAV[0][1] + 20) * k6, 32 * k6, `border-radius:${16 * k6}px;background:rgba(76,255,169,.18);box-shadow:0 0 0 ${2 * k6}px ${GREEN};z-index:4`);
  gsap.set(pill, { opacity: 0 });
  tl.to(pill, { opacity: 1, duration: 0.25 }, T(43.5));
  const hov = [1, 2, 3, 4, 5, 1];
  hov.forEach((j, i) => {
    const t = i < 5 ? T(43.72) + i * 0.17 : T(44.82);
    tl.to(pill, { left: (NAV[j][0] - 10) * k6, width: (NAV[j][1] + 20) * k6, duration: 0.2, ease: 'power2.inOut' }, t);
    sfx('tap', t, 0.35);
  });
  const scr6 = (cx, cy) => [60 + (cx - ZX) * k6 * ZS, 404 + cy * k6 * ZS];
  const [nx, ny] = scr6(532, 56);
  const cur6 = cursor(s6, 470, 700);
  tl.to(cur6, { opacity: 1, duration: 0.25 }, T(44.5));
  cur6.moveTo(nx + 4, ny + 6, T(44.5), 0.6);
  clickAt(s6, nx + 4, ny + 6, T(45.18));
  const pil6 = pageLayer(BP6, 'd_piliers', 'h_pil');
  tl.to(pill, { opacity: 0, duration: 0.2 }, T(45.25));
  tl.to(pil6, { opacity: 1, duration: 0.3 }, T(45.3));
  tl.to(cur6, { opacity: 0, duration: 0.25 }, T(45.6));
  BP6.zoom(0, 0, 1, T(45.6), 0.9);
  sfx('whoosh_s', T(45.6), 0.35);
  // Adaptation aux écrans : ordinateur + mobile, même page
  tl.to(BP6.e, { scale: 0.66, x: -20, y: 70, duration: 0.9, ease: 'power3.inOut' }, T(46.6));
  const PH6 = phonePage(s6, 'm_piliers', 716, 300, 300, 0);
  gsap.set(PH6.e, { opacity: 0, x: 220 });
  tl.to(PH6.e, { opacity: 1, x: 0, duration: 0.9, ease: 'expo.out' }, T(46.8));
  sfx('whoosh_s', T(46.8), 0.5);
  PH6.scrollTo(560, T(48.9), 1.3);
  // Liste des bénéfices cités
  const CK = [['mouse-pointer-click', 'Expérience utilisateur optimisée', T(44.56)], ['monitor-smartphone', 'Adaptation aux différents écrans', T(46.72)],
    ['file-text', "Accès facilité à l'information", T(48.82)], ['trending-up', 'Présence digitale renforcée', T(51.16)]];
  CK.forEach(([ic, txt, t], i) => {
    const c = G(s6, 60, 1110 + i * 124, 960, 104, `background:#fff;border-radius:26px;box-shadow:0 0 0 2px ${BORDER},0 14px 34px rgba(16,39,102,.08)`);
    const ib = R(c, 20, 18, 68, 68, MINT, 20);
    I(ib, ic, 15, 15, 38, GDEEP, 2);
    D(c, 'a', `left:112px;top:0;height:104px;display:flex;align-items:center;font:700 33px Inter;color:${NAVY};white-space:nowrap`, txt);
    const ok = R(c, 960 - 84, 24, 56, 56, GREEN, 28);
    I(ok, 'check', 12, 12, 32, NAVY, 3);
    gsap.set(c, { opacity: 0, x: 60 });
    gsap.set(ok, { scale: 0 });
    tl.to(c, { opacity: 1, x: 0, duration: 0.55, ease: 'expo.out' }, t);
    tl.to(ok, { scale: 1, duration: 0.4, ease: 'back.out(2.4)' }, t + 0.25);
    sfx('pop', t, 0.6); sfx('tick', t + 0.25, 0.4);
  });
  tl.to(BP6.e, { y: 58, duration: 0.45, ease: 'power2.out' }, T(51.2));
  tl.to(PH6.e, { y: -12, duration: 0.45, ease: 'power2.out' }, T(51.2));
  tl.to(BP6.e, { y: 70, duration: 0.6, ease: 'power2.inOut' }, T(51.7));
  tl.to(PH6.e, { y: 0, duration: 0.6, ease: 'power2.inOut' }, T(51.7));
  wipe(s6, T(42.45));
  hideAfter(s5, T(43.15));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 7 — « Parce qu'une ambition forte mérite une présence digitale à sa hauteur. »
  // ═════════════════════════════════════════════════════════════════════
  const s7 = scene('dark');
  const d7 = D(s7, 'diag', 'left:720px;width:1000px');
  tl.fromTo(d7, { x: 800 }, { x: 0, duration: 1.3, ease: 'expo.out' }, T(52.95));
  const h7 = D(s7, 'halo', 'left:-20px;top:-200px;width:1120px;height:1120px');
  tl.fromTo(h7, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.out' }, T(53.0));
  const tG = title(s7, 0, 290, 64, [['Parce', "qu'une"], ['ambition', ['forte', 'g']], ['mérite', 'une', 'présence'], [['digitale', 'g'], 'à', 'sa'], [['hauteur.', 'g']]], { w: 1080, css: 'text-align:center' });
  wordsIn(tG, [T(53.02), T(53.26), T(53.44), T(53.7), T(54.18), T(54.68), T(54.8), T(55.1), T(55.66), T(55.72), T(55.86)], 0.7);
  // Le site sur ordinateur, tablette et téléphone
  const BR7 = browserPage(s7, 'd_home', 70, 740, 700, 440, 0);
  const TB7 = tabletPage(s7, 't_home', 560, 840, 270, 0);
  const PH7 = phonePage(s7, 'm_home', 800, 910, 200, 0);
  [[BR7.e, T(53.2)], [TB7.e, T(53.4)], [PH7.e, T(53.6)]].forEach(([e, t]) => {
    gsap.set(e, { opacity: 0, y: 140 });
    tl.to(e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, t);
  });
  sfx('swell', T(53.3), 0.5);
  wordsOut(tG, T(56.3));
  tl.to([BR7.e, TB7.e, PH7.e], { opacity: 0, y: 80, duration: 0.45, ease: 'power3.in', stagger: 0.05 }, T(56.2));
  sfx('whoosh_s', T(56.3), 0.4);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 8 — « Digitalux, le web pensé pour vos ambitions. Vous avez un projet de site web ?
  //            Demandez votre devis dès maintenant ! » (logo, slogan sous le logo, sans coordonnées)
  // ═════════════════════════════════════════════════════════════════════
  const L7 = logoNeg(s7, 240, 540, 600);
  logoReveal(L7, T(56.94));
  const slo = title(s7, 0, 868, 46, [['Le', 'web,', 'pensé'], ['pour', 'vos', ['ambitions.', 'g']]], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(slo, [T(57.72), T(57.92), T(58.2), T(58.76), T(58.9), T(59.06)], 0.6);
  const q7 = title(s7, 0, 1046, 40, [['Vous', 'avez', 'un', 'projet', 'de', 'site', 'web', '?']], { base: 'h2', w: 1080, css: `text-align:center;color:${W(0.92)}` });
  wordsIn(q7, [T(59.82), T(60.04), T(60.22), T(60.34), T(60.56), T(60.68), T(60.78), T(60.9)], 0.6);
  const ctaW = G(s7, 0, 1140, 1080, 128, 'display:flex;justify-content:center');
  const cta = D(ctaW, '', `position:relative;display:flex;align-items:center;gap:22px;height:128px;padding:0 60px;border-radius:30px;background:${GREEN};color:${NAVY};font:700 48px Inter;white-space:nowrap`,
    iconSvg('message-circle', 54, NAVY, 2.2) + '<span>Demandez votre devis</span>');
  const ctaRing = D(ctaW, 'a', `left:50%;top:0;height:128px;border-radius:34px;border:4px solid ${GREEN}`);
  const cwd = cta.offsetWidth;
  gsap.set(cta, { opacity: 0, scale: 0.86 });
  tl.to(cta, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' }, T(61.3));
  sfx('pop', T(61.3), 0.9);
  gsap.set(ctaRing, { width: cwd, x: -cwd / 2, opacity: 0 });
  [T(62.6), T(64.0)].forEach((t) => tl.fromTo(ctaRing, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.14, duration: 1.1, ease: 'power2.out', immediateRender: false }, t));
  const now = title(s7, 0, 1306, 44, [['dès', ['maintenant !', 'g']]], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(now, [T(62.24), T(62.44)], 0.6);
  wipe(s7, T(52.9));
  hideAfter(s6, T(53.6));

  // Symbole en bas à droite (règle vidéo de la charte) pendant les scènes sans grand logo
  const wm = D(stage, '', '');
  wm.id = 'wm';
  wm.innerHTML = `<svg viewBox="${LOGOS.sym.vb}" style="width:100%;height:100%;display:block">${LOGOS.sym.paths[0]}</svg>`;
  tl.to(wm, { opacity: 1, duration: 0.4 }, T(6.0));
  tl.to(wm, { opacity: 0, duration: 0.3 }, T(56.8));

  tl.set({}, {}, DUR);   // fixe la durée totale

  // Grille d'accords de la nappe (temps vidéo), calée sur les scènes
  window.MUSIC = [
    [0.0, [47, 54, 57, 61, 62]], [2.3, [43, 50, 54, 57, 59]], [4.2, [50, 54, 57, 61, 64]],
    [6.25, [49, 57, 61, 64, 69]], [8.4, [47, 54, 59, 62, 66]], [10.6, [43, 55, 59, 62, 66]],
    [13.1, [40, 55, 59, 62, 66]], [15.3, [50, 54, 57, 61, 64]], [17.5, [42, 57, 62, 64, 66]], [19.7, [43, 54, 59, 62, 69]],
    [21.9, [45, 57, 62, 64, 69]], [24.1, [47, 54, 57, 62, 66]],
    [27.25, [43, 54, 59, 62, 67]], [29.6, [50, 57, 62, 66, 69]], [31.8, [45, 57, 61, 64, 69]], [34.0, [43, 54, 59, 62, 69]],
    [36.1, [47, 54, 57, 62, 66]], [38.3, [43, 55, 59, 62, 66]], [40.5, [45, 57, 61, 64, 69]],
    [42.95, [50, 54, 57, 61, 64]], [45.2, [49, 57, 61, 64, 69]], [47.4, [47, 54, 59, 62, 66]], [49.6, [43, 54, 59, 62, 67]], [51.5, [45, 57, 62, 64, 69]],
    [53.4, [47, 54, 57, 62, 66]], [55.4, [43, 54, 59, 62, 67]],
    [57.44, [50, 57, 62, 66, 69]], [59.7, [43, 54, 59, 62, 69]], [61.8, [38, 50, 57, 61, 64, 66]],
  ];
  await Promise.all(DECODES);
  window.DUR = DUR;
  window.SFX = SFX.sort((a, b) => a.t - b.t);
  window.seek = (t) => { tl.seek(t, false); };
  window.__ready = true;
})();
