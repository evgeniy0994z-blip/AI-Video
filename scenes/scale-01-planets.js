// Масштабы #1 — «Насколько велики планеты?»
// Диаметры (км): NASA Planetary Fact Sheet, средний/экваториальный диаметр.
window.SCENE = (() => {
  const { W, H, C, lerp, prog, ease, fadeInOut, num } = LIB;

  const EARTH = 12742;
  const PLANETS = [
    { name: 'Меркурий', d: 4879,   fact: 'Самая маленькая планета', base: '#9E9A95', shade: '#5E5A57' },
    { name: 'Марс',     d: 6779,   fact: 'Почти вдвое меньше Земли', base: '#D0582A', shade: '#7A2A10' },
    { name: 'Венера',   d: 12104,  fact: 'Почти как Земля', base: '#E8C27E', shade: '#9C7430' },
    { name: 'Земля',    d: 12742,  fact: 'Наш дом', base: '#2F74E0', shade: '#123C8A', earth: true },
    { name: 'Нептун',   d: 49244,  fact: 'Почти 4 Земли в поперечнике', base: '#4A63D0', shade: '#1D2C7A' },
    { name: 'Уран',     d: 50724,  fact: 'Вращается «лёжа на боку»', base: '#8FDCE6', shade: '#3C8E9C' },
    { name: 'Сатурн',   d: 116460, fact: '9 Земель в поперечнике', base: '#E6CB8E', shade: '#9C7E45', bands: ['#D2B077', '#F0DDB0'], ring: true },
    { name: 'Юпитер',   d: 139820, fact: '11 Земель в ряд', base: '#DDAE7E', shade: '#8A5A36', bands: ['#B9774B', '#F1DCBE', '#C58A5E'] },
  ];
  const SUN = { name: 'Солнце', d: 1392700 };

  // ---- тайминг ----
  const T0 = 2.4;        // первая планета
  const STEP = 2.5;      // шаг между планетами
  const MOVE = 1.1;      // длительность движения камеры
  const tPlanet = i => T0 + i * STEP;
  const T_SUN = tPlanet(PLANETS.length) + 0.3;   // 22.7
  const T_SUN_FACT = T_SUN + 2.6;
  const T_CTA = T_SUN + 6.6;
  const DURATION = T_CTA + 2.8;

  // ---- раскладка в «мировых» километрах ----
  const halfW = p => (p.d / 2) * (p.ring ? 1.9 : 1);
  let x = 0;
  PLANETS.forEach((p, i) => {
    if (i > 0) x += halfW(PLANETS[i - 1]) + 0.22 * p.d / 2 + halfW(p);
    p.x = x; p.y = 0;
  });
  const J = PLANETS[PLANETS.length - 1];
  SUN.x = J.x;
  SUN.y = J.d / 2 + J.d * 1.3 + SUN.d / 2;

  // Камера: где на экране лежит мировая точка (cx, cy) и сколько пикселей в 1 км
  const ROW_Y = H * 0.47;
  const states = PLANETS.map(p => {
    const s = (W * 0.5) / (2 * halfW(p));
    return { cx: p.x - (W * 0.08) / s, cy: 0, sy: ROW_Y, s };
  });
  {
    const s = (W * 0.92) / SUN.d;
    const top = -J.d / 2, bottom = SUN.y + SUN.d / 2;
    states.push({ cx: SUN.x, cy: (top + bottom) / 2, sy: H * 0.53, s });
  }
  const tState = i => (i < PLANETS.length ? tPlanet(i) : T_SUN);
  const tMove = i => (i < PLANETS.length ? MOVE : 2.6);

  function camera(t) {
    let i = 0;
    for (let k = 0; k < states.length; k++) if (t >= tState(k)) i = k;
    if (i === 0) return states[0];
    const k = ease.inOut(prog(t, tState(i), tMove(i)));
    const a = states[i - 1], b = states[i];
    return {
      s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)),
      cx: lerp(a.cx, b.cx, k),
      cy: lerp(a.cy, b.cy, k),
      sy: lerp(a.sy, b.sy, k),
    };
  }
  const toScreen = (cam, wx, wy) => [W / 2 + (wx - cam.cx) * cam.s, cam.sy + (wy - cam.cy) * cam.s];

  // ---- отрисовка планет ----
  function drawPlanet(ctx, p, sx, sy, r) {
    if (r < 0.5) return;
    if (p.ring) drawRing(ctx, sx, sy, r, 'back');
    ctx.save();
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = p.base; ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
    if (p.bands) {
      const n = 9;
      for (let k = 0; k < n; k++) {
        ctx.fillStyle = p.bands[k % p.bands.length];
        ctx.globalAlpha = 0.55;
        const yy = sy - r + (2 * r * k) / n;
        ctx.fillRect(sx - r, yy + r * 0.03, 2 * r, (2 * r) / n * (0.45 + 0.35 * Math.sin(k * 2.1)));
      }
      ctx.globalAlpha = 1;
    }
    if (p.earth) {
      ctx.fillStyle = '#3FA34D';
      [[-0.35, -0.25, 0.32, 0.22], [0.2, 0.1, 0.28, 0.35], [-0.1, 0.45, 0.22, 0.12], [0.45, -0.45, 0.18, 0.12]]
        .forEach(([dx, dy, rx, ry]) => { ctx.beginPath(); ctx.ellipse(sx + dx * r, sy + dy * r, rx * r, ry * r, 0.4, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(sx, sy - r * 0.96, r * 0.45, r * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    }
    // объём: свет сверху-слева, тень снизу-справа
    const g = ctx.createRadialGradient(sx - r * 0.4, sy - r * 0.45, r * 0.1, sx, sy, r * 1.05);
    g.addColorStop(0, 'rgba(255,255,255,0.35)');
    g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(1, hexA(p.shade, 0.85));
    ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
    ctx.restore();
    if (p.ring) drawRing(ctx, sx, sy, r, 'front');
  }
  function drawRing(ctx, sx, sy, r, half) {
    ctx.save();
    ctx.translate(sx, sy); ctx.rotate(-0.32);
    ctx.lineWidth = r * 0.22;
    ctx.strokeStyle = 'rgba(226,205,150,0.85)';
    ctx.beginPath();
    const a0 = half === 'back' ? Math.PI : 0, a1 = half === 'back' ? 2 * Math.PI : Math.PI;
    ctx.ellipse(0, 0, r * 1.6, r * 0.42, 0, a0, a1);
    ctx.stroke();
    ctx.lineWidth = r * 0.06;
    ctx.strokeStyle = 'rgba(255,240,205,0.7)';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.85, r * 0.5, 0, a0, a1); ctx.stroke();
    ctx.restore();
  }
  function drawSun(ctx, sx, sy, r, t) {
    const glow = ctx.createRadialGradient(sx, sy, r * 0.9, sx, sy, r * 1.25);
    glow.addColorStop(0, 'rgba(255,170,40,0.45)');
    glow.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, r * 1.25, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.35, r * 0.05, sx, sy, r);
    g.addColorStop(0, '#FFF6C2');
    g.addColorStop(0.5, '#FFC233');
    g.addColorStop(1, '#FF7A00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  }
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function draw(ctx, t) {
    LIB.background(ctx, t);
    const cam = camera(t);

    // Солнце позади планет
    if (t > T_SUN - 0.2) {
      const [sx, sy] = toScreen(cam, SUN.x, SUN.y);
      drawSun(ctx, sx, sy, (SUN.d / 2) * cam.s, t);
    }

    // Планеты
    let newest = -1;
    PLANETS.forEach((p, i) => {
      const appear = prog(t, tPlanet(i) + 0.15, 0.6);
      if (appear <= 0) return;
      newest = i;
      const [sx, sy] = toScreen(cam, p.x, p.y);
      const r = (p.d / 2) * cam.s * ease.back(appear);
      ctx.globalAlpha = Math.min(1, appear * 2);
      drawPlanet(ctx, p, sx, sy, r);
      ctx.globalAlpha = 1;
    });

    // Подписи: только у двух последних планет (и у Юпитера в финале)
    PLANETS.forEach((p, i) => {
      if (i > newest) return;
      const [sx, sy] = toScreen(cam, p.x, p.y);
      const r = (p.d / 2) * cam.s;
      const isNew = i === newest;
      let a = prog(t, tPlanet(i) + 0.45, 0.4);
      if (!isNew) a *= i === newest - 1 ? 0.55 : 0;
      if (t > T_SUN) a *= i === PLANETS.length - 1 ? 1 : 0;
      a *= LIB.clamp((r - 20) / 40);
      if (!isNew) a *= LIB.clamp((sx - 190) / 80);   // не показываем обрезанные подписи у края
      if (a <= 0) return;
      const big = isNew && t < T_SUN;
      const ly = sy + r * (p.ring ? 0.75 : 1) + (big ? 90 : 60);
      LIB.text(ctx, p.name, sx, ly, { size: big ? 64 : 40, weight: 800, alpha: a });
      LIB.text(ctx, `${num(p.d)} км`, sx, ly + (big ? 72 : 46), { size: big ? 46 : 32, weight: 600, color: C.accent, alpha: a });
    });

    // Верхняя плашка: факт о новой планете
    PLANETS.forEach((p, i) => {
      const a = fadeInOut(t, tPlanet(i) + 0.5, tPlanet(i + 1) + 0.1, 0.3) * (t < T_SUN ? 1 : 0);
      LIB.pill(ctx, p.fact, W / 2, H * 0.14, { size: 48, alpha: a });
    });
    // Постоянный заголовок серии
    const headA = prog(t, T0, 0.5) * (1 - prog(t, T_SUN, 0.4));
    LIB.text(ctx, 'РАЗМЕРЫ ПЛАНЕТ', W / 2, H * 0.075, { size: 40, weight: 800, color: C.muted, alpha: headA });

    // Солнце: подписи
    const sunA = fadeInOut(t, T_SUN + 1.6, T_CTA, 0.4);
    LIB.text(ctx, 'А теперь — Солнце', W / 2, H * 0.08, { size: 76, weight: 900, alpha: sunA });
    LIB.text(ctx, `${num(SUN.d)} км`, W / 2, H * 0.08 + 95, { size: 58, weight: 800, color: C.accent, alpha: sunA });
    const factA = fadeInOut(t, T_SUN_FACT, T_CTA, 0.4);
    LIB.pill(ctx, 'Внутри поместится ≈1,3 млн Земель', W / 2, H * 0.93, { size: 44, alpha: factA, fill: 'rgba(10,13,26,0.7)' });

    // Крючок и призыв
    LIB.hook(ctx, t, 'Насколько огромны планеты?', 'Сравним в одном масштабе', 0, T0 + 0.1);
    LIB.cta(ctx, t, 'Подпишись', 'Дальше — звёзды, рядом с которыми Солнце крошечное', T_CTA, DURATION);
    LIB.progressBar(ctx, t, DURATION);
  }

  return { duration: DURATION, fps: 30, draw };
})();
