/* Digitalux — vidéo conseil « Votre projet web en janvier », 9:16 (1080×1920 CSS px, rendu ×2 = 2160×3840).
   Toute l'animation tient dans une timeline GSAP en pause : window.seek(t) affiche l'image exacte à t secondes.
   Les temps "VO" proviennent de la transcription mot à mot de la voix off (scripts/vo_janvier.json). */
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
  const DUR = T(41.5);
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
  const MO = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const WD = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const FIRST_COL = 4;   // janvier 2027 commence un vendredi
  const ERROR = '#E5484D';

  // Mois de janvier en grille (carte blanche). band = bandeau vert (fonds sombres).
  function month(p, x, y, cell, rowH, head, band) {
    const pad = 40, W0 = cell * 7 + pad * 2, top0 = head + 70, H0 = top0 + rowH * 5 + 30;
    const card = G(p, x, y, W0, H0, 'background:#fff;border-radius:36px;overflow:hidden;' +
      (band ? 'box-shadow:0 30px 80px rgba(0,0,0,.35)' : `box-shadow:0 0 0 2px ${BORDER},0 24px 64px rgba(16,39,102,.10)`));
    if (band) G(card, 0, 0, W0, head, `background:${GREEN}`);
    D(card, 'a h2', `left:${pad}px;top:${(head - 64) / 2}px;font-size:54px;color:${NAVY}`, 'Janvier');
    I(card, 'calendar', W0 - pad - 54, (head - 54) / 2, 54, band ? NAVY : GDEEP, 2.2);
    WD.forEach((d, i) => D(card, 'a', `left:${pad + i * cell}px;top:${head + 22}px;width:${cell}px;text-align:center;font:600 24px Inter;color:${SLATE}`, d));
    const under = G(card, 0, 0, W0, H0);
    const days = [null];
    for (let d = 1; d <= 31; d++) {
      const k = d - 1 + FIRST_COL, c = k % 7, r = Math.floor(k / 7);
      const lx = pad + c * cell, ly = top0 + r * rowH;
      const el = G(card, lx, ly, cell, rowH);
      const sz = Math.min(cell, rowH) - 18;
      const bg = R(el, (cell - sz) / 2, (rowH - sz) / 2, sz, sz, GREEN, sz / 2);
      gsap.set(bg, { opacity: 0, scale: 0.4 });
      const num = D(el, 'a', `left:0;top:0;width:${cell}px;height:${rowH}px;display:flex;align-items:center;justify-content:center;font:600 ${Math.round(rowH * 0.36)}px Inter;color:${NAVY}`, String(d));
      days.push({ el, bg, num, lx, ly, cx: x + lx + cell / 2, cy: y + ly + rowH / 2, sz });
    }
    return { card, under, days, W0, H0, cell, rowH };
  }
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

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 1 — « Et si janvier était le meilleur moment… Un site lancé en janvier travaille pour vous toute l'année »
  // ═════════════════════════════════════════════════════════════════════
  const s1 = scene('dark', '--x:-100');
  const h1 = D(s1, 'halo', 'left:420px;top:-320px;width:1150px;height:1150px');
  tl.fromTo(h1, { x: 0, y: 0 }, { x: -170, y: 220, duration: 7.2, ease: 'none' }, 0);

  const tA = title(s1, 80, 196, 92, [['Et', 'si', ['janvier', 'g']], ['était', 'le', 'meilleur'], ['moment', '?']]);
  wordsIn(tA, [T(0), T(0.14), T(0.34), T(0.84), T(1.14), T(1.32), T(1.68), T(1.95)], 0.75);
  const subA = D(s1, 'a', `left:80px;top:512px;width:920px;font:500 40px Inter;color:${W(0.8)}`, 'pour donner vie à votre projet web');
  fadeUp(subA, T(2.2));
  wordsOut(tA, T(3.45)); fadeOut(subA, T(3.45));

  // Calendrier de janvier qui se compose, le « bon moment » s'allume
  const c1 = month(s1, 150, 650, 100, 92, 116, true);
  gsap.set(c1.card, { opacity: 0, y: 150, rotation: -4, transformOrigin: '50% 50%' });
  tl.to(c1.card, { opacity: 1, y: 0, rotation: 0, duration: 1.0, ease: 'expo.out' }, 0.1);
  sfx('swell', 0.1, 0.6);
  const c1cells = c1.days.slice(1).map((d) => d.el);
  gsap.set(c1cells, { opacity: 0, scale: 0.5 });
  tl.to(c1cells, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)', stagger: 0.018 }, 0.45);
  sfx('grid', 0.45, 0.6);
  const d4 = c1.days[4];
  tl.to(d4.bg, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2.2)' }, T(1.68));
  sfx('tap', T(1.68), 0.9);
  const ring1 = R(c1.card, d4.lx + (100 - d4.sz) / 2, d4.ly + (92 - d4.sz) / 2, d4.sz, d4.sz, 'transparent', d4.sz / 2, `border:4px solid ${GREEN}`);
  gsap.set(ring1, { opacity: 0 });
  [T(1.8), T(2.9)].forEach((t) => tl.fromTo(ring1, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.9, duration: 0.9, ease: 'power2.out', immediateRender: false }, t));
  tl.to(c1.card, { opacity: 0, scale: 0.84, duration: 0.45, ease: 'power2.in', transformOrigin: `${d4.cx - 150}px ${d4.cy - 650}px` }, T(3.6));

  // Le site naît de cette date, puis travaille tout au long des 12 mois
  const bx = 110, by = 540, bW = 860, bH = 640;
  const br = G(s1, bx, by, bW, bH, 'background:#fff;border-radius:30px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.35)');
  const live1 = browserChrome(br, bW);
  {
    const nav = G(br, 32, 82, 796, 48);
    R(nav, 0, 8, 32, 32, NAVY, 8); R(nav, 44, 18, 110, 12, NAVY, 6);
    [460, 540, 620].forEach((x) => R(nav, x, 19, 56, 10, SL(0.35), 5));
    R(nav, 692, 4, 104, 40, GREEN, 20);
    const hero = G(br, 32, 146, 796, 230, `background:${NIGHT};border-radius:22px;overflow:hidden`);
    R(hero, 40, 46, 400, 30, WHITE, 8); R(hero, 40, 90, 280, 30, GREEN, 8);
    R(hero, 40, 146, 420, 12, W(0.35), 6); R(hero, 40, 168, 340, 12, W(0.35), 6);
    const im = G(hero, 520, 30, 240, 170, `background:${NAVY};border-radius:16px;overflow:hidden`);
    SVG(im, 0, 0, 240, 170, `<polygon points="16,170 96,72 176,170" fill="${GDEEP}"/><polygon points="104,170 176,96 240,170" fill="${GREEN}"/><circle cx="190" cy="44" r="15" fill="${GREEN}"/>`);
  }
  const chp = G(br, 32, 398, 796, 214, `background:${CLOUD};border-radius:20px;overflow:hidden`);
  const cpts = MO.map((_, i) => [40 + i * 65, 176 - i * 11.5 - (i % 3 === 1 ? 10 : 0)]);
  const cline = smooth(cpts);
  const chSvg = SVG(chp, 0, 0, 796, 214,
    [0, 1, 2].map((j) => `<line x1="24" x2="772" y1="${50 + j * 56}" y2="${50 + j * 56}" stroke="${SL(0.12)}" stroke-width="2"/>`).join('') +
    `<defs><clipPath id="chc1"><rect class="cr" x="0" y="0" width="0" height="214"/></clipPath></defs>` +
    `<g clip-path="url(#chc1)"><path d="${cline} L755 214 L40 214 Z" fill="rgba(11,122,84,.10)"/>` +
    `<path d="${cline}" fill="none" stroke="${GDEEP}" stroke-width="6" stroke-linecap="round"/></g>` +
    `<circle class="cd" cx="${cpts[11][0]}" cy="${cpts[11][1]}" r="11" fill="${GDEEP}"/>`);
  const cr1 = chSvg.querySelector('.cr'), cd1 = chSvg.querySelector('.cd');
  gsap.set(cd1, { opacity: 0 });
  gsap.set(br, { opacity: 0, scale: 0.06, transformOrigin: `${d4.cx - bx}px ${d4.cy - by}px` });
  tl.to(br, { opacity: 1, scale: 1, duration: 0.85, ease: 'expo.out' }, T(3.8));
  sfx('morph', T(3.8), 0.8);
  tl.to(live1, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2.4)' }, T(4.32));
  sfx('pop', T(4.32), 0.8);

  const tB = title(s1, 80, 196, 92, [['Un', 'site', 'lancé'], ['en', ['janvier', 'g']]]);
  wordsIn(tB, [T(4.04), T(4.18), T(4.32), T(4.68), T(4.78)], 0.7);
  const subB = D(s1, 'a', `left:80px;top:418px;width:920px;font:500 40px Inter;color:${W(0.8)}`, 'travaille pour vous toute l’année.');
  fadeUp(subB, T(5.14));

  const strip = MO.map((m, i) => D(s1, 'a', `left:${113 + i * 72}px;top:1236px;width:62px;height:96px;border-radius:16px;background:${W(0.07)};box-shadow:inset 0 0 0 2px ${W(0.14)};display:flex;align-items:flex-end;justify-content:center;padding-bottom:14px;font:600 28px Inter;color:${W(0.6)}`, m));
  gsap.set(strip, { opacity: 0, y: 30 });
  tl.to(strip, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.02 }, T(4.6));
  strip.forEach((e, i) => {
    tl.to(e, { backgroundColor: GREEN, color: NAVY, duration: 0.22, ease: 'power2.out' }, T(5.14) + i * 0.1);
    if (i % 2 === 0) sfx('tick', T(5.14) + i * 0.1, 0.4);
  });
  tl.to(cr1, { attr: { width: 796 }, duration: 1.2, ease: 'none' }, T(5.14));
  tl.to(cd1, { opacity: 1, duration: 0.2 }, T(6.3));
  sfx('rise', T(5.14), 0.5);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 2 — « C'est maintenant que se définissent les priorités, les stratégies et les budgets…
  //            C'est donc le moment idéal pour investir dans votre présence digitale »
  // ═════════════════════════════════════════════════════════════════════
  const s2 = scene('light');
  const sur2 = D(s2, 'a sur gd', 'left:80px;top:186px', 'Votre entreprise');
  fadeUp(sur2, T(6.9), 0.6);
  const M1 = title(s2, 80, 234, 96, [['C’est'], [['maintenant.', 'gd']]], { color: NAVY });
  wordsIn(M1, [T(7.05), T(7.15)]);
  const sub2 = D(s2, 'a', `left:80px;top:456px;font:500 40px Inter;color:${SLATE}`, 'que se définissent');
  fadeUp(sub2, T(7.8));

  const rows = [['target', 'Priorités', T(8.4)], ['route', 'Stratégies', T(9.46)], ['wallet', 'Budgets', T(10.42)]].map(([ic, lab, t], i) => {
    const r = G(s2, 80, 560 + i * 214, 920, 186, 'background:#fff;border-radius:28px;box-shadow:0 18px 48px rgba(16,39,102,.10),0 3px 10px rgba(16,39,102,.06)');
    const it = R(r, 38, 38, 110, 110, MINT, 28); I(it, ic, 27, 27, 56, GDEEP, 2.2);
    D(r, 'a h2', `left:184px;top:60px;font-size:50px;color:${NAVY}`, lab);
    const anim = [];
    if (i === 0) {
      [200, 150, 100].forEach((w, k) => {
        const c = R(r, 560, 44 + k * 38, 28, 28, k ? SL(0.3) : GDEEP, 14);
        D(c, 'a', `left:0;top:0;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font:700 16px Inter;color:${k ? NAVY : '#fff'}`, String(k + 1));
        const b = R(r, 600, 50 + k * 38, w, 16, k ? SL(0.25) : GDEEP, 8, 'transform-origin:0 50%');
        gsap.set(b, { scaleX: 0 });
        tl.to(b, { scaleX: 1, duration: 0.5, ease: 'expo.out' }, t + 0.15 + k * 0.08);
      });
    } else if (i === 1) {
      const sv = SVG(r, 548, 30, 240, 126,
        `<path class="rt" d="M20 100 C 70 100, 70 30, 120 30 S 170 96, 220 60" fill="none" stroke="${GDEEP}" stroke-width="5" stroke-linecap="round"/>` +
        `<circle cx="20" cy="100" r="11" fill="${NAVY}"/><circle cx="120" cy="30" r="11" fill="${SL(0.45)}"/><circle class="en" cx="220" cy="60" r="13" fill="${GREEN}" stroke="${GDEEP}" stroke-width="4"/>`);
      const rt = sv.querySelector('.rt'), en = sv.querySelector('.en');
      prepDraw(rt);
      gsap.set(en, { scale: 0, svgOrigin: '220 60' });
      tl.to(rt, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' }, t + 0.12);
      tl.to(en, { scale: 1, svgOrigin: '220 60', duration: 0.35, ease: 'back.out(2.4)' }, t + 0.75);
    } else {
      const Cm = 2 * Math.PI * 40;
      const segs = [[0, 0.46, NAVY], [0.48, 0.3, GDEEP], [0.8, 0.18, BORDER]];
      const sv = SVG(r, 610, 33, 120, 120, segs.map(([s0, f, col]) =>
        `<circle class="sg" cx="60" cy="60" r="40" fill="none" stroke="${col}" stroke-width="20" stroke-dasharray="0 ${Cm}" stroke-dashoffset="${-s0 * Cm}" transform="rotate(-90 60 60)" data-l="${f * Cm}"/>`).join(''));
      sv.querySelectorAll('.sg').forEach((c, k) => tl.to(c, { attr: { 'stroke-dasharray': `${c.dataset.l} ${Cm}` }, duration: 0.45, ease: 'power2.out' }, t + 0.12 + k * 0.12));
    }
    const cb = G(r, 820, 57, 72, 72, `background:${GREEN};border-radius:36px`);
    I(cb, 'check', 18, 18, 36, NAVY, 3);
    gsap.set(cb, { scale: 0 });
    gsap.set(r, { opacity: 0, x: 140 });
    tl.to(r, { opacity: 1, x: 0, duration: 0.7, ease: 'expo.out' }, t - 0.1);
    sfx('whoosh_s', t - 0.1, 0.5);
    tl.to(cb, { scale: 1, duration: 0.45, ease: 'back.out(2.4)' }, t + 0.5);
    sfx('chime', t + 0.5, 0.45);
    return r;
  });
  wordsOut(M1, T(11.6)); fadeOut(sub2, T(11.6));
  tl.to(rows, { opacity: 0, x: -160, duration: 0.45, ease: 'power3.in', stagger: 0.06 }, T(11.62));
  sfx('whoosh_s', T(11.62), 0.4);

  // Le budget de l'année : la part « présence digitale » grandit
  const M2 = title(s2, 80, 234, 84, [['Le', 'moment', ['idéal', 'gd']], ['pour', 'investir']], { color: NAVY });
  wordsIn(M2, [T(12.28), T(12.42), T(12.6), T(13.22), T(13.44)]);
  const sub3 = D(s2, 'a', `left:80px;top:432px;font:500 40px Inter;color:${SLATE}`, 'dans votre présence digitale');
  fadeUp(sub3, T(14.0));
  const CD = 2 * Math.PI * 230;
  const dSvg = SVG(s2, 240, 610, 600, 600,
    `<circle class="tr" cx="300" cy="300" r="230" fill="none" stroke="${BORDER}" stroke-width="72"/>` +
    [[0, 0.33, NAVY], [0.345, 0.2, SLATE], [0.56, 0.3, GREEN]].map(([s0, f, col], k) =>
      `<circle class="ds ds${k}" cx="300" cy="300" r="230" fill="none" stroke="${col}" stroke-width="72" stroke-dasharray="0 ${CD}" stroke-dashoffset="${-s0 * CD}" transform="rotate(-90 300 300)" data-l="${f * CD}"/>`).join(''));
  const dTr = dSvg.querySelector('.tr'), dsg = [...dSvg.querySelectorAll('.ds')];
  gsap.set(dSvg, { opacity: 0, scale: 0.9, rotation: -20, transformOrigin: '300px 300px' });
  tl.to(dSvg, { opacity: 1, scale: 1, rotation: 0, duration: 0.9, ease: 'expo.out' }, T(12.2));
  sfx('swell', T(12.2), 0.6);
  tl.to(dsg[0], { attr: { 'stroke-dasharray': `${dsg[0].dataset.l} ${CD}` }, duration: 0.6, ease: 'power2.out' }, T(12.35));
  tl.to(dsg[1], { attr: { 'stroke-dasharray': `${dsg[1].dataset.l} ${CD}` }, duration: 0.5, ease: 'power2.out' }, T(12.65));
  tl.to(dsg[2], { attr: { 'stroke-dasharray': `${dsg[2].dataset.l} ${CD}` }, duration: 0.9, ease: 'power3.out' }, T(13.44));
  sfx('rise', T(13.44), 0.7);
  const dLab = G(s2, 350, 811, 380, 180);
  I(dLab, 'globe', 158, 0, 64, GDEEP, 2);
  D(dLab, 'a h2', `left:0;top:80px;width:380px;text-align:center;font-size:44px;color:${NAVY}`, 'Présence<br>digitale');
  popIn(dLab, T(14.16), 0.7);
  sfx('pop', T(14.16), 0.7);
  void dTr;

  wipe(s2, T(6.35));
  hideAfter(s1, T(7.1));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 3 — « Chez Digitalux, nous vous accompagnons de la conception au lancement de votre site web,
  //            avec une approche structurée et professionnelle »
  // ═════════════════════════════════════════════════════════════════════
  const s3 = scene('dark');
  const d3 = D(s3, 'diag', 'left:700px;width:1000px');
  tl.fromTo(d3, { x: 800 }, { x: 0, duration: 1.3, ease: 'expo.out' }, T(15.1));
  const h3 = D(s3, 'halo', 'left:-20px;top:360px;width:1120px;height:1120px');
  tl.fromTo(h3, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.out' }, T(15.3));
  const L3 = logoNeg(s3, 110, 760, 860);
  logoReveal(L3, T(15.62));
  tl.to(L3.e, { y: 150 - 760, scale: 0.5, transformOrigin: '50% 0%', duration: 0.9, ease: 'expo.inOut' }, T(16.7));
  tl.to(h3, { y: -560, scale: 0.75, duration: 1.0, ease: 'expo.inOut' }, T(16.7));

  const C1 = title(s3, 0, 412, 76, [['De', 'la', ['conception', 'g']], ['au', ['lancement.', 'g']]], { w: 1080, css: 'text-align:center' });
  wordsIn(C1, [T(17.32), T(17.44), T(17.54), T(17.98), T(18.38)], 0.7);

  // Parcours : conception → lancement
  const node = (cx, ic, lab) => {
    const n = G(s3, cx - 50, 640, 100, 100, `background:${NIGHT};border-radius:50px;box-shadow:inset 0 0 0 3px ${GREEN}`);
    const icn = I(n, ic, 25, 25, 50, GREEN, 2);
    const l = D(s3, 'a', `left:${cx - 150}px;top:756px;width:300px;text-align:center;font:600 30px Inter;color:${WHITE}`, lab);
    return { n, l, icn };
  };
  const nA = node(170, 'pencil-ruler', 'Conception'), nB = node(910, 'rocket', 'Lancement');
  const rSvg = SVG(s3, 230, 670, 620, 40,
    `<defs><clipPath id="rclip"><rect class="rc" x="0" y="0" width="0" height="40"/></clipPath></defs>` +
    `<line x1="0" y1="20" x2="620" y2="20" stroke="${GREEN}" stroke-width="4" stroke-dasharray="14 12" stroke-linecap="round" clip-path="url(#rclip)"/>` +
    `<circle class="rd" cx="0" cy="20" r="10" fill="${GREEN}"/>`);
  const rc = rSvg.querySelector('.rc'), rd = rSvg.querySelector('.rd');
  gsap.set(rd, { opacity: 0 });
  [nA, nB].forEach((o, i) => {
    const t = i ? T(18.38) : T(17.54);
    popIn(o.n, t, 0.3); fadeUp(o.l, t + 0.08, 0.6);
    sfx('pop', t, 0.7);
  });
  tl.to(rd, { opacity: 1, duration: 0.15 }, T(17.62));
  tl.to(rc, { attr: { width: 620 }, duration: 0.76, ease: 'power1.inOut' }, T(17.62));
  tl.to(rd, { attr: { cx: 620 }, duration: 0.76, ease: 'power1.inOut' }, T(17.62));
  tl.to(rd, { opacity: 0, duration: 0.15 }, T(18.38));
  sfx('whoosh_s', T(17.62), 0.4);
  tl.to(nB.icn, { x: 5, y: -5, duration: 0.4, ease: 'power2.out', yoyo: true, repeat: 1 }, T(18.6));

  // Le site : maquette (conception) puis version finale en ligne (lancement)
  const site = G(s3, 140, 860, 800, 560, 'background:#fff;border-radius:30px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.35)');
  const live3 = browserChrome(site, 800);
  const blk = [[28, 78, 744, 52], [28, 148, 744, 196], [28, 362, 236, 170], [282, 362, 236, 170], [536, 362, 236, 170]];
  const wires = blk.map(([x, y, w, h]) => G(site, x, y, w, h, 'border:3px dashed rgba(16,39,102,.32);border-radius:16px'));
  const fNav = G(site, 28, 78, 744, 52, 'background:#fff;border-radius:14px');
  R(fNav, 12, 10, 32, 32, NAVY, 8); R(fNav, 54, 20, 100, 12, NAVY, 6);
  [420, 500, 580].forEach((x) => R(fNav, x, 21, 56, 10, SL(0.35), 5));
  R(fNav, 640, 6, 104, 40, GREEN, 20);
  const fHero = G(site, 28, 148, 744, 196, `background:${NIGHT};border-radius:18px;overflow:hidden`);
  R(fHero, 36, 40, 360, 26, WHITE, 7); R(fHero, 36, 78, 250, 26, GREEN, 7);
  R(fHero, 36, 128, 380, 11, W(0.35), 6); R(fHero, 36, 148, 300, 11, W(0.35), 6);
  const himg = G(fHero, 470, 24, 250, 148, `background:${NAVY};border-radius:14px;overflow:hidden`);
  SVG(himg, 0, 0, 250, 148, `<polygon points="20,148 100,60 180,148" fill="${GDEEP}"/><polygon points="110,148 180,84 250,148" fill="${GREEN}"/><circle cx="200" cy="40" r="14" fill="${GREEN}"/>`);
  const fCards = ['monitor', 'smartphone', 'search'].map((ic, k) => {
    const c = G(site, 28 + k * 254, 362, 236, 170, `background:#fff;border:2px solid ${BORDER};border-radius:16px`);
    R(c, 20, 20, 52, 52, MINT, 12); I(c, ic, 32, 32, 28, NAVY, 2);
    R(c, 20, 94, 130, 14, NAVY, 7); R(c, 20, 120, 180, 10, SL(0.35), 5); R(c, 20, 140, 130, 10, SL(0.35), 5);
    return c;
  });
  const fills = [fNav, fHero, ...fCards];
  gsap.set(site, { opacity: 0, y: 100 });
  tl.to(site, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(17.4));
  gsap.set(wires, { opacity: 0, scale: 0.92 });
  tl.to(wires, { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out', stagger: 0.08 }, T(17.6));
  sfx('tick', T(17.6), 0.4); sfx('tick', T(17.84), 0.35); sfx('tick', T(18.0), 0.3);
  gsap.set(fills, { opacity: 0, scale: 0.94 });
  tl.to(fills, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out', stagger: 0.07 }, T(18.42));
  tl.to(wires, { opacity: 0, duration: 0.3, stagger: 0.07 }, T(18.46));
  sfx('snap', T(18.42), 0.7);
  tl.to(live3, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2.4)' }, T(18.95));
  sfx('pop', T(18.95), 0.7);

  // « approche structurée et professionnelle » : grille, repères, sceau qualité
  wordsOut(C1, T(19.62));
  const C2 = title(s3, 0, 412, 64, [['Une', 'approche', ['structurée', 'g']], ['et', ['professionnelle.', 'g']]], { w: 1080, css: 'text-align:center' });
  wordsIn(C2, [T(20.2), T(20.36), T(20.7), T(21.25), T(21.48)], 0.7);
  const g3 = G(site, 28, 60, 744, 500);
  const g3c = [];
  for (let i = 0; i < 12; i++) g3c.push(R(g3, i * 63, 0, 51, 500, 'rgba(76,255,169,.20)', 4, 'transform-origin:50% 0%'));
  gsap.set(g3c, { scaleY: 0 });
  tl.to(g3c, { scaleY: 1, duration: 0.45, ease: 'power3.out', stagger: 0.025 }, T(20.7));
  sfx('grid', T(20.7), 0.6);
  const gd3 = [148, 344, 362].map((y, k) => G(site, 0, y, 800, 0, `border-top:3px dashed ${GDEEP};transform-origin:${k % 2 ? '100%' : '0'} 50%`));
  gsap.set(gd3, { scaleX: 0 });
  tl.to(gd3, { scaleX: 1, duration: 0.5, ease: 'power3.out', stagger: 0.07 }, T(20.82));
  tl.to([...g3c, ...gd3], { opacity: 0, duration: 0.35, ease: 'power2.out' }, T(21.55));
  const seal = G(s3, 884, 806, 104, 104, `background:${GREEN};border-radius:52px;box-shadow:0 10px 30px rgba(0,0,0,.3)`);
  I(seal, 'shield-check', 24, 24, 56, NAVY, 2.2);
  popIn(seal, T(21.48), 0.3);
  sfx('chime', T(21.48), 0.6);
  tl.to(site, { y: -10, duration: 0.6, ease: 'power2.out' }, T(21.48));

  wipe(s3, T(14.98));
  hideAfter(s2, T(15.7));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 4 — « Un projet démarré en janvier peut être en ligne avant la fin du mois.
  //            Résultat, 12 mois de visibilité, d'opportunité et de croissance plutôt que d'en perdre 6 à attendre »
  // ═════════════════════════════════════════════════════════════════════
  const s4 = scene('white');
  const sur4 = D(s4, 'a sur gd', 'left:80px;top:186px', 'Votre projet');
  fadeUp(sur4, T(22.4), 0.6);
  const P1 = title(s4, 80, 234, 76, [['Un', 'projet', ['démarré', 'gd']], ['en', 'janvier']], { color: NAVY });
  wordsIn(P1, [T(22.55), T(22.7), T(22.93), T(23.3), T(23.42)]);

  const calW = G(s4, 0, 0, 1080, 1920);
  const c4 = month(calW, 80, 470, 120, 112, 110, false);
  gsap.set(c4.card, { opacity: 0, y: 90 });
  tl.to(c4.card, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(22.3));
  // Les extrémités (4 et 29) s'arrêtent sous les pastilles rondes pour ne laisser dépasser aucun liseré
  const bars4 = [[4, 10], [11, 17], [18, 24], [25, 29]].map(([a, b]) => {
    const A = c4.days[a], B = c4.days[b];
    const x0 = a === 4 ? A.lx + c4.cell / 2 - 20 : A.lx + 8;
    const x1 = b === 29 ? B.lx + c4.cell / 2 + 20 : B.lx + c4.cell - 8;
    return R(c4.under, x0, A.ly + (c4.rowH - 76) / 2, x1 - x0, 76, MINT, 38, `box-shadow:inset 0 0 0 2px ${GREEN};transform-origin:0 50%`);
  });
  gsap.set(bars4, { scaleX: 0 });
  const e4 = c4.days[4], e29 = c4.days[29], e31 = c4.days[31];
  e4.bg.style.background = NAVY;
  tl.to(e4.bg, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2.2)' }, T(22.93));
  tl.to(e4.num, { color: WHITE, duration: 0.15 }, T(22.95));
  const tStart = tip(calW, e4.cx + 30, e4.cy - 56 - 64, iconSvg('flag', 26, GREEN, 2.2) + 'Démarrage', `background:${NAVY};color:#fff`);
  popIn(tStart, T(22.98), 0.5);
  sfx('tap', T(22.93), 0.8);
  bars4.forEach((b, k) => tl.to(b, { scaleX: 1, duration: 0.2, ease: 'none' }, T(23.3) + k * 0.2));
  sfx('rise', T(23.3), 0.6);
  tl.to(e29.bg, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2.2)' }, T(24.12));
  const tLive = tip(calW, e29.cx, e29.cy - 56 - 66, iconSvg('check', 26, NAVY, 3) + 'En ligne', `background:${GREEN};color:${NAVY};box-shadow:0 10px 26px rgba(16,39,102,.18)`);
  popIn(tLive, T(24.14), 0.5);
  sfx('pop', T(24.12), 0.9);
  const ring31 = R(c4.days[31].el, (c4.cell - e31.sz) / 2, (c4.rowH - e31.sz) / 2, e31.sz, e31.sz, 'transparent', e31.sz / 2, `border:3px dashed ${SLATE}`);
  gsap.set(ring31, { opacity: 0, scale: 0.6 });
  tl.to(ring31, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, T(24.62));
  const tEnd = tip(calW, e31.cx - 40, e31.cy + 56 + 6, 'Fin du mois', `background:#fff;color:${SLATE};box-shadow:0 0 0 2px ${BORDER},0 10px 26px rgba(16,39,102,.12)`);
  popIn(tEnd, T(24.7), 0.5);
  sfx('tick', T(24.62), 0.6);

  wordsOut(P1, T(25.45));
  tl.to(calW, { opacity: 0, y: -70, duration: 0.45, ease: 'power3.in' }, T(25.45));
  sfx('whoosh_s', T(25.45), 0.4);

  // Résultat : 12 mois utiles contre 6 mois perdus
  const RT = title(s4, 80, 234, 96, [['Résultat :']], { color: NAVY });
  wordsIn(RT, [T(25.92)]);
  const cnt = D(s4, 'a disp', `left:80px;top:372px;font-size:200px;line-height:1;color:${GDEEP}`, '12');
  const cntW = cnt.offsetWidth;
  const cntM = D(s4, 'a h2', `left:${80 + cntW + 26}px;top:468px;font-size:84px;color:${NAVY}`, 'mois');
  const cv = { v: 0 };
  cnt.textContent = '0';
  gsap.set([cnt, cntM], { opacity: 0, y: 30 });
  tl.to([cnt, cntM], { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.06 }, T(26.6));
  tl.to(cv, { v: 12, duration: 0.6, ease: 'power2.out', onUpdate: () => { cnt.textContent = String(Math.round(cv.v)); } }, T(26.77));

  const rowLabel = (y, ic, txt, col) => {
    const e = D(s4, 'a', `left:80px;top:${y}px;display:flex;align-items:center;gap:14px;font:600 32px Inter;color:${col}`, iconSvg(ic, 34, col === NAVY ? GDEEP : col, 2.2) + txt);
    return e;
  };
  const blocks = (y) => MO.map((m, i) => D(s4, 'a', `left:${(80 + i * 77.27).toFixed(1)}px;top:${y}px;width:70px;height:120px;border-radius:16px;background:${CLOUD};display:flex;align-items:flex-end;justify-content:center;padding-bottom:12px;font:600 26px Inter;color:${SLATE}`, m));
  const lab1 = rowLabel(690, 'rocket', 'Lancé en janvier', NAVY);
  const row1 = blocks(744);
  gsap.set([lab1, ...row1], { opacity: 0, y: 24 });
  tl.to(lab1, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(26.62));
  tl.to(row1, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.02 }, T(26.65));
  row1.forEach((e, i) => {
    tl.to(e, { backgroundColor: GREEN, color: NAVY, duration: 0.2, ease: 'power2.out' }, T(26.8) + i * 0.045);
    if (i % 3 === 0) sfx('tick', T(26.8) + i * 0.045, 0.35);
  });
  const tagsW = G(s4, 80, 900, 920, 72, 'display:flex;gap:16px');
  const tags4 = [['eye', 'Visibilité', T(27.38)], ['handshake', 'Opportunités', T(28.42)], ['trending-up', 'Croissance', T(29.42)]].map(([ic, txt, t]) => {
    const e = D(tagsW, '', `position:relative;display:inline-flex;align-items:center;gap:12px;height:72px;padding:0 26px;border-radius:36px;background:${MINT};font:600 30px Inter;color:${NAVY};white-space:nowrap`, iconSvg(ic, 32, GDEEP, 2.2) + txt);
    popIn(e, t, 0.6);
    sfx('pop', t, 0.65);
    return e;
  });
  void tags4;

  const lab2 = rowLabel(1046, 'hourglass', 'En attendant 6 mois', SLATE);
  const row2 = blocks(1100);
  gsap.set([lab2, ...row2], { opacity: 0, y: 24 });
  tl.to(lab2, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, T(30.41));
  tl.to(row2, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.02 }, T(30.45));
  const hatch = `repeating-linear-gradient(-45deg, rgba(91,100,120,.20) 0 8px, rgba(91,100,120,.06) 8px 16px)`;
  row2.forEach((e, i) => {
    if (i < 6) tl.set(e, { background: hatch, color: SL(0.6) }, T(30.45));
    else tl.to(e, { backgroundColor: GREEN, color: NAVY, duration: 0.2, ease: 'power2.out' }, T(30.75) + (i - 6) * 0.05);
  });
  const lost = tip(s4, 80 + (5 * 77.27 + 70) / 2, 1132, '6 mois perdus', `background:${ERROR};color:#fff;font-weight:700`);
  popIn(lost, T(31.05), 0.5);
  sfx('tap', T(31.05), 0.8);

  wipe(s4, T(21.95));
  hideAfter(s3, T(22.7));

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 5 — « Et si nous faisions le point sur votre projet ? Profitez de votre diagnostic offert avec Digitalux.
  //            Réservez votre diagnostic dès maintenant »
  // ═════════════════════════════════════════════════════════════════════
  const s5 = scene('dark');
  const d5 = D(s5, 'diag', 'left:720px;width:1000px');
  tl.fromTo(d5, { x: 800 }, { x: 0, duration: 1.3, ease: 'expo.out' }, T(32.0));
  const h5 = D(s5, 'halo', 'left:-40px;top:380px;width:1160px;height:1160px');
  tl.fromTo(h5, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.out' }, T(32.2));

  const Q1 = title(s5, 80, 196, 80, [['Et', 'si', 'nous', 'faisions'], ['le', 'point', 'sur'], [['votre', 'g'], ['projet\u00A0?', 'g']]]);
  wordsIn(Q1, [T(32.42), T(32.52), T(32.64), T(32.74), T(33.04), T(33.12), T(33.32), T(33.46), T(33.54)], 0.5);
  tl.to(Q1.words, { yPercent: -118, duration: 0.32, ease: 'power3.in', stagger: 0.012 }, T(34.06));

  // Fiche « Diagnostic » : la loupe passe sur le projet, point par point
  const dg = G(s5, 140, 560, 800, 640, 'background:#fff;border-radius:34px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.35)');
  const dgi = R(dg, 44, 44, 96, 96, MINT, 24); I(dgi, 'clipboard-check', 22, 22, 52, GDEEP, 2.2);
  D(dg, 'a h2', `left:166px;top:50px;font-size:46px;color:${NAVY}`, 'Diagnostic');
  D(dg, 'a', `left:166px;top:108px;font:500 28px Inter;color:${SLATE}`, 'Votre projet web');
  R(dg, 44, 176, 712, 2, BORDER, 1);
  const checks = [[420, 300], [360, 250], [470, 330], [300, 220]].map(([w1, w2], k) => {
    const y = 214 + k * 104;
    R(dg, 44, y, 48, 48, 'transparent', 24, `box-shadow:inset 0 0 0 3px ${BORDER}`);
    const ck = R(dg, 44, y, 48, 48, GREEN, 24);
    I(ck, 'check', 11, 11, 26, NAVY, 3.2);
    gsap.set(ck, { scale: 0 });
    R(dg, 116, y + 4, w1, 16, SL(0.55), 8); R(dg, 116, y + 32, w2, 12, SL(0.25), 6);
    return ck;
  });
  const lens = G(dg, 640, 190, 96, 96, `background:${NAVY};border-radius:48px;box-shadow:0 10px 24px rgba(16,39,102,.3)`);
  I(lens, 'search', 24, 24, 48, WHITE, 2.4);
  gsap.set(lens, { opacity: 0, scale: 0.6 });
  gsap.set(dg, { opacity: 0, y: 100 });
  tl.to(dg, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, T(32.5));
  sfx('swell', T(32.45), 0.6);
  tl.to(lens, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2)' }, T(32.85));
  tl.to(lens, { y: 3 * 104, duration: 1.05, ease: 'power1.inOut' }, T(33.0));
  checks.forEach((ck, k) => { tl.to(ck, { scale: 1, duration: 0.35, ease: 'back.out(2.4)' }, T(33.0) + k * 0.33); sfx('tick', T(33.0) + k * 0.33, 0.55); });
  tl.to(lens, { opacity: 0, scale: 0.6, duration: 0.3, ease: 'power2.in' }, T(34.2));

  const Q2 = title(s5, 80, 196, 80, [['Profitez', 'de', 'votre'], [['diagnostic', 'g'], ['offert.', 'g']]]);
  wordsIn(Q2, [T(34.5), T(34.8), T(34.92), T(35.02), T(35.48)], 0.5);
  const badge = D(s5, 'a', `left:560px;top:520px;display:flex;align-items:center;gap:16px;height:84px;padding:0 34px;border-radius:42px;background:${GREEN};color:${NAVY};font:700 36px Inter;white-space:nowrap;box-shadow:0 12px 30px rgba(0,0,0,.28)`,
    iconSvg('gift', 40, NAVY, 2.2) + 'Diagnostic offert');
  const bW5 = badge.offsetWidth;
  badge.style.left = (940 - bW5 + 30) + 'px';
  gsap.set(badge, { scale: 0, rotation: -8, transformOrigin: '50% 50%' });
  tl.to(badge, { scale: 1, rotation: -5, duration: 0.55, ease: 'back.out(2)' }, T(35.48));
  sfx('pop', T(35.48), 0.9); sfx('chime', T(35.56), 0.5);

  // Écran final : logo, « Diagnostic offert », appel à l'action (sans contact, à la demande)
  wordsOut(Q2, T(36.0));
  tl.to(dg, { opacity: 0, y: 80, scale: 0.94, duration: 0.45, ease: 'power3.in' }, T(35.9));
  const L5 = logoNeg(s5, 180, 590, 720);
  logoReveal(L5, T(36.22));
  tl.to(badge, { scale: 0.6, opacity: 0, duration: 0.35, ease: 'power2.in' }, T(35.92));
  tl.set(badge, { x: (1080 - bW5) / 2 - parseFloat(badge.style.left), y: 990 - 520, rotation: 0 }, T(36.4));
  tl.to(badge, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' }, T(36.95));
  sfx('pop', T(36.95), 0.7);
  tl.to(h5, { y: -40, duration: 1.2, ease: 'expo.inOut' }, T(35.95));

  const ctaW = G(s5, 0, 1130, 1080, 128, 'display:flex;justify-content:center');
  const cta = D(ctaW, '', `position:relative;display:flex;align-items:center;gap:22px;height:128px;padding:0 56px;border-radius:30px;background:${GREEN};color:${NAVY};font:700 46px Inter;letter-spacing:.005em;white-space:nowrap`,
    iconSvg('calendar-check', 54, NAVY, 2.2) + '<span>Réservez votre diagnostic</span>');
  const ctaRing = D(ctaW, 'a', `left:50%;top:0;height:128px;border-radius:34px;border:4px solid ${GREEN}`);
  const cwd = cta.offsetWidth;
  gsap.set(cta, { opacity: 0, scale: 0.86 });
  tl.to(cta, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' }, T(37.3));
  sfx('pop', T(37.3), 0.9);
  gsap.set(ctaRing, { width: cwd, x: -cwd / 2, opacity: 0 });
  [T(38.75), T(40.4)].forEach((t) => tl.fromTo(ctaRing, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.14, duration: 1.1, ease: 'power2.out', immediateRender: false }, t));
  const now = D(s5, 'a', `left:0;top:1296px;width:1080px;text-align:center;font:500 36px Inter;color:${W(0.82)}`, 'dès maintenant');
  fadeUp(now, T(38.4));

  wipe(s5, T(31.88));
  hideAfter(s4, T(32.6));

  // Symbole en bas à droite (règle vidéo de la charte) pendant les scènes sans grand logo
  const wm = D(stage, '', '');
  wm.id = 'wm';
  wm.innerHTML = `<svg viewBox="${LOGOS.sym.vb}" style="width:100%;height:100%;display:block">${LOGOS.sym.paths[0]}</svg>`;
  tl.to(wm, { opacity: 1, duration: 0.4 }, T(6.9));
  tl.to(wm, { opacity: 0, duration: 0.3 }, T(14.95));
  tl.to(wm, { opacity: 1, duration: 0.4 }, T(22.4));
  tl.to(wm, { opacity: 0, duration: 0.3 }, T(35.85));

  tl.fromTo(PATS, { x: 0, y: 0, scale: 1 }, { x: -30, y: -50, scale: 1.04, duration: DUR, ease: 'none' }, 0);
  tl.set({}, {}, DUR);   // fixe la durée totale

  // Grille d'accords de la nappe (temps vidéo), calée sur les scènes
  window.MUSIC = [
    [0.0, [47, 54, 57, 61, 62]], [4.1, [43, 50, 54, 57, 59]], [7.25, [50, 54, 57, 61, 64]], [9.9, [49, 57, 61, 64, 69]],
    [12.5, [47, 54, 59, 62, 66]], [14.2, [43, 55, 59, 62, 66]], [16.1, [50, 54, 57, 61, 64]], [18.5, [40, 55, 59, 62, 66]],
    [20.6, [43, 54, 59, 62, 69]], [23.0, [42, 57, 62, 64, 66]], [25.0, [45, 57, 62, 64, 69]], [26.35, [45, 57, 61, 64, 69]],
    [27.25, [47, 54, 57, 62, 66]], [29.9, [43, 54, 59, 62, 67]], [32.9, [50, 57, 62, 66, 69]], [34.9, [45, 57, 61, 64, 69]],
    [36.7, [43, 54, 59, 62, 69]], [37.8, [38, 50, 57, 61, 64, 66]],
  ];
  window.DUR = DUR;
  window.SFX = SFX.sort((a, b) => a.t - b.t);
  window.seek = (t) => { tl.seek(t, false); };
  window.__ready = true;
})();
