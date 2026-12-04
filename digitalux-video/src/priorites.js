/* Digitalux — vidéo conseil « 5 priorités digitales pour 2027 », 9:16 (1080×1920 CSS px, rendu ×2 = 2160×3840).
   Toute l'animation tient dans une timeline GSAP en pause : window.seek(t) affiche l'image exacte à t secondes.
   Les temps "VO" proviennent de la transcription mot à mot de la voix off (scripts/vo_priorites.json). */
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
  const DUR = T(43.9);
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
  // Scènes sombres : motif de fond Digitalux. Toutes les couches de motif suivent la même dérive lente,
  // le motif reste donc continu d'une scène sombre à l'autre pendant les transitions.
  const PATS = [];
  const scene = (cls, css = '') => {
    const s = D(stage, 'scene ' + cls, css);
    if (cls === 'dark') PATS.push(D(s, 'pat'));
    return s;
  };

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
  // Fenêtre de navigateur stylisée (barre + pastille « En ligne » masquée)
  function browserChrome(p, w) {
    const tb = G(p, 0, 0, w, 60, `background:${CLOUD}`);
    ['#E5484D', ALERT, GDEEP].forEach((c, i) => R(tb, 26 + i * 25, 23, 14, 14, c, 7));
    R(tb, 120, 14, Math.min(460, w - 360), 32, WHITE, 16);
    R(tb, 146, 25, 170, 10, SL(0.3), 5);
    const live = G(tb, w - 196, 10, 176, 40, `background:${MINT};border-radius:20px`);
    R(live, 18, 13, 14, 14, GDEEP, 7);
    D(live, 'a', `left:42px;top:7px;font:600 22px Inter;color:${GDEEP}`, 'En ligne');
    gsap.set(live, { scale: 0, opacity: 0 });
    return live;
  }

  const PRIO = [['monitor', 'Site web professionnel'], ['search', 'Visibilité sur Google'], ['users', 'Expérience digitale'], ['shopping-cart', 'Plateforme e-commerce'], ['layout-dashboard', 'Outils et applications']];
  // Étiquette arrondie (icône + texte)
  function tag(p, x, y, ic, txt, onDark, right) {
    const e = D(p, 'a', `top:${y}px;display:flex;align-items:center;gap:12px;height:72px;padding:0 26px;border-radius:36px;white-space:nowrap;font:600 30px Inter;` +
      (onDark ? `background:${GREEN};color:${NAVY};box-shadow:0 12px 30px rgba(0,0,0,.28)` : `background:#fff;color:${NAVY};box-shadow:0 0 0 2px ${BORDER},0 14px 34px rgba(16,39,102,.12)`),
      iconSvg(ic, 34, onDark ? NAVY : GDEEP, 2.2) + txt);
    e.style.left = (right ? x - e.offsetWidth : x) + 'px';
    return e;
  }
  // En-tête d'une priorité : « Premièrement », grand numéro, jauge 5 segments
  function prioHead(sc, n, word, t, dark) {
    const acc = dark ? GREEN : GDEEP, off = dark ? W(0.16) : SL(0.2);
    const sur = D(sc, 'a sur', `left:80px;top:186px;color:${acc}`, word);
    fadeUp(sur, t, 0.6);
    const num = D(sc, 'a disp', `left:74px;top:226px;font-size:150px;line-height:1;color:${acc}`, '0' + n);
    gsap.set(num, { opacity: 0, x: -40 });
    tl.to(num, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' }, t + 0.05);
    for (let i = 0; i < 5; i++) {
      R(sc, 708 + i * 60, 197, 50, 8, i < n - 1 ? acc : off, 4);
      if (i === n - 1) {
        const f = R(sc, 708 + i * 60, 197, 50, 8, acc, 4, 'transform-origin:0 50%');
        gsap.set(f, { scaleX: 0 });
        tl.to(f, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, t + 0.1);
      }
    }
    sfx('tick', t, 0.6);
  }
  const cardShadow = 'box-shadow:0 24px 64px rgba(16,39,102,.12),0 4px 16px rgba(16,39,102,.08)';
  const darkCard = `background:${NIGHT};border-radius:30px;box-shadow:inset 0 0 0 2px ${W(0.08)},0 30px 80px rgba(0,0,0,.3)`;

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 1 — « En 2027, les PME guinéennes ne peuvent plus se permettre de négliger le digital.
  //            Voici 5 priorités pour faire évoluer votre entreprise »
  // ═════════════════════════════════════════════════════════════════════
  const s1 = scene('dark', '--x:-100');
  const h1 = D(s1, 'halo', 'left:-35px;top:-150px;width:1150px;height:1150px');
  tl.fromTo(h1, { x: 0, y: 0 }, { x: 120, y: 180, duration: 8.6, ease: 'none' }, 0);

  const yr = D(s1, 'a disp', `left:0;top:360px;width:1080px;text-align:center;font-size:250px;line-height:1;color:${WHITE}`,
    `202<span style="display:inline-block;height:1em;overflow:hidden;vertical-align:top"><span class="rin" style="display:block"><span style="display:block">6</span><span style="display:block;color:${GREEN}">7</span></span></span>`);
  const rin = yr.querySelector('.rin');
  gsap.set(yr, { opacity: 0, scale: 0.92, transformOrigin: '50% 50%' });
  tl.to(yr, { opacity: 1, scale: 1, duration: 0.9, ease: 'expo.out' }, 0.08);
  tl.to(rin, { yPercent: -50, duration: 0.6, ease: 'expo.inOut' }, T(0.25));
  sfx('swell', 0.05, 0.6); sfx('snap', T(0.55), 0.7);

  const tP = title(s1, 0, 690, 64, [['Les', ['PME', 'g'], ['guinéennes', 'g']], ['ne', 'peuvent', 'plus', 'négliger'], ['le', ['digital.', 'g']]], { w: 1080, css: 'text-align:center' });
  wordsIn(tP, [T(1.22), T(1.36), T(1.74), T(2.2), T(2.44), T(2.56), T(3.62), T(4.02), T(4.18)], 0.7);

  // PME → digital
  const tileD = (x, y, s, ic, col) => {
    const e = G(s1, x, y, s, s, `background:${W(0.07)};border-radius:${s * 0.26}px;box-shadow:inset 0 0 0 2px ${W(0.14)}`);
    I(e, ic, s * 0.25, s * 0.25, s * 0.5, col, 2);
    return e;
  };
  const store = tileD(130, 1010, 190, 'store', GREEN);
  const storeL = D(s1, 'a', `left:130px;top:1218px;width:190px;text-align:center;font:600 30px Inter;color:#fff`, 'PME');
  const gTag = D(s1, 'a', `top:1270px;display:flex;align-items:center;gap:8px;height:50px;padding:0 18px;border-radius:25px;background:${W(0.1)};font:600 24px Inter;color:#fff;white-space:nowrap`, iconSvg('map-pin', 26, GREEN, 2.2) + 'Guinée');
  gTag.style.left = (225 - gTag.offsetWidth / 2) + 'px';
  popIn(store, T(1.36), 0.5); fadeUp(storeL, T(1.4), 0.6); popIn(gTag, T(1.74), 0.5);
  sfx('pop', T(1.36), 0.6); sfx('tick', T(1.74), 0.5);
  const conn = SVG(s1, 336, 1085, 170, 40,
    `<defs><clipPath id="cc1"><rect class="cr" x="0" y="0" width="0" height="40"/></clipPath></defs>` +
    `<g clip-path="url(#cc1)"><line x1="0" y1="20" x2="150" y2="20" stroke="${GREEN}" stroke-width="4" stroke-dasharray="12 10" stroke-linecap="round"/>` +
    `<path d="M148 8 L164 20 L148 32" fill="none" stroke="${GREEN}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  tl.to(conn.querySelector('.cr'), { attr: { width: 170 }, duration: 0.35, ease: 'power2.out' }, T(3.95));
  const devs = [['monitor', 530], ['smartphone', 690], ['globe', 850]].map(([ic, x], k) => {
    const e = tileD(x, 1040, 130, ic, WHITE);
    popIn(e, T(4.18) + k * 0.1, 0.5);
    sfx('pop', T(4.18) + k * 0.1, 0.45);
    return e;
  });
  wordsOut(tP, T(4.85));
  tl.to([yr, store, storeL, gTag, conn, ...devs], { opacity: 0, y: -40, duration: 0.45, ease: 'power3.in', stagger: 0.03 }, T(4.82));
  sfx('whoosh_s', T(4.85), 0.4);

  // « Voici 5 priorités »
  const five = D(s1, 'a disp', `left:74px;top:300px;font-size:300px;line-height:1;color:${GREEN}`, '5');
  const fiveW = five.offsetWidth;
  const prT = title(s1, 74 + fiveW + 30, 466, 92, [['priorités']], { base: 'h2', w: 760 });
  gsap.set(five, { opacity: 0, scale: 0.6, transformOrigin: '50% 70%' });
  tl.to(five, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.8)' }, T(5.56));
  sfx('pop', T(5.56), 0.8);
  wordsIn(prT, [T(5.86)], 0.7);
  const sub0 = D(s1, 'a', `left:80px;top:640px;display:flex;align-items:center;gap:14px;font:500 40px Inter;color:${W(0.82)}`, iconSvg('trending-up', 40, GREEN, 2.4) + 'pour faire évoluer votre entreprise');
  fadeUp(sub0, T(6.64));
  PRIO.forEach(([ic, lab], i) => {
    const c = G(s1, 80, 760 + i * 120, 920, 100, `background:${W(0.06)};border-radius:24px;box-shadow:inset 0 0 0 2px ${W(0.12)}`);
    D(c, 'a disp', `left:32px;top:26px;font-size:38px;color:${GREEN}`, '0' + (i + 1));
    I(c, ic, 136, 28, 44, WHITE, 2);
    D(c, 'a', `left:204px;top:28px;font:600 34px Inter;color:#fff`, lab);
    gsap.set(c, { opacity: 0, x: 120 });
    tl.to(c, { opacity: 1, x: 0, duration: 0.6, ease: 'expo.out' }, T(6.0) + i * 0.12);
    sfx('tick', T(6.0) + i * 0.12, 0.35);
  });

  // ═════════════════════════════════════════════════════════════════════
  // PRIORITÉ 1 — « Créez un site web professionnel pour renforcer votre crédibilité »
  // ═════════════════════════════════════════════════════════════════════
  const s2 = scene('light');
  prioHead(s2, 1, 'Premièrement', T(8.5), false);
  const T1 = title(s2, 80, 400, 64, [['Créez', 'un', 'site', 'web'], [['professionnel', 'gd']]], { color: NAVY });
  wordsIn(T1, [T(9.28), T(9.58), T(9.66), T(9.84), T(10.04)]);
  const sub1 = D(s2, 'a', `left:80px;top:560px;font:500 38px Inter;color:${SLATE}`, 'pour renforcer votre crédibilité');
  fadeUp(sub1, T(10.9));
  const w1 = G(s2, 80, 680, 920, 740, `background:#fff;border-radius:30px;overflow:hidden;${cardShadow}`);
  browserChrome(w1, 920);
  const blk1 = [[32, 82, 856, 52], [32, 152, 856, 290], [32, 472, 272, 236], [324, 472, 272, 236], [616, 472, 272, 236]];
  const wires1 = blk1.map(([x, y, w, h]) => G(w1, x, y, w, h, 'border:3px dashed rgba(16,39,102,.3);border-radius:16px'));
  const f1Nav = G(w1, 32, 82, 856, 52, 'background:#fff;border-radius:14px');
  R(f1Nav, 10, 10, 32, 32, NAVY, 8); R(f1Nav, 54, 20, 110, 12, NAVY, 6);
  [520, 600, 680].forEach((x) => R(f1Nav, x, 21, 56, 10, SL(0.35), 5));
  R(f1Nav, 752, 6, 104, 40, GREEN, 20);
  const f1Hero = G(w1, 32, 152, 856, 290, `background:${NIGHT};border-radius:20px;overflow:hidden`);
  R(f1Hero, 40, 62, 420, 30, WHITE, 8); R(f1Hero, 40, 106, 290, 30, GREEN, 8);
  R(f1Hero, 40, 176, 440, 12, W(0.35), 6); R(f1Hero, 40, 198, 360, 12, W(0.35), 6);
  const im1 = G(f1Hero, 540, 30, 280, 230, `background:${NAVY};border-radius:16px;overflow:hidden`);
  SVG(im1, 0, 0, 280, 230, `<polygon points="20,230 110,110 200,230" fill="${GDEEP}"/><polygon points="120,230 200,134 280,230" fill="${GREEN}"/><circle cx="222" cy="62" r="18" fill="${GREEN}"/>`);
  const f1Cards = ['monitor', 'smartphone', 'search'].map((ic, k) => {
    const c = G(w1, 32 + k * 292, 472, 272, 236, `background:#fff;border:2px solid ${BORDER};border-radius:16px`);
    R(c, 22, 24, 64, 64, MINT, 16); I(c, ic, 38, 40, 32, NAVY, 2);
    R(c, 22, 124, 150, 15, NAVY, 7); R(c, 22, 156, 210, 11, SL(0.35), 5); R(c, 22, 180, 150, 11, SL(0.35), 5);
    return c;
  });
  const fills1 = [f1Nav, f1Hero, ...f1Cards];
  gsap.set(w1, { opacity: 0, y: 80 });
  tl.to(w1, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(9.15));
  gsap.set(wires1, { opacity: 0, scale: 0.92 });
  tl.to(wires1, { opacity: 1, scale: 1, duration: 0.45, ease: 'power3.out', stagger: 0.07 }, T(9.35));
  sfx('tick', T(9.35), 0.4); sfx('tick', T(9.6), 0.35);
  gsap.set(fills1, { opacity: 0, scale: 0.94 });
  tl.to(fills1, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out', stagger: 0.07 }, T(10.04));
  tl.to(wires1, { opacity: 0, duration: 0.3, stagger: 0.07 }, T(10.08));
  sfx('snap', T(10.04), 0.7);
  const cred = tag(s2, 1010, 640, 'shield-check', 'Crédibilité', true, true);
  gsap.set(cred, { scale: 0, rotation: -6, transformOrigin: '50% 50%' });
  tl.to(cred, { scale: 1, rotation: -3, duration: 0.55, ease: 'back.out(2)' }, T(11.64));
  sfx('chime', T(11.64), 0.6); sfx('pop', T(11.64), 0.6);
  const ring1 = G(s2, 80, 680, 920, 740, `border-radius:30px;box-shadow:0 0 0 4px ${GREEN}`);
  gsap.set(ring1, { opacity: 0 });
  tl.fromTo(ring1, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.03, duration: 1.0, ease: 'power2.out', immediateRender: false }, T(11.7));
  wipe(s2, T(8.0));
  hideAfter(s1, T(8.7));

  // ═════════════════════════════════════════════════════════════════════
  // PRIORITÉ 2 — « Améliorez votre visibilité sur Google grâce au référencement naturel »
  // ═════════════════════════════════════════════════════════════════════
  const s3 = scene('dark');
  const h3 = D(s3, 'halo', 'left:240px;top:420px;width:1100px;height:1100px');
  tl.fromTo(h3, { x: 0, y: 0 }, { x: -120, y: 80, duration: 5.5, ease: 'none' }, T(12.3));
  prioHead(s3, 2, 'Deuxièmement', T(12.85), true);
  const T2 = title(s3, 80, 400, 64, [['Améliorez', 'votre'], [['visibilité', 'g'], 'sur', 'Google']]);
  wordsIn(T2, [T(13.78), T(14.24), T(14.36), T(15.06), T(15.26)]);
  const sub2 = D(s3, 'a', `left:80px;top:560px;font:500 38px Inter;color:${W(0.8)}`, 'grâce au référencement naturel');
  fadeUp(sub2, T(15.6));
  const sc2 = G(s3, 80, 680, 920, 720, darkCard);
  const sbar = G(sc2, 40, 40, 840, 96, 'background:#fff;border-radius:48px');
  I(sbar, 'search', 34, 26, 44, NAVY, 2.4);
  const typed = [[100, 150], [262, 110], [384, 170]].map(([x, w]) => R(sbar, x, 40, w, 16, SL(0.55), 8, 'transform-origin:0 50%'));
  gsap.set(typed, { scaleX: 0 });
  typed.forEach((b, k) => { tl.to(b, { scaleX: 1, duration: 0.2, ease: 'none' }, T(13.9) + k * 0.24); sfx('type', T(13.9) + k * 0.24, 0.6); });
  const caret = R(sbar, 100, 28, 3, 40, NAVY, 2);
  tl.to(caret, { x: 460, duration: 0.7, ease: 'none' }, T(13.9));
  tl.to(caret, { opacity: 0, duration: 0.2 }, T(14.7));
  const sbRing = G(sc2, 40, 40, 840, 96, `border-radius:48px;box-shadow:0 0 0 4px ${GREEN}`);
  gsap.set(sbRing, { opacity: 0 });
  tl.fromTo(sbRing, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.04, duration: 0.9, ease: 'power2.out', immediateRender: false }, T(15.26));
  const slotY = (k) => 170 + k * 128;
  const rowsR = [0, 1, 2].map((k) => {
    const r = G(sc2, 40, slotY(k), 840, 108, `background:${W(0.05)};border-radius:20px`);
    R(r, 28, 34, 40, 40, W(0.14), 20);
    R(r, 92, 32, [380, 320, 420][k], 16, W(0.45), 8); R(r, 92, 62, [520, 460, 560][k], 12, W(0.18), 6);
    return r;
  });
  const ours = G(sc2, 40, slotY(3), 840, 108, `background:rgba(76,255,169,.12);border-radius:20px;box-shadow:inset 0 0 0 2px ${GREEN}`);
  R(ours, 28, 34, 40, 40, GREEN, 20);
  D(ours, 'a', `left:92px;top:20px;font:700 28px Inter;color:${GREEN}`, 'Votre site');
  R(ours, 92, 66, 460, 12, 'rgba(76,255,169,.45)', 6);
  const upB = G(ours, 744, 22, 64, 64, `background:${GREEN};border-radius:32px`);
  I(upB, 'arrow-up', 14, 14, 36, NAVY, 3);
  gsap.set(upB, { scale: 0 });
  gsap.set([...rowsR, ours], { opacity: 0, y: 24 });
  tl.to([...rowsR, ours], { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.07 }, T(14.55));
  tl.to(ours, { y: slotY(0) - slotY(3), duration: 0.9, ease: 'expo.inOut' }, T(16.18));
  rowsR.forEach((r) => tl.to(r, { y: 128, duration: 0.9, ease: 'expo.inOut' }, T(16.18)));
  sfx('rise', T(16.18), 0.8);
  tl.to(upB, { scale: 1, duration: 0.45, ease: 'back.out(2.4)' }, T(16.95));
  sfx('pop', T(16.95), 0.7);
  gsap.set(sc2, { opacity: 0, y: 80 });
  tl.to(sc2, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(13.3));
  wipe(s3, T(12.32));
  hideAfter(s2, T(13.0));

  // ═════════════════════════════════════════════════════════════════════
  // PRIORITÉ 3 — « Offrez à vos clients une expérience digitale simple et efficace »
  // ═════════════════════════════════════════════════════════════════════
  const s4 = scene('white');
  prioHead(s4, 3, 'Troisièmement', T(17.6), false);
  const T3 = title(s4, 80, 400, 64, [['Offrez', 'à', 'vos', 'clients'], ['une', ['expérience', 'gd'], ['digitale', 'gd']]], { color: NAVY });
  wordsIn(T3, [T(18.56), T(18.82), T(18.94), T(19.02), T(19.3), T(19.5), T(19.88)]);
  const ph = G(s4, 330, 640, 420, 860, `background:${NIGHT};border-radius:72px;${cardShadow}`);
  const scr = G(ph, 14, 14, 392, 832, 'background:#fff;border-radius:58px;overflow:hidden');
  R(ph, 160, 30, 100, 28, NIGHT, 14);
  const sa = G(scr, 0, 0, 392, 832);
  R(sa, 30, 84, 120, 14, NAVY, 7); R(sa, 300, 78, 62, 26, MINT, 13);
  const shero = G(sa, 24, 128, 344, 230, `background:${MINT};border-radius:28px`);
  const sic = G(shero, 30, 30, 84, 84, 'background:#fff;border-radius:42px'); I(sic, 'layers', 22, 22, 40, GDEEP, 2);
  R(shero, 30, 140, 220, 18, NAVY, 9); R(shero, 30, 172, 160, 12, SL(0.4), 6);
  const opts = [0, 1].map((k) => {
    const o = G(sa, 24, 384 + k * 100, 344, 84, `background:#fff;border-radius:22px;box-shadow:inset 0 0 0 2px ${BORDER}`);
    R(o, 24, 26, 32, 32, 'transparent', 16, `box-shadow:inset 0 0 0 3px ${SL(0.4)}`);
    R(o, 76, 28, [170, 130][k], 14, NAVY, 7); R(o, 76, 52, [120, 150][k], 10, SL(0.35), 5);
    return o;
  });
  const optSel = G(opts[0], 0, 0, 344, 84, `border-radius:22px;box-shadow:inset 0 0 0 3px ${GREEN}`);
  const optDot = R(opts[0], 24, 26, 32, 32, GDEEP, 16);
  gsap.set([optSel, optDot], { opacity: 0 });
  tl.to([optSel, optDot], { opacity: 1, duration: 0.25 }, T(19.9));
  sfx('tap', T(19.9), 0.5);
  const btn = G(sa, 24, 700, 344, 88, `background:${GREEN};border-radius:44px`);
  R(btn, 122, 38, 100, 12, NAVY, 6);
  const rip = R(sa, 166, 714, 60, 60, 'rgba(16,39,102,.25)', 30);
  gsap.set(rip, { scale: 0, opacity: 0.6 });
  tl.to(rip, { scale: 5, opacity: 0, duration: 0.6, ease: 'power2.out' }, T(20.44));
  tl.to(btn, { scale: 0.96, duration: 0.1, ease: 'power1.out', yoyo: true, repeat: 1 }, T(20.44));
  sfx('click', T(20.44), 0.8);
  const sb2 = G(scr, 0, 0, 392, 832);
  const okC = G(sb2, 116, 230, 160, 160, `background:${GREEN};border-radius:80px`);
  I(okC, 'check', 40, 40, 80, NAVY, 3);
  R(sb2, 96, 440, 200, 18, NAVY, 9); R(sb2, 66, 476, 260, 12, SL(0.35), 6); R(sb2, 96, 500, 200, 12, SL(0.35), 6);
  R(sb2, 24, 700, 344, 88, CLOUD, 44);
  gsap.set(sb2, { opacity: 0, x: 60 });
  gsap.set(okC, { scale: 0 });
  tl.to(sa, { opacity: 0, x: -60, duration: 0.35, ease: 'power2.in' }, T(20.7));
  tl.to(sb2, { opacity: 1, x: 0, duration: 0.45, ease: 'expo.out' }, T(20.85));
  tl.to(okC, { scale: 1, duration: 0.5, ease: 'back.out(2.2)' }, T(21.1));
  sfx('chime', T(21.1), 0.6);
  gsap.set(ph, { opacity: 0, y: 90 });
  tl.to(ph, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(18.2));
  sfx('swell', T(18.2), 0.5);
  const tg1 = tag(s4, 80, 740, 'users', 'Vos clients', false);
  const tg2 = tag(s4, 96, 1280, 'mouse-pointer-2', 'Simple', false);
  const tg3 = tag(s4, 1000, 1030, 'zap', 'Efficace', false, true);
  popIn(tg1, T(19.02), 0.5); popIn(tg2, T(20.44), 0.5); popIn(tg3, T(21.1), 0.5);
  sfx('pop', T(19.02), 0.6); sfx('pop', T(20.5), 0.5); sfx('pop', T(21.16), 0.5);
  wipe(s4, T(17.15));
  hideAfter(s3, T(17.85));

  // ═════════════════════════════════════════════════════════════════════
  // PRIORITÉ 4 — « Développez vos ventes avec une plateforme e-commerce adaptée à votre activité »
  // ═════════════════════════════════════════════════════════════════════
  const s5 = scene('dark');
  const h5 = D(s5, 'halo', 'left:-260px;top:520px;width:1100px;height:1100px');
  tl.fromTo(h5, { x: 0, y: 0 }, { x: 140, y: -60, duration: 5.5, ease: 'none' }, T(21.7));
  prioHead(s5, 4, 'Quatrièmement', T(22.2), true);
  const T4 = title(s5, 80, 400, 64, [['Développez'], ['vos', ['ventes', 'g']]]);
  wordsIn(T4, [T(23.11), T(23.58), T(23.72)]);
  const sub4 = D(s5, 'a', `left:80px;top:560px;font:500 38px Inter;color:${W(0.8)}`, 'avec une plateforme e-commerce');
  fadeUp(sub4, T(24.1));
  const shop = G(s5, 80, 690, 920, 500, 'background:#fff;border-radius:30px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.3)');
  R(shop, 28, 24, 36, 36, NAVY, 9); R(shop, 76, 35, 120, 14, NAVY, 7);
  [470, 550, 630].forEach((x) => R(shop, x, 36, 56, 11, SL(0.35), 5));
  I(shop, 'shopping-cart', 812, 22, 40, NAVY, 2);
  const cartB = G(shop, 842, 12, 34, 34, `background:${GREEN};border-radius:17px;display:flex;align-items:center;justify-content:center;font:700 20px Inter;color:${NAVY}`, '1');
  gsap.set(cartB, { scale: 0 });
  const shapes = [`<circle cx="124" cy="95" r="54" fill="${NAVY}"/>`, `<rect x="72" y="43" width="104" height="104" rx="18" fill="${GDEEP}"/>`, `<polygon points="124,38 184,150 64,150" fill="${NAVY}"/>`];
  const plus = [0, 1, 2].map((k) => {
    const c = G(shop, 32 + k * 292, 92, 272, 380, `background:#fff;border-radius:20px;box-shadow:inset 0 0 0 2px ${BORDER}`);
    const im = G(c, 12, 12, 248, 190, `background:${k === 1 ? CLOUD : MINT};border-radius:14px;overflow:hidden`);
    SVG(im, 0, 0, 248, 190, shapes[k]);
    R(c, 18, 226, 160, 16, NAVY, 8); R(c, 18, 256, 110, 12, SL(0.35), 6);
    R(c, 18, 312, 96, 26, GDEEP, 8);
    const pb = G(c, 202, 300, 52, 52, `background:${GREEN};border-radius:26px`);
    I(pb, 'plus', 12, 12, 28, NAVY, 3);
    return pb;
  });
  gsap.set(shop, { opacity: 0, y: 80 });
  tl.to(shop, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(22.75));
  const cur = I(s5, 'mouse-pointer-2', 760, 1420, 64, NIGHT, 1.5, '', WHITE);
  gsap.set(cur, { opacity: 0 });
  const pt = (k) => ({ x: 80 + 32 + k * 292 + 202 + 26 - 13, y: 690 + 92 + 300 + 26 - 8 });
  tl.to(cur, { opacity: 1, duration: 0.2 }, T(23.0));
  tl.to(cur, { left: pt(1).x, top: pt(1).y, duration: 0.6, ease: 'power3.inOut' }, T(23.1));
  tl.to(cur, { left: pt(2).x, top: pt(2).y, duration: 0.5, ease: 'power3.inOut' }, T(23.95));
  tl.to(cur, { opacity: 0, duration: 0.3 }, T(24.9));
  [[1, T(23.72), '1'], [2, T(24.46), '2']].forEach(([k, t, n]) => {
    tl.to(cur, { scale: 0.86, duration: 0.08, yoyo: true, repeat: 1, transformOrigin: '20% 12%' }, t - 0.04);
    tl.to(plus[k], { scale: 0.85, duration: 0.1, yoyo: true, repeat: 1 }, t);
    tl.set(cartB, { textContent: n }, t + 0.05);
    tl.fromTo(cartB, { scale: n === '1' ? 0 : 1.35 }, { scale: 1, duration: 0.45, ease: 'back.out(2.6)', immediateRender: false }, t + 0.05);
    sfx('click', t, 0.8); sfx('pop', t + 0.06, 0.6);
  });
  // Ventes en hausse
  const sales = G(s5, 80, 1230, 920, 280, darkCard);
  const sIc = R(sales, 36, 36, 72, 72, 'rgba(76,255,169,.12)', 20); I(sIc, 'trending-up', 18, 18, 36, GREEN, 2.2);
  D(sales, 'a sur', `left:128px;top:58px;color:${W(0.75)}`, 'Ventes');
  const sb = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => R(sales, 330 + i * 70, 240 - (40 + i * 22), 46, 40 + i * 22, W(0.08), 10, 'transform-origin:50% 100%'));
  gsap.set(sb, { scaleY: 0 });
  const sv = SVG(sales, 330, 40, 540, 210,
    `<path class="ln" d="${smooth([[23, 170], [93, 160], [163, 140], [233, 128], [303, 100], [373, 84], [443, 52], [513, 24]])}" fill="none" stroke="${GREEN}" stroke-width="6" stroke-linecap="round"/><circle class="dt" cx="513" cy="24" r="12" fill="${GREEN}"/>`);
  const sLn = sv.querySelector('.ln'), sDt = sv.querySelector('.dt');
  prepDraw(sLn);
  gsap.set(sDt, { opacity: 0 });
  gsap.set(sales, { opacity: 0, y: 60 });
  tl.to(sales, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' }, T(23.4));
  tl.to(sb, { scaleY: 1, duration: 0.6, ease: 'expo.out', stagger: 0.06 }, T(23.72));
  tl.to(sLn, { strokeDashoffset: 0, duration: 1.0, ease: 'power2.inOut' }, T(23.85));
  tl.to(sDt, { opacity: 1, duration: 0.2 }, T(24.8));
  sfx('rise', T(23.72), 0.6);
  const adapt = tag(s5, 1000, 1548, 'sliders-horizontal', 'Adaptée à votre activité', true, true);
  gsap.set(adapt, { scale: 0, rotation: -5, transformOrigin: '50% 50%' });
  tl.to(adapt, { scale: 1, rotation: -2, duration: 0.55, ease: 'back.out(2)' }, T(25.36));
  sfx('chime', T(25.36), 0.5); sfx('pop', T(25.36), 0.6);
  wipe(s5, T(21.75));
  hideAfter(s4, T(22.45));

  // ═════════════════════════════════════════════════════════════════════
  // PRIORITÉ 5 — « Investissez dans des outils et applications digitales pour optimiser vos opérations »
  // ═════════════════════════════════════════════════════════════════════
  const s6 = scene('light');
  prioHead(s6, 5, 'Cinquièmement', T(27.05), false);
  const T5 = title(s6, 80, 400, 60, [['Investissez', 'dans', 'des'], [['outils', 'gd'], 'et', ['applications', 'gd']], [['digitales', 'gd']]], { color: NAVY });
  wordsIn(T5, [T(28.06), T(28.6), T(28.72), T(28.88), T(29.3), T(29.42), T(29.86)]);
  const sub5 = D(s6, 'a', `left:80px;top:610px;font:500 38px Inter;color:${SLATE}`, 'pour optimiser vos opérations');
  fadeUp(sub5, T(30.62));
  const dash = G(s6, 80, 700, 600, 540, `background:#fff;border-radius:30px;overflow:hidden;${cardShadow}`);
  const dI = R(dash, 24, 24, 64, 64, MINT, 16); I(dI, 'layout-dashboard', 16, 16, 32, GDEEP, 2);
  R(dash, 108, 34, 170, 15, NAVY, 7); R(dash, 108, 62, 110, 10, SL(0.35), 5);
  const tiles = ['calendar', 'users', 'chart-line', 'layers'].map((ic, k) => {
    const c = G(dash, 24 + (k % 2) * 288, 112 + Math.floor(k / 2) * 208, 264, 190, `background:#fff;border-radius:20px;box-shadow:inset 0 0 0 2px ${BORDER}`);
    const ti = R(c, 20, 20, 64, 64, MINT, 16); I(ti, ic, 16, 16, 32, GDEEP, 2);
    R(c, 20, 108, 150, 14, NAVY, 7); R(c, 20, 136, 200, 10, SL(0.35), 5); R(c, 20, 156, 140, 10, SL(0.35), 5);
    popIn(c, T(28.88) + k * 0.1, 0.6);
    sfx('tick', T(28.88) + k * 0.1, 0.4);
    return c;
  });
  void tiles;
  gsap.set(dash, { opacity: 0, y: 80 });
  tl.to(dash, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(28.3));
  const app = G(s6, 712, 700, 288, 540, `background:${NIGHT};border-radius:48px;${cardShadow}`);
  const asc = G(app, 12, 12, 264, 516, 'background:#fff;border-radius:38px;overflow:hidden');
  const ah = G(asc, 0, 0, 264, 120, `background:${NAVY}`);
  R(ah, 24, 50, 120, 14, WHITE, 7); R(ah, 24, 76, 80, 10, W(0.4), 5);
  [0, 1, 2].forEach((k) => {
    const r = G(asc, 16, 140 + k * 86, 232, 70, `background:#fff;border-radius:16px;box-shadow:inset 0 0 0 2px ${BORDER}`);
    R(r, 14, 15, 40, 40, MINT, 20); R(r, 66, 20, 120, 12, NAVY, 6); R(r, 66, 40, 90, 9, SL(0.35), 5);
  });
  const anav = G(asc, 0, 456, 264, 60, `background:${CLOUD}`);
  [0, 1, 2, 3].forEach((k) => R(anav, 36 + k * 56, 22, 16, 16, k ? SL(0.35) : GDEEP, 8));
  gsap.set(app, { opacity: 0, x: 140 });
  tl.to(app, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' }, T(29.42));
  sfx('whoosh_s', T(29.42), 0.5);
  // Opérations optimisées : jauge + tâches cochées
  const ops = G(s6, 80, 1280, 920, 250, `background:#fff;border-radius:30px;${cardShadow}`);
  const gsv = SVG(ops, 40, 30, 300, 200,
    `<path d="M40 170 A 110 110 0 0 1 260 170" fill="none" stroke="${BORDER}" stroke-width="26" stroke-linecap="round"/>` +
    `<path class="gv" d="M40 170 A 110 110 0 0 1 260 170" fill="none" stroke="${GREEN}" stroke-width="26" stroke-linecap="round"/>` +
    `<line class="nd" x1="150" y1="170" x2="70" y2="170" stroke="${NAVY}" stroke-width="7" stroke-linecap="round"/><circle cx="150" cy="170" r="15" fill="${NAVY}"/>`);
  const gv = gsv.querySelector('.gv'), nd = gsv.querySelector('.nd');
  const gL = prepDraw(gv);
  gsap.set(nd, { rotation: 0, svgOrigin: '150 170' });
  tl.to(gv, { strokeDashoffset: gL * 0.12, duration: 1.2, ease: 'power2.inOut' }, T(30.7));
  tl.to(nd, { rotation: 158, svgOrigin: '150 170', duration: 1.2, ease: 'power2.inOut' }, T(30.7));
  sfx('rise', T(30.7), 0.6);
  [0, 1, 2].forEach((k) => {
    const y = 48 + k * 60;
    R(ops, 390, y, 40, 40, 'transparent', 20, `box-shadow:inset 0 0 0 3px ${BORDER}`);
    const ck = G(ops, 390, y, 40, 40, `background:${GREEN};border-radius:20px`);
    I(ck, 'check', 9, 9, 22, NAVY, 3.2);
    gsap.set(ck, { scale: 0 });
    R(ops, 450, y + 6, [300, 250, 340][k], 14, NAVY, 7); R(ops, 450, y + 28, [200, 170, 230][k], 9, SL(0.35), 5);
    tl.to(ck, { scale: 1, duration: 0.35, ease: 'back.out(2.4)' }, T(30.95) + k * 0.2);
    sfx('tick', T(30.95) + k * 0.2, 0.45);
  });
  gsap.set(ops, { opacity: 0, y: 60 });
  tl.to(ops, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' }, T(30.3));
  wipe(s6, T(26.62));
  hideAfter(s5, T(27.3));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE FINALE — « Chez Digitalux, nous transformons ces priorités en solutions concrètes, pensées pour vos ambitions.
  //                  2027 se prépare maintenant. Demandez votre devis à Digitalux »
  // ═════════════════════════════════════════════════════════════════════
  const s7 = scene('dark');
  const d7 = D(s7, 'diag', 'left:720px;width:1000px');
  tl.fromTo(d7, { x: 800 }, { x: 0, duration: 1.3, ease: 'expo.out' }, T(32.05));
  const h7 = D(s7, 'halo', 'left:-20px;top:-200px;width:1120px;height:1120px');
  tl.fromTo(h7, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.out' }, T(32.2));
  const L7 = logoNeg(s7, 240, 230, 600);
  logoReveal(L7, T(32.5));
  const F1 = title(s7, 0, 600, 52, [['Des', 'solutions', ['concrètes,', 'g']], ['pensées', 'pour', 'vos', ['ambitions.', 'g']]], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(F1, [T(34.84), T(34.92), T(35.26), T(36.36), T(36.7), T(36.9), T(37.12)], 0.7);
  // Les 5 priorités deviennent des solutions concrètes
  const chips = PRIO.map(([ic, lab], i) => {
    const w = G(s7, 160, 770 + i * 110, 760, 92, 'perspective:900px');
    const out = G(w, 0, 0, 760, 92, `border-radius:22px;box-shadow:inset 0 0 0 2px ${W(0.3)}`);
    D(out, 'a disp', `left:28px;top:22px;font-size:36px;color:${W(0.55)}`, '0' + (i + 1));
    I(out, ic, 118, 24, 44, W(0.55), 2);
    D(out, 'a', `left:186px;top:24px;font:600 32px Inter;color:${W(0.7)}`, lab);
    const sol = G(w, 0, 0, 760, 92, `background:#fff;border-radius:22px`);
    D(sol, 'a disp', `left:28px;top:22px;font-size:36px;color:${GDEEP}`, '0' + (i + 1));
    I(sol, ic, 118, 24, 44, NAVY, 2);
    D(sol, 'a', `left:186px;top:24px;font:600 32px Inter;color:${NAVY}`, lab);
    const ck = G(sol, 690, 22, 48, 48, `background:${GREEN};border-radius:24px`);
    I(ck, 'check', 11, 11, 26, NAVY, 3.2);
    gsap.set(w, { opacity: 0, y: 30 });
    tl.to(w, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' }, T(33.9) + i * 0.08);
    gsap.set(sol, { rotationX: -90, transformOrigin: '50% 50%' });
    const tf = T(34.92) + i * 0.12;
    tl.to(out, { rotationX: 90, duration: 0.3, ease: 'power2.in', transformOrigin: '50% 50%' }, tf);
    tl.to(sol, { rotationX: 0, duration: 0.4, ease: 'back.out(1.8)' }, tf + 0.28);
    sfx('tick', tf + 0.3, 0.45);
    return w;
  });
  sfx('morph', T(34.92), 0.6);
  wordsOut(F1, T(37.7));
  tl.to(chips, { opacity: 0, y: -40, duration: 0.4, ease: 'power3.in', stagger: 0.04 }, T(37.68));
  sfx('whoosh_s', T(37.7), 0.4);

  // « 2027 se prépare maintenant » + devis via WhatsApp
  const Y7 = title(s7, 0, 680, 240, [['2027']], { w: 1080, css: 'text-align:center;line-height:1' });
  wordsIn(Y7, [T(38.15)], 0.8);
  sfx('snap', T(38.15), 0.7);
  const Y7b = title(s7, 0, 958, 56, [['se', 'prépare', ['maintenant.', 'g']]], { base: 'h2', w: 1080, css: 'text-align:center' });
  wordsIn(Y7b, [T(38.74), T(38.92), T(39.22)], 0.7);
  const ctaW = G(s7, 0, 1100, 1080, 128, 'display:flex;justify-content:center');
  const cta = D(ctaW, '', `position:relative;display:flex;align-items:center;gap:22px;height:128px;padding:0 60px;border-radius:30px;background:${GREEN};color:${NAVY};font:700 48px Inter;white-space:nowrap`,
    iconSvg('message-circle', 54, NAVY, 2.2) + '<span>Demandez votre devis</span>');
  const ctaRing = D(ctaW, 'a', `left:50%;top:0;height:128px;border-radius:34px;border:4px solid ${GREEN}`);
  const cwd = cta.offsetWidth;
  gsap.set(cta, { opacity: 0, scale: 0.86 });
  tl.to(cta, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' }, T(40.16));
  sfx('pop', T(40.16), 0.9);
  gsap.set(ctaRing, { width: cwd, x: -cwd / 2, opacity: 0 });
  [T(41.4), T(43.0)].forEach((t) => tl.fromTo(ctaRing, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.14, duration: 1.1, ease: 'power2.out', immediateRender: false }, t));
  const wa = D(s7, 'a', `left:0;top:1266px;width:1080px;text-align:center;font:600 42px Inter;color:#fff;letter-spacing:.01em`,
    `<span style="color:${W(0.75)};font-weight:500">WhatsApp :</span> +224&nbsp;629&nbsp;35&nbsp;29&nbsp;73`);
  fadeUp(wa, T(40.6));
  wipe(s7, T(31.95));
  hideAfter(s6, T(32.65));

  // Symbole en bas à droite (règle vidéo de la charte) pendant les scènes sans grand logo
  const wm = D(stage, '', '');
  wm.id = 'wm';
  wm.innerHTML = `<svg viewBox="${LOGOS.sym.vb}" style="width:100%;height:100%;display:block">${LOGOS.sym.paths[0]}</svg>`;
  tl.to(wm, { opacity: 1, duration: 0.4 }, T(8.5));
  tl.to(wm, { opacity: 0, duration: 0.3 }, T(31.95));

  tl.fromTo(PATS, { x: 0, y: 0, scale: 1 }, { x: -30, y: -50, scale: 1.04, duration: DUR, ease: 'none' }, 0);
  tl.set({}, {}, DUR);   // fixe la durée totale

  // Grille d'accords de la nappe (temps vidéo), calée sur les scènes
  window.MUSIC = [
    [0.0, [47, 54, 57, 61, 62]], [2.7, [43, 50, 54, 57, 59]], [5.75, [50, 54, 57, 61, 64]],
    [8.6, [49, 57, 61, 64, 69]], [10.5, [47, 54, 59, 62, 66]],
    [12.9, [43, 55, 59, 62, 66]], [15.2, [40, 55, 59, 62, 66]],
    [17.7, [50, 54, 57, 61, 64]], [19.9, [42, 57, 62, 64, 66]],
    [22.3, [43, 54, 59, 62, 69]], [24.5, [45, 57, 62, 64, 69]], [25.9, [45, 57, 61, 64, 69]],
    [27.2, [47, 54, 57, 62, 66]], [29.6, [43, 54, 59, 62, 67]],
    [33.0, [50, 57, 62, 66, 69]], [35.4, [45, 57, 61, 64, 69]], [36.8, [43, 54, 59, 62, 69]], [38.6, [38, 50, 57, 61, 64, 66]],
  ];
  window.DUR = DUR;
  window.SFX = SFX.sort((a, b) => a.t - b.t);
  window.seek = (t) => { tl.seek(t, false); };
  window.__ready = true;
})();
