/* Digitalux — vidéo de présentation 9:16 (1080×1920 CSS px, rendu ×2 = 2160×3840).
   Toute l'animation tient dans une timeline GSAP en pause : window.seek(t) affiche l'image exacte à t secondes.
   Les temps "VO" proviennent de la transcription mot à mot de la voix off (scripts/vo_timings.json). */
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
  const DUR = T(42.5);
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
  // Continent en filigrane (forme graphique autorisée par la charte, 5 %)
  function fili(p, x, y, h, op = 0.05) {
    const L = LOGOS.sym;
    const [, , vw, vh] = L.vb.split(/\s+/).map(Number);
    const e = D(p, 'fili', `left:${x}px;top:${y}px;width:${(h * vw) / vh}px;height:${h}px;opacity:${op}`);
    e.innerHTML = `<svg viewBox="${L.vb}">${L.paths[0].replace(/fill="[^"]*"/, 'fill="#FFFFFF"')}</svg>`;
    return e;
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

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 1 — « Dans un monde où le digital façonne l'avenir… rien laisser au hasard »
  // ═════════════════════════════════════════════════════════════════════
  const s1 = scene('dark', '--x:-100');
  const h1 = D(s1, 'halo', 'left:360px;top:-300px;width:1150px;height:1150px');
  tl.fromTo(h1, { x: 0, y: 0 }, { x: -140, y: 160, duration: T(6.2), ease: 'none' }, 0);
  const f1 = fili(s1, 470, 900, 1250, 0.045);
  tl.fromTo(f1, { y: 40 }, { y: -40, duration: T(6.2), ease: 'none' }, 0);

  const tA = title(s1, 80, 205, 112, [['Le', 'digital'], ['façonne'], [['l’avenir.', 'g']]]);
  wordsIn(tA, [0.12, 0.24, T(1.12), T(1.75)], 0.8);
  wordsOut(tA, T(2.84));
  const tBl = title(s1, 80, 222, 46, [['Votre', 'présence', 'en', 'ligne']], { css: 'font-family:Inter;font-stretch:100%;font-weight:500;color:rgba(255,255,255,.8)' });
  wordsIn(tBl, T(3.28), 0.6);
  const tB = title(s1, 80, 296, 116, [['Rien', 'au'], [['hasard.', 'g']]]);
  wordsIn(tB, [T(4.6), T(4.84), T(5.14)], 0.75);

  // Navigateur qui s'assemble à partir de fragments d'interface
  const bw = G(s1, 0, 0, 1080, 1920);
  const fbg = G(bw, 80, 660, 920, 900, 'background:#fff;border-radius:28px;overflow:hidden');
  {
    const tb = G(fbg, 0, 0, 920, 64, `background:${CLOUD}`);
    ['#E5484D', ALERT, GDEEP].forEach((c, i) => R(tb, 26 + i * 26, 25, 14, 14, c, 7));
    R(tb, 120, 16, 540, 32, WHITE, 16);
    R(tb, 146, 27, 200, 10, SL(0.3), 5);
  }
  const pg = G(bw, 80, 660, 920, 900);
  const groups = [];
  const grp = (x, y, w, h, css, off) => { const g = G(pg, x, y, w, h, css); g._off = off; groups.push(g); return g; };

  const gNav = grp(0, 76, 920, 64, 'background:#fff;border-radius:14px', [-30, 330, -6, 0.9]);
  R(gNav, 40, 14, 36, 36, NAVY, 9); R(gNav, 88, 25, 110, 14, NAVY, 7);
  [430, 520, 610].forEach((x) => R(gNav, x, 27, 64, 12, SL(0.35), 6));
  R(gNav, 730, 8, 150, 48, GREEN, 24);

  const gHero = grp(32, 156, 856, 330, `background:${NIGHT};border-radius:20px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.08)`, [20, 170, 4, 0.82]);
  R(gHero, 40, 56, 470, 34, WHITE, 8); R(gHero, 40, 104, 340, 34, GREEN, 8);
  R(gHero, 40, 170, 500, 13, W(0.35), 6); R(gHero, 40, 194, 420, 13, W(0.35), 6);
  R(gHero, 40, 246, 190, 52, GREEN, 14); R(gHero, 246, 246, 190, 52, 'transparent', 14, 'border:2.5px solid #fff');

  const gChart = grp(628, 196, 220, 250, `background:${NAVY};border-radius:16px`, [240, -110, 9, 1.0]);
  R(gChart, 22, 24, 90, 12, W(0.4), 6);
  SVG(gChart, 0, 0, 220, 250, `<path d="M22 205 L62 172 L100 186 L140 124 L178 100 L198 62" fill="none" stroke="${GREEN}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="198" cy="62" r="9" fill="${GREEN}"/>`);

  const cardCss = `background:#fff;border:2px solid ${BORDER};border-radius:16px`;
  [['monitor', [-110, 500, -9, 0.95]], ['smartphone', [40, 680, 7, 0.9]], ['search', [150, 380, -5, 1.04]]].forEach(([ic, off], i) => {
    const c = grp(32 + i * 296, 510, 264, 210, cardCss, off);
    R(c, 24, 24, 64, 64, MINT, 14); I(c, ic, 36, 36, 40, NAVY, 2);
    R(c, 24, 112, 150, 16, NAVY, 8); R(c, 24, 142, 200, 11, SL(0.35), 6); R(c, 24, 163, 150, 11, SL(0.35), 6);
  });
  const gImg = grp(32, 745, 410, 125, `background:${MINT};border-radius:16px;overflow:hidden`, [-170, -20, 6, 0.9]);
  SVG(gImg, 0, 0, 410, 125, `<polygon points="30,125 140,38 250,125" fill="${NAVY}"/><polygon points="170,125 275,58 390,125" fill="${GDEEP}"/><circle cx="330" cy="36" r="18" fill="${GREEN}"/>`);
  const gTxt = grp(470, 745, 418, 125, 'background:#fff;border-radius:14px', [100, 590, -8, 0.95]);
  R(gTxt, 0, 12, 340, 18, NAVY, 9); R(gTxt, 0, 48, 380, 11, SL(0.35), 6); R(gTxt, 0, 70, 300, 11, SL(0.35), 6); R(gTxt, 0, 100, 120, 12, GDEEP, 6);

  // Fragments décoratifs qui s'effacent pendant l'assemblage
  const extras = [];
  {
    const x1 = G(s1, 600, 1500, 380, 80, `background:${W(0.08)};border:2px solid ${W(0.14)};border-radius:40px`);
    I(x1, 'search', 26, 20, 36, W(0.6), 2); R(x1, 80, 32, 200, 12, W(0.3), 6);
    const x2 = G(s1, 120, 1700, 128, 68, `background:${GREEN};border-radius:34px`);
    R(x2, 66, 6, 56, 56, NAVY, 28);
    const x3 = I(s1, 'mouse-pointer-2', 860, 1290, 64, NIGHT, 1.5, '', WHITE);
    extras.push([x1, [0, 0, -4]], [x2, [0, 0, 6]], [x3, [0, 0, -8]]);
  }

  groups.forEach((g, i) => {
    const [dx, dy, rot, sc] = g._off;
    gsap.set(g, { x: dx, y: dy, rotation: rot, scale: sc * 0.8, opacity: 0, transformOrigin: '50% 50%' });
    tl.to(g, { opacity: 1, scale: sc, duration: 0.7, ease: 'power3.out' }, i * 0.12);
    const ta = T(3.3) + i * 0.04;
    tl.to(g, { x: dx * 0.86, y: dy * 0.86 - 36, rotation: rot * 0.6, duration: ta, ease: 'sine.inOut' }, 0);
    tl.to(g, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.9, ease: 'expo.inOut' }, ta);
  });
  [0.1, 0.62, 1.15].forEach((t) => sfx('tick', t, 0.35));
  extras.forEach(([e, [, , rot]], i) => {
    gsap.set(e, { opacity: 0, rotation: rot, scale: 0.85 });
    tl.to(e, { opacity: 1, scale: 1, duration: 0.7, ease: 'power3.out' }, 0.4 + i * 0.25);
    tl.to(e, { y: -60, duration: T(3.3), ease: 'sine.inOut' }, 0);
    tl.to(e, { opacity: 0, scale: 0.8, duration: 0.45, ease: 'power2.in' }, T(3.25) + i * 0.05);
  });
  gsap.set(fbg, { opacity: 0, scale: 0.9 });
  tl.to(fbg, { opacity: 1, scale: 1, duration: 0.9, ease: 'expo.out' }, T(3.4));
  sfx('swell', T(3.3), 0.8);

  // « rien laisser au hasard » : grille 12 colonnes, repères, cotes, aimantation
  const grid = G(bw, 112, 724, 856, 820);
  const colW = (856 - 11 * 16) / 12;
  const cols = [];
  for (let i = 0; i < 12; i++) cols.push(R(grid, i * (colW + 16), 0, colW, 820, 'rgba(76,255,169,.17)', 4, 'transform-origin:50% 0%'));
  gsap.set(cols, { scaleY: 0 });
  tl.to(cols, { scaleY: 1, duration: 0.5, ease: 'power3.out', stagger: 0.025 }, T(4.6));
  sfx('grid', T(4.6), 0.6);
  const guides = [
    G(bw, 0, 815, 1080, 0, `border-top:3px dashed ${GREEN};transform-origin:0 50%`),
    G(bw, 0, 1169, 1080, 0, `border-top:3px dashed ${GREEN};transform-origin:100% 50%`),
    G(bw, 111, 600, 0, 1000, `border-left:3px dashed ${GREEN};transform-origin:50% 0`),
    G(bw, 967, 600, 0, 1000, `border-left:3px dashed ${GREEN};transform-origin:50% 100%`),
  ];
  gsap.set(guides.slice(0, 2), { scaleX: 0 });
  gsap.set(guides.slice(2), { scaleY: 0 });
  guides.forEach((g, i) => tl.to(g, { [i < 2 ? 'scaleX' : 'scaleY']: 1, duration: 0.55, ease: 'power3.out' }, T(4.72) + i * 0.07));
  const tags = [[124, 990, '32'], [396, 1240, '24'], [690, 1132, '8']].map(([x, y, txt]) =>
    D(bw, 'a', `left:${x}px;top:${y}px;padding:6px 14px;border-radius:12px;background:${GREEN};color:${NAVY};font:700 24px Inter`, txt));
  gsap.set(tags, { scale: 0, opacity: 0 });
  tags.forEach((g, i) => { tl.to(g, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2.2)' }, T(4.98) + i * 0.12); sfx('tick', T(4.98) + i * 0.12, 0.5); });
  tl.to(pg, { scale: 1.012, duration: 0.08, ease: 'power1.out' }, T(5.36));
  tl.to(pg, { scale: 1, duration: 0.3, ease: 'power3.out' }, T(5.44));
  sfx('snap', T(5.42), 0.9);
  tl.to([...cols, ...guides, ...tags], { opacity: 0, duration: 0.35, ease: 'power2.out' }, T(5.7));
  tl.to(bw, { scale: 0.94, opacity: 0.6, duration: 0.7, ease: 'power2.in', transformOrigin: '540px 1110px' }, T(5.75));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 2 — « Digitalux donne vie à vos ambitions numériques »
  // ═════════════════════════════════════════════════════════════════════
  const s2 = scene('dark');
  const d2 = D(s2, 'diag', 'left:660px;width:1000px');
  tl.fromTo(d2, { x: 800 }, { x: 0, duration: 1.2, ease: 'expo.out' }, T(6.05));
  const f2 = fili(s2, 360, 620, 1450, 0.05);
  tl.fromTo(f2, { x: 60 }, { x: -30, duration: 3.6, ease: 'none' }, T(5.95));
  const h2 = D(s2, 'halo', 'left:-20px;top:270px;width:1120px;height:1120px');
  tl.fromTo(h2, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.out' }, T(6.25));
  const L2 = logoNeg(s2, 110, 612, 860);
  logoReveal(L2, T(6.42));
  const tg = title(s2, 0, 1118, 58, [['donne', 'vie', 'à', 'vos'], [['ambitions', 'g'], ['numériques.', 'g']]], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(tg, [T(7.0), T(7.14), T(7.42), T(7.56), T(7.92), T(8.2)], 0.75);
  wipe(s2, T(5.95));
  hideAfter(s1, T(6.6));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 3 — Sites web, plateformes, e-commerce, applications mobiles
  // ═════════════════════════════════════════════════════════════════════
  const s3 = scene('light');
  const sur3 = D(s3, 'a sur gd', 'left:80px;top:186px', 'Nos solutions');
  gsap.set(sur3, { opacity: 0, y: 16 });
  tl.to(sur3, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(9.3));
  const prog = [0, 1, 2, 3].map((i) => {
    R(s3, 770 + i * 60, 196, 50, 8, BORDER, 4);
    const f = R(s3, 770 + i * 60, 196, 50, 8, GDEEP, 4, 'transform-origin:0 50%');
    gsap.set(f, { scaleX: 0 });
    return f;
  });
  const tt = (lines) => title(s3, 80, 234, 72, lines, { color: NAVY });
  const T1 = tt([['Sites', 'web'], ['professionnels']]);
  const T2 = tt([['Plateformes'], ['digitales']]);
  const T3 = tt([['E-commerce']]);
  const T4 = tt([['Applications'], ['mobiles']]);
  const T5 = tt([['Des', 'solutions'], ['adaptées', 'à'], [['vos', 'gd'], ['objectifs.', 'gd']]]);
  wordsIn(T1, [T(9.95), T(10.08), T(10.48)]); wordsOut(T1, T(10.98));
  wordsIn(T2, [T(11.38), T(11.78)]); wordsOut(T2, T(12.6));
  wordsIn(T3, [T(13.3)]); wordsOut(T3, T(13.84));
  wordsIn(T4, [T(14.12), T(14.5)]); wordsOut(T4, T(15.08));
  wordsIn(T5, [T(15.5), T(16.0), T(16.48), T(17.12), T(17.24), T(17.36)]);
  [T(10.08), T(11.38), T(13.34), T(14.16)].forEach((t, i) => tl.to(prog[i], { scaleX: 1, duration: 0.5, ease: 'power3.out' }, t));

  const dv = G(s3, 80, 470, 920, 1100, 'background:#fff;border-radius:32px;overflow:hidden;box-shadow:0 24px 64px rgba(16,39,102,.12),0 4px 16px rgba(16,39,102,.08)');
  gsap.set(dv, { y: 140, opacity: 0 });
  tl.to(dv, { y: 0, opacity: 1, duration: 0.85, ease: 'expo.out' }, T(9.3));
  const tb3 = G(dv, 0, 0, 920, 72, `background:${CLOUD}`);
  ['#E5484D', ALERT, GDEEP].forEach((c, i) => R(tb3, 30 + i * 28, 29, 14, 14, c, 7));
  R(tb3, 130, 18, 560, 36, WHITE, 18); R(tb3, 160, 31, 220, 10, SL(0.3), 5);

  // — A. Site web professionnel
  const sA = G(dv, 0, 0, 920, 1100);
  const heroA = G(sA, 32, 104, 856, 470, `background:${NIGHT};border-radius:24px;overflow:hidden`);
  R(heroA, 36, 36, 40, 40, WHITE, 10); R(heroA, 88, 49, 120, 14, W(0.9), 7);
  [430, 520, 610].forEach((x) => R(heroA, x, 50, 64, 12, W(0.35), 6));
  R(heroA, 670, 32, 150, 48, GREEN, 24);
  const aT1 = R(heroA, 36, 140, 560, 40, WHITE, 10), aT2 = R(heroA, 36, 196, 420, 40, GREEN, 10);
  const aS1 = R(heroA, 36, 268, 600, 14, W(0.35), 7), aS2 = R(heroA, 36, 294, 520, 14, W(0.35), 7);
  const aBtn = R(heroA, 36, 350, 220, 64, GREEN, 16); R(aBtn, 40, 26, 140, 12, NAVY, 6);
  const aBtn2 = R(heroA, 272, 350, 220, 64, 'transparent', 16, 'border:2.5px solid #fff'); R(aBtn2, 38, 24, 140, 12, WHITE, 6);
  const aCards = ['monitor', 'smartphone', 'search'].map((ic, i) => {
    const c = G(sA, 32 + i * 296, 606, 264, 260, `border:2px solid ${BORDER};border-radius:20px;background:#fff`);
    R(c, 26, 26, 72, 72, MINT, 16); I(c, ic, 42, 42, 40, NAVY, 2);
    R(c, 26, 130, 170, 18, NAVY, 9); R(c, 26, 166, 200, 12, SL(0.35), 6); R(c, 26, 190, 150, 12, SL(0.35), 6);
    return c;
  });
  const aFoot = G(sA, 32, 900, 856, 170);
  R(aFoot, 0, 0, 856, 2, BORDER, 1); R(aFoot, 0, 36, 260, 16, NAVY, 8); R(aFoot, 0, 68, 380, 12, SL(0.35), 6); R(aFoot, 0, 90, 320, 12, SL(0.35), 6);
  R(aFoot, 600, 36, 256, 64, MINT, 16); R(aFoot, 628, 62, 120, 12, GDEEP, 6);
  gsap.set(heroA, { opacity: 0, scaleY: 0.9, transformOrigin: '50% 0%' });
  gsap.set([aT1, aT2, aS1, aS2, aBtn, aBtn2], { opacity: 0, x: -30 });
  gsap.set([...aCards, aFoot], { opacity: 0, y: 40 });
  tl.to(heroA, { opacity: 1, scaleY: 1, duration: 0.7, ease: 'expo.out' }, T(9.45));
  tl.to([aT1, aT2, aS1, aS2, aBtn, aBtn2], { opacity: 1, x: 0, duration: 0.6, ease: 'expo.out', stagger: 0.06 }, T(9.62));
  tl.to([...aCards, aFoot], { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08 }, T(9.8));

  // Curseur (commun aux écrans A et C)
  const cur = I(s3, 'mouse-pointer-2', 0, 0, 72, WHITE, 1.6, 'z-index:5', NAVY);
  gsap.set(cur, { x: 820, y: 1560, opacity: 0 });
  const ringA = R(heroA, 30, 344, 232, 76, 'transparent', 20, `border:4px solid ${GREEN}`);
  gsap.set(ringA, { opacity: 0 });
  tl.to(cur, { opacity: 1, duration: 0.3 }, T(10.2));
  tl.to(cur, { x: 222, y: 952, duration: 0.6, ease: 'power3.inOut' }, T(10.22));
  tl.to(aBtn, { scale: 0.94, duration: 0.09, ease: 'power2.out' }, T(10.84));
  tl.to(aBtn, { scale: 1, duration: 0.3, ease: 'back.out(2)' }, T(10.93));
  tl.fromTo(ringA, { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.22, duration: 0.55, ease: 'power2.out', immediateRender: false }, T(10.86));
  sfx('click', T(10.85), 1);
  tl.to(cur, { opacity: 0, duration: 0.25 }, T(11.15));
  tl.to(sA, { opacity: 0, x: -50, duration: 0.32, ease: 'power2.in' }, T(11.2));

  // — B. Plateforme digitale
  const sB = G(dv, 0, 0, 920, 1100);
  gsap.set(sB, { opacity: 0 });
  const sbB = G(sB, 0, 72, 200, 1028, `background:${NAVY}`);
  R(sbB, 36, 36, 44, 44, GREEN, 12);
  ['layout-dashboard', 'chart-line', 'users', 'shopping-cart', 'layers', 'sliders-horizontal'].forEach((ic, i) => {
    const y = 130 + i * 76;
    if (i === 1) R(sbB, 16, y - 14, 168, 58, 'rgba(76,255,169,.14)', 14);
    I(sbB, ic, 36, y, 30, i === 1 ? GREEN : W(0.55), 2);
    R(sbB, 82, y + 9, 84, 12, i === 1 ? 'rgba(76,255,169,.7)' : W(0.35), 6);
  });
  const bTop = G(sB, 232, 100, 656, 52);
  R(bTop, 0, 0, 420, 52, CLOUD, 26); I(bTop, 'search', 18, 12, 28, SLATE, 2); R(bTop, 60, 21, 160, 10, SL(0.35), 5); R(bTop, 604, 0, 52, 52, NAVY, 26);
  const kpis = [0, 1, 2].map((i) => {
    const k = G(sB, 232 + i * 219, 180, 199, 150, `background:${CLOUD};border-radius:18px`);
    R(k, 22, 24, 90, 12, SL(0.45), 6); R(k, 22, 52, 110, 28, NAVY, 8);
    SVG(k, 22, 96, 155, 34, `<path d="M0 30 L30 22 L58 26 L90 12 L122 14 L155 2" fill="none" stroke="${GDEEP}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
    return k;
  });
  const chB = G(sB, 232, 352, 656, 360, `background:${NIGHT};border-radius:22px`);
  R(chB, 30, 30, 140, 12, W(0.4), 6);
  for (let j = 0; j < 4; j++) R(chB, 30, 100 + j * 64, 596, 2, W(0.06), 1);
  const chSvg = SVG(chB, 0, 0, 656, 360,
    `<path class="area" d="M30 300 C 110 290, 150 240, 220 235 S 330 190, 390 170 S 520 100, 626 74 L626 326 L30 326 Z" fill="rgba(76,255,169,.10)"/>` +
    `<path class="ln" d="M30 300 C 110 290, 150 240, 220 235 S 330 190, 390 170 S 520 100, 626 74" fill="none" stroke="${GREEN}" stroke-width="6" stroke-linecap="round"/>` +
    `<circle class="dt" cx="626" cy="74" r="11" fill="${GREEN}"/>`);
  const bLn = chSvg.querySelector('.ln'), bArea = chSvg.querySelector('.area'), bDot = chSvg.querySelector('.dt');
  prepDraw(bLn);
  gsap.set([bArea, bDot], { opacity: 0 });
  const rowsB = [[MINT, GDEEP], ['rgba(16,39,102,.10)', NAVY], ['rgba(245,165,36,.18)', ALERT], [MINT, GDEEP]].map(([bg, fg], j) => {
    const r = G(sB, 232, 740 + j * 78, 656, 62, `background:#fff;border:2px solid ${BORDER};border-radius:14px`);
    R(r, 16, 13, 32, 32, MINT, 16); R(r, 66, 23, 200, 12, 'rgba(16,39,102,.6)', 6); R(r, 300, 23, 110, 12, SL(0.35), 6);
    const st = R(r, 510, 14, 120, 30, bg, 15); R(st, 24, 10, 72, 10, fg, 5);
    return r;
  });
  gsap.set(sbB, { x: -210 });
  gsap.set([bTop, ...kpis, chB, ...rowsB], { opacity: 0, y: 30 });
  tl.set(sB, { opacity: 1 }, T(11.36));
  tl.to(sbB, { x: 0, duration: 0.6, ease: 'expo.out' }, T(11.36));
  tl.to([bTop, ...kpis, chB, ...rowsB], { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05 }, T(11.45));
  tl.to(bLn, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, T(11.75));
  tl.to(bArea, { opacity: 1, duration: 0.4 }, T(12.3));
  tl.to(bDot, { opacity: 1, duration: 0.2 }, T(12.5));
  sfx('pop', T(11.4), 0.45);
  tl.to(sB, { opacity: 0, x: -50, duration: 0.32, ease: 'power2.in' }, T(12.62));

  // — C. E-commerce
  const sC = G(dv, 0, 0, 920, 1100);
  gsap.set(sC, { opacity: 0 });
  const cHead = G(sC, 32, 96, 856, 52);
  R(cHead, 0, 4, 44, 44, NAVY, 12); R(cHead, 58, 19, 130, 14, NAVY, 7);
  [330, 420, 510].forEach((x) => R(cHead, x, 20, 64, 12, SL(0.35), 6));
  I(cHead, 'shopping-cart', 790, 2, 48, NAVY, 2);
  const badge = D(sC, 'a', `left:854px;top:84px;width:38px;height:38px;border-radius:19px;background:${GREEN};color:${NAVY};font:700 22px Inter;display:flex;align-items:center;justify-content:center`, '1');
  gsap.set(badge, { scale: 0 });
  const bn = G(sC, 32, 172, 856, 200, `background:${NAVY};border-radius:24px;overflow:hidden`);
  R(bn, 36, 44, 380, 30, WHITE, 8); R(bn, 36, 88, 260, 30, GREEN, 8); R(bn, 36, 142, 160, 12, W(0.4), 6);
  R(bn, 590, -10, 240, 240, 'rgba(76,255,169,.12)', 120); R(bn, 660, 50, 100, 100, GREEN, 26);
  const prods = [0, 1, 2, 3].map((i) => {
    const c = G(sC, 32 + (i % 2) * 438, 400 + Math.floor(i / 2) * 330, 418, 310, `background:${CLOUD};border-radius:20px`);
    const im = R(c, 16, 16, 386, 170, MINT, 14);
    if (i === 0) R(im, 143, 35, 100, 100, NAVY, 50);
    if (i === 1) R(im, 148, 40, 90, 90, GREEN, 22, `border:5px solid ${NAVY}`);
    if (i === 2) R(im, 123, 53, 140, 64, NAVY, 32);
    if (i === 3) SVG(im, 0, 0, 386, 170, `<polygon points="193,32 250,138 136,138" fill="${NAVY}"/>`);
    R(c, 16, 206, 220, 16, NAVY, 8); R(c, 16, 234, 150, 11, SL(0.35), 6); R(c, 16, 262, 110, 22, NAVY, 8);
    const pb = G(c, 342, 234, 60, 60, `background:${GREEN};border-radius:30px`);
    I(pb, 'plus', 14, 14, 32, NAVY, 2.5);
    c._pb = pb;
    return c;
  });
  gsap.set([cHead, bn, ...prods], { opacity: 0, y: 30 });
  tl.set(sC, { opacity: 1 }, T(12.74));
  tl.to([cHead, bn, ...prods], { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.06 }, T(12.76));
  sfx('pop', T(12.8), 0.45);
  tl.set(cur, { x: 860, y: 1560 }, T(13.0));
  tl.to(cur, { opacity: 1, duration: 0.2 }, T(13.02));
  tl.to(cur, { x: 474, y: 1126, duration: 0.5, ease: 'power3.inOut' }, T(13.04));
  tl.to(prods[0]._pb, { scale: 0.88, duration: 0.08 }, T(13.56));
  tl.to(prods[0]._pb, { scale: 1, duration: 0.3, ease: 'back.out(2.4)' }, T(13.64));
  tl.to(badge, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, T(13.64));
  sfx('click', T(13.56), 1); sfx('pop', T(13.66), 0.8);
  tl.to(cur, { opacity: 0, duration: 0.2 }, T(13.85));
  tl.to(sC, { opacity: 0, duration: 0.25, ease: 'power2.in' }, T(13.92));

  // — D. Application mobile : le navigateur devient téléphone
  tl.to(tb3, { opacity: 0, duration: 0.25 }, T(13.92));
  tl.to(dv, { left: 270, width: 540, borderRadius: 78, duration: 0.62, ease: 'expo.inOut' }, T(14.0));
  sfx('morph', T(14.0), 0.8);
  const bz = D(dv, 'a', `left:0;top:0;right:0;bottom:0;border:14px solid ${NAVY};border-radius:inherit;z-index:3`);
  const isl = R(dv, 195, 30, 150, 40, NAVY, 20, 'z-index:3');
  gsap.set([bz, isl], { opacity: 0 });
  tl.to(bz, { opacity: 1, duration: 0.3 }, T(14.25));
  tl.to(isl, { opacity: 1, duration: 0.3 }, T(14.35));
  const sD = G(dv, 0, 0, 540, 1100);
  const dEls = [];
  dEls.push(R(sD, 48, 42, 64, 16, NAVY, 8), R(sD, 430, 44, 60, 12, NAVY, 6));
  dEls.push(R(sD, 44, 118, 180, 16, SL(0.4), 8), R(sD, 44, 148, 300, 30, NAVY, 8));
  const hc = G(sD, 36, 210, 468, 240, `background:${NIGHT};border-radius:28px;overflow:hidden`);
  const ringSvg = SVG(hc, 30, 50, 140, 140,
    `<circle cx="70" cy="70" r="56" fill="none" stroke="${W(0.12)}" stroke-width="14"/>` +
    `<circle class="arc" cx="70" cy="70" r="56" fill="none" stroke="${GREEN}" stroke-width="14" stroke-linecap="round" transform="rotate(-90 70 70)"/>`);
  const arcD = ringSvg.querySelector('.arc');
  const arcL = 2 * Math.PI * 56;
  arcD.style.strokeDasharray = `${arcL} ${arcL}`; arcD.style.strokeDashoffset = arcL;
  R(hc, 200, 70, 200, 20, WHITE, 8); R(hc, 200, 104, 150, 14, W(0.4), 7);
  const dPill = R(hc, 200, 150, 180, 52, GREEN, 26); R(dPill, 40, 20, 100, 12, NAVY, 6);
  const rip = R(hc, 290 - 30, 176 - 30, 60, 60, W(0.45), 30);
  gsap.set(rip, { opacity: 0 });
  dEls.push(hc);
  ['layout-dashboard', 'star', 'heart', 'users'].forEach((ic, i) => {
    const t = G(sD, 36 + i * 120, 480, 100, 100, `background:${MINT};border-radius:26px`);
    I(t, ic, 28, 28, 44, NAVY, 2);
    dEls.push(t);
  });
  ['shopping-cart', 'message-circle', 'layers'].forEach((ic, j) => {
    const r = G(sD, 36, 612 + j * 108, 468, 92, `background:${CLOUD};border-radius:22px`);
    R(r, 18, 18, 56, 56, WHITE, 16); I(r, ic, 32, 32, 28, NAVY, 2);
    R(r, 92, 26, 200, 14, 'rgba(16,39,102,.8)', 7); R(r, 92, 52, 140, 11, SL(0.35), 6);
    dEls.push(r);
  });
  const tab = G(sD, 14, 942, 512, 144, `background:#fff;border-top:2px solid ${BORDER}`);
  ['layout-dashboard', 'search', 'heart', 'users'].forEach((ic, i) => I(tab, ic, 46 + i * 120, 34, 40, i === 0 ? NAVY : SL(0.6), 2));
  R(tab, 60, 86, 12, 12, GREEN, 6); R(tab, 186, 118, 140, 8, NAVY, 4);
  dEls.push(tab);
  gsap.set(dEls, { opacity: 0, y: 30 });
  tl.to(dEls, { opacity: 1, y: 0, duration: 0.55, ease: 'expo.out', stagger: 0.045 }, T(14.3));
  tl.to(arcD, { strokeDashoffset: arcL * 0.25, duration: 0.9, ease: 'power2.out' }, T(14.5));
  tl.to(dPill, { scale: 0.94, duration: 0.08 }, T(14.92));
  tl.to(dPill, { scale: 1, duration: 0.3, ease: 'back.out(2)' }, T(15.0));
  tl.fromTo(rip, { opacity: 0.9, scale: 0.4 }, { opacity: 0, scale: 3.2, duration: 0.6, ease: 'power2.out', immediateRender: false }, T(14.92));
  sfx('tap', T(14.92), 0.9);
  tl.to(dv, { y: 300, opacity: 0, duration: 0.5, ease: 'power3.in' }, T(15.28));

  // — Synthèse : des solutions adaptées à vos objectifs
  const tiles = [['monitor', 'Sites web'], ['layout-dashboard', 'Plateformes<br>digitales'], ['shopping-cart', 'E-commerce'], ['smartphone', 'Applications<br>mobiles']].map(([ic, lab], i) => {
    const t = G(s3, 80 + (i % 2) * 480, 560 + Math.floor(i / 2) * 390, 440, 360, 'background:#fff;border-radius:28px;box-shadow:0 24px 64px rgba(16,39,102,.10),0 4px 16px rgba(16,39,102,.06)');
    R(t, 40, 40, 124, 124, MINT, 30); I(t, ic, 72, 72, 60, NAVY, 2);
    D(t, 'a h2', `left:40px;top:206px;width:370px;font-size:40px;color:${NAVY}`, lab);
    const n = D(t, 'a disp', `left:40px;top:300px;font-size:30px;color:${GDEEP}`, '0' + (i + 1));
    const cb = G(t, 440 - 40 - 72, 40, 72, 72, `background:${GREEN};border-radius:36px`);
    I(cb, 'check', 18, 18, 36, NAVY, 3);
    gsap.set(cb, { scale: 0 });
    t._cb = cb; t._n = n;
    return t;
  });
  gsap.set(tiles, { opacity: 0, y: 70, scale: 0.96 });
  tiles.forEach((t, i) => {
    tl.to(t, { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: 'expo.out' }, T(15.55) + i * 0.12);
    tl.to(t._cb, { scale: 1, duration: 0.45, ease: 'back.out(2.4)' }, T(16.48) + i * 0.14);
    sfx('chime', T(16.48) + i * 0.14, 0.45);
  });
  sfx('swell', T(15.45), 0.5);
  wipe(s3, T(8.85));
  hideAfter(s2, T(9.5));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 4 — UI/UX design, développement web, SEO, optimisation
  // ═════════════════════════════════════════════════════════════════════
  const s4 = scene('dark');
  const h4 = D(s4, 'halo', 'left:-420px;top:-380px;width:1150px;height:1150px');
  tl.fromTo(h4, { x: 0, y: 0 }, { x: 160, y: 120, duration: 9, ease: 'none' }, T(17.9));
  const f4 = fili(s4, 520, 1240, 900, 0.04);
  tl.fromTo(f4, { y: 30 }, { y: -40, duration: 9, ease: 'none' }, T(17.9));
  const sur4 = D(s4, 'a sur g', 'left:80px;top:186px', 'Notre expertise');
  gsap.set(sur4, { opacity: 0, y: 16 });
  tl.to(sur4, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(19.65));
  const et = (lines) => title(s4, 80, 234, 72, lines);
  const E0 = title(s4, 80, 234, 96, [['Notre'], [['expertise', 'g']]]);
  const E1 = et([['UI/UX'], [['Design', 'g']]]);
  const E2 = et([['Développement'], [['web', 'g']]]);
  const E3 = et([['Référencement'], ['naturel', ['SEO', 'g']]]);
  const E4 = et([['Optimisation', 'de'], ['votre', 'présence'], [['digitale.', 'g']]]);
  wordsIn(E0, [T(18.36), T(18.56)]); wordsOut(E0, T(19.36));
  wordsIn(E1, [T(19.76), T(20.5)]); wordsOut(E1, T(20.98));
  wordsIn(E2, [T(21.38), T(21.78)]); wordsOut(E2, T(22.17));
  wordsIn(E3, [T(22.58), T(23.08), T(23.58)]); wordsOut(E3, T(24.24));
  wordsIn(E4, [T(24.64), T(25.2), T(25.5), T(25.66), T(26.04)]);

  const P = G(s4, 80, 520, 920, 860, `background:${NAVY};border-radius:32px;overflow:hidden;box-shadow:inset 0 0 0 2px rgba(255,255,255,.05);background-image:radial-gradient(rgba(255,255,255,.07) 2px, transparent 2.5px);background-size:40px 40px;background-position:20px 20px`);
  gsap.set(P, { opacity: 0, y: 70 });
  tl.to(P, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, T(18.45));

  // Rangée de pastilles : les 4 expertises associées
  const pIcons = ['pen-tool', 'code-xml', 'search', 'trending-up'], pLabs = ['UI/UX', 'Web', 'SEO', 'Optimisation'];
  const track = R(s4, 140, 1498, 800, 4, W(0.1), 2);
  const fillL = R(s4, 140, 1498, 800, 4, GREEN, 2, 'transform-origin:0 50%');
  gsap.set(fillL, { scaleX: 0 });
  const pst = pIcons.map((ic, i) => {
    const x = 80 + i * 266.67;
    const p = G(s4, x, 1440, 120, 120);
    R(p, 0, 0, 120, 120, NAVY, 28, `box-shadow:inset 0 0 0 2px ${W(0.1)}`);
    I(p, ic, 34, 34, 52, W(0.4), 2);
    const done = I(p, ic, 34, 34, 52, GREEN, 2);
    const act = G(p, 0, 0, 120, 120, `background:${GREEN};border-radius:28px`);
    I(act, ic, 34, 34, 52, NAVY, 2);
    const lab = D(s4, 'a', `left:${x - 50}px;top:1580px;width:220px;text-align:center;font:600 24px Inter;color:${W(0.55)}`, pLabs[i]);
    gsap.set([done, act], { opacity: 0 });
    gsap.set([p, lab], { opacity: 0, y: 30 });
    return { p, done, act, lab };
  });
  gsap.set(track, { opacity: 0 });
  tl.to(track, { opacity: 1, duration: 0.5 }, T(18.9));
  pst.forEach((o, i) => tl.to([o.p, o.lab], { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(18.98) + i * 0.1));
  const actT = [T(19.76), T(21.38), T(22.58), T(24.64)];
  pst.forEach((o, i) => {
    tl.fromTo(o.act, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)', immediateRender: false }, actT[i]);
    tl.to(o.lab, { color: WHITE, duration: 0.3 }, actT[i]);
    sfx('pop', actT[i], 0.55);
    if (i < 3) {
      tl.to(o.act, { opacity: 0, duration: 0.3 }, actT[i + 1]);
      tl.to(o.done, { opacity: 1, duration: 0.3 }, actT[i + 1]);
    }
    if (i > 0) tl.to(fillL, { scaleX: i / 3, duration: 0.6, ease: 'power3.inOut' }, actT[i]);
  });

  // (a) UI/UX Design : wireframe → maquette, nuancier, typographie, tracé à la plume
  const pa = G(P, 0, 0, 920, 860);
  const ph = G(pa, 100, 110, 320, 640, `border:4px solid ${W(0.4)};border-radius:44px`);
  const wfDefs = [[24, 44, 264, 44, W(0.9), 12], [24, 110, 264, 200, MINT, 20], [24, 330, 220, 20, W(0.85), 10], [24, 364, 170, 20, W(0.45), 10], [24, 420, 264, 70, GREEN, 18], [24, 540, 264, 52, W(0.14), 16]];
  const wfO = [], wfF = [];
  wfDefs.forEach(([x, y, w, h, c, r]) => {
    wfO.push(R(ph, x, y, w, h, 'transparent', r, `border:3px dashed ${W(0.35)}`));
    wfF.push(R(ph, x, y, w, h, c, r));
  });
  gsap.set(ph, { opacity: 0, y: 40 });
  gsap.set(wfO, { opacity: 0 });
  gsap.set(wfF, { opacity: 0, scale: 0.94 });
  tl.to(ph, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(19.62));
  tl.to(wfO, { opacity: 1, duration: 0.3, stagger: 0.05 }, T(19.72));
  tl.to(wfF, { opacity: 1, scale: 1, duration: 0.45, ease: 'expo.out', stagger: 0.08 }, T(20.3));
  tl.to(wfO, { opacity: 0, duration: 0.3, stagger: 0.08 }, T(20.38));
  const sw = [NIGHT, GREEN, WHITE].map((c, i) => R(pa, 500 + i * 124, 120, 100, 100, c, 50, c === NIGHT ? `box-shadow:inset 0 0 0 3px ${W(0.5)}` : ''));
  gsap.set(sw, { scale: 0 });
  tl.to(sw, { scale: 1, duration: 0.5, ease: 'back.out(2.2)', stagger: 0.1 }, T(19.85));
  const aa = D(pa, 'a disp', `left:500px;top:262px;font-size:150px;color:${WHITE};line-height:1`, 'Aa');
  gsap.set(aa, { opacity: 0, y: 30 });
  tl.to(aa, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(20.0));
  const bez = SVG(pa, 480, 520, 380, 240,
    `<line x1="20" y1="200" x2="110" y2="40" stroke="${W(0.35)}" stroke-width="2.5"/><line x1="360" y1="40" x2="260" y2="230" stroke="${W(0.35)}" stroke-width="2.5"/>` +
    `<path class="bz" d="M20 200 C 110 40, 260 230, 360 40" fill="none" stroke="${GREEN}" stroke-width="6" stroke-linecap="round"/>` +
    `<circle cx="110" cy="40" r="9" fill="${WHITE}"/><circle cx="260" cy="230" r="9" fill="${WHITE}"/>` +
    `<rect x="10" y="190" width="20" height="20" fill="${NAVY}" stroke="${GREEN}" stroke-width="4"/><rect class="endsq" x="350" y="30" width="20" height="20" fill="${NAVY}" stroke="${GREEN}" stroke-width="4"/>`);
  const bzP = bez.querySelector('.bz');
  const bzL = prepDraw(bzP);
  const pen = I(pa, 'pen-tool', 0, 0, 56, GREEN, 2);
  const penPos = (len) => { const pt = bzP.getPointAtLength(len); gsap.set(pen, { x: 480 + pt.x - 5, y: 520 + pt.y - 5 }); };
  penPos(0);
  gsap.set([bez, pen], { opacity: 0 });
  tl.to([bez, pen], { opacity: 1, duration: 0.25 }, T(19.9));
  const pd = { l: 0 };
  tl.to(pd, { l: bzL, duration: 0.85, ease: 'power2.inOut', onUpdate: () => { bzP.style.strokeDashoffset = bzL - pd.l; penPos(pd.l); } }, T(19.98));
  const gH = G(pa, 40, 529, 840, 0, `border-top:3px dashed ${GREEN};transform-origin:0 50%`);
  const gV = G(pa, 127, 60, 0, 760, `border-left:3px dashed ${GREEN};transform-origin:50% 0`);
  gsap.set(gH, { scaleX: 0 }); gsap.set(gV, { scaleY: 0 });
  tl.to(gH, { scaleX: 1, duration: 0.5, ease: 'power3.out' }, T(20.62));
  tl.to(gV, { scaleY: 1, duration: 0.5, ease: 'power3.out' }, T(20.7));
  tl.to([gH, gV], { opacity: 0, duration: 0.3 }, T(21.05));
  sfx('tick', T(20.3), 0.4); sfx('tick', T(20.62), 0.4);
  tl.to(pa, { opacity: 0, scale: 0.97, duration: 0.3, ease: 'power2.in' }, T(21.2));

  // (b) Développement web : l'éditeur de code produit la page
  const pb = G(P, 0, 0, 920, 860);
  const cw = G(pb, 60, 70, 800, 520, `background:${NIGHT};border-radius:22px;overflow:hidden`);
  [0, 1, 2].forEach((i) => R(cw, 24 + i * 26, 24, 14, 14, W(0.2), 7));
  R(cw, 110, 18, 170, 28, W(0.07), 14);
  const C = { g: GREEN, w: W(0.8), d: W(0.32) };
  const code = [
    [0, [[70, 'g'], [150, 'w'], [40, 'd']]], [1, [[90, 'g'], [200, 'd']]], [2, [[120, 'w'], [90, 'g'], [60, 'd']]],
    [2, [[160, 'd'], [110, 'w']]], [1, [[60, 'g']]], [1, [[100, 'g'], [180, 'w'], [70, 'd']]], [2, [[140, 'd'], [120, 'g']]],
    [2, [[90, 'w'], [200, 'd']]], [1, [[60, 'g']]], [0, [[70, 'g']]],
  ];
  const lines = code.map(([ind, toks], i) => {
    const y = 82 + i * 40;
    R(cw, 26, y + 2, 22, 10, W(0.15), 5);
    const ln = G(cw, 72 + ind * 38, y, 640, 16, 'overflow:hidden');
    let x = 0;
    toks.forEach(([w, c]) => { R(ln, x, 0, w, 14, C[c], 7); x += w + 12; });
    ln._w = x;
    gsap.set(ln, { width: 0 });
    return ln;
  });
  const caret = R(cw, 72, 78, 4, 24, GREEN, 2);
  gsap.set(caret, { opacity: 0 });
  gsap.set(cw, { opacity: 0, y: 40 });
  tl.to(cw, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' }, T(21.3));
  tl.set(caret, { opacity: 1 }, T(21.4));
  lines.forEach((ln, i) => {
    const t = T(21.42) + i * 0.065;
    const ind = code[i][0];
    tl.to(ln, { width: ln._w, duration: 0.11, ease: 'none' }, t);
    tl.set(caret, { left: 72 + ind * 38 + ln._w, top: 78 + i * 40 }, t + 0.11);
    if (i % 2 === 0) sfx('type', t, 0.35);
  });
  const pv = G(pb, 440, 450, 400, 330, 'background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.35)');
  const pvh = R(pv, 16, 16, 368, 132, NIGHT, 14);
  R(pvh, 22, 30, 200, 16, WHITE, 6); R(pvh, 22, 56, 140, 16, GREEN, 6); R(pvh, 22, 92, 90, 24, GREEN, 12);
  [0, 1, 2].forEach((i) => { const c = R(pv, 16 + i * 124, 164, 112, 96, MINT, 12); R(c, 14, 14, 30, 30, NAVY, 8); R(c, 14, 60, 70, 8, NAVY, 4); });
  R(pv, 16, 278, 220, 12, 'rgba(16,39,102,.3)', 6); R(pv, 16, 300, 160, 10, SL(0.3), 5);
  gsap.set(pv, { opacity: 0, scale: 0.7, transformOrigin: '70% 80%' });
  tl.to(pv, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.5)' }, T(22.06));
  sfx('pop', T(22.06), 0.7);
  tl.to(pb, { opacity: 0, scale: 0.97, duration: 0.28, ease: 'power2.in' }, T(22.42));

  // (c) Référencement naturel SEO : la page remonte en tête des résultats
  const pc = G(P, 0, 0, 920, 860);
  const sbar = G(pc, 60, 80, 800, 100, 'background:#fff;border-radius:50px');
  I(sbar, 'search', 34, 28, 44, NAVY, 2.2);
  const q = G(sbar, 104, 42, 520, 16, 'overflow:hidden');
  R(q, 0, 0, 150, 16, 'rgba(16,39,102,.4)', 8); R(q, 164, 0, 110, 16, 'rgba(16,39,102,.4)', 8); R(q, 288, 0, 170, 16, 'rgba(16,39,102,.4)', 8);
  gsap.set(q, { width: 0 });
  const res = [0, 1, 2, 3].map((i) => {
    const ours = i === 3;
    const r = G(pc, 60, 230 + i * 140, 800, 120, `background:${ours ? 'rgba(76,255,169,.08)' : W(0.06)};border-radius:20px;${ours ? `box-shadow:inset 0 0 0 3px ${GREEN}` : ''}`);
    R(r, 24, 22, 36, 36, ours ? GREEN : W(0.18), 18); R(r, 74, 34, 200, 10, W(0.25), 5);
    R(r, 24, 74, ours ? 420 : 460 - i * 30, 16, ours ? GREEN : W(0.7), 8); R(r, 24, 98, 600, 8, W(0.22), 4);
    return r;
  });
  const up = G(pc, 60 + 800 - 24 - 64, 230 + 28, 64, 64, `background:${GREEN};border-radius:32px`);
  I(up, 'arrow-up', 14, 14, 36, NAVY, 3);
  gsap.set(up, { scale: 0 });
  gsap.set(sbar, { opacity: 0, y: 30 });
  gsap.set(res, { opacity: 0, y: 40 });
  tl.to(sbar, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' }, T(22.5));
  tl.to(q, { width: 470, duration: 0.45, ease: 'none' }, T(22.62));
  tl.to(res, { opacity: 1, y: 0, duration: 0.55, ease: 'expo.out', stagger: 0.06 }, T(22.72));
  tl.to(res[3], { y: -420, duration: 0.75, ease: 'expo.inOut' }, T(23.12));
  tl.to(res.slice(0, 3), { y: 140, duration: 0.75, ease: 'expo.inOut' }, T(23.12));
  tl.to(up, { scale: 1, duration: 0.45, ease: 'back.out(2.4)' }, T(23.82));
  sfx('rise', T(23.1), 0.8); sfx('pop', T(23.82), 0.7);
  tl.to(pc, { opacity: 0, scale: 0.97, duration: 0.28, ease: 'power2.in' }, T(24.24));

  // (d) Optimisation de la présence digitale : courbe verte sur fond Nuit, jauges
  const pd2 = G(P, 0, 0, 920, 860);
  const ch = G(pd2, 60, 70, 800, 480, `background:${NIGHT};border-radius:24px;overflow:hidden`);
  for (let j = 0; j < 4; j++) R(ch, 40, 110 + j * 90, 720, 2, W(0.06), 1);
  const cols4 = [0, 1, 2, 3, 4, 5].map((i) => R(ch, 70 + i * 116, 420 - (90 + i * 50), 64, 90 + i * 50, W(0.07), 12, 'transform-origin:50% 100%'));
  gsap.set(cols4, { scaleY: 0 });
  const cSvg = SVG(ch, 0, 0, 800, 480,
    `<path class="ar" d="M40 410 C 140 395, 200 350, 280 340 S 420 280, 500 240 S 660 130, 760 92 L760 420 L40 420 Z" fill="rgba(76,255,169,.10)"/>` +
    `<path class="ln" d="M40 410 C 140 395, 200 350, 280 340 S 420 280, 500 240 S 660 130, 760 92" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>` +
    `<circle class="ring" cx="760" cy="92" r="14" fill="none" stroke="${GREEN}" stroke-width="4"/><circle class="dt" cx="760" cy="92" r="14" fill="${GREEN}"/>`);
  const oLn = cSvg.querySelector('.ln'), oAr = cSvg.querySelector('.ar'), oDt = cSvg.querySelector('.dt'), oRing = cSvg.querySelector('.ring');
  prepDraw(oLn);
  gsap.set([oAr, oDt, oRing], { opacity: 0 });
  gsap.set(oRing, { transformOrigin: '50% 50%' });
  const gauges = ['gauge', 'smartphone', 'search'].map((ic, i) => {
    const g = G(pd2, 60 + i * 275, 590, 250, 210, `background:${NIGHT};border-radius:22px`);
    const gs = SVG(g, 0, 0, 250, 210,
      `<path d="M45 160 A 80 80 0 0 1 205 160" fill="none" stroke="${W(0.08)}" stroke-width="18" stroke-linecap="round"/>` +
      `<path class="v" d="M45 160 A 80 80 0 0 1 205 160" fill="none" stroke="${GREEN}" stroke-width="18" stroke-linecap="round"/>`);
    const v = gs.querySelector('.v');
    const L = prepDraw(v);
    I(g, ic, 107, 118, 36, W(0.75), 2);
    g._v = v; g._L = L;
    return g;
  });
  gsap.set([ch, ...gauges], { opacity: 0, y: 40 });
  tl.to([ch, ...gauges], { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.07 }, T(24.38));
  tl.to(cols4, { scaleY: 1, duration: 0.6, ease: 'expo.out', stagger: 0.07 }, T(24.6));
  tl.to(oLn, { strokeDashoffset: 0, duration: 1.0, ease: 'power2.inOut' }, T(24.75));
  tl.to(oAr, { opacity: 1, duration: 0.5 }, T(25.5));
  tl.to(oDt, { opacity: 1, duration: 0.2 }, T(25.72));
  tl.fromTo(oRing, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2.6, duration: 0.8, ease: 'power2.out', immediateRender: false }, T(25.76));
  gauges.forEach((g, i) => tl.to(g._v, { strokeDashoffset: g._L * (1 - [0.78, 0.9, 0.96][i]), duration: 1.0, ease: 'power2.out' }, T(24.95) + i * 0.12));
  sfx('rise', T(24.75), 0.7); sfx('pop', T(25.72), 0.6);
  wipe(s4, T(17.88));
  hideAfter(s3, T(18.55));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 5 — Méthode : conseil → conception → développement → déploiement, performance, évolution
  // ═════════════════════════════════════════════════════════════════════
  const s5 = scene('white');
  const sur5 = D(s5, 'a sur gd', 'left:80px;top:186px', 'Notre méthode');
  gsap.set(sur5, { opacity: 0, y: 16 });
  tl.to(sur5, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(26.7));
  const mt = (lines) => title(s5, 80, 234, 72, lines, { color: NAVY });
  const M1 = mt([['Du', 'conseil'], ['au', ['déploiement.', 'gd']]]);
  const M2 = mt([['Accompagnement'], [['à', 'gd'], ['chaque', 'gd'], ['étape.', 'gd']]]);
  const M3 = mt([['Performance'], [['&', 'gd'], ['évolution.', 'gd']]]);
  wordsIn(M1, [T(26.66), T(27.26), T(29.32), T(29.54)]); wordsOut(M1, T(30.18));
  wordsIn(M2, [T(30.62), T(31.24), T(31.4), T(31.62)]); wordsOut(M2, T(32.22));
  wordsIn(M3, [T(32.62), T(34.86), T(35.4)]);

  const steps = [['01', 'compass', 'Conseil', T(27.26)], ['02', 'pencil-ruler', 'Conception', T(27.9)], ['03', 'code-xml', 'Développement', T(28.86)], ['04', 'rocket', 'Déploiement', T(29.54)]].map(([n, ic, lab, t], i) => {
    const w = G(s5, 104 + i * 28, 480 + i * 172, 800, 150);
    D(w, 'a', `left:0;top:0;width:800px;height:150px;border-radius:16px;background:${i % 2 ? NIGHT : NAVY};transform:skewX(-12deg)`);
    D(w, 'a disp', `left:62px;top:46px;font-size:48px;color:${GREEN}`, n);
    const icn = I(w, ic, 172, 47, 56, WHITE, 2);
    D(w, 'a h2', `left:258px;top:48px;font-size:42px;color:${WHITE}`, lab);
    const cb = G(w, 668, 39, 72, 72, `background:${GREEN};border-radius:36px`);
    I(cb, 'check', 18, 18, 36, NAVY, 3);
    gsap.set(cb, { scale: 0 });
    gsap.set(w, { x: -1150 });
    tl.to(w, { x: 0, duration: 0.75, ease: 'expo.out' }, t - 0.06);
    sfx('whoosh_s', t - 0.06, 0.55);
    w._cb = cb; w._ic = icn;
    return w;
  });
  tl.to(steps[3]._ic, { x: 6, y: -6, duration: 0.5, ease: 'power2.out', yoyo: true, repeat: 1 }, T(29.9));
  steps.forEach((w, i) => { tl.to(w._cb, { scale: 1, duration: 0.45, ease: 'back.out(2.4)' }, T(30.92) + i * 0.22); sfx('chime', T(30.92) + i * 0.22, 0.45); });
  tl.to(steps, { x: -1150, duration: 0.5, ease: 'power3.in', stagger: 0.05 }, T(32.15));

  // Performance : jauge
  const pc5 = G(s5, 80, 480, 920, 520, `background:${NAVY};border-radius:32px;overflow:hidden`);
  const pp = R(pc5, 48, 48, 88, 88, 'rgba(76,255,169,.12)', 22); I(pp, 'gauge', 22, 22, 44, GREEN, 2);
  D(pc5, 'a sur', `left:160px;top:78px;color:${W(0.75)}`, 'Performance');
  let ticks = '';
  for (let k = 0; k <= 10; k++) {
    const a = Math.PI + (k / 10) * Math.PI;
    const c = Math.cos(a), s = Math.sin(a);
    ticks += `<line x1="${460 + 268 * c}" y1="${450 + 268 * s}" x2="${460 + 290 * c}" y2="${450 + 290 * s}" stroke="${W(0.22)}" stroke-width="4" stroke-linecap="round"/>`;
  }
  const gSvg = SVG(pc5, 0, 0, 920, 520,
    ticks + `<path d="M230 450 A 230 230 0 0 1 690 450" fill="none" stroke="${W(0.08)}" stroke-width="34" stroke-linecap="round"/>` +
    `<path class="v" d="M230 450 A 230 230 0 0 1 690 450" fill="none" stroke="${GREEN}" stroke-width="34" stroke-linecap="round"/>` +
    `<line class="nd" x1="460" y1="450" x2="290" y2="450" stroke="${WHITE}" stroke-width="8" stroke-linecap="round"/><circle cx="460" cy="450" r="24" fill="${WHITE}"/><circle cx="460" cy="450" r="10" fill="${NAVY}"/>`);
  const gV5 = gSvg.querySelector('.v'), nd = gSvg.querySelector('.nd');
  const gL5 = prepDraw(gV5);
  gsap.set(nd, { rotation: 0, svgOrigin: '460 450' });
  gsap.set(pc5, { opacity: 0, y: 80 });
  tl.to(pc5, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(32.45));
  tl.to(gV5, { strokeDashoffset: gL5 * 0.1, duration: 1.5, ease: 'power2.inOut' }, T(32.95));
  tl.to(nd, { rotation: 162, svgOrigin: '460 450', duration: 1.5, ease: 'power2.inOut' }, T(32.95));
  sfx('rise', T(32.95), 0.7);

  // Évolution : courbe de croissance
  const ec5 = G(s5, 80, 1040, 920, 520, `background:${NIGHT};border-radius:32px;overflow:hidden`);
  const ep = R(ec5, 48, 48, 88, 88, 'rgba(76,255,169,.12)', 22); I(ep, 'trending-up', 22, 22, 44, GREEN, 2);
  D(ec5, 'a sur', `left:160px;top:78px;color:${W(0.75)}`, 'Évolution');
  for (let j = 0; j < 3; j++) R(ec5, 60, 220 + j * 90, 800, 2, W(0.06), 1);
  const eb = [0, 1, 2, 3, 4, 5, 6].map((i) => R(ec5, 80 + i * 112, 470 - (60 + i * 38), 64, 60 + i * 38, W(0.07), 12, 'transform-origin:50% 100%'));
  gsap.set(eb, { scaleY: 0 });
  const eSvg = SVG(ec5, 60, 160, 800, 320,
    `<path class="ln" d="M0 290 C 100 280, 160 240, 240 230 S 380 180, 460 160 S 640 70, 800 34" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>` +
    `<circle class="dt" cx="800" cy="34" r="14" fill="${GREEN}"/>`);
  const eLn = eSvg.querySelector('.ln'), eDt = eSvg.querySelector('.dt');
  prepDraw(eLn);
  gsap.set(eDt, { opacity: 0 });
  const eup = G(ec5, 920 - 48 - 64, 48, 64, 64, `background:${GREEN};border-radius:32px`);
  I(eup, 'arrow-up', 14, 14, 36, NAVY, 3);
  gsap.set(eup, { scale: 0 });
  gsap.set(ec5, { opacity: 0, y: 80 });
  tl.to(ec5, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(34.8));
  tl.to(eb, { scaleY: 1, duration: 0.6, ease: 'expo.out', stagger: 0.06 }, T(35.0));
  tl.to(eLn, { strokeDashoffset: 0, duration: 1.0, ease: 'power2.inOut' }, T(35.15));
  tl.to(eDt, { opacity: 1, duration: 0.2 }, T(36.1));
  tl.to(eup, { scale: 1, duration: 0.45, ease: 'back.out(2.4)' }, T(36.12));
  sfx('rise', T(35.15), 0.6); sfx('pop', T(36.12), 0.6);
  wipe(s5, T(26.3));
  hideAfter(s4, T(26.95));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 6 — « Digitalux, le web pensé pour vos ambitions » + contact WhatsApp
  // ═════════════════════════════════════════════════════════════════════
  const s6 = scene('dark');
  const d6 = D(s6, 'diag', 'left:700px;width:1000px');
  tl.fromTo(d6, { x: 800 }, { x: 0, duration: 1.3, ease: 'expo.out' }, T(36.55));
  const f6 = fili(s6, 420, 1020, 1250, 0.05);
  tl.fromTo(f6, { y: 50 }, { y: -40, duration: 6.5, ease: 'none' }, T(36.45));
  const h6 = D(s6, 'halo', 'left:-20px;top:200px;width:1120px;height:1120px');
  tl.fromTo(h6, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 2.0, ease: 'power2.out' }, T(36.8));
  tl.to(h6, { x: 40, y: 60, duration: 4, ease: 'sine.inOut' }, T(38.8));
  const L6 = logoNeg(s6, 130, 560, 820);
  logoReveal(L6, T(37.06));
  const sig = title(s6, 0, 1036, 56, [['Le', 'web,', 'pensé'], ['pour', 'vos', 'ambitions.']], { base: 'h2', w: 1080, css: `text-align:center;color:${GREEN}` });
  wordsIn(sig, [T(38.22), T(38.32), T(38.6), T(39.34), T(39.5), T(39.64)], 0.8);
  const ctaL = D(s6, 'a', `left:0;top:1292px;width:1080px;text-align:center;font:500 34px Inter;color:${W(0.82)}`, 'Parlons de votre projet sur WhatsApp');
  const ctaW = G(s6, 0, 1356, 1080, 136, 'display:flex;justify-content:center');
  const cta = D(ctaW, '', `position:relative;display:flex;align-items:center;gap:22px;height:136px;padding:0 60px;border-radius:30px;background:${GREEN};color:${NAVY};font:700 52px Inter;letter-spacing:.01em;white-space:nowrap`,
    iconSvg('message-circle', 56, NAVY, 2.2) + '<span>+224&nbsp;629&nbsp;35&nbsp;29&nbsp;73</span>');
  const ctaRing = D(ctaW, 'a', `left:50%;top:0;height:136px;border-radius:34px;border:4px solid ${GREEN}`);
  const cw6 = cta.offsetWidth;
  gsap.set(ctaL, { opacity: 0, y: 24 });
  gsap.set(cta, { opacity: 0, scale: 0.86 });
  tl.to(ctaL, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' }, T(39.92));
  tl.to(cta, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' }, T(40.06));
  sfx('pop', T(40.06), 0.9);
  gsap.set(ctaRing, { width: cw6, x: -cw6 / 2, opacity: 0 });
  tl.fromTo(ctaRing, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.16, duration: 1.1, ease: 'power2.out', immediateRender: false }, T(41.15));
  wipe(s6, T(36.45));
  hideAfter(s5, T(37.1));

  // Symbole en bas à droite (règle vidéo de la charte) pendant les scènes sans grand logo
  const wm = D(stage, '', '');
  wm.id = 'wm';
  wm.innerHTML = `<svg viewBox="${LOGOS.sym.vb}" style="width:100%;height:100%;display:block">${LOGOS.sym.paths[0]}</svg>`;
  tl.to(wm, { opacity: 1, duration: 0.4 }, T(9.45));
  tl.to(wm, { opacity: 0, duration: 0.3 }, T(36.4));

  tl.set({}, {}, DUR);   // fixe la durée totale

  window.DUR = DUR;
  window.SFX = SFX.sort((a, b) => a.t - b.t);
  window.seek = (t) => { tl.seek(t, false); };
  window.__ready = true;
})();
