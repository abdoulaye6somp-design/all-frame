/* Digitalux — présentation du projet site web RSEG (r-seg.org) réalisé par Digitalux, 9:16 (1080×1920 CSS px, rendu ×2 = 2160×3840).
   Toute l'animation tient dans une timeline GSAP en pause : window.seek(t) affiche l'image exacte à t secondes.
   Les temps "VO" proviennent de la transcription mot à mot de la voix off (scripts/vo_rseg.json).
   Les écrans montrés sont des captures réelles du site r-seg.org (assets/rseg/), intégrées sans retouche. */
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
  const DUR = T(43.6);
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
  function logoNeg(p, x, y, w) {
    const L = LOGOS.neg;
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
  // ── Captures réelles du site r-seg.org ─────────────────────────────────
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
  // Fenêtre de navigateur : barre avec adresse r-seg.org, zone de page de w × h px
  function browser(p, x, y, w, h, url = 'r-seg.org') {
    const bar = 64;
    const e = G(p, x, y, w, h + bar, `background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 30px 80px rgba(10,20,50,.28),0 6px 20px rgba(10,20,50,.14)`);
    const tb = G(e, 0, 0, w, bar, `background:${CLOUD};border-bottom:1px solid ${BORDER}`);
    ['#E5484D', ALERT, GDEEP].forEach((c, i) => R(tb, 24 + i * 24, 25, 14, 14, c, 7));
    const ub = G(tb, 112, 13, Math.min(520, w - 150), 38, 'background:#fff;border-radius:19px;display:flex;align-items:center;gap:10px;padding:0 18px');
    ub.innerHTML = iconSvg('lock', 18, SLATE, 2.2) + `<span style="font:500 21px Inter;color:${NAVY}">${url}</span>`;
    const page = G(e, 0, bar, w, h, 'overflow:hidden;background:#fff');
    return { e, page, w, h };
  }

  // ── Mise en page commune ───────────────────────────────────────────────
  const MW = 900 / 390;                    // captures mobiles : 900 px d'image pour 390 px CSS de page
  // Téléphone qui affiche la page mobile `name`, défilée à `y0` (px CSS de la page).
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
  // Cadre de mise en avant (anneau vert) posé sur une zone de l'écran
  function ring(p, x, y, w, h, r = 18) {
    const e = G(p, x, y, w, h, `border-radius:${r}px;box-shadow:0 0 0 4px ${GREEN},0 0 0 12px rgba(76,255,169,.22);z-index:6`);
    gsap.set(e, { opacity: 0, scale: 1.06 });
    return e;
  }
  const ringIn = (e, t) => tl.to(e, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, t);
  const ringOut = (e, t) => tl.to(e, { opacity: 0, duration: 0.3 }, t);
  // Surlignage vert translucide (marqueur) qui se déroule de gauche à droite
  function mark(p, x, y, w, h) {
    const e = R(p, x, y, w, h, 'rgba(76,255,169,.42)', 4, 'transform-origin:0 50%;mix-blend-mode:multiply;z-index:3');
    gsap.set(e, { scaleX: 0 });
    return e;
  }
  const markIn = (e, t, d = 0.45) => tl.to(e, { scaleX: 1, duration: d, ease: 'power2.inOut' }, t);
  // Étiquette arrondie (icône + texte)
  function tag(p, x, y, ic, txt, onDark, right, size = 30) {
    const h = size * 2.4;
    const e = D(p, 'a', `top:${y}px;display:flex;align-items:center;gap:12px;height:${h}px;padding:0 ${size * 0.9}px;border-radius:${h / 2}px;white-space:nowrap;font:600 ${size}px Inter;` +
      (onDark ? `background:${GREEN};color:${NAVY};box-shadow:0 12px 30px rgba(0,0,0,.28)` : `background:#fff;color:${NAVY};box-shadow:0 0 0 2px ${BORDER},0 14px 34px rgba(16,39,102,.12)`),
      iconSvg(ic, size * 1.15, onDark ? NAVY : GDEEP, 2.2) + txt);
    e.style.left = (right ? x - e.offsetWidth : x) + 'px';
    return e;
  }

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 1 — « Et si l'avenir de l'entrepreneuriat guinéen se construisait ensemble ? »
  // ═════════════════════════════════════════════════════════════════════
  const s1 = scene('dark', '--x:-100');
  const h1 = D(s1, 'halo', 'left:-160px;top:620px;width:1400px;height:1400px');
  tl.fromTo(h1, { x: 0, y: 0, scale: 0.9 }, { x: 60, y: -80, scale: 1, duration: 4, ease: 'none' }, 0);
  const tA = title(s1, 80, 230, 66, [['Et', 'si', "l'avenir", 'de'], ["l'entrepreneuriat"], ['guinéen', 'se'], ['construisait'], [['ensemble ?', 'g']]]);
  wordsIn(tA, [T(0.0), T(0.14), T(0.36), T(0.76), T(0.88), T(1.54), T(2.0), T(2.16), T(2.66)], 0.7);
  // Constellation : des entrepreneurs (points) qui se relient — le motif « réseau »
  const NODES = [[150, 1010], [330, 900], [520, 1060], [720, 930], [910, 1050], [240, 1230], [450, 1300], [640, 1200], [850, 1290], [160, 1460], [380, 1520], [600, 1450], [820, 1520], [980, 1380]];
  const EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [1, 5], [2, 6], [5, 6], [6, 7], [3, 7], [7, 8], [4, 8], [5, 9], [9, 10], [6, 10], [10, 11], [7, 11], [11, 12], [8, 12], [8, 13], [4, 13], [12, 13]];
  const cst = SVG(s1, 0, 0, 1080, 1920,
    EDGES.map(([a, b], i) => `<line class="ed" data-i="${i}" x1="${NODES[a][0]}" y1="${NODES[a][1]}" x2="${NODES[b][0]}" y2="${NODES[b][1]}" stroke="${W(0.28)}" stroke-width="3"/>`).join('') +
    NODES.map(([x, y], i) => `<circle class="nd" cx="${x}" cy="${y}" r="0" data-r="${i % 3 ? 9 : 14}" fill="${i % 3 ? WHITE : GREEN}"/>`).join(''));
  const eds = [...cst.querySelectorAll('.ed')], nds = [...cst.querySelectorAll('.nd')];
  nds.forEach((n, i) => {
    tl.to(n, { attr: { r: +n.dataset.r }, duration: 0.45, ease: 'back.out(2.4)' }, 0.25 + i * 0.13);
  });
  eds.forEach((e, i) => {
    prepDraw(e);
    tl.to(e, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' }, 0.6 + i * 0.09);
  });
  sfx('swell', 0.05, 0.5);
  [0.35, 0.9, 1.5, 2.1].forEach((t) => sfx('tick', t, 0.35));
  // « ensemble » : tout le réseau s'allume en vert
  tl.to(eds, { stroke: GREEN, duration: 0.5, ease: 'power1.out', stagger: 0.012 }, T(2.66));
  tl.to(nds, { fill: GREEN, duration: 0.5, stagger: 0.015 }, T(2.66));
  tl.to(cst, { scale: 1.04, transformOrigin: '50% 65%', duration: 1.2, ease: 'power2.out' }, T(2.66));
  sfx('chime', T(2.7), 0.6);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 2 — « Découvrez le RSEG, le Réseau Soutien aux Entrepreneurs de Guinée »
  // (nom officiel affiché tel qu'il figure sur le site)
  // ═════════════════════════════════════════════════════════════════════
  const s2 = scene('light');
  const sur2 = D(s2, 'a sur', `left:80px;top:150px;color:${GDEEP}`, 'Projet web · Réalisation Digitalux');
  fadeUp(sur2, T(3.3), 0.6);
  const tB = title(s2, 80, 196, 76, [['Découvrez'], ['le', ['RSEG', 'gd']]], { color: NAVY });
  wordsIn(tB, [T(3.58), T(4.1), T(4.24)]);
  const nm = title(s2, 80, 378, 44, [['Réseau', 'Soutien', 'aux'], ['Entrepreneurs', 'de', 'Guinée']], { base: 'h2', color: NAVY });
  wordsIn(nm, [T(5.46), T(5.8), T(6.22), T(6.46), T(6.86), T(6.9)], 0.6);
  const PH2 = phonePage(s2, 'm_home', 287, 540, 480, 0);
  gsap.set(PH2.e, { opacity: 0, y: 160 });
  tl.to(PH2.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(3.55));
  sfx('whoosh_s', T(3.55), 0.5);
  // Le nom officiel surligné dans la page réelle
  const k2 = PH2.k;
  const mk2a = mark(PH2.cont, 54 * k2, 299 * k2, 282 * k2, 17 * k2);
  const mk2b = mark(PH2.cont, 38 * k2, 316 * k2, 64 * k2, 17 * k2);
  markIn(mk2a, T(5.46), 0.9); markIn(mk2b, T(6.4), 0.3);
  sfx('tick', T(5.5), 0.4);
  const url2 = tag(s2, 1040, 600, 'globe', 'r-seg.org', true, true, 28);
  popIn(url2, T(4.3), 0.5);
  sfx('pop', T(4.3), 0.6);
  wipe(s2, T(3.2));
  hideAfter(s1, T(3.9));

  // Étiquette « verre » pour fonds sombres : fond translucide, icône verte, texte blanc
  function glassTag(p, y, ic, txt, size = 30) {
    const h = size * 2.4;
    return D(p, 'a', `top:${y}px;display:flex;align-items:center;gap:12px;height:${h}px;padding:0 ${size * 0.85}px;border-radius:${h / 2}px;white-space:nowrap;font:600 ${size}px Inter;color:#fff;background:${W(0.1)};box-shadow:inset 0 0 0 2px ${W(0.16)}`,
      iconSvg(ic, size * 1.15, GREEN, 2.2) + txt);
  }
  // Rangée d'étiquettes centrée
  function tagRow(p, y, items, gap = 18) {
    const els = items.map(([ic, txt]) => glassTag(p, y, ic, txt, 28));
    const tw = els.reduce((s, e) => s + e.offsetWidth, 0) + gap * (els.length - 1);
    let x = (1080 - tw) / 2;
    els.forEach((e) => { e.style.left = x + 'px'; x += e.offsetWidth + gap; });
    return els;
  }

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 3 — « Une communauté qui connecte les entrepreneurs de Guinée et de la diaspora pour créer
  //            des passerelles, partager des expériences et faire émerger de nouvelles opportunités »
  //            (page réelle « À propos » : le texte du site est surligné au rythme de la voix)
  // ═════════════════════════════════════════════════════════════════════
  const s3 = scene('dark');
  const h3 = D(s3, 'halo', 'left:-200px;top:300px;width:1480px;height:1480px');
  tl.fromTo(h3, { x: 0, y: 0 }, { x: 80, y: -60, duration: 8.6, ease: 'none' }, T(7.5));
  const tC = title(s3, 80, 150, 64, [['Une', 'communauté'], ['qui', ['connecte', 'g']]]);
  wordsIn(tC, [T(7.82), T(8.0), T(8.46), T(8.64)]);
  const PH3 = phonePage(s3, 'm_apropos', 247, 330, 560, 0);
  gsap.set(PH3.e, { opacity: 0, y: 140 });
  tl.to(PH3.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(7.65));
  PH3.scrollTo(1040, T(8.05), 1.1);
  sfx('whoosh_s', T(7.65), 0.5); sfx('tick', T(8.1), 0.3);
  const k3 = PH3.k;
  const M3 = [
    [172, 1100, 140, 14, T(8.64), 0.5],    // « connecte les entrepreneurs »
    [76, 1112, 162, 14, T(9.94), 0.8],     // « en Guinée et au sein de la diaspora »
    [83, 1135, 179, 14, T(11.58), 0.6],    // « créer des passerelles concrètes »
    [77, 1159, 121, 14, T(12.72), 0.5],   // « des échanges utiles »
    [29, 1171, 121, 14, T(14.24), 0.6],    // « l'émergence d'opportunités »
  ];
  M3.forEach(([x, y, w, h, t, d]) => { markIn(mark(PH3.cont, x * k3, y * k3, w * k3, h * k3), t, d); sfx('tick', t, 0.3); });
  const row3 = tagRow(s3, 1612, [['link-2', 'Passerelles'], ['messages-square', 'Expériences'], ['sparkles', 'Opportunités']]);
  [T(11.58), T(12.72), T(14.4)].forEach((t, i) => { popIn(row3[i], t, 0.5); sfx('pop', t, 0.55); });
  wipe(s3, T(7.55));
  hideAfter(s2, T(8.25));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 4 — « À travers ses programmes de mentorat, son networking stratégique,
  //            le partage d'opportunités et le développement d'initiatives »
  //            (section réelle « Nos principales activités » de la page d'accueil mobile)
  // ═════════════════════════════════════════════════════════════════════
  const s4 = scene('white');
  const tD = title(s4, 80, 170, 64, [['À', 'travers', 'ses'], [['programmes', 'gd']]], { color: NAVY });
  wordsIn(tD, [T(16.5), T(16.62), T(16.84), T(17.02)]);
  const PY = 400, PX = 50, PSW = 470;
  const PH4 = phonePage(s4, 'm_home', PX, PY, PSW, 2380);
  gsap.set(PH4.e, { opacity: 0, x: -120 });
  tl.to(PH4.e, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' }, T(16.2));
  PH4.scrollTo(2622, T(16.45), 1.0);
  sfx('whoosh_s', T(16.2), 0.5);
  const k4 = PH4.k, Y0 = 2622;
  const scrTop = PY + 13 + 46 * k4;                       // haut de la page visible, en px de scène
  const ACT = [
    ['graduation-cap', 'Mentorat', 2800, 2918, T(17.06)],
    ['network', 'Networking stratégique', 2930, 3035, T(18.38)],
    ['share-2', "Partage d'opportunités", 3060, 3165, T(19.9)],
    ['lightbulb', "Développement d'initiatives", 3180, 3290, T(21.34)],
  ];
  const cards = [];
  ACT.forEach(([ic, lab, ya, yb, t], i) => {
    const rg = ring(PH4.cont, 8 * k4, (ya - 6) * k4, 374 * k4, (yb - ya + 12) * k4, 14);
    ringIn(rg, t);
    if (i < 3) ringOut(rg, ACT[i + 1][4] - 0.05);
    const cy = scrTop + ((ya + yb) / 2 - Y0) * k4;        // centre de l'élément à l'écran
    const c = G(s4, 600, cy - 62, 420, 124, `background:${CLOUD};border-radius:26px`);
    const ib = R(c, 22, 26, 72, 72, '#fff', 20);
    I(ib, ic, 16, 16, 40, NAVY, 2);
    D(c, 'a', `left:114px;top:0;height:124px;width:290px;display:flex;align-items:center;font:700 30px Inter;line-height:1.15;color:${NAVY}`, lab);
    const on = G(c, 0, 0, 420, 124, `border-radius:26px;box-shadow:inset 0 0 0 3px ${GREEN};background:rgba(233,255,244,.6)`);
    const bar = R(c, 0, 30, 8, 64, GREEN, 4);
    gsap.set([on, bar], { opacity: 0 });
    // trait de liaison téléphone → carte
    const ln = SVG(s4, PX + PSW + 26, cy - 2, 600 - (PX + PSW + 26), 4,
      `<line class="l" x1="0" y1="2" x2="${600 - (PX + PSW + 26)}" y2="2" stroke="${GREEN}" stroke-width="4" stroke-linecap="round"/>`);
    const l = ln.querySelector('.l'); prepDraw(l);
    gsap.set(c, { opacity: 0, x: 60 });
    tl.to(c, { opacity: 1, x: 0, duration: 0.55, ease: 'expo.out' }, t - 0.05);
    tl.to(l, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' }, t);
    tl.to([on, bar], { opacity: 1, duration: 0.25 }, t + 0.05);
    tl.to(ib, { background: MINT, duration: 0.25 }, t + 0.05);
    if (i < 3) {
      tl.to([on, bar], { opacity: 0, duration: 0.3 }, ACT[i + 1][4] - 0.05);
      tl.to(ib, { background: '#fff', duration: 0.3 }, ACT[i + 1][4] - 0.05);
      tl.to(l, { opacity: 0.35, duration: 0.3 }, ACT[i + 1][4] - 0.05);
    }
    sfx('pop', t, 0.6); sfx('tick', t + 0.1, 0.4);
    cards.push(c);
  });
  wipe(s4, T(16.1));
  hideAfter(s3, T(16.8));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 5 — « le RSEG construit un réseau engagé, solidaire et tourné vers l'action »
  //            (page « À propos » : « construire un réseau qualifié, engagé et orienté vers l'action »)
  // ═════════════════════════════════════════════════════════════════════
  const s5 = scene('dark');
  const h5 = D(s5, 'halo', 'left:-300px;top:420px;width:1300px;height:1300px');
  tl.fromTo(h5, { x: 0, y: 0 }, { x: 120, y: -40, duration: 5, ease: 'none' }, T(22.6));
  const tE = title(s5, 80, 150, 64, [['Le', 'RSEG', 'construit'], ['un', ['réseau', 'g']]]);
  wordsIn(tE, [T(22.97), T(23.08), T(23.72), T(24.16), T(24.26)]);
  const PH5 = phonePage(s5, 'm_apropos', 494, 330, 520, 1040);
  gsap.set(PH5.e, { opacity: 0, x: 140 });
  tl.to(PH5.e, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' }, T(22.7));
  PH5.scrollTo(1132, T(23.0), 0.8);
  sfx('whoosh_s', T(22.7), 0.5);
  const k5 = PH5.k;
  markIn(mark(PH5.cont, 139 * k5, 1206 * k5, 173 * k5, 14 * k5), T(23.72), 0.9);   // « construire un réseau qualifié, engagé »
  markIn(mark(PH5.cont, 29 * k5, 1218 * k5, 166 * k5, 14 * k5), T(26.14), 0.6);    // « et orienté vers l'action »
  const V5 = [['shield-check', 'Engagé', 660, T(24.56)], ['heart-handshake', 'Solidaire', 810, T(25.36)], ['rocket', "Tourné vers l'action", 960, T(26.14)]];
  V5.forEach(([ic, txt, y, t]) => {
    const e = glassTag(s5, y, ic, txt, 28);
    e.style.left = '64px';
    gsap.set(e, { opacity: 0, x: -50 });
    tl.to(e, { opacity: 1, x: 0, duration: 0.5, ease: 'expo.out' }, t);
    tl.to(e, { background: GREEN, color: NAVY, duration: 0.25 }, t + 0.05);
    tl.to(e.querySelector('svg'), { attr: { stroke: NAVY }, duration: 0.25 }, t + 0.05);
    tl.to(e, { background: W(0.1), color: '#fff', duration: 0.4 }, t + 0.75);
    tl.to(e.querySelector('svg'), { attr: { stroke: GREEN }, duration: 0.4 }, t + 0.75);
    sfx('pop', t, 0.6);
  });
  wipe(s5, T(22.62));
  hideAfter(s4, T(23.3));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 6 — « Découvrez un espace digital pensé pour rapprocher les talents, valoriser les initiatives
  //            et faire grandir l'entrepreneuriat guinéen » (page réelle du Programme BRIVA)
  // ═════════════════════════════════════════════════════════════════════
  const s6 = scene('light');
  const tF = title(s6, 80, 150, 64, [['Découvrez', 'un'], ['espace', ['digital', 'gd']]], { color: NAVY });
  wordsIn(tF, [T(27.38), T(27.8), T(27.9), T(28.22)]);
  const PX6 = 64, PY6 = 380;
  const PH6 = phonePage(s6, 'm_briva', PX6, PY6, 470, 80);
  gsap.set(PH6.e, { opacity: 0, y: 140 });
  tl.to(PH6.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(27.2));
  sfx('whoosh_s', T(27.2), 0.5);
  const k6 = PH6.k;
  PH6.scrollTo(1712, T(28.9), 1.1);
  const rgA = ring(PH6.cont, 66 * k6, 1860 * k6, 228 * k6, 242 * k6, 22);
  const rgB = ring(PH6.cont, 66 * k6, 2112 * k6, 228 * k6, 242 * k6, 22);
  ringIn(rgA, T(29.36)); ringIn(rgB, T(29.82));
  ringOut(rgA, T(30.4)); ringOut(rgB, T(30.4));
  PH6.scrollTo(2236, T(30.45), 1.0);
  const rgC = ring(PH6.cont, 6 * k6, 2392 * k6, 378 * k6, 294 * k6, 18);
  ringIn(rgC, T(32.06));
  sfx('tick', T(29.36), 0.4); sfx('tick', T(29.82), 0.4); sfx('tick', T(32.06), 0.4);
  const sur6 = D(s6, 'a sur', `left:600px;top:520px;color:${GDEEP}`, 'Pensé pour');
  fadeUp(sur6, T(28.64), 0.5);
  const C6 = [['users', 'Rapprocher les talents', T(29.28)], ['star', 'Valoriser les initiatives', T(30.54)], ['sprout', "Faire grandir l'entrepreneuriat guinéen", T(32.06)]];
  C6.forEach(([ic, lab, t], i) => {
    const c = G(s6, 600, 576 + i * 176, 420, 150, `background:#fff;border-radius:26px;box-shadow:0 0 0 2px ${BORDER},0 16px 40px rgba(16,39,102,.08)`);
    const ib = R(c, 22, 39, 72, 72, MINT, 20);
    I(ib, ic, 16, 16, 40, GDEEP, 2);
    D(c, 'a', `left:114px;top:0;height:150px;width:286px;display:flex;align-items:center;font:700 29px Inter;line-height:1.18;color:${NAVY}`, lab);
    const bar = R(c, 0, 37, 8, 76, GREEN, 4);
    gsap.set(bar, { scaleY: 0 });
    gsap.set(c, { opacity: 0, x: 60 });
    tl.to(c, { opacity: 1, x: 0, duration: 0.55, ease: 'expo.out' }, t);
    tl.to(bar, { scaleY: 1, duration: 0.3 }, t + 0.15);
    sfx('pop', t, 0.6);
  });
  wipe(s6, T(27.05));
  hideAfter(s5, T(27.75));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 7 — « Votre vision mérite une présence digitale à sa hauteur. »
  // ═════════════════════════════════════════════════════════════════════
  const s7 = scene('dark');
  const d7 = D(s7, 'diag', 'left:720px;width:1000px');
  tl.fromTo(d7, { x: 800 }, { x: 0, duration: 1.3, ease: 'expo.out' }, T(33.95));
  const h7 = D(s7, 'halo', 'left:-20px;top:-200px;width:1120px;height:1120px');
  tl.fromTo(h7, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.out' }, T(34.0));
  const tG = title(s7, 0, 330, 66, [['Votre', 'vision', 'mérite'], ['une', 'présence'], [['digitale', 'g'], 'à', 'sa'], [['hauteur.', 'g']]], { w: 1080, css: 'text-align:center' });
  wordsIn(tG, [T(34.18), T(34.52), T(34.78), T(35.32), T(35.42), T(35.76), T(36.26), T(36.34), T(36.44)], 0.7);
  // Le site RSEG, sur ordinateur et sur téléphone
  const BR7 = browser(s7, 110, 780, 720, 450);
  shot(BR7.page, 'd_apropos', 0, 0, 720);
  const PH7 = phonePage(s7, 'm_home', 690, 900, 280, 0);
  gsap.set(BR7.e, { opacity: 0, y: 120 });
  gsap.set(PH7.e, { opacity: 0, y: 160 });
  tl.to(BR7.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(34.3));
  tl.to(PH7.e, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(34.5));
  sfx('swell', T(34.3), 0.5);
  wordsOut(tG, T(36.95));
  tl.to([BR7.e, PH7.e], { opacity: 0, y: 80, duration: 0.45, ease: 'power3.in', stagger: 0.05 }, T(36.9));
  sfx('whoosh_s', T(36.95), 0.4);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 8 — « Confiez votre projet à Digitalux. Demandez votre devis dès maintenant ! »
  //            (sans coordonnées, à la demande du client)
  // ═════════════════════════════════════════════════════════════════════
  const tH = title(s7, 0, 590, 52, [['Confiez', 'votre', 'projet', 'à']], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(tH, [T(37.16), T(37.5), T(37.64), T(38.08)], 0.6);
  const L7 = logoNeg(s7, 240, 700, 600);
  logoReveal(L7, T(38.2));
  const ctaW = G(s7, 0, 1120, 1080, 128, 'display:flex;justify-content:center');
  const cta = D(ctaW, '', `position:relative;display:flex;align-items:center;gap:22px;height:128px;padding:0 60px;border-radius:30px;background:${GREEN};color:${NAVY};font:700 48px Inter;white-space:nowrap`,
    iconSvg('message-circle', 54, NAVY, 2.2) + '<span>Demandez votre devis</span>');
  const ctaRing = D(ctaW, 'a', `left:50%;top:0;height:128px;border-radius:34px;border:4px solid ${GREEN}`);
  const cwd = cta.offsetWidth;
  gsap.set(cta, { opacity: 0, scale: 0.86 });
  tl.to(cta, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' }, T(39.28));
  sfx('pop', T(39.28), 0.9);
  gsap.set(ctaRing, { width: cwd, x: -cwd / 2, opacity: 0 });
  [T(40.5), T(42.3)].forEach((t) => tl.fromTo(ctaRing, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.14, duration: 1.1, ease: 'power2.out', immediateRender: false }, t));
  const now = title(s7, 0, 1290, 44, [['dès', ['maintenant !', 'g']]], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(now, [T(40.22), T(40.46)], 0.6);
  wipe(s7, T(33.9));
  hideAfter(s6, T(34.6));

  // Symbole en bas à droite (règle vidéo de la charte) pendant les scènes sans grand logo
  const wm = D(stage, '', '');
  wm.id = 'wm';
  wm.innerHTML = `<svg viewBox="${LOGOS.sym.vb}" style="width:100%;height:100%;display:block">${LOGOS.sym.paths[0]}</svg>`;
  tl.to(wm, { opacity: 1, duration: 0.4 }, T(3.6));
  tl.to(wm, { opacity: 0, duration: 0.3 }, T(37.0));

  tl.set({}, {}, DUR);   // fixe la durée totale

  // Grille d'accords de la nappe (temps vidéo), calée sur les scènes
  window.MUSIC = [
    [0.0, [47, 54, 57, 61, 62]], [1.9, [43, 50, 54, 57, 59]],
    [3.7, [50, 54, 57, 61, 64]], [5.9, [49, 57, 61, 64, 69]],
    [8.0, [47, 54, 59, 62, 66]], [10.3, [43, 55, 59, 62, 66]], [12.6, [40, 55, 59, 62, 66]], [14.6, [50, 54, 57, 61, 64]],
    [16.6, [42, 57, 62, 64, 66]], [18.9, [43, 54, 59, 62, 69]], [20.9, [45, 57, 62, 64, 69]],
    [23.0, [47, 54, 57, 62, 66]], [25.4, [43, 54, 59, 62, 67]],
    [27.5, [50, 57, 62, 66, 69]], [30.0, [45, 57, 61, 64, 69]], [32.2, [43, 54, 59, 62, 69]],
    [34.4, [47, 54, 57, 62, 66]], [36.2, [43, 54, 59, 62, 67]],
    [37.6, [50, 57, 62, 66, 69]], [39.6, [38, 50, 57, 61, 64, 66]],
  ];
  await Promise.all(DECODES);
  window.DUR = DUR;
  window.SFX = SFX.sort((a, b) => a.t - b.t);
  window.seek = (t) => { tl.seek(t, false); };
  window.__ready = true;
})();
