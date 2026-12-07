// Демо эффектов (не для публикации): сборка из цифр, прицел и шкала, удар с глитчем,
// гиперпрыжок, галактика с меткой «ТЫ ЗДЕСЬ» и слоями звёзд.
// Земля: Ø 12 742 км, масса 5,97·10²⁴ кг (NASA). Солнце: Ø 1 392 700 км (×109 Земли).
// Млечный Путь: ≈100 000 св. лет в поперечнике (оценки 100–200 тыс.), Солнце ≈26 000 св. лет от центра.
window.SCENE = (() => {
  const { W, H, D, lerp, prog, ease, clamp, num } = LIB;

  const EARTH = {
    d: 12742, spin: 0.35, axis: 0.41,
    tex: (p, lat) => {
      if (Math.abs(lat) > 1.22) return [0.95, '#E8FFFF'];
      if (LIB.fbm(p[0] * 3.2 + 40, p[1] * 3.2, p[2] * 3.2) > 0.64) return [1, '#FFFFFF'];
      return LIB.fbm(p[0] * 1.7 + 11, p[1] * 1.7, p[2] * 1.7) > 0.52 ? [0.9, '#46F08C'] : [0.72, '#3A8DFF'];
    },
  };
  const SUN = {
    d: 1392700, spin: 0.06, emissive: true,
    tex: (p, lat, t) => {
      const v = LIB.fbm(p[0] * 3 + t * 0.25, p[1] * 3, p[2] * 3 - t * 0.2);
      return [0.65 + 0.35 * v, v > 0.62 ? '#FFF3B0' : v > 0.45 ? '#FFC53D' : '#FF7A1A'];
    },
  };

  // ---- тайминг ----
  const T_ASM = 0.2, T_HUD = 2.4, T_ZOOM = 5.0, T_HIT = 6.3, T_WARP = 7.7, T_GAL = 9.3, DURATION = 13;

  // Камера фазы «Земля → Солнце»: s — пикселей на км, ex — экранный X Земли
  const S0 = 260 / (EARTH.d / 2), S1 = 18 / (EARTH.d / 2);
  const GAP_KM = 40000;
  function cam1(t) {
    const k = ease.inOut(prog(t, T_ZOOM, 1.2));
    const drift = ease.in(prog(t, T_WARP, 1.4));   // при прыжке всё улетает вдаль
    const s = Math.exp(lerp(Math.log(S0), Math.log(S1), k)) * Math.exp(-drift * 4.5);
    return { s, ex: lerp(W / 2, 175, k), ey: H * 0.47 };
  }

  // Точка Солнца в рукаве галактики (та же формула, что в LIB.digitalGalaxy)
  const GAL = { R: 470, cx: W / 2, cy: H * 0.5, tilt: 0.5, angle: -0.35 };
  function galaxyPoint(t, dist, armIdx) {
    const ang = armIdx * (Math.PI / 2) + dist * 5.2 + t * 0.04;
    const lx = Math.cos(ang) * dist * GAL.R, ly = Math.sin(ang) * dist * GAL.R * GAL.tilt;
    const ca = Math.cos(GAL.angle), sa = Math.sin(GAL.angle);
    return [GAL.cx + lx * ca - ly * sa, GAL.cy + lx * sa + ly * ca];
  }

  // Подписи «какой эффект сейчас» — только для демо
  const CHAPTERS = [
    [0, T_HUD, '[1] сборка из цифр + слои звёзд'],
    [T_HUD, T_HIT, '[2] прицел + шкала масштаба'],
    [T_HIT, T_WARP, '[3] удар: глитч + тряска + вспышка'],
    [T_WARP, T_GAL, '[4] гиперпрыжок'],
    [T_GAL, DURATION, '[5] галактика + «ТЫ ЗДЕСЬ»'],
  ];

  const sfx = [
    { t: 0.0, type: 'glitch' },
    { t: T_ASM, type: 'riser', dur: 1.9, gain: 0.14 },
    { t: T_ASM + 0.1, type: 'count', dur: 1.9, gain: 0.05 },
    { t: T_ASM + 1.95, type: 'pop', gain: 0.35 },
    { t: T_HUD, type: 'count', dur: 0.5 },
    { t: T_HUD + 0.5, type: 'type', dur: 1.3, gain: 0.07 },
    { t: T_ZOOM - 0.05, type: 'whoosh', dur: 1.3, gain: 0.4 },
    { t: T_HIT - 0.02, type: 'boom', dur: 2.4 },
    { t: T_HIT, type: 'glitch', gain: 0.22 },
    { t: T_HIT + 0.35, type: 'type', dur: 0.5, gain: 0.06 },
    { t: T_WARP - 0.2, type: 'riser', dur: 1.7, gain: 0.3 },
    { t: T_WARP + 0.6, type: 'whoosh', dur: 1.0, gain: 0.45 },
    { t: T_GAL, type: 'boom', dur: 2.6, gain: 0.55 },
    { t: T_GAL, type: 'glitch', gain: 0.2 },
    { t: T_GAL + 0.9, type: 'tick', gain: 0.2 },
    { t: T_GAL + 1.3, type: 'type', dur: 0.4, gain: 0.08 },
    { t: T_GAL + 1.7, type: 'type', dur: 1.0, gain: 0.06 },
    { t: T_GAL + 2.0, type: 'chime', gain: 0.12 },
  ];

  function draw(ctx, t) {
    LIB.digitalBg(ctx, t, { rain: 0.35 });
    const sh1 = LIB.shake(t, T_HIT, 0.6, 26), sh2 = LIB.shake(t, T_GAL, 0.6, 22);
    ctx.save();
    ctx.translate(sh1.x + sh2.x, sh1.y + sh2.y);

    const c = cam1(t);
    const warpK = clamp(ease.in(prog(t, T_WARP, 1.3)) * (1 - prog(t, T_GAL, 0.25)));
    const zoomStars = t < T_GAL ? Math.exp(-Math.log(S0 / c.s) * 0.12) : 1 + 0.02 * (t - T_GAL);
    LIB.parallaxStars(ctx, t, { x: t * 30, y: t * 8, zoom: zoomStars, warp: warpK, alpha: t < T_GAL ? 1 : prog(t, T_GAL, 0.6) });

    // ---- фаза 1–3: Земля и Солнце ----
    if (t < T_GAL) {
      const er = (EARTH.d / 2) * c.s;
      const sunR = (SUN.d / 2) * c.s;
      const sunX = c.ex + er + GAP_KM * c.s + sunR;
      const fade = 1 - prog(t, T_WARP + 0.9, 0.5);
      LIB.glow(ctx, g => {
        if (t > T_ZOOM + 0.2) LIB.asciiSphere(g, sunX, c.ey, sunR, t, SUN, fade * prog(t, T_ZOOM + 0.2, 0.5), 99);
        LIB.asciiSphere(g, c.ex, c.ey, er, t, EARTH, fade, 4, { assemble: prog(t, T_ASM, 2.0) });
      }, { blur: 12, strength: 0.8 });

      LIB.hudTarget(ctx, c.ex, c.ey, er, t, T_HUD, ['ОБЪЕКТ: ЗЕМЛЯ', `Ø ${num(EARTH.d)} км`, 'МАССА 5,97·10²⁴ кг'], { end: T_ZOOM + 0.2 });

      // шкала: одно деление = 112 px
      const kmPerDiv = 112 / c.s;
      const round2 = v => { const p = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
      LIB.scaleBar(ctx, `1 деление ≈ ${num(round2(kmPerDiv))} км`, t, { alpha: prog(t, T_HUD, 0.3) * (1 - prog(t, T_WARP, 0.4)), flashAt: T_HIT });

      if (t > T_HIT - 0.5) LIB.youAreHere(ctx, c.ex, c.ey - er - 4, t, T_HIT + 0.6, { dx: 70, dy: -150, alpha: 1 - prog(t, T_WARP, 0.3) });
      LIB.punchText(ctx, '×109', W * 0.6, H * 0.35, t, T_HIT, { end: T_WARP + 0.2, sub: 'Солнце шире Земли' });
    }

    LIB.warpLines(ctx, t, warpK);

    // ---- фаза 5: галактика ----
    if (t >= T_GAL - 0.05) {
      LIB.glow(ctx, g => {
        LIB.digitGalaxy(g, GAL.cx, GAL.cy, GAL.R, t, { tilt: GAL.tilt, angle: GAL.angle, assemble: prog(t, T_GAL, 1.1) });
      }, { blur: 14, strength: 0.9 });
      const [hx, hy] = galaxyPoint(t, 0.52, 1);
      LIB.youAreHere(ctx, hx, hy, t, T_GAL + 0.9, { dx: 110, dy: -230 });
      LIB.termBox(ctx, 'Млечный Путь ≈ 100 000 св. лет', W / 2, H * 0.14, t, T_GAL + 1.6, DURATION + 1, { size: 38 });
      const lyPerDiv = (112 / GAL.R) * 50000;
      LIB.scaleBar(ctx, `1 деление ≈ ${num(Math.round(lyPerDiv / 1000) * 1000)} св. лет`, t, { alpha: prog(t, T_GAL + 1.2, 0.3), flashAt: T_GAL + 1.2 });
    }

    // подпись эффекта (только для демо)
    CHAPTERS.forEach(([a, b, label]) => {
      LIB.typeText(ctx, label, W / 2, H * 0.072, t, a + 0.05, { size: 30, weight: 400, color: D.greenDim, cps: 60, cursor: false, alpha: 1 - prog(t, b - 0.15, 0.15) });
    });

    ctx.restore();

    LIB.flash(ctx, t, T_HIT, 0.35);
    LIB.flash(ctx, t, T_GAL, 0.5, '220,255,240');
    LIB.segBar(ctx, t, DURATION);
    LIB.crt(ctx, t);
    LIB.glitchFx(ctx, t, 0, 0.4, 1.2);
    LIB.glitchFx(ctx, t, T_HIT, 0.45, 1);
    LIB.glitchFx(ctx, t, T_GAL, 0.4, 0.9);
  }

  return { duration: DURATION, fps: 30, draw, sfx };
})();
