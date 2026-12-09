/* Afrique Arc-en-ciel Guinée — animation du logo, 30 i/s, rendue ×2 :
     16:9 → scène 1920×1080 CSS = 3840×2160 ; 9:16 → scène 1080×1920 CSS = 2160×3840 (window.FORMAT).
   Le logo est le fichier officiel, découpé par scripts/split_logo.py en calques sans retouche : six arcs,
   la carte de l'Afrique et les lettres du logotype. Chaque calque est révélé ou déplacé, puis reprend sa place
   exacte ; une fois tout en place, le fichier d'origine entier remplace les calques. En 16:9, l'image finale est
   le logo au pixel près (1 px du fichier = 1 px en 4K) ; en 9:16, le même fichier réduit à 90 % (zone de protection).
   Idée : « des couleurs différentes qui convergent vers un même point » (charte, p. 6). Six filets de lumière
   venus d'horizons différents se rejoignent au point de contact des six cercles, la lumière s'ouvre, et chaque
   filet devient son arc, qui vient entourer l'Afrique.
   Toute l'animation tient dans une timeline GSAP en pause : window.seek(t) affiche l'image exacte à t secondes. */
(async () => {
  await document.fonts.load('600 40px "Open Sans"');
  await document.fonts.ready;

  // ── Charte ─────────────────────────────────────────────────────────────
  const NUIT = '#0F286B', VIOLET = '#A73DE2';
  const PAL = ['#FF1616', '#EC058E', '#EFD109', '#2DCF42', '#38B6FF', '#A73DE2'];   // de l'extérieur vers l'intérieur
  const SLOGAN = ['Où', 'la', 'diversité', 'est', 'respectée', 'et', 'protégée.'];

  const F = window.FORMAT;
  const W = F.W, H = F.H, CX = W / 2, CY = H / 2;
  const M = window.MANIFEST, IMG = window.LAYERS;
  const L = Object.fromEntries(M.layers.map((e) => [e.name, e]));
  const stage = document.getElementById('stage');
  const DUR = 11.0;
  const tl = gsap.timeline({ paused: true });
  const SFX = [];
  const sfx = (name, t, gain = 1) => SFX.push({ name, t: Math.round(t * 1000) / 1000, gain });
  const DECODES = [];

  function D(p, css = '', cls = 'a') {
    const e = document.createElement('div');
    e.className = cls;
    e.style.cssText = css;
    p.appendChild(e);
    return e;
  }
  function layer(p, name, x, y) {               // calque du logo, à sa position dans le fichier d'origine (ou x, y)
    const e = L[name];
    const im = document.createElement('img');
    im.src = IMG[name];
    im.className = 'lay';
    im.style.cssText = `left:${x ?? e.x}px;top:${y ?? e.y}px;width:${e.w}px;height:${e.h}px`;
    p.appendChild(im);
    DECODES.push(im.decode());
    return im;
  }

  // ── Mise en page finale : logo centré, slogan et filet arc-en-ciel dessous ──
  const K = F.K;                                 // 16:9 : 1 px du fichier = 0,5 px CSS = 1 px en 4K ; 9:16 : 0,45 (0,9 px en 4K)
  const LW = M.width * K, LH = M.height * K;
  const { SL_SIZE, SL_LH, GAP1, GAP2, FIL_W } = F, FIL_H = 6;   // écart logo/slogan > zone de protection (x ≈ 100 px du fichier)
  const GH = LH + GAP1 + SL_LH + GAP2 + FIL_H;
  const LX = (W - LW) / 2, LY = Math.round((H - GH) / 2);
  const SL_Y = Math.round(LY + LH + GAP1), FIL_Y = SL_Y + SL_LH + GAP2;
  const toWorld = (x, y) => [LX + x * K, LY + y * K];           // fichier logo → scène

  // Caméra : le point (fx, fy) de la scène est affiché au centre de l'écran, à l'échelle s
  // (jamais au-delà de la taille réelle du fichier : s·K ≤ 0,5)
  const a0 = L.arc_0;
  const SYM_C = toWorld(a0.x + a0.w / 2, a0.y + a0.h / 2);      // centre du symbole
  const LOGO_C = [LX + LW / 2, LY + LH / 2];
  const CAM = { fx: SYM_C[0], fy: SYM_C[1], s: F.S0 };
  const camT = () => `translate(${CX - CAM.s * CAM.fx}px,${CY - CAM.s * CAM.fy}px) scale(${CAM.s})`;
  const toScreen = (wx, wy) => [CX + CAM.s * (wx - CAM.fx), CY + CAM.s * (wy - CAM.fy)];
  const fromScreen = (sx, sy) => [CAM.fx + (sx - CX) / CAM.s, CAM.fy + (sy - CY) / CAM.s];
  const P = toScreen(...toWorld(L.arc_3.cx + L.arc_3.r, L.arc_3.cy));   // point de convergence (écran)

  // ── Monde clair (logo couleur sur fond blanc, version principale de la charte) ──
  const world = D(stage, `left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0`);
  const logo = D(world, `left:${LX}px;top:${LY}px;width:${M.width}px;height:${M.height}px;transform-origin:0 0;transform:scale(${K})`);
  const symbol = D(logo, `left:0;top:0;width:${M.split}px;height:${M.height}px;transform-origin:${SYM_C[0] - LX}px ${SYM_C[1] - LY}px`);
  symbol.style.transformOrigin = `${a0.x + a0.w / 2}px ${a0.y + a0.h / 2}px`;

  // Arcs : chacun est révélé dans le sens antihoraire depuis le point de contact des cercles (à droite)
  const FEATHER = 5;
  const arcs = [0, 1, 2, 3, 4, 5].map((i) => {
    const e = L['arc_' + i];
    const w = D(symbol, `left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px`);
    layer(w, 'arc_' + i, 0, 0);
    return { e, w, phi: 0, X: e.cx - e.x, Y: e.cy - e.y };
  });
  // Afrique (avec Madagascar et la Guinée)
  const af = L.afrique;
  const afw = D(symbol, `left:${af.x}px;top:${af.y}px;width:${af.w}px;height:${af.h}px;transform-origin:${af.cx - af.x}px ${af.cy - af.y}px`);
  layer(afw, 'afrique', 0, 0);
  // Logotype : deux lignes masquées, d'où les lettres montent
  const lines = [0, 1].map((li) => {
    const ls = M.layers.filter((e) => e.kind === 'lettre' && e.line === li);
    const y0 = ls[0].line_y0, y1 = ls[0].line_y1;
    const x0 = Math.min(...ls.map((e) => e.x)) - 6, x1 = Math.max(...ls.map((e) => e.x + e.w)) + 6;
    const c = D(logo, `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`, 'clip');
    const els = ls.map((e) => ({ e, im: layer(c, e.name, e.x - x0, e.y - y0) }));
    els.forEach(({ e, im }) => gsap.set(im, { y: y1 - e.y + 8 }));
    return els;
  });
  // Logo entier : remplace les calques une fois tout en place (aucune jointure entre calques).
  // 16:9 : le fichier d'origine, dans le repère du logo ; 9:16 : le fichier réduit à 90 %, affiché à 1:1 en 4K.
  const full = document.createElement('img');
  full.src = window.FULL;
  full.className = 'lay';
  if (F.FULL_PX) {
    full.style.cssText = `left:${LX}px;top:${LY}px;width:${F.FULL_PX[0] / 2}px;height:${F.FULL_PX[1] / 2}px;visibility:hidden`;
    world.appendChild(full);
  } else {
    full.style.cssText = `left:0;top:0;width:${M.width}px;height:${M.height}px;visibility:hidden`;
    logo.appendChild(full);
  }
  DECODES.push(full.decode());
  const parts0 = [symbol, ...logo.querySelectorAll('.clip')];
  // Rappel « Guinée » : onde violette depuis la Guinée, dans la carte (sans toucher au logo)
  const GUI = [578, 456];
  const ring = D(logo, `left:${GUI[0] - 60}px;top:${GUI[1] - 60}px;width:120px;height:120px;border-radius:50%;border:4px solid ${VIOLET}`);
  gsap.set(ring, { scale: 0.08, opacity: 0 });

  // Slogan (Open Sans SemiBold, bleu nuit) et filet arc-en-ciel (signature de la charte)
  const sl = D(world, `top:${SL_Y}px;font-size:${SL_SIZE}px`);
  sl.id = 'slogan';
  const words = SLOGAN.map((w, i) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.textContent = w;
    sl.appendChild(s);
    if (i < SLOGAN.length - 1) sl.appendChild(document.createTextNode(' '));
    return s;
  });
  const fil = D(world, `left:${CX - FIL_W / 2}px;top:${FIL_Y}px;width:${FIL_W}px;height:${FIL_H}px;display:flex`);
  const bands = PAL.map((c) => {
    const b = D(fil, `position:relative;flex:1;height:${FIL_H}px;background:${c};transform-origin:0 50%`, '');
    gsap.set(b, { scaleX: 0 });
    return b;
  });

  // ── Nuit d'ouverture (bleu nuit), avec les filets de lumière ────────────
  const FULLSZ = `left:0;top:0;width:${W}px;height:${H}px`;
  const night = D(stage, `${FULLSZ};z-index:10;background:radial-gradient(${F.NIGHT_ELL} at ${(P[0] / W * 100).toFixed(1)}% ${(P[1] / H * 100).toFixed(1)}%,#1B3B8E 0%,#0F286B 52%,#0A1D50 100%)`);
  const parts = D(night, FULLSZ);
  const world2 = D(night, `${FULLSZ};transform-origin:0 0`);
  const logo2 = D(world2, `left:${LX}px;top:${LY}px;width:${M.width}px;height:${M.height}px;transform-origin:0 0;transform:scale(${K})`);
  const black = D(night, `${FULLSZ};background:#050B22`);

  // Poussière de lumière, très discrète (positions déterministes)
  let seed = 20261209;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const DUST = Array.from({ length: 46 }, () => {
    const sz = 1.4 + rnd() * 2.6;
    const e = D(parts, `left:0;top:0;width:${sz}px;height:${sz}px;border-radius:50%;background:#fff`);
    return { e, x: rnd() * (W + 80) - 40, y: rnd() * (H + 40) - 20, vx: -(5 + rnd() * 16), vy: -(2 + rnd() * 8), o: 0.07 + rnd() * 0.22, f: 0.4 + rnd() * 0.9, ph: rnd() * 6.3 };
  });

  // Filets : courbes de Bézier venues de bords différents, qui arrivent verticalement au point de contact
  // de leur cercle (tangente commune des six cercles), là où leur arc commence.
  const SVGNS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, p) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); p.appendChild(e); return e; };
  const svgGlow = mk('svg', { width: M.width, height: M.height, style: 'position:absolute;left:0;top:0;overflow:visible;filter:blur(7px);opacity:.8' }, logo2);
  const svgCore = mk('svg', { width: M.width, height: M.height, style: 'position:absolute;left:0;top:0;overflow:visible' }, logo2);
  const toSrc = (sx, sy) => { const [wx, wy] = fromScreen(sx, sy); return [(wx - LX) / K, (wy - LY) / K]; };
  const U = 1 / (CAM.s * K);                     // 1 px écran en unités du fichier logo
  const ROUTES = F.ROUTES;                       // départ (écran), point de contrôle (écran), remontée sous le point d'arrivée (px écran)
  const T_START = [0.30, 0.44, 0.37, 0.54, 0.41, 0.49];
  const T_ARRIVE = [1.90, 1.93, 1.91, 1.94, 1.92, 1.95];
  const DASH = [[560, 0.22, 3.0], [250, 0.55, 3.6], [80, 1.0, 4.6]];   // longueur (px écran), opacité, épaisseur
  const streaks = arcs.map(({ e }, i) => {
    const E = [e.cx + e.r, e.cy];
    const [S, C1, up] = ROUTES[i];
    const s0 = toSrc(...S), c1 = toSrc(...C1);
    const d = `M${s0[0].toFixed(1)} ${s0[1].toFixed(1)} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${E[0].toFixed(1)} ${(E[1] + up * U).toFixed(1)}, ${E[0].toFixed(1)} ${E[1].toFixed(1)}`;
    const glow = mk('path', { d, fill: 'none', stroke: PAL[i], 'stroke-width': 11 * U, 'stroke-linecap': 'round' }, svgGlow);
    const core = DASH.map(([len, op, sw]) => mk('path', { d, fill: 'none', stroke: PAL[i], 'stroke-width': sw * U, 'stroke-linecap': 'round', opacity: op }, svgCore));
    const Ltot = core[0].getTotalLength();
    return { glow, core, Ltot, t0: T_START[i], ta: T_ARRIVE[i], E };
  });
  const flash = D(night, `left:${P[0] - 300}px;top:${P[1] - 300}px;width:600px;height:600px;border-radius:50%;` +
    'background:radial-gradient(circle,rgba(255,255,255,1) 0%,rgba(255,255,255,.85) 12%,rgba(255,255,255,.25) 38%,rgba(255,255,255,0) 70%)');
  gsap.set(flash, { scale: 0.05, opacity: 0 });
  const IRIS = { r: 0 };

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 1 — Introduction : le bleu nuit s'éclaire, six filets de lumière convergent (0 → 1,95 s)
  // ═════════════════════════════════════════════════════════════════════
  tl.to(black, { opacity: 0, duration: 1.0, ease: 'power2.out' }, 0);
  sfx('amb', 0);
  sfx('stream', 0.32);
  tl.to(flash, { scale: 0.55, opacity: 1, duration: 0.16, ease: 'power2.in' }, 1.80);
  tl.to(flash, { scale: 1.4, duration: 0.5, ease: 'power2.out' }, 1.96);
  sfx('bloom', 1.93);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 2 — La lumière s'ouvre ; chaque filet devient son arc, puis l'Afrique apparaît au centre (1,95 → 4 s)
  // ═════════════════════════════════════════════════════════════════════
  tl.to(IRIS, { r: 2500, duration: 0.9, ease: 'power2.out' }, 1.94);
  tl.set(night, { display: 'none' }, 2.9);
  arcs.forEach((a, i) => {
    const t = 1.99 + i * 0.045;
    tl.to(a, { phi: 360 + FEATHER, duration: 1.6, ease: 'power3.out' }, t);
    sfx('note', t + i * 0.035, i);
  });
  tl.fromTo(symbol, { scale: 1.03 }, { scale: 1, duration: 2.0, ease: 'expo.out' }, 1.98);
  tl.fromTo(afw, { opacity: 0, scale: 1.07, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out' }, 2.95);
  tl.set(afw, { clearProps: 'filter,transform' }, 4.1);
  sfx('africa', 2.95);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 3 — Le symbole prend sa place, le nom s'écrit lettre à lettre (3,75 → 5,6 s)
  // ═════════════════════════════════════════════════════════════════════
  tl.to(CAM, { fx: LOGO_C[0], fy: LOGO_C[1], duration: 1.35, ease: 'power3.inOut' }, 3.75);
  sfx('slide', 3.75);
  lines[0].forEach(({ im }, k) => tl.to(im, { y: 0, duration: 0.85, ease: 'expo.out' }, 4.05 + k * 0.06));
  lines[1].forEach(({ e, im }, k) => {
    const g = e.color === 'violet';
    const kk = g ? k - lines[1].findIndex((o) => o.e.color === 'violet') : k;
    tl.to(im, { y: 0, duration: 0.8, ease: 'expo.out' }, (g ? 4.95 + kk * 0.05 : 4.5 + kk * 0.03));
  });
  sfx('letters', 4.05);
  sfx('letters2', 4.5);
  tl.to(ring, { scale: 1, duration: 1.1, ease: 'power2.out' }, 5.2);
  tl.fromTo(ring, { opacity: 0.9 }, { opacity: 0, duration: 1.0, ease: 'power1.in', immediateRender: false }, 5.25);
  sfx('guinee', 5.2);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 4 — Le slogan apparaît sous le logo (5,55 → 7 s)
  // ═════════════════════════════════════════════════════════════════════
  tl.to(CAM, { fy: CY, fx: CX, duration: 1.15, ease: 'power3.inOut' }, 5.55);
  // Tout est en place (arcs, Afrique, lettres, onde) : le fichier d'origine entier prend le relais
  tl.set(full, { visibility: 'visible' }, 6.3);
  tl.set(parts0, { opacity: 0 }, 6.3);   // opacité (et non visibility, que les arcs redéfinissent à chaque image)
  words.forEach((w, i) => {
    gsap.set(w, { opacity: 0, y: 22, filter: 'blur(6px)' });
    tl.to(w, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out' }, 5.85 + i * 0.075);
  });
  tl.set(words, { clearProps: 'filter,transform' }, 7.4);
  sfx('slogan', 5.85);

  // ═════════════════════════════════════════════════════════════════════
  // SCÈNE 5 — Signature : le filet arc-en-ciel se pose, puis l'ensemble se tient (6,85 → 11 s)
  // ═════════════════════════════════════════════════════════════════════
  bands.forEach((b, i) => tl.to(b, { scaleX: 1, duration: 0.34, ease: 'power2.out' }, 6.85 + i * 0.06));
  sfx('filet', 6.85);
  sfx('final', 7.35);
  // Lent mouvement de caméra jusqu'à l'échelle 1 (taille finale du logo), puis plan fixe
  tl.to(CAM, { s: 1, duration: 7.1, ease: 'sine.inOut' }, 2.5);
  tl.set({}, {}, DUR);

  // ── Rendu des éléments calculés (après chaque seek) ─────────────────────
  function apply(t) {
    const tr = camT();
    world.style.transform = tr;
    world2.style.transform = tr;
    // Filets de lumière : tête le long de la courbe (accélération), traînée en trois longueurs
    streaks.forEach((s) => {
      const Lt = s.Ltot, d = s.ta - s.t0;
      let h;
      if (t <= s.t0) h = -1;
      else if (t <= s.ta) h = Lt * ((t - s.t0) / d) ** 2;
      else h = Lt + (2 * Lt / d) * (t - s.ta);
      const els = [...s.core, s.glow];
      els.forEach((p, j) => {
        const len = (j < 3 ? DASH[j][0] : 300) * U;
        if (h < 0 || h - len > Lt) { p.style.visibility = 'hidden'; return; }
        p.style.visibility = 'visible';
        p.setAttribute('stroke-dasharray', `${len} ${Lt + len + 10}`);
        p.setAttribute('stroke-dashoffset', `${len - h}`);
      });
    });
    // Poussière
    DUST.forEach((p) => {
      const DW = W + 80, DH = H + 40;
      const x = ((p.x + p.vx * t) % DW + DW) % DW - 40, y = ((p.y + p.vy * t) % DH + DH) % DH - 20;
      p.e.style.transform = `translate(${x}px,${y}px)`;
      p.e.style.opacity = (p.o * (0.65 + 0.35 * Math.sin(p.f * t * 6.283 + p.ph))).toFixed(3);
    });
    // Ouverture de la lumière depuis le point de convergence
    if (IRIS.r > 0) {
      const f = 26 + IRIS.r * 0.12;
      night.style.webkitMaskImage = night.style.maskImage =
        `radial-gradient(circle at ${P[0]}px ${P[1]}px, transparent ${IRIS.r.toFixed(1)}px, #000 ${(IRIS.r + f).toFixed(1)}px)`;
    } else night.style.webkitMaskImage = night.style.maskImage = 'none';
    // Révélation angulaire des arcs (0° = point de contact à droite, sens antihoraire)
    arcs.forEach((a) => {
      if (a.phi <= 0) { a.w.style.visibility = 'hidden'; return; }
      a.w.style.visibility = 'visible';
      if (a.phi >= 360 + FEATHER) { a.w.style.webkitMaskImage = a.w.style.maskImage = 'none'; return; }
      const b = 360 - a.phi, c = Math.max(0, b - FEATHER);
      a.w.style.webkitMaskImage = a.w.style.maskImage =
        `conic-gradient(from 90deg at ${a.X.toFixed(2)}px ${a.Y.toFixed(2)}px, transparent 0deg, transparent ${c.toFixed(3)}deg, #000 ${Math.max(b, 0.001).toFixed(3)}deg, #000 360deg)`;
    });
  }

  await Promise.all(DECODES);
  window.DUR = DUR;
  window.SFX = SFX.sort((a, b) => a.t - b.t);
  window.seek = (t) => { tl.seek(t, false); apply(t); };
  window.seek(0);
  window.__ready = true;
})();
