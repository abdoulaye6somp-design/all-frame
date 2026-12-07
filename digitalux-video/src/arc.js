/* Digitalux — présentation du projet site web d'Afrique Arc-en-ciel Guinée (ONG) réalisé par Digitalux,
   9:16 (1080×1920 CSS px, rendu ×2 = 2160×3840).
   Toute l'animation tient dans une timeline GSAP en pause : window.seek(t) affiche l'image exacte à t secondes.
   Les temps "VO" proviennent de la transcription mot à mot de la voix off (scripts/vo_arc.json).
   Les écrans montrés sont des captures réelles du site www.arcenciel-guinee.org (assets/arc/), intégrées sans retouche. */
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
  const DUR = T(67.6);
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
  function browser(p, x, y, w, h, url = 'arcenciel-guinee.org') {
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
    const sb = G(P.scr, 0, 0, sw, SB, 'background:#fff;z-index:4');
    D(sb, 'a', `left:${30 * k}px;top:${14 * k}px;font:600 ${15 * k}px Inter;color:#111`, '9:41');
    R(sb, sw - 52 * k, 17 * k, 26 * k, 12 * k, '#111', 3 * k);
    return { ...P, cont, im, k, scrollTo: (yy, t, d = 0.9, ease = 'power3.inOut') => tl.to(cont, { y: -yy * k, duration: d, ease }, t) };
  }
  // Tablette qui affiche la capture tablette `name` (834 px CSS de large)
  function tabletPage(p, name, x, y, sw, y0 = 0) {
    const sh = Math.round(sw * 1194 / 834), b = 12;
    const e = G(p, x, y, sw + 2 * b, sh + 2 * b, `background:${NIGHT};border-radius:${sw * 0.06 + b}px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.10),0 40px 90px rgba(10,20,50,.35),0 8px 24px rgba(10,20,50,.2)`);
    const scr = G(e, b, b, sw, sh, `background:#fff;border-radius:${sw * 0.06}px;overflow:hidden`);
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
  // SCÈNE 1 — « Et si le digital devenait un véritable levier pour donner plus de visibilité
  //            aux organisations qui font avancer notre société ? »
  // ═════════════════════════════════════════════════════════════════════
  const s1 = scene('dark', '--x:-100');
  const h1 = D(s1, 'halo', 'left:-160px;top:760px;width:1400px;height:1400px');
  tl.fromTo(h1, { x: 0, y: 0, scale: 0.9 }, { x: 60, y: -60, scale: 1, duration: 7, ease: 'none' }, 0);
  const tA = title(s1, 80, 170, 64, [['Et', 'si', 'le', 'digital'], ['devenait', 'un'], ['véritable', ['levier', 'g']]]);
  wordsIn(tA, [T(0), T(0.16), T(0.34), T(0.46), T(0.86), T(1.32), T(1.42), T(1.9)], 0.7);
  const tA2 = title(s1, 80, 410, 44, [['pour', 'donner', 'plus', 'de'], [['visibilité', 'g'], 'aux', 'organisations'], ['qui', 'font', 'avancer'], ['notre', 'société', '?']], { base: 'h2' });
  wordsIn(tA2, [2.5, 2.7, 2.9, 3.24, 3.4, 3.98, 4.12, 4.44, 5.04, 5.26, 5.64, 5.86, 6.36].map(T), 0.6);
  // Le levier : appui, fléau, et l'organisation soulevée
  const PVX = 430, PVY = 1520;
  const gnd = R(s1, 120, 1620, 840, 4, W(0.18), 2);
  gsap.set(gnd, { scaleX: 0 });
  tl.to(gnd, { scaleX: 1, duration: 0.8, ease: 'expo.out' }, 0.2);
  const ful = SVG(s1, 0, 0, 1080, 1920, `<path d="M${PVX} ${PVY + 6} L${PVX - 62} 1620 L${PVX + 62} 1620 Z" fill="${W(0.14)}" stroke="${W(0.55)}" stroke-width="4" stroke-linejoin="round"/>`);
  gsap.set(ful, { opacity: 0, y: 30 });
  tl.to(ful, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, 0.35);
  const beam = G(s1, PVX - 280, PVY - 8, 760, 16, `background:${W(0.92)};border-radius:8px`);
  gsap.set(beam, { transformOrigin: '280px 8px', rotation: 9, opacity: 0 });
  tl.to(beam, { opacity: 1, duration: 0.4 }, 0.5);
  const org = R(beam, 595, -154, 150, 150, GREEN, 34, 'box-shadow:0 18px 50px rgba(0,0,0,.35)');
  I(org, 'heart-handshake', 33, 33, 84, NAVY, 2);
  gsap.set(org, { rotation: -9, transformOrigin: '50% 100%' });
  const push = I(s1, 'arrow-up', PVX - 262, 1350, 64, GREEN, 2.6);
  gsap.set(push, { opacity: 0, rotation: 180 });
  tl.to(push, { opacity: 1, duration: 0.25 }, T(1.75));
  tl.to(push, { y: 70, duration: 0.6, ease: 'power2.in' }, T(1.8));
  tl.to(push, { opacity: 0, duration: 0.3 }, T(2.45));
  tl.to(beam, { rotation: -12, duration: 1.0, ease: 'back.out(1.5)' }, T(1.95));
  tl.to(org, { rotation: 12, duration: 1.0, ease: 'back.out(1.5)' }, T(1.95));
  sfx('swell', 0.1, 0.4); sfx('snap', T(2.0), 0.5); sfx('rise', T(1.9), 0.5);
  // Visibilité : ondes autour de l'organisation, puis la société qui s'allume
  const OC = [PVX + 364, PVY - 164];
  const waves = SVG(s1, 0, 0, 1080, 1920, [0, 1, 2].map(() => `<circle class="wv" cx="${OC[0]}" cy="${OC[1]}" r="90" fill="none" stroke="${GREEN}" stroke-width="5" opacity="0"/>`).join(''));
  [...waves.querySelectorAll('.wv')].forEach((c, i) => {
    [T(3.4), T(5.0)].forEach((t0) => tl.fromTo(c, { attr: { r: 90 }, opacity: 0.85 }, { attr: { r: 560 }, opacity: 0, duration: 1.6, ease: 'power1.out', immediateRender: false }, t0 + i * 0.35));
  });
  sfx('chime', T(3.45), 0.55);
  const PPL = [[250, 820], [500, 760], [760, 800], [980, 900], [150, 1060], [330, 1200], [560, 1060], [1000, 1150], [190, 1400], [960, 1640]];
  const ppl = PPL.map(([x, y]) => {
    const c = D(s1, 'a', `left:${x - 34}px;top:${y - 34}px;width:68px;height:68px;border-radius:34px;background:${W(0.1)};box-shadow:inset 0 0 0 2px ${W(0.2)}`);
    I(c, 'users', 16, 16, 36, W(0.7), 2);
    gsap.set(c, { opacity: 0, scale: 0.5 });
    return c;
  });
  ppl.forEach((c, i) => tl.to(c, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' }, T(4.2) + i * 0.06));
  ppl.forEach((c, i) => {
    tl.to(c, { background: GREEN, boxShadow: `0 0 0 6px rgba(76,255,169,.22)`, duration: 0.35 }, T(5.86) + i * 0.05);
    tl.to(c.querySelector('svg'), { attr: { stroke: NAVY }, duration: 0.35 }, T(5.86) + i * 0.05);
  });
  sfx('pop', T(4.25), 0.4); sfx('chime', T(5.9), 0.5);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 2 — « Découvrez Afrique Arc-en-ciel Guinée, une ONG communautaire créée en 2007, engagée dans
  //            la défense des droits humains et la lutte contre le VIH et les infections sexuellement
  //            transmissibles. » (accueil réel du site : bandeau, puis texte « À propos »)
  // ═════════════════════════════════════════════════════════════════════
  const s2 = scene('light');
  const sur2 = D(s2, 'a sur', `left:80px;top:150px;color:${GDEEP}`, 'Projet web · Réalisation Digitalux');
  fadeUp(sur2, T(6.75), 0.6);
  const tB = title(s2, 80, 196, 76, [['Découvrez']], { color: NAVY });
  wordsIn(tB, [T(6.88)]);
  const nm = title(s2, 80, 300, 54, [['Afrique', ['Arc-en-ciel', 'gd']], ['Guinée']], { base: 'h2', color: NAVY });
  wordsIn(nm, [T(7.42), T(7.84), T(8.44)], 0.6);
  const BP2 = browserPage(s2, 'd_home', 60, 470, 960, 620, 0);
  gsap.set(BP2.e, { opacity: 0, y: 160 });
  tl.to(BP2.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(6.9));
  sfx('whoosh_s', T(6.9), 0.5);
  BP2.scrollTo(1150, T(8.95), 0.9);
  BP2.zoom(110, 40, 2.0, T(8.95), 1.0);
  sfx('whoosh_s', T(8.95), 0.3);
  const k2 = BP2.k;
  const M2 = [[400, 1306, 194, T(9.62), 0.5], [597, 1306, 91, T(10.22), 0.5], [270, 1331, 183, T(12.22), 0.6], [160, 1357, 56, T(14.26), 0.35], [494, 1331, 237, T(15.06), 0.8]];
  M2.forEach(([x, y, w, t, d]) => { markIn(mark(BP2.cont, x * k2, (y - 1) * k2, w * k2, 22 * k2), t, d); sfx('tick', t, 0.35); });
  const T2 = [['users', 'ONG communautaire', T(9.62)], ['calendar', 'Créée en 2007', T(10.7)], ['scale', 'Droits humains', T(12.72)], ['ribbon', 'Lutte contre le VIH et les IST', T(14.26)]];
  const t2 = T2.map(([ic, txt], i) => tag(s2, 0, i < 2 ? 1214 : 1318, ic, txt, false, false, 28));
  centerRow(t2.slice(0, 2), 20); centerRow(t2.slice(2), 20);
  t2.forEach((e, i) => { popIn(e, T2[i][2], 0.5); sfx('pop', T2[i][2], 0.55); });
  wipe(s2, T(6.6));
  hideAfter(s1, T(7.3));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 3 — « Depuis plus de 15 ans, l'organisation œuvre pour une société plus inclusive, où chaque
  //            personne bénéficie d'un accès équitable aux soins, aux services et au respect de sa dignité. »
  //            (page d'accueil mobile réelle : compteur « +15 Expériences », puis texte « À propos »)
  // ═════════════════════════════════════════════════════════════════════
  const s3 = scene('dark');
  const h3 = D(s3, 'halo', 'left:-300px;top:200px;width:1300px;height:1300px');
  tl.fromTo(h3, { x: 0, y: 0 }, { x: 100, y: 60, duration: 9.5, ease: 'none' }, T(16.8));
  const t3a = title(s3, 80, 350, 40, [['Depuis', 'plus', 'de']], { base: 'h2' });
  wordsIn(t3a, [T(17.04), T(17.28), T(17.46)], 0.6);
  const n15 = D(s3, 'a disp', `left:70px;top:398px;font-size:250px;line-height:1;color:${GREEN}`, '0');
  gsap.set(n15, { opacity: 0 });
  const cnt = { v: 0 };
  tl.to(n15, { opacity: 1, duration: 0.2 }, T(17.5));
  tl.to(cnt, { v: 15, duration: 0.9, ease: 'power2.out', onUpdate: () => { n15.textContent = String(Math.round(cnt.v)); } }, T(17.55));
  sfx('rise', T(17.5), 0.5);
  const t3b = title(s3, 80, 660, 60, [['ans']], { base: 'h2' });
  wordsIn(t3b, [T(17.86)]);
  const t3c = title(s3, 80, 800, 52, [['Une', 'société'], ['plus', ['inclusive', 'g']]]);
  wordsIn(t3c, [T(19.58), T(19.7), T(20.0), T(20.32)]);
  const PH3 = phonePage(s3, 'm_home', 600, 330, 400, 1200);
  gsap.set(PH3.e, { opacity: 0, x: 140 });
  tl.to(PH3.e, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' }, T(16.95));
  sfx('whoosh_s', T(16.95), 0.5);
  const k3 = PH3.k;
  const rg15 = ring(PH3.cont, 95 * k3, 1402 * k3, 200 * k3, 100 * k3, 16);
  ringIn(rg15, T(17.62)); ringOut(rg15, T(18.85));
  PH3.scrollTo(790, T(18.9), 1.0);
  markIn(mark(PH3.cont, 130 * k3, 963 * k3, 194 * k3, 20 * k3), T(19.98), 0.5);
  markIn(mark(PH3.cont, 20 * k3, 1008 * k3, 345 * k3, 20 * k3), T(22.72), 2.1);
  markIn(mark(PH3.cont, 20 * k3, 1031 * k3, 41 * k3, 20 * k3), T(25.62), 0.3);
  sfx('tick', T(20.0), 0.35); sfx('tick', T(22.72), 0.35);
  const sur3 = D(s3, 'a sur', `left:0;width:1080px;text-align:center;top:1290px;color:${GREEN}`, 'Un accès équitable');
  fadeUp(sur3, T(22.72), 0.6);
  const C3 = [['stethoscope', 'Aux soins', T(23.66)], ['hand-helping', 'Aux services', T(24.38)], ['shield-check', 'Au respect de sa dignité', T(25.8)]];
  const c3 = centerRow(C3.map(([ic, txt]) => glassTag(s3, 1345, ic, txt, 28)), 18);
  c3.forEach((e, i) => {
    const t = C3[i][2];
    gsap.set(e, { opacity: 0, y: 24 });
    tl.to(e, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' }, t);
    tl.to(e, { background: GREEN, color: NAVY, duration: 0.25 }, t + 0.05);
    tl.to(e.querySelector('svg'), { attr: { stroke: NAVY }, duration: 0.25 }, t + 0.05);
    if (i < 2) {
      tl.to(e, { background: W(0.1), color: '#fff', duration: 0.4 }, t + 0.8);
      tl.to(e.querySelector('svg'), { attr: { stroke: GREEN }, duration: 0.4 }, t + 0.8);
    }
    sfx('pop', t, 0.6);
  });
  wipe(s3, T(16.8));
  hideAfter(s2, T(17.5));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 4 — « De la sensibilisation au plaidoyer, en passant par le renforcement des capacités et
  //            l'autonomisation des communautés, ces actions contribuent à bâtir un avenir plus solidaire. »
  //            (section « Domaines d'intervention » réelle de la page d'accueil)
  // ═════════════════════════════════════════════════════════════════════
  const s4 = scene('light');
  const t4a = title(s4, 80, 170, 58, [['De', 'la', ['sensibilisation', 'gd']], ['au', ['plaidoyer', 'gd']]], { color: NAVY });
  wordsIn(t4a, [T(26.22), T(26.72), T(26.84), T(27.56), T(27.84)]);
  wordsOut(t4a, T(32.45));
  const t4b = title(s4, 80, 170, 58, [['Bâtir', 'un', 'avenir'], ['plus', ['solidaire', 'gd']]], { color: NAVY });
  wordsIn(t4b, [T(33.72), T(34.0), T(34.18), T(34.56), T(34.78)]);
  const BP4 = browserPage(s4, 'd_home', 60, 350, 960, 560, 2780);
  gsap.set(BP4.e, { opacity: 0, y: 150 });
  tl.to(BP4.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(26.1));
  sfx('whoosh_s', T(26.1), 0.45);
  // Section cadrée d'emblée (zoom ×1,75) ; repères posés dans la fenêtre, à l'échelle de l'écran
  const k4 = BP4.k, Z4 = 1.75, VX4 = 498, VY4 = 195, kz = k4 * Z4;
  gsap.set(BP4.cam, { scale: Z4, x: -VX4 * kz, y: -VY4 * kz });
  const DOM = [[910, T(26.84)], [762, T(27.84)], [1206, T(29.3)], [614, T(30.88)]];
  DOM.forEach(([c, t]) => { const r = ring(BP4.e, (c - 68 - VX4) * kz, 64 + (3222 - 2780 - VY4) * kz, 136 * kz, 126 * kz, 14); ringIn(r, t); sfx('tick', t, 0.4); });
  // Les quatre actions citées
  const AC = [['megaphone', 'Sensibilisation', T(26.84)], ['scale', 'Plaidoyer', T(27.84)],
    ['graduation-cap', 'Renforcement<br>des capacités', T(29.3)], ['sprout', 'Autonomisation<br>des communautés', T(30.88)]];
  const ac = AC.map(([ic, txt, t], i) => {
    const c = G(s4, 60 + (i % 2) * 490, 1040 + Math.floor(i / 2) * 274, 470, 250, `background:#fff;border-radius:30px;box-shadow:0 0 0 2px ${BORDER},0 16px 40px rgba(16,39,102,.10)`);
    const ib = R(c, 34, 34, 84, 84, MINT, 24);
    const ico = I(ib, ic, 19, 19, 46, GDEEP, 2);
    D(c, 'a', `left:34px;top:142px;font:700 34px/1.15 Inter;color:${NAVY}`, txt);
    gsap.set(c, { opacity: 0, y: 50 });
    tl.to(c, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, t);
    sfx('pop', t + 0.05, 0.55);
    return { c, ib, ico };
  });
  // « un avenir plus solidaire » : les quatre actions s'allument ensemble
  ac.forEach(({ c, ib, ico }, i) => {
    const t = T(34.78) + i * 0.08;
    tl.to(c, { background: MINT, boxShadow: `0 0 0 3px ${GDEEP},0 16px 40px rgba(16,39,102,.12)`, duration: 0.4 }, t);
    tl.to(ib, { background: GREEN, duration: 0.4 }, t);
    tl.to(ico, { color: NAVY, duration: 0.4 }, t);
  });
  sfx('chime', T(34.8), 0.6);
  wipe(s4, T(26.0));
  hideAfter(s3, T(26.7));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 5 — « Pour valoriser cet engagement, Digitalux a conçu un site web institutionnel moderne,
  //            accessible et responsif. » (signature « Designed by Digitalux Group » en pied de page)
  // ═════════════════════════════════════════════════════════════════════
  const s5 = scene('dark');
  const h5 = D(s5, 'halo', 'left:-300px;top:-260px;width:1300px;height:1300px');
  tl.fromTo(h5, { x: 0, y: 0 }, { x: 120, y: 80, duration: 6.5, ease: 'none' }, T(35.5));
  const t5a = title(s5, 80, 200, 62, [['Pour', 'valoriser'], ['cet', ['engagement,', 'g']]]);
  wordsIn(t5a, [T(35.72), T(35.82), T(36.24), T(36.42)]);
  wordsOut(t5a, T(36.92));
  const L5 = logoNeg(s5, 80, 140, 300);
  logoReveal(L5, T(37.4));
  const t5b = title(s5, 80, 300, 54, [['a', 'conçu', 'un', 'site', 'web'], [['institutionnel', 'g']]]);
  wordsIn(t5b, [T(37.76), T(37.9), T(38.2), T(38.34), T(38.48), T(38.68)]);
  const BP5 = browserPage(s5, 'd_home', 60, 480, 960, 760, 0);
  gsap.set(BP5.e, { opacity: 0, y: 150 });
  tl.to(BP5.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(35.6));
  sfx('whoosh_s', T(35.6), 0.45);
  const k5 = BP5.k;
  BP5.scrollTo(4527, T(36.3), 1.0);
  sfx('whoosh_s', T(36.3), 0.3);
  const rgD = ring(BP5.cont, 1095 * k5, 5600 * k5, 215 * k5, 50 * k5, 10);
  ringIn(rgD, T(37.4)); ringOut(rgD, T(38.75));
  BP5.scrollTo(0, T(38.85), 1.0);
  sfx('whoosh_s', T(38.85), 0.3);
  // Les trois qualités citées
  const Q5 = [['sparkles', 'Moderne', T(39.52)], ['accessibility', 'Accessible', T(40.3)], ['monitor-smartphone', 'Responsif', T(41.08)]];
  const q5 = centerRow(Q5.map(([ic, txt]) => glassTag(s5, 1400, ic, txt, 32)), 22);
  q5.forEach((e, i) => {
    const t = Q5[i][2];
    gsap.set(e, { opacity: 0, y: 24 });
    tl.to(e, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' }, t);
    tl.to(e, { background: GREEN, color: NAVY, duration: 0.25 }, t + 0.05);
    tl.to(e.querySelector('svg'), { attr: { stroke: NAVY }, duration: 0.25 }, t + 0.05);
    if (i < 2) {
      tl.to(e, { background: W(0.1), color: '#fff', duration: 0.4 }, t + 0.75);
      tl.to(e.querySelector('svg'), { attr: { stroke: GREEN }, duration: 0.4 }, t + 0.75);
    }
    sfx('pop', t, 0.6);
  });
  // « responsif » : la même page d'accueil, sur téléphone
  const PH5 = phonePage(s5, 'm_home', 800, 860, 200, 0);
  gsap.set(PH5.e, { opacity: 0, y: 120, rotation: 4 });
  tl.to(PH5.e, { opacity: 1, y: 0, rotation: 0, duration: 0.7, ease: 'back.out(1.4)' }, T(41.08));
  wipe(s5, T(35.5));
  hideAfter(s4, T(36.2));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 6 — « Une plateforme qui présente l'identité de l'ONG, ses missions, ses domaines d'intervention,
  //            ses programmes, ses partenaires et ses initiatives. » (page « À propos » réelle)
  // ═════════════════════════════════════════════════════════════════════
  const s6 = scene('light');
  const t6 = title(s6, 80, 170, 58, [['Une', 'plateforme'], ['qui', ['présente', 'gd']]], { color: NAVY });
  wordsIn(t6, [T(42.0), T(42.16), T(42.62), T(42.76)]);
  const BP6 = browserPage(s6, 'd_apropos', 60, 350, 960, 880, 380, 'arcenciel-guinee.org/a-propos');
  gsap.set(BP6.e, { opacity: 0, y: 150 });
  tl.to(BP6.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(41.9));
  sfx('whoosh_s', T(41.9), 0.45);
  const k6 = BP6.k;
  const rgId = ring(BP6.cont, 138 * k6, 498 * k6, 594 * k6, 322 * k6, 14);
  ringIn(rgId, T(43.3)); ringOut(rgId, T(44.55));
  const rgMi = ring(BP6.cont, 145 * k6, 826 * k6, 289 * k6, 139 * k6, 14);
  ringIn(rgMi, T(44.68)); ringOut(rgMi, T(45.4));
  // « domaines d'intervention » : la section correspondante de la page d'accueil, en vignette
  const dv = G(s6, 90, 560, 900, 316, `background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 0 0 2px ${BORDER},0 30px 80px rgba(16,39,102,.28);z-index:8`);
  shot(dv, 'c_domaines', 0, 0, 900);
  gsap.set(dv, { opacity: 0, scale: 0.85, y: 40 });
  tl.to(dv, { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: 'back.out(1.6)' }, T(45.5));
  tl.to(dv, { opacity: 0, scale: 0.92, y: -30, duration: 0.35, ease: 'power2.in' }, T(46.5));
  sfx('pop', T(45.5), 0.6);
  BP6.scrollTo(1300, T(46.2), 0.8);
  sfx('whoosh_s', T(46.2), 0.3);
  markIn(mark(BP6.cont, 703 * k6, 1446 * k6, 255 * k6, 52 * k6), T(47.05), 0.45);
  const rgPa = ring(BP6.cont, 140 * k6, 2392 * k6, 1160 * k6, 136 * k6, 14);
  ringIn(rgPa, T(47.74)); ringOut(rgPa, T(48.5));
  const rgPo = ring(BP6.cont, 138 * k6, 1702 * k6, 1164 * k6, 282 * k6, 14);
  ringIn(rgPo, T(48.66));
  // Les six contenus cités
  const CH = [['id-card', 'Identité', T(43.3)], ['target', 'Missions', T(44.68)], ['layers', "Domaines d'intervention", T(45.5)],
    ['calendar-check', 'Programmes', T(46.88)], ['handshake', 'Partenaires', T(47.74)], ['lightbulb', 'Initiatives', T(48.66)]];
  const ch = CH.map(([ic, txt], i) => tag(s6, 0, i < 3 ? 1330 : 1428, ic, txt, false, false, 28));
  centerRow(ch.slice(0, 3), 16); centerRow(ch.slice(3), 16);
  ch.forEach((e, i) => {
    const t = CH[i][2];
    popIn(e, t, 0.5);
    tl.to(e, { background: GREEN, boxShadow: `0 0 0 2px ${GREEN},0 14px 34px rgba(16,39,102,.14)`, duration: 0.25 }, t + 0.05);
    tl.to(e.querySelector('svg'), { attr: { stroke: NAVY }, duration: 0.25 }, t + 0.05);
    if (i < 5) {
      tl.to(e, { background: MINT, boxShadow: `0 0 0 2px ${BORDER},0 14px 34px rgba(16,39,102,.12)`, duration: 0.4 }, t + 0.8);
      tl.to(e.querySelector('svg'), { attr: { stroke: GDEEP }, duration: 0.4 }, t + 0.8);
    }
    sfx('pop', t, 0.55);
  });
  wipe(s6, T(41.8));
  hideAfter(s5, T(42.5));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 7 — « Une présence digitale pensée pour informer, sensibiliser, mobiliser et renforcer
  //            la visibilité de ses actions. » (page d'accueil mobile : activités, pied de page)
  // ═════════════════════════════════════════════════════════════════════
  const s7 = scene('dark');
  const h7 = D(s7, 'halo', 'left:-420px;top:300px;width:1300px;height:1300px');
  tl.fromTo(h7, { x: 0, y: 0 }, { x: 80, y: -60, duration: 6.6, ease: 'none' }, T(49.4));
  const t7 = title(s7, 80, 230, 58, [['Une', 'présence', ['digitale', 'g']], ['pensée', 'pour']]);
  wordsIn(t7, [T(49.72), T(49.84), T(50.14), T(50.66), T(51.04)]);
  const PH7 = phonePage(s7, 'm_home', 60, 440, 440, 3820);
  gsap.set(PH7.e, { opacity: 0, x: -120 });
  tl.to(PH7.e, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' }, T(49.55));
  sfx('whoosh_s', T(49.55), 0.45);
  const k7 = PH7.k;
  const rgAc = ring(PH7.cont, 12 * k7, 3838 * k7, 366 * k7, 168 * k7, 14);
  ringIn(rgAc, T(51.2)); ringOut(rgAc, T(52.05));
  const rgC1 = ring(PH7.cont, 14 * k7, 4024 * k7, 362 * k7, 232 * k7, 14);
  ringIn(rgC1, T(52.16)); ringOut(rgC1, T(52.85));
  PH7.scrollTo(4690, T(52.75), 0.8);
  sfx('whoosh_s', T(52.75), 0.3);
  const rgJo = ring(PH7.cont, 14 * k7, 4856 * k7, 142 * k7, 48 * k7, 24);
  ringIn(rgJo, T(53.18));
  [[177, 4816, 153], [20, 4834, 38]].forEach(([x, y, w], i) => tl.to(uline(PH7.cont, x * k7, y * k7, w * k7, 4), { scaleX: 1, duration: i ? 0.2 : 0.6, ease: 'power2.inOut' }, T(53.98) + i * 0.6));
  // Les quatre objectifs cités
  const OB = [['newspaper', 'Informer', T(51.2)], ['megaphone', 'Sensibiliser', T(52.16)], ['users', 'Mobiliser', T(53.18)], ['eye', 'Renforcer la visibilité<br>de ses actions', T(53.98)]];
  OB.forEach(([ic, txt, t], i) => {
    const c = G(s7, 560, 450 + i * 244, 460, 220, `background:${W(0.06)};border-radius:28px;box-shadow:inset 0 0 0 2px ${W(0.12)}`);
    const ib = R(c, 30, 30, 76, 76, W(0.1), 22);
    const ico = I(ib, ic, 17, 17, 42, GREEN, 2);
    D(c, 'a', `left:30px;top:${i === 3 ? 124 : 132}px;font:700 ${i === 3 ? 29 : 36}px/1.15 Inter;color:#fff`, txt);
    gsap.set(c, { opacity: 0, x: 60 });
    tl.to(c, { opacity: 1, x: 0, duration: 0.55, ease: 'expo.out' }, t);
    tl.to(c, { boxShadow: `inset 0 0 0 3px ${GREEN}`, duration: 0.3 }, t + 0.05);
    tl.to(ib, { background: GREEN, duration: 0.3 }, t + 0.05);
    tl.to(ico, { color: NAVY, duration: 0.3 }, t + 0.05);
    if (i < 3) {
      tl.to(c, { boxShadow: `inset 0 0 0 2px ${W(0.12)}`, duration: 0.4 }, t + 0.85);
      tl.to(ib, { background: W(0.1), duration: 0.4 }, t + 0.85);
      tl.to(ico, { color: GREEN, duration: 0.4 }, t + 0.85);
    }
    sfx('pop', t, 0.6);
  });
  wipe(s7, T(49.4));
  hideAfter(s6, T(50.1));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 8 — « Votre organisation mérite également une présence digitale à la hauteur de sa mission.
  //            Avec Digitalux, donnez vie à vos projets numériques. Demandez votre devis dès maintenant. »
  //            (logo, sans coordonnées)
  // ═════════════════════════════════════════════════════════════════════
  const s8 = scene('dark');
  const d8 = D(s8, 'diag', 'left:720px;width:1000px');
  tl.fromTo(d8, { x: 800 }, { x: 0, duration: 1.3, ease: 'expo.out' }, T(56.0));
  const h8 = D(s8, 'halo', 'left:-20px;top:-200px;width:1120px;height:1120px');
  tl.fromTo(h8, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.out' }, T(56.05));
  const tH = title(s8, 0, 270, 62, [['Votre', 'organisation'], ['mérite', ['également', 'g']], ['une', 'présence', ['digitale', 'g']], ['à', 'la', 'hauteur'], ['de', 'sa', ['mission.', 'g']]], { w: 1080, css: 'text-align:center' });
  wordsIn(tH, [56.18, 56.42, 56.86, 57.38, 57.76, 57.98, 58.32, 58.84, 58.98, 59.04, 59.36, 59.52, 59.64].map(T), 0.7);
  // Le site sur ordinateur, tablette et téléphone
  const BR8 = browserPage(s8, 'd_home', 70, 760, 700, 440, 0);
  const TB8 = tabletPage(s8, 't_home', 560, 860, 270, 0);
  const PH8 = phonePage(s8, 'm_home', 800, 930, 200, 0);
  [[BR8.e, T(56.3)], [TB8.e, T(56.5)], [PH8.e, T(56.7)]].forEach(([e, t]) => {
    gsap.set(e, { opacity: 0, y: 140 });
    tl.to(e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, t);
  });
  sfx('swell', T(56.4), 0.5);
  wordsOut(tH, T(60.0));
  tl.to([BR8.e, TB8.e, PH8.e], { opacity: 0, y: 80, duration: 0.45, ease: 'power3.in', stagger: 0.05 }, T(59.95));
  sfx('whoosh_s', T(60.0), 0.4);
  const av = title(s8, 0, 460, 44, [['Avec']], { base: 'h2', w: 1080, css: `text-align:center;color:${W(0.92)}` });
  wordsIn(av, [T(60.34)], 0.6);
  const L8 = logoNeg(s8, 240, 560, 600);
  logoReveal(L8, T(60.56));
  const dv8 = title(s8, 0, 880, 46, [['donnez', 'vie', 'à', 'vos'], ['projets', ['numériques.', 'g']]], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(dv8, [61.54, 61.82, 62.06, 62.2, 62.3, 62.54].map(T), 0.6);
  const ctaW = G(s8, 0, 1076, 1080, 128, 'display:flex;justify-content:center');
  const cta = D(ctaW, '', `position:relative;display:flex;align-items:center;gap:22px;height:128px;padding:0 60px;border-radius:30px;background:${GREEN};color:${NAVY};font:700 48px Inter;white-space:nowrap`,
    iconSvg('message-circle', 54, NAVY, 2.2) + '<span>Demandez votre devis</span>');
  const ctaRing = D(ctaW, 'a', `left:50%;top:0;height:128px;border-radius:34px;border:4px solid ${GREEN}`);
  const cwd = cta.offsetWidth;
  gsap.set(cta, { opacity: 0, scale: 0.86 });
  tl.to(cta, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' }, T(63.38));
  sfx('pop', T(63.38), 0.9);
  gsap.set(ctaRing, { width: cwd, x: -cwd / 2, opacity: 0 });
  [T(64.7), T(66.1)].forEach((t) => tl.fromTo(ctaRing, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.14, duration: 1.1, ease: 'power2.out', immediateRender: false }, t));
  const now = title(s8, 0, 1242, 44, [['dès', ['maintenant !', 'g']]], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(now, [T(64.24), T(64.52)], 0.6);
  wipe(s8, T(55.95));
  hideAfter(s7, T(56.65));

  // Symbole en bas à droite (règle vidéo de la charte) pendant les scènes sans grand logo
  const wm = D(stage, '', '');
  wm.id = 'wm';
  wm.innerHTML = `<svg viewBox="${LOGOS.sym.vb}" style="width:100%;height:100%;display:block">${LOGOS.sym.paths[0]}</svg>`;
  tl.to(wm, { opacity: 1, duration: 0.4 }, T(6.88));
  tl.to(wm, { opacity: 0, duration: 0.3 }, T(37.1));
  tl.to(wm, { opacity: 1, duration: 0.4 }, T(42.0));
  tl.to(wm, { opacity: 0, duration: 0.3 }, T(60.3));

  tl.set({}, {}, DUR);   // fixe la durée totale

  // Grille d'accords de la nappe (temps vidéo), calée sur les scènes
  window.MUSIC = [
    [0.0, [47, 54, 57, 61, 62]], [2.3, [43, 50, 54, 57, 59]], [4.6, [50, 54, 57, 61, 64]],
    [7.0, [49, 57, 61, 64, 69]], [9.2, [47, 54, 59, 62, 66]], [11.4, [43, 55, 59, 62, 66]], [13.6, [40, 55, 59, 62, 66]], [15.6, [50, 54, 57, 61, 64]],
    [17.5, [42, 57, 62, 64, 66]], [19.7, [43, 54, 59, 62, 69]], [21.9, [45, 57, 62, 64, 69]], [24.1, [47, 54, 57, 62, 66]],
    [26.6, [43, 54, 59, 62, 67]], [28.8, [50, 57, 62, 66, 69]], [31.0, [45, 57, 61, 64, 69]], [33.2, [43, 54, 59, 62, 69]],
    [36.05, [47, 54, 57, 62, 66]], [38.2, [43, 55, 59, 62, 66]], [40.3, [45, 57, 61, 64, 69]],
    [42.35, [50, 54, 57, 61, 64]], [44.5, [49, 57, 61, 64, 69]], [46.7, [47, 54, 59, 62, 66]], [48.8, [43, 54, 59, 62, 67]],
    [50.05, [45, 57, 62, 64, 69]], [52.2, [47, 54, 57, 62, 66]], [54.4, [43, 54, 59, 62, 67]],
    [56.45, [50, 57, 62, 66, 69]], [58.6, [43, 54, 59, 62, 69]], [61.0, [45, 57, 61, 64, 69]], [63.9, [38, 50, 57, 61, 64, 66]],
  ];
  await Promise.all(DECODES);
  window.DUR = DUR;
  window.SFX = SFX.sort((a, b) => a.t - b.t);
  window.seek = (t) => { tl.seek(t, false); };
  window.__ready = true;
})();
