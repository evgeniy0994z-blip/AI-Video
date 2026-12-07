// Звуки, сгенерированные кодом (без чужих записей и музыки).
// Сцена задаёт SCENE.sfx = [{ t: секунда, type: 'whoosh' | 'pop' | 'tick' | 'count' | 'type' | 'boom' | 'riser' | 'glitch' | 'chime', dur?, gain? }]
import fs from 'fs';

const SR = 48000;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
}

// Каждый звук пишет в стереобуфер L/R начиная с сэмпла start
const SOUNDS = {
  whoosh(L, R, start, { dur = 0.75, gain = 0.32 }, seed) {
    const n = Math.floor(dur * SR), rnd = rng(seed);
    let lp1 = 0, lp2 = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const env = Math.sin(Math.PI * k) ** 1.6;
      const cutoff = 300 + 5200 * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** 2;
      const a = 1 - Math.exp((-2 * Math.PI * cutoff) / SR);
      lp1 += a * (rnd() - lp1);
      lp2 += a * 0.5 * (lp1 - lp2);
      const v = (lp1 - lp2 * 0.6) * env * gain;
      const pan = 0.5 + 0.4 * (k - 0.5);
      L[start + i] += v * (1 - pan) * 1.4;
      R[start + i] += v * pan * 1.4;
    }
  },
  pop(L, R, start, { gain = 0.35 }) {
    const n = Math.floor(0.12 * SR);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const f = 900 * Math.pow(250 / 900, k);
      ph += (2 * Math.PI * f) / SR;
      const v = Math.sin(ph) * Math.exp(-k * 6) * gain;
      L[start + i] += v; R[start + i] += v;
    }
  },
  tick(L, R, start, { gain = 0.12, freq = 2600 }) {
    const n = Math.floor(0.012 * SR);
    for (let i = 0; i < n; i++) {
      const v = Math.sin((2 * Math.PI * freq * i) / SR) * Math.exp(-i / (0.0025 * SR)) * gain;
      L[start + i] += v; R[start + i] += v;
    }
  },
  count(L, R, start, { dur = 0.8, gain = 0.09 }) {
    // частые щелчки, замедляются к концу (как счётчик)
    let t = 0;
    while (t < dur) {
      SOUNDS.tick(L, R, start + Math.floor(t * SR), { gain, freq: 2200 + 1200 * (t / dur) });
      t += 0.03 + 0.07 * (t / dur) ** 2;
    }
  },
  type(L, R, start, { dur = 1, gain = 0.1 }, seed) {
    // клавиатура: короткие шумовые щелчки с разбросом
    const rnd = rng(seed);
    let t = 0;
    while (t < dur) {
      const s = start + Math.floor(t * SR), n = Math.floor(0.018 * SR);
      const g = gain * (0.7 + 0.3 * Math.abs(rnd()));
      let lp = 0;
      for (let i = 0; i < n; i++) {
        lp += 0.35 * (rnd() - lp);
        const v = lp * Math.exp(-i / (0.004 * SR)) * g * 2.2;
        L[s + i] += v * 0.9; R[s + i] += v;
      }
      t += 0.045 + 0.03 * Math.abs(rnd());
    }
  },
  boom(L, R, start, { dur = 2.2, gain = 0.6 }, seed) {
    const n = Math.floor(dur * SR), rnd = rng(seed);
    let ph = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const f = 32 + 48 * Math.exp(-k * 5);
      ph += (2 * Math.PI * f) / SR;
      lp += 0.02 * (rnd() - lp);
      const env = Math.min(1, i / (0.01 * SR)) * Math.exp(-k * 3.2);
      const v = (Math.sin(ph) * 0.9 + lp * 1.8) * env * gain;
      L[start + i] += v; R[start + i] += v;
    }
  },
  riser(L, R, start, { dur = 1.8, gain = 0.22 }, seed) {
    const n = Math.floor(dur * SR), rnd = rng(seed);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const a = 0.01 + 0.35 * k * k;
      lp += a * (rnd() - lp);
      const v = lp * k ** 2 * gain * 1.6;
      L[start + i] += v; R[start + i] += v;
    }
  },
  glitch(L, R, start, { gain = 0.16 }, seed) {
    const n = Math.floor(0.14 * SR), rnd = rng(seed);
    let hold = 0;
    for (let i = 0; i < n; i++) {
      if (i % 220 === 0) hold = rnd();
      const v = Math.sign(hold) * Math.abs(hold) ** 0.5 * gain * (1 - i / n);
      L[start + i] += v; R[start + i] -= v * 0.5;
    }
  },
  chime(L, R, start, { gain = 0.16 }) {
    const n = Math.floor(1.4 * SR);
    for (const [f, d] of [[659.25, 0], [987.77, 0.09]]) {
      const s = start + Math.floor(d * SR);
      for (let i = 0; i < n; i++) {
        const v = (Math.sin((2 * Math.PI * f * i) / SR) + 0.3 * Math.sin((4 * Math.PI * f * i) / SR)) * Math.exp(-i / (0.35 * SR)) * gain;
        L[s + i] += v; R[s + i] += v;
      }
    }
  },
};

export function renderSfx(cues, duration, outFile) {
  const total = Math.ceil((duration + 1) * SR);
  const L = new Float32Array(total + SR * 3), R = new Float32Array(total + SR * 3);
  cues.forEach((c, idx) => {
    const fn = SOUNDS[c.type];
    if (!fn) throw new Error('Неизвестный звук: ' + c.type);
    fn(L, R, Math.floor(c.t * SR), c, 1000 + idx * 7919);
  });
  // мягкий лимитер и запись 16-bit WAV
  const buf = Buffer.alloc(44 + total * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + total * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(total * 4, 40);
  for (let i = 0; i < total; i++) {
    buf.writeInt16LE(Math.round(Math.tanh(L[i] * 1.1) * 0.89 * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.tanh(R[i] * 1.1) * 0.89 * 32767), 46 + i * 4);
  }
  fs.writeFileSync(outFile, buf);
  return outFile;
}
