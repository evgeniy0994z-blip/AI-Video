// Общая библиотека канала: размеры, палитра, шрифт, анимации, титры.
// Меняешь стиль здесь — меняется во всех роликах.
window.LIB = (() => {
  const W = 1080, H = 1920;

  const C = {
    bg: '#0A0D1A',
    bg2: '#141A33',
    text: '#FFFFFF',
    muted: '#A9B1D6',
    accent: '#FFC53D',   // жёлтый — главные цифры
    accent2: '#4DD6FF',  // голубой — второстепенные акценты
    danger: '#FF5A5F',
  };
  const FONT = 'Brand, Montserrat, Inter, sans-serif';

  // ---------- математика времени ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const prog = (t, start, dur) => clamp((t - start) / dur);
  const ease = {
    linear: k => k,
    inOut: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    out: k => 1 - Math.pow(1 - k, 3),
    in: k => k * k * k,
    back: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  };
  // Появление и исчезновение: 0 → 1 → 0
  const fadeInOut = (t, start, end, fade = 0.35) =>
    Math.min(prog(t, start, fade), 1 - prog(t, end - fade, fade));

  // ---------- числа ----------
  const num = n => Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');

  // ---------- фон ----------
  let stars = null;
  function background(ctx, t, { starsOn = true, drift = 6 } = {}) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.bg2);
    g.addColorStop(1, C.bg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (!starsOn) return;
    if (!stars) {
      let s = 12345;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      stars = Array.from({ length: 220 }, () => ({ x: rnd() * W, y: rnd() * H, r: rnd() * 2.2 + 0.4, a: rnd() * 0.6 + 0.2, p: rnd() * 6 }));
    }
    for (const st of stars) {
      const tw = 0.75 + 0.25 * Math.sin(t * 1.5 + st.p);
      ctx.globalAlpha = st.a * tw;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc((st.x - t * drift * st.r + W) % W, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- текст ----------
  function text(ctx, str, x, y, o = {}) {
    const { size = 64, weight = 800, color = C.text, align = 'center', baseline = 'middle',
      alpha = 1, maxWidth = W - 120, shadow = true, lineHeight = 1.15 } = o;
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = size * 0.25; ctx.shadowOffsetY = size * 0.06; }
    const lines = wrap(ctx, String(str), maxWidth);
    const lh = size * lineHeight;
    const y0 = y - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, i) => ctx.fillText(ln, x, y0 + i * lh));
    ctx.restore();
  }
  function wrap(ctx, str, maxWidth) {
    const out = [];
    for (const para of str.split('\n')) {
      let line = '';
      for (const word of para.split(' ')) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxWidth && line) { out.push(line); line = word; }
        else line = test;
      }
      out.push(line);
    }
    return out;
  }

  // Плашка с текстом (для фактов)
  function pill(ctx, str, x, y, o = {}) {
    const { size = 46, alpha = 1, color = C.text, fill = 'rgba(255,255,255,0.10)', stroke = 'rgba(255,255,255,0.18)' } = o;
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `700 ${size}px ${FONT}`;
    const w = Math.min(ctx.measureText(str).width + size * 1.4, W - 80);
    const h = size * 1.9;
    roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
    ctx.restore();
    text(ctx, str, x, y + 2, { size, weight: 700, color, alpha, shadow: false, maxWidth: W - 140 });
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---------- стандартные блоки ролика ----------
  // Заголовок-крючок в первые секунды
  function hook(ctx, t, title, subtitle, start = 0, end = 2.6) {
    const a = fadeInOut(t, start, end, 0.3);
    if (a <= 0) return;
    const k = ease.back(prog(t, start, 0.5));
    ctx.save();
    ctx.translate(W / 2, H * 0.42);
    ctx.scale(lerp(0.85, 1, k), lerp(0.85, 1, k));
    text(ctx, title, 0, 0, { size: 96, weight: 900, alpha: a, maxWidth: W - 140 });
    ctx.restore();
    if (subtitle) text(ctx, subtitle, W / 2, H * 0.42 + 230, { size: 50, weight: 600, color: C.accent, alpha: a * prog(t, start + 0.3, 0.4) });
  }

  // Призыв в конце
  function cta(ctx, t, line1, line2, start, end) {
    const a = fadeInOut(t, start, end + 1, 0.4);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a * 0.75;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const k = ease.back(prog(t, start, 0.5));
    ctx.save();
    ctx.translate(W / 2, H * 0.45);
    ctx.scale(lerp(0.8, 1, k), lerp(0.8, 1, k));
    text(ctx, line1, 0, 0, { size: 88, weight: 900, alpha: a });
    ctx.restore();
    if (line2) text(ctx, line2, W / 2, H * 0.45 + 150, { size: 52, weight: 700, color: C.accent, alpha: a * prog(t, start + 0.3, 0.4) });
  }

  // Полоса прогресса снизу — держит внимание до конца
  function progressBar(ctx, t, duration) {
    const k = clamp(t / duration);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, H - 14, W, 14);
    ctx.fillStyle = C.accent;
    ctx.fillRect(0, H - 14, W * k, 14);
  }

  return { W, H, C, FONT, clamp, lerp, prog, ease, fadeInOut, num, background, text, pill, roundRect, hook, cta, progressBar };
})();
