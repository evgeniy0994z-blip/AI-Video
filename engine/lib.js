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

  // =====================================================================
  //  ЦИФРОВОЙ СТИЛЬ: всё из символов, неон, печать текста, отсчёт чисел
  // =====================================================================
  let S = 1;
  const setScale = s => { S = s; };
  const MONO = 'Mono, "DejaVu Sans Mono", monospace';
  const D = {
    bg: '#03050A',
    green: '#3CFF9A',
    greenDim: '#1F8F58',
    amber: '#FFC53D',
    cyan: '#4DD6FF',
    text: '#E8FFF3',
    red: '#FF5A5F',
  };

  // ---------- шум для текстур (детерминированный) ----------
  function hash3(x, y, z) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function noise3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
    const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
    const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
  }
  function fbm(x, y, z, oct = 4) {
    let a = 0.5, f = 1, s = 0, n = 0;
    for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2; }
    return s / n;
  }

  // ---------- слои и свечение ----------
  const layers = {};
  function layer(name, scaleDown = 1) {
    const w = Math.round((W * S) / scaleDown), h = Math.round((H * S) / scaleDown);
    if (!layers[name]) { const c = document.createElement('canvas'); c.width = w; c.height = h; layers[name] = { c, x: c.getContext('2d') }; }
    const L = layers[name];
    L.x.setTransform(1, 0, 0, 1, 0, 0);
    L.x.clearRect(0, 0, w, h);
    L.x.setTransform(S / scaleDown, 0, 0, S / scaleDown, 0, 0);
    return L;
  }
  // Рисует содержимое с неоновым свечением: размытая копия (в уменьшенном слое — быстро) + чёткий слой
  function glow(ctx, drawFn, { blur = 10, strength = 0.85 } = {}) {
    const sharp = layer('glowSharp');
    drawFn(sharp.x);
    const small = layer('glowSmall', 4);
    small.x.setTransform(1, 0, 0, 1, 0, 0);
    small.x.filter = `blur(${(blur * S) / 4}px)`;
    small.x.drawImage(sharp.c, 0, 0, small.c.width, small.c.height);
    small.x.filter = 'none';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = strength;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small.c, 0, 0, sharp.c.width, sharp.c.height);
    ctx.globalAlpha = strength * 0.6;
    ctx.drawImage(small.c, 0, 0, sharp.c.width, sharp.c.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(sharp.c, 0, 0);
    ctx.restore();
  }

  // ---------- фон: тёмный экран с бегущими колонками цифр ----------
  let cols = null;
  function digitalBg(ctx, t, { rain = 1 } = {}) {
    ctx.fillStyle = D.bg;
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 50, W / 2, H * 0.45, H * 0.7);
    g.addColorStop(0, 'rgba(30,90,70,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // сетка
    ctx.strokeStyle = 'rgba(60,255,154,0.035)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 90) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 0; y <= H; y += 90) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    if (rain <= 0) return;
    // «дождь» из цифр
    if (!cols) cols = Array.from({ length: 30 }, (_, i) => ({ x: 18 + i * 36, speed: 60 + hash3(i, 1, 1) * 140, off: hash3(i, 2, 2) * H * 2, len: 8 + Math.floor(hash3(i, 3, 3) * 18) }));
    ctx.font = `400 24px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let ci = 0; ci < cols.length; ci++) {
      const c = cols[ci];
      const head = ((c.off + t * c.speed) % (H + c.len * 30)) - c.len * 30;
      for (let k = 0; k < c.len; k++) {
        const y = head + k * 30;
        if (y < -30 || y > H + 30) continue;
        const a = (k / c.len) ** 1.5 * 0.16 * rain;
        const row = Math.floor(y / 30);
        const ch = String(Math.floor(hash3(ci, row, Math.floor(t * 3 + ci)) * 10));
        ctx.fillStyle = k === c.len - 1 ? `rgba(200,255,225,${a * 1.6})` : `rgba(60,255,154,${a})`;
        ctx.fillText(ch, c.x, y);
      }
    }
  }

  // ---------- оверлей «экрана»: строки развёртки, виньетка, зерно ----------
  let grain = null, scan = null;
  function crt(ctx, t) {
    if (!grain) {
      grain = [0, 1, 2].map(seed => {
        const c = document.createElement('canvas');
        c.width = Math.round((W * S) / 2); c.height = Math.round((H * S) / 2);
        const x = c.getContext('2d');
        const img = x.createImageData(c.width, c.height);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = Math.floor(hash3(i, seed, 9) * 255);
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
        }
        x.putImageData(img, 0, 0);
        return c;
      });
      const sc = document.createElement('canvas'); sc.width = 4; sc.height = 4;
      const sx = sc.getContext('2d'); sx.fillStyle = 'rgba(0,0,0,0.18)'; sx.fillRect(0, 0, 4, 1);
      scan = sc;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.045;
    ctx.drawImage(grain[(LIB.frame || 0) % 3], 0, 0, W * S, H * S);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ctx.createPattern(scan, 'repeat');
    ctx.fillRect(0, 0, W * S, H * S);
    ctx.restore();
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  // ---------- шар из цифр ----------
  // spec: { tex(p, lat, t) → [яркость 0..1, цвет], spin (рад/с), axis (наклон, рад), emissive, ring: {inner, outer, tilt, squash, color} }
  const RAMP_LOW = ['.', ':', '-', '+'];
  // fx.assemble: 0..1 — шар собирается из цифр, слетающихся со всего экрана
  function asciiSphere(ctx, cx, cy, r, t, spec, alpha = 1, seed = 1, fx = {}) {
    if (r <= 0.6 || alpha <= 0) return;
    if (r < 12) {  // слишком мелко для символов — светящаяся точка
      const [, col] = spec.tex([0, 0, 1], 0, t);
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = col;
      ctx.shadowColor = col; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(r, 2), 0, Math.PI * 2); ctx.fill(); ctx.restore();
      return;
    }
    const cell = clamp(r / 17, 8, 22);
    const ring = spec.ring;
    const ext = ring ? r * ring.outer * 1.02 : r;
    const nCols = Math.ceil((2 * ext) / cell), nRows = Math.ceil((2 * ext) / cell);
    const ox = cx - ext, oy = cy - ext;
    const iStart = Math.max(0, Math.floor(-ox / cell)), iEnd = Math.min(nCols, Math.ceil((W - ox) / cell));
    const jStart = Math.max(0, Math.floor(-oy / cell)), jEnd = Math.min(nRows, Math.ceil((H - oy) / cell));
    const cosS = Math.cos(t * (spec.spin || 0)), sinS = Math.sin(t * (spec.spin || 0));
    const ax = spec.axis || 0, cosA = Math.cos(ax), sinA = Math.sin(ax);
    const rt = ring ? ring.tilt : 0, cosR = Math.cos(rt), sinR = Math.sin(rt);
    const buckets = new Map();
    const flickT = Math.floor(t * 9);
    for (let j = jStart; j < jEnd; j++) {
      for (let i = iStart; i < iEnd; i++) {
        const px = ox + (i + 0.5) * cell, py = oy + (j + 0.5) * cell;
        const nx = (px - cx) / r, ny = (py - cy) / r;
        const d2 = nx * nx + ny * ny;
        let inRing = false, front = false, rr = 0;
        if (ring) {
          const rx = nx * cosR + ny * sinR, ry = (-nx * sinR + ny * cosR) / ring.squash;
          rr = Math.sqrt(rx * rx + ry * ry);
          inRing = rr >= ring.inner && rr <= ring.outer;
          front = ry > 0;
        }
        let I, col;
        if (d2 <= 1 && !(inRing && front)) {
          const nz = Math.sqrt(1 - d2);
          // наклон оси, затем вращение планеты
          const vx = nx * cosA - ny * sinA, vy = nx * sinA + ny * cosA, vz = nz;
          const p = [vx * cosS - vz * sinS, -vy, vx * sinS + vz * cosS];
          const lat = Math.asin(clamp(-vy, -1, 1));
          const [v, c] = spec.tex(p, lat, t);
          if (spec.emissive) I = v * (0.55 + 0.45 * Math.pow(nz, 0.6));
          else {
            const light = Math.max(0, -0.42 * nx - 0.48 * ny + 0.77 * nz);
            I = v * (0.1 + 0.9 * light) + 0.18 * Math.pow(1 - nz, 3) * v;  // + подсветка края
          }
          col = c;
        } else if (inRing) {
          const band = 0.55 + 0.35 * Math.sin(rr * 38) + 0.1 * Math.sin(rr * 91);
          // тень планеты на кольце (за планетой справа-снизу)
          const shadow = !front && d2 < 1.6 && nx > 0 ? 0.35 : 1;
          I = band * 0.85 * shadow;
          col = ring.color;
        } else continue;
        if (I < 0.07) continue;
        let ch;
        if (I < 0.3) ch = RAMP_LOW[Math.min(3, Math.floor(I / 0.075))];
        else {
          const h = hash3(i, j, seed);
          const fl = hash3(i, j, seed + 7) < 0.09 ? flickT : 0;
          ch = String(Math.floor(hash3(i + fl, j, seed) * 10 + h * 3) % 10);
        }
        let qx = px, qy = py;
        if (fx.assemble !== undefined && fx.assemble < 1) {
          const local = clamp((fx.assemble - hash3(i, j, seed + 31) * 0.55) / 0.45);
          if (local <= 0) continue;
          const e = ease.out(local);
          qx = lerp(cx + (hash3(i, j, seed + 37) - 0.5) * W * 1.8, px, e);
          qy = lerp(cy + (hash3(i, j, seed + 41) - 0.5) * H * 1.3, py, e);
        }
        const level = Math.min(5, Math.floor(I * 6));
        const key = col + '|' + level;
        let b = buckets.get(key);
        if (!b) { b = []; buckets.set(key, b); }
        b.push(qx, qy, ch);
      }
    }
    ctx.save();
    ctx.font = `700 ${cell * 1.2}px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [key, arr] of buckets) {
      const [col, lv] = key.split('|');
      ctx.fillStyle = col;
      ctx.globalAlpha = alpha * (0.3 + 0.7 * ((+lv + 1) / 6));
      for (let k = 0; k < arr.length; k += 3) ctx.fillText(arr[k + 2], arr[k], arr[k + 1]);
    }
    ctx.restore();
  }

  // ---------- текст в стиле терминала ----------
  // Печатает строку посимвольно (cps символов в секунду) с курсором-блоком. Возвращает время окончания печати.
  function typeText(ctx, str, x, y, t, start, o = {}) {
    const { size = 56, weight = 700, color = D.text, cps = 26, align = 'center', cursor = true,
      alpha = 1, glowColor = null, lineHeight = 1.25, cursorUntil = Infinity } = o;
    const total = str.replace(/\n/g, '').length;
    const endT = start + total / cps;
    if (t < start || alpha <= 0) return endT;
    let n = Math.floor((t - start) * cps);
    const lines = str.split('\n');
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${MONO}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    if (glowColor) { ctx.shadowColor = glowColor; ctx.shadowBlur = size * 0.45; }
    const cw = ctx.measureText('0').width;
    const lh = size * lineHeight;
    const y0 = y - ((lines.length - 1) * lh) / 2;
    let cx = null, cy = y0;
    lines.forEach((ln, li) => {
      const w = ln.length * cw;
      const lx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      const vis = n > 0 ? ln.slice(0, n) : '';
      if (vis) ctx.fillText(vis, lx, y0 + li * lh);
      if (cx === null || n > 0) { cx = lx + vis.length * cw; cy = y0 + li * lh; }
      n -= ln.length;
    });
    const typing = t < endT;
    if (cursor && t < cursorUntil && (typing || Math.floor(t * 2.2) % 2 === 0)) {
      ctx.fillRect(cx + cw * 0.12, cy - size * 0.42, cw * 0.62, size * 0.84);
    }
    ctx.restore();
    return endT;
  }

  // Рамка-терминал с фактом
  function termBox(ctx, str, x, y, t, start, end, o = {}) {
    const { size = 44, color = D.green, prefix = '> ' } = o;
    const a = fadeInOut(t, start, end, 0.25);
    if (a <= 0) return;
    ctx.save();
    ctx.font = `700 ${size}px ${MONO}`;
    const cw = ctx.measureText('0').width;
    const w = Math.min(W - 80, (str.length + prefix.length + 2) * cw + size);
    const h = size * 2;
    const k = ease.out(prog(t, start, 0.25));
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(3,12,10,0.78)';
    ctx.fillRect(x - (w / 2) * k, y - h / 2, w * k, h);
    ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.strokeRect(x - (w / 2) * k, y - h / 2, w * k, h);
    ctx.restore();
    const lx = x - w / 2 + size * 0.5;
    typeText(ctx, prefix + str, lx, y + 2, t, start + 0.2, { size, color, align: 'left', alpha: a, cps: 34, cursorUntil: end - 0.3 });
  }

  // Плавный отсчёт числа от 0 до value
  const countUp = (value, t, start, dur = 0.9) => value * ease.out(prog(t, start, dur));

  // Заголовок-крючок
  function hookDigital(ctx, t, title, subtitle, start = 0, end = 2.6) {
    const a = 1 - prog(t, end - 0.3, 0.3);
    if (a <= 0) return;
    const tEnd = typeText(ctx, title, W / 2, H * 0.42, t, start + 0.1, { size: 84, weight: 700, color: D.text, glowColor: D.green, cps: 30, alpha: a, cursorUntil: start + 1.2 });
    if (subtitle) typeText(ctx, subtitle, W / 2, H * 0.42 + 190, t, tEnd + 0.05, { size: 44, color: D.cyan, cps: 40, alpha: a });
  }

  // Призыв в конце
  function ctaDigital(ctx, t, line1, line2, start, end) {
    const a = prog(t, start, 0.3);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a * 0.82;
    ctx.fillStyle = D.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const e = typeText(ctx, line1, W / 2, H * 0.44, t, start + 0.15, { size: 96, color: D.green, glowColor: D.green, cps: 22 });
    if (line2) typeText(ctx, line2, W / 2, H * 0.44 + 190, t, e + 0.1, { size: 42, weight: 400, color: D.amber, cps: 45, cursor: false });
  }

  // Прогресс внизу — сегменты
  function segBar(ctx, t, duration) {
    const n = 36, gap = 4, w = (W - 60 - gap * (n - 1)) / n, k = clamp(t / duration) * n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i < Math.floor(k) ? D.green : i < k ? D.greenDim : 'rgba(60,255,154,0.12)';
      ctx.fillRect(30 + i * (w + gap), H - 22, w, 10);
    }
  }

  // =====================================================================
  //  ЭФФЕКТЫ: глубина, сборка, прицел, шкала, удар, глитч, гиперпрыжок, галактика
  // =====================================================================

  // Три слоя звёзд на разной глубине. cam.x / cam.y — сдвиг камеры (px), cam.zoom — приближение.
  // warp 0..1 — звёзды вытягиваются в линии от центра (гиперпрыжок).
  let starLayers = null;
  function parallaxStars(ctx, t, cam = {}) {
    const { x = 0, y = 0, zoom = 1, alpha = 1, warp = 0 } = cam;
    if (!starLayers) {
      starLayers = [0.15, 0.45, 1].map((depth, li) => ({
        depth,
        stars: Array.from({ length: [300, 150, 55][li] }, (_, k) => ({
          x: hash3(k, li, 1) * W, y: hash3(k, li, 2) * H,
          r: (0.5 + hash3(k, li, 3) * 1.3) * (0.6 + depth * 1.6),
          tw: hash3(k, li, 4) * 6, warm: hash3(k, li, 5) < 0.25,
        })),
      }));
    }
    ctx.save();
    for (const L of starLayers) {
      const z = Math.pow(zoom, L.depth);
      for (const s of L.stars) {
        let sx = W / 2 + (s.x - W / 2) * z - x * L.depth;
        let sy = H / 2 + (s.y - H / 2) * z - y * L.depth;
        sx = ((sx % W) + W) % W; sy = ((sy % H) + H) % H;
        const tw = 0.7 + 0.3 * Math.sin(t * 2 + s.tw);
        const col = s.warm ? '255,220,170' : '200,235,255';
        if (warp > 0.02) {
          const dx = sx - W / 2, dy = sy - H / 2, d = Math.hypot(dx, dy) || 1;
          const len = warp * (40 + d * 0.9) * L.depth;
          ctx.strokeStyle = `rgba(${col},${alpha * Math.min(1, 0.35 + warp) * tw})`;
          ctx.lineWidth = s.r * (0.8 + warp);
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - (dx / d) * len, sy - (dy / d) * len); ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${col},${alpha * tw * (0.35 + 0.65 * L.depth)})`;
          ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Радиальные линии гиперпрыжка поверх кадра, k 0..1 — сила
  function warpLines(ctx, t, k) {
    if (k <= 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 170; i++) {
      const ang = hash3(i, 1, 9) * Math.PI * 2;
      const ph = (hash3(i, 2, 9) + t * (0.8 + 2.2 * k)) % 1;
      const d0 = 60 + ph * ph * H * 0.75;
      const len = k * (60 + d0 * 0.55);
      const c = Math.cos(ang), s = Math.sin(ang);
      ctx.strokeStyle = hash3(i, 3, 9) < 0.3 ? `rgba(77,214,255,${0.7 * k})` : `rgba(235,255,245,${0.75 * k})`;
      ctx.lineWidth = 1.5 + 3 * k * hash3(i, 4, 9);
      ctx.beginPath();
      ctx.moveTo(W / 2 + c * d0, H / 2 + s * d0);
      ctx.lineTo(W / 2 + c * (d0 + len), H / 2 + s * (d0 + len));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Спиральная галактика из цифр
  function digitGalaxy(ctx, cx, cy, R, t, o = {}) {
    const { tilt = 0.5, rot = t * 0.04, angle = -0.35, alpha = 1, arms = 4, n = 3200, seed = 5, assemble } = o;
    if (alpha <= 0 || R < 2) return;
    // ядро
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.35);
    g.addColorStop(0, `rgba(255,235,180,${0.55 * alpha})`);
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.35, R * 0.35 * Math.max(tilt, 0.5), angle, 0, Math.PI * 2); ctx.fill();
    const size = clamp(R / 48, 6, 18);
    const buckets = new Map();
    const ca = Math.cos(angle), sa = Math.sin(angle);
    for (let k = 0; k < n; k++) {
      const h1 = hash3(k, seed, 1), h2 = hash3(k, seed, 2), h3 = hash3(k, seed, 3);
      let dist, ang;
      if (k < n * 0.2) { dist = h1 * h1 * 0.25; ang = h2 * Math.PI * 2; }
      else {
        dist = 0.12 + Math.pow(h1, 0.8) * 0.88;
        ang = (k % arms) * (Math.PI * 2 / arms) + dist * 5.2 + (h2 - 0.5) * (0.9 - dist * 0.5);
      }
      ang += rot;
      const lx = Math.cos(ang) * dist * R, ly = Math.sin(ang) * dist * R * tilt;
      let px = cx + lx * ca - ly * sa, py = cy + lx * sa + ly * ca;
      if (assemble !== undefined && assemble < 1) {
        const loc = clamp((assemble - h3 * 0.5) / 0.5);
        if (loc <= 0) continue;
        const e = ease.out(loc);
        px = lerp(cx + (hash3(k, seed, 7) - 0.5) * W * 2, px, e);
        py = lerp(cy + (hash3(k, seed, 8) - 0.5) * H * 1.4, py, e);
      }
      if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
      const b = Math.pow(1 - dist, 1.3) * 0.75 + 0.25;
      const col = dist < 0.25 ? '#FFE9B0' : h3 < 0.06 ? '#FF8AD0' : h3 < 0.5 ? '#9FD8FF' : '#E8F4FF';
      const lv = Math.min(4, Math.floor(b * 5));
      const key = col + '|' + lv;
      let arr = buckets.get(key); if (!arr) { arr = []; buckets.set(key, arr); }
      arr.push(px, py, String(Math.floor(hash3(k, seed, 4) * 10)));
    }
    ctx.save();
    ctx.font = `700 ${size}px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [key, arr] of buckets) {
      const [col, lv] = key.split('|');
      ctx.fillStyle = col;
      ctx.globalAlpha = alpha * (0.25 + 0.75 * ((+lv + 1) / 5));
      for (let i = 0; i < arr.length; i += 3) ctx.fillText(arr[i + 2], arr[i], arr[i + 1]);
    }
    ctx.restore();
  }

  // Метка «ТЫ ЗДЕСЬ»: пульсирующее кольцо и выноска с подписью
  function youAreHere(ctx, x, y, t, start, o = {}) {
    const { label = 'ТЫ ЗДЕСЬ', color = D.amber, dx = 120, dy = -170, alpha = 1 } = o;
    const a = prog(t, start, 0.3) * alpha;
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.shadowColor = color; ctx.shadowBlur = 12;
    ctx.lineWidth = 3;
    const pulse = (t * 1.4) % 1;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a * (1 - pulse);
    ctx.beginPath(); ctx.arc(x, y, 10 + pulse * 40, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a;
    const k = ease.out(prog(t, start + 0.1, 0.35));
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + dx * 0.4 * k, y + dy * k); ctx.lineTo(x + dx * k, y + dy * k); ctx.stroke();
    ctx.restore();
    typeText(ctx, label, x + dx + 14, y + dy, t, start + 0.4, { size: 40, color, glowColor: color, align: 'left', cps: 30, alpha: a, cursorUntil: start + 1.4 });
  }

  // Рамка-прицел вокруг объекта + строки данных над ней
  function hudTarget(ctx, cx, cy, r, t, start, lines = [], o = {}) {
    const { color = D.green, end = Infinity } = o;
    const a = prog(t, start, 0.15) * (1 - prog(t, end - 0.25, 0.25));
    if (a <= 0) return;
    const k = ease.out(prog(t, start, 0.55));
    const half = lerp(r * 2.4, r * 1.18, k);
    const cl = half * 0.22;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.shadowColor = color; ctx.shadowBlur = 14;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x0 = cx + sx * half, y0 = cy + sy * half;
      ctx.beginPath(); ctx.moveTo(x0 - sx * cl, y0); ctx.lineTo(x0, y0); ctx.lineTo(x0, y0 - sy * cl); ctx.stroke();
    }
    // вращающаяся пунктирная орбита-сканер
    ctx.lineWidth = 2; ctx.globalAlpha = a * 0.6;
    ctx.setLineDash([14, 18]); ctx.lineDashOffset = -t * 60;
    ctx.beginPath(); ctx.arc(cx, cy, half * 0.98, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // перекрестие
    ctx.globalAlpha = a;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * half * 1.04, cy + dy * half * 1.04); ctx.lineTo(cx + dx * half * 1.16, cy + dy * half * 1.16); ctx.stroke();
    }
    ctx.restore();
    let ts = start + 0.5;
    lines.forEach((ln, i) => {
      const y = cy - half - 40 - (lines.length - 1 - i) * 46;
      ts = typeText(ctx, ln, cx - half, y, t, ts, { size: 34, weight: 700, color: i === 0 ? color : D.text, align: 'left', cps: 48, alpha: a, cursor: i === lines.length - 1, cursorUntil: end }) + 0.05;
    });
  }

  // Шкала масштаба: «|——|——|… 1 деление = …»
  function scaleBar(ctx, label, t, o = {}) {
    const { y = H * 0.82, alpha = 1, color = D.green, flashAt = -1 } = o;
    if (alpha <= 0) return;
    const w = 560, x0 = W / 2 - w / 2, n = 5;
    const fl = flashAt >= 0 ? 1 - prog(t, flashAt, 0.5) : 0;
    ctx.save();
    ctx.globalAlpha = alpha * 0.72;
    ctx.fillStyle = D.bg;
    roundRect(ctx, x0 - 40, y - 88, w + 80, 120, 16); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.shadowColor = color; ctx.shadowBlur = 8 + fl * 20;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y);
    for (let i = 0; i <= n; i++) { const x = x0 + (w * i) / n; ctx.moveTo(x, y - (i % n === 0 ? 18 : 10)); ctx.lineTo(x, y + (i % n === 0 ? 18 : 10)); }
    ctx.stroke();
    ctx.restore();
    typeText(ctx, label, W / 2, y - 48, t, -99, { size: 32 + fl * 6, color: fl > 0.05 ? D.amber : color, alpha, cursor: false });
  }

  // Ударное число: влетает гигантским, с отскоком и дрожанием
  function punchText(ctx, str, x, y, t, start, o = {}) {
    const { size = 210, color = D.amber, end = Infinity, sub = null } = o;
    const a = prog(t, start, 0.06) * (1 - prog(t, end - 0.25, 0.25));
    if (a <= 0) return;
    const k = prog(t, start, 0.5);
    const s = lerp(2.6, 1, ease.back(k));
    const jit = (1 - k) * 14;
    ctx.save();
    ctx.translate(x + (hash3(LIB.frame, 1, 3) - 0.5) * jit, y + (hash3(LIB.frame, 2, 3) - 0.5) * jit);
    ctx.scale(s, s);
    ctx.globalAlpha = a;
    ctx.font = `700 ${size}px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.09; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(str, 0, 0);
    ctx.shadowColor = color; ctx.shadowBlur = size * 0.3;
    ctx.fillStyle = color;
    ctx.fillText(str, 0, 0);
    ctx.restore();
    if (sub) typeText(ctx, sub, x, y + size * 0.72, t, start + 0.35, { size: 44, color: D.text, glowColor: D.green, cps: 40, alpha: a, cursor: false });
  }

  // Тряска камеры: возвращает смещение {x, y} — применяй ctx.translate до рисования сцены
  function shake(t, start, dur = 0.5, amp = 22) {
    const k = prog(t, start, dur);
    if (t < start || k >= 1) return { x: 0, y: 0 };
    const f = Math.pow(1 - k, 2) * amp;
    return { x: (noise3(t * 45, 1, 0) - 0.5) * 2 * f, y: (noise3(t * 45, 2, 0) - 0.5) * 2 * f };
  }

  // Вспышка поверх кадра
  function flash(ctx, t, start, dur = 0.4, color = '255,255,255') {
    if (t < start) return;
    const a = Math.pow(1 - prog(t, start, dur), 2);
    if (a <= 0) return;
    ctx.fillStyle = `rgba(${color},${a})`;
    ctx.fillRect(-50, -50, W + 100, H + 100);
  }

  // Глитч: расслоение по цветам (RGB) и сдвинутые полосы. Вызывать в конце кадра.
  function glitchFx(ctx, t, start, dur = 0.45, amp = 1) {
    const k = prog(t, start, dur);
    if (t < start || k >= 1) return;
    const s = (1 - k) * amp;
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    const src = layer('glitchSrc'); src.x.setTransform(1, 0, 0, 1, 0, 0); src.x.drawImage(ctx.canvas, 0, 0);
    const chans = [['glitchR', '#FF0000'], ['glitchG', '#00FF00'], ['glitchB', '#0000FF']].map(([name, col]) => {
      const L = layer(name); L.x.setTransform(1, 0, 0, 1, 0, 0);
      L.x.drawImage(src.c, 0, 0);
      L.x.globalCompositeOperation = 'multiply'; L.x.fillStyle = col; L.x.fillRect(0, 0, cw, ch);
      L.x.globalCompositeOperation = 'source-over';
      return L.c;
    });
    const d = 16 * s * S;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(chans[0], -d, 0); ctx.drawImage(chans[1], 0, d * 0.3); ctx.drawImage(chans[2], d, 0);
    ctx.globalCompositeOperation = 'source-over';
    const fr = Math.floor(t * 30);
    for (let i = 0; i < 9; i++) {
      if (hash3(i, fr, 77) < 0.45) continue;
      const y = hash3(i, fr, 78) * ch, h = (0.008 + hash3(i, fr, 79) * 0.05) * ch;
      const dx = (hash3(i, fr, 80) - 0.5) * 160 * s * S;
      ctx.drawImage(src.c, 0, y, cw, h, dx, y, cw, h);
    }
    ctx.restore();
  }

  return {
    parallaxStars, warpLines, digitGalaxy, youAreHere, hudTarget, scaleBar, punchText, shake, flash, glitchFx,
    W, H, C, FONT, clamp, lerp, prog, ease, fadeInOut, num, background, text, pill, roundRect, hook, cta, progressBar,
    setScale, frame: 0, MONO, D, hash3, noise3, fbm, layer, glow, digitalBg, crt, asciiSphere, typeText, termBox, countUp,
    hookDigital, ctaDigital, segBar,
  };
})();
