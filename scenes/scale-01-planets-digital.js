// Масштабы #1 — «Насколько огромны планеты?» (цифровой стиль)
// Диаметры (км): NASA Planetary Fact Sheet. Солнце: 1 392 700 км.
// Объём Солнца / объём Земли = (1 392 700 / 12 742)^3 ≈ 1,3 млн.
window.SCENE = (() => {
  const { W, H, D, lerp, prog, ease, fadeInOut, num, fbm, clamp } = LIB;

  // ---------- текстуры планет (p — точка на единичной сфере, lat — широта) ----------
  const mix = (v, a, b, k) => (v < k ? a : b);
  const TEX = {
    mercury: p => [0.55 + 0.45 * fbm(p[0] * 3 + 5, p[1] * 3, p[2] * 3), '#D8D2C8'],
    mars: (p, lat) => Math.abs(lat) > 1.2 ? [0.95, '#FFFFFF'] : [0.55 + 0.45 * fbm(p[0] * 2.5, p[1] * 2.5 + 9, p[2] * 2.5), '#FF6A3D'],
    venus: p => [0.68 + 0.32 * fbm(p[0] * 1.6, p[1] * 4, p[2] * 1.6 + 3), '#FFD58A'],
    earth: (p, lat) => {
      if (Math.abs(lat) > 1.22) return [0.95, '#E8FFFF'];
      const cloud = fbm(p[0] * 3.2 + 40, p[1] * 3.2, p[2] * 3.2);
      if (cloud > 0.64) return [1, '#FFFFFF'];
      const land = fbm(p[0] * 1.7 + 11, p[1] * 1.7, p[2] * 1.7);
      return land > 0.52 ? [0.9, '#46F08C'] : [0.72, '#3A8DFF'];
    },
    neptune: (p, lat) => [0.7 + 0.3 * Math.sin(lat * 7 + fbm(p[0] * 2, p[1] * 2, p[2] * 2) * 3), '#5577FF'],
    uranus: (p, lat) => [0.78 + 0.14 * Math.sin(lat * 5), '#7FF0FF'],
    saturn: (p, lat) => {
      const b = Math.sin(lat * 15 + fbm(p[0] * 2, p[1] * 2, p[2] * 2) * 1.6);
      return [0.72 + 0.28 * b, b > 0.2 ? '#FFE2A0' : '#E0A860'];
    },
    jupiter: (p, lat) => {
      // Большое красное пятно
      const sx = Math.cos(-0.38) * Math.sin(0.9), sy = Math.sin(-0.38) * -1, sz = Math.cos(-0.38) * Math.cos(0.9);
      const dx = p[0] - sx, dy = (p[1] - sy) * 1.9, dz = p[2] - sz;
      if (dx * dx + dy * dy + dz * dz < 0.045) return [1, '#FF5A3D'];
      const b = Math.sin(lat * 17 + fbm(p[0] * 2.2, p[1] * 2.2, p[2] * 2.2) * 2.6);
      return [0.7 + 0.3 * b, b > 0.45 ? '#FFF0DC' : b > -0.3 ? '#FFC58E' : '#E07A4A'];
    },
    sun: (p, lat, t) => {
      const v = fbm(p[0] * 3 + t * 0.25, p[1] * 3, p[2] * 3 - t * 0.2);
      return [0.65 + 0.35 * v, v > 0.62 ? '#FFF3B0' : v > 0.45 ? '#FFC53D' : '#FF7A1A'];
    },
  };

  const PLANETS = [
    { name: 'МЕРКУРИЙ', d: 4879,   fact: 'самая маленькая планета',   tex: TEX.mercury, spin: 0.25 },
    { name: 'МАРС',     d: 6779,   fact: 'почти вдвое меньше Земли',  tex: TEX.mars,    spin: 0.35, axis: 0.44 },
    { name: 'ВЕНЕРА',   d: 12104,  fact: 'почти как Земля',           tex: TEX.venus,   spin: 0.12 },
    { name: 'ЗЕМЛЯ',    d: 12742,  fact: 'наш дом',                   tex: TEX.earth,   spin: 0.35, axis: 0.41 },
    { name: 'НЕПТУН',   d: 49244,  fact: 'почти 4 Земли в поперечнике', tex: TEX.neptune, spin: 0.3, axis: 0.49 },
    { name: 'УРАН',     d: 50724,  fact: 'вращается «лёжа на боку»',  tex: TEX.uranus,  spin: 0.3, axis: 1.7 },
    { name: 'САТУРН',   d: 116460, fact: '9 Земель в поперечнике',    tex: TEX.saturn,  spin: 0.4, axis: 0.2,
      ring: { inner: 1.25, outer: 1.95, tilt: -0.3, squash: 0.3, color: '#F5DDA8' } },
    { name: 'ЮПИТЕР',   d: 139820, fact: '11 Земель в ряд',           tex: TEX.jupiter, spin: 0.45, axis: 0.05 },
  ];
  const SUN = { name: 'СОЛНЦЕ', d: 1392700, tex: TEX.sun, spin: 0.08, emissive: true };

  // ---------- тайминг ----------
  const T0 = 2.7, STEP = 2.5, MOVE = 1.1;
  const tPlanet = i => T0 + i * STEP;
  const T_SUN = tPlanet(PLANETS.length) + 0.3;
  const T_SUN_TITLE = T_SUN + 1.5;
  const T_SUN_FACT = T_SUN + 3.0;
  const T_CTA = T_SUN + 7.0;
  const DURATION = T_CTA + 3.2;

  // ---------- раскладка и камера (как в базовой версии) ----------
  const halfW = p => (p.d / 2) * (p.ring ? 1.95 : 1);
  let x = 0;
  PLANETS.forEach((p, i) => {
    if (i > 0) x += halfW(PLANETS[i - 1]) + 0.24 * p.d / 2 + halfW(p);
    p.x = x; p.y = 0;
  });
  const J = PLANETS[PLANETS.length - 1];
  SUN.x = J.x;
  SUN.y = J.d / 2 + J.d * 1.3 + SUN.d / 2;

  const ROW_Y = H * 0.47;
  const states = PLANETS.map(p => {
    const s = (W * 0.5) / (2 * halfW(p));
    return { cx: p.x - (W * 0.08) / s, cy: 0, sy: ROW_Y, s };
  });
  {
    const s = (W * 0.82) / SUN.d;
    const top = -J.d / 2, bottom = SUN.y + SUN.d / 2;
    states.push({ cx: SUN.x, cy: (top + bottom) / 2, sy: H * 0.55, s });
  }
  const tState = i => (i < PLANETS.length ? tPlanet(i) : T_SUN);
  const tMove = i => (i < PLANETS.length ? MOVE : 2.8);
  function camera(t) {
    let i = 0;
    for (let k = 0; k < states.length; k++) if (t >= tState(k)) i = k;
    if (i === 0) return states[0];
    const k = ease.inOut(prog(t, tState(i), tMove(i)));
    const a = states[i - 1], b = states[i];
    return { s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)), cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), sy: lerp(a.sy, b.sy, k) };
  }
  const toScreen = (cam, wx, wy) => [W / 2 + (wx - cam.cx) * cam.s, cam.sy + (wy - cam.cy) * cam.s];

  // ---------- звук ----------
  const sfx = [{ t: 0.05, type: 'glitch' }, { t: 0.15, type: 'type', dur: 0.8 }, { t: 1.05, type: 'type', dur: 0.6, gain: 0.07 }];
  PLANETS.forEach((p, i) => {
    const t = tPlanet(i);
    if (i > 0) sfx.push({ t: t - 0.05, type: 'whoosh', dur: 0.9 });
    sfx.push({ t: t + 0.25, type: 'pop', gain: 0.25 + i * 0.03 });
    sfx.push({ t: t + 0.55, type: 'count', dur: 0.8 });
    sfx.push({ t: t + 0.75, type: 'type', dur: (p.fact.length + 2) / 34, gain: 0.06 });
  });
  sfx.push({ t: T_SUN - 0.6, type: 'riser', dur: 1.7 });
  sfx.push({ t: T_SUN + 1.0, type: 'boom', dur: 2.6 });
  sfx.push({ t: T_SUN_TITLE, type: 'type', dur: 0.7 });
  sfx.push({ t: T_SUN_TITLE + 0.8, type: 'count', dur: 1.3 });
  sfx.push({ t: T_SUN_FACT + 0.2, type: 'type', dur: 1.0, gain: 0.06 });
  sfx.push({ t: T_CTA, type: 'glitch' }, { t: T_CTA + 0.2, type: 'type', dur: 0.45 }, { t: T_CTA + 0.75, type: 'chime' });

  // ---------- кадр ----------
  function draw(ctx, t) {
    LIB.digitalBg(ctx, t, { rain: t < T_SUN ? 1 : 1 - prog(t, T_SUN, 1) * 0.6 });
    const cam = camera(t);

    // Солнце и планеты — в слое со свечением
    let newest = -1;
    PLANETS.forEach((p, i) => { if (t >= tPlanet(i) + 0.15) newest = i; });
    LIB.glow(ctx, g => {
      if (t > T_SUN - 0.2) {
        const [sx, sy] = toScreen(cam, SUN.x, SUN.y);
        LIB.asciiSphere(g, sx, sy, (SUN.d / 2) * cam.s, t, SUN, 1, 99);
      }
      PLANETS.forEach((p, i) => {
        const appear = prog(t, tPlanet(i) + 0.15, 0.6);
        if (appear <= 0) return;
        const [sx, sy] = toScreen(cam, p.x, p.y);
        const r = (p.d / 2) * cam.s * ease.back(appear);
        LIB.asciiSphere(g, sx, sy, r, t, p, Math.min(1, appear * 2), i + 3);
      });
    }, { blur: 12, strength: 0.75 });

    // Подписи под планетами
    PLANETS.forEach((p, i) => {
      if (i > newest) return;
      const [sx, sy] = toScreen(cam, p.x, p.y);
      const r = (p.d / 2) * cam.s;
      const isNew = i === newest;
      let a = 1;
      if (!isNew) a = i === newest - 1 ? 0.5 : 0;
      if (t > T_SUN) a = i === PLANETS.length - 1 ? 0.75 : 0;
      a *= clamp((r - 20) / 40);
      if (!isNew) a *= clamp((sx - 190) / 80);
      if (a <= 0) return;
      const big = isNew && t < T_SUN;
      const ly = sy + r * (p.ring ? 0.85 : 1) + (big ? 95 : 55);
      const tl = tPlanet(i) + 0.4;
      LIB.typeText(ctx, p.name, sx, ly, t, big ? tl : -99, { size: big ? 62 : 34, color: D.green, glowColor: big ? D.green : null, cps: 24, alpha: a, cursor: big, cursorUntil: tl + 1.2 });
      const val = big ? LIB.countUp(p.d, t, tl + 0.15, 0.8) : p.d;
      LIB.typeText(ctx, `Ø ${num(val)} км`, sx, ly + (big ? 74 : 40), t, -99, { size: big ? 46 : 28, weight: 700, color: D.amber, glowColor: big ? D.amber : null, cursor: false, alpha: a * (big ? prog(t, tl + 0.1, 0.2) : 1) });
    });

    // Верх: заголовок серии и факт
    const headA = prog(t, T0, 0.3) * (1 - prog(t, T_SUN, 0.4));
    LIB.typeText(ctx, '// РАЗМЕРЫ_ПЛАНЕТ', W / 2, H * 0.072, t, T0, { size: 34, weight: 400, color: D.greenDim, cps: 30, alpha: headA, cursor: false });
    PLANETS.forEach((p, i) => {
      if (t > T_SUN) return;
      LIB.termBox(ctx, p.fact, W / 2, H * 0.135, t, tPlanet(i) + 0.55, tPlanet(i + 1) + 0.15, { size: 42 });
    });

    // Солнце
    const sunA = 1 - prog(t, T_CTA, 0.3);
    LIB.typeText(ctx, '> А ТЕПЕРЬ — СОЛНЦЕ', W / 2, H * 0.075, t, T_SUN_TITLE, { size: 62, color: D.text, glowColor: D.green, cps: 28, alpha: sunA, cursorUntil: T_SUN_TITLE + 1.2 });
    if (t > T_SUN_TITLE + 0.7) {
      LIB.typeText(ctx, `Ø ${num(LIB.countUp(SUN.d, t, T_SUN_TITLE + 0.8, 1.3))} км`, W / 2, H * 0.075 + 92, t, -99,
        { size: 58, color: D.amber, glowColor: D.amber, cursor: false, alpha: sunA * prog(t, T_SUN_TITLE + 0.7, 0.2) });
    }
    LIB.termBox(ctx, 'внутри поместится ≈1,3 млн Земель', W / 2, H * 0.185, t, T_SUN_FACT, T_CTA + 0.1, { size: 36, color: D.amber });

    // Крючок, призыв, прогресс, «экран»
    LIB.hookDigital(ctx, t, 'НАСКОЛЬКО ОГРОМНЫ\nПЛАНЕТЫ?', 'сравним в одном масштабе', 0, T0);
    LIB.ctaDigital(ctx, t, 'ПОДПИШИСЬ', 'дальше: звёзды, рядом с которыми\nСолнце — крошка', T_CTA, DURATION);
    LIB.segBar(ctx, t, DURATION);
    LIB.crt(ctx, t);
  }

  return { duration: DURATION, fps: 30, draw, sfx };
})();
