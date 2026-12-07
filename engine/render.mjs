// Рендер сцены в MP4: node engine/render.mjs scenes/<scene>.js [опции]
//   --out out/name.mp4     куда сохранить (по умолчанию out/<scene>.mp4)
//   --preview 1,5,12       вместо видео сохранить кадры на этих секундах (PNG)
//   --draft                быстрый черновик: 1080×1920, JPEG-кадры, быстрое сжатие
// По умолчанию: 1440×2560 (YouTube обрабатывает такие ролики в более высоком качестве),
// кадры без потерь, H.264 CRF 14, звук из SCENE.sfx.
import { createRequire } from 'module';
import { execSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { renderSfx } from './sfx.mjs';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  try { return require('playwright'); } catch {}
  const globalRoot = execSync('npm root -g').toString().trim();
  return require(path.join(globalRoot, 'playwright'));
}
const { chromium } = loadPlaywright();

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const argv = process.argv.slice(2);
const scenePath = argv.find(a => !a.startsWith('--') && a.endsWith('.js'));
if (!scenePath) {
  console.error('Usage: node engine/render.mjs scenes/<scene>.js [--out file.mp4] [--preview 1,5,12] [--draft]');
  process.exit(1);
}
const opt = name => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const sceneName = path.basename(scenePath, '.js');
const outPath = path.resolve(opt('--out') || path.join(root, 'out', `${sceneName}.mp4`));
const previewAt = opt('--preview');
const draft = argv.includes('--draft');
const SCALE = draft ? 1 : 4 / 3;            // логический кадр 1080×1920 → 1440×2560
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const FONTS = [
  ['Brand', 'Montserrat.ttf', '100 900'],
  ['Mono', 'DejaVuSansMono.ttf', '400'],
  ['Mono', 'DejaVuSansMono-Bold.ttf', '700'],
].map(([family, file, weight]) => ({ family, weight, b64: fs.readFileSync(path.join(root, 'assets/fonts', file)).toString('base64') }));
const libSrc = fs.readFileSync(path.join(here, 'lib.js'), 'utf8');
const sceneSrc = fs.readFileSync(path.resolve(scenePath), 'utf8');

const harness = `
  const S = ${SCALE};
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(LIB.W * S); canvas.height = Math.round(LIB.H * S);
  document.body.style.margin = '0';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  LIB.setScale(S);
  window.__info = () => ({ duration: SCENE.duration, fps: SCENE.fps || 30, sfx: SCENE.sfx || [] });
  window.__frame = (f, png) => {
    const t = f / (SCENE.fps || 30);
    LIB.frame = f;
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.save(); SCENE.draw(ctx, t, LIB); ctx.restore();
    return canvas.toDataURL(png ? 'image/png' : 'image/jpeg', 0.95).split(',')[1];
  };
`;

const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.setContent('<!doctype html><html><body></body></html>');
await page.evaluate(async fonts => {
  for (const f of fonts) {
    const bytes = Uint8Array.from(atob(f.b64), c => c.charCodeAt(0));
    const face = new FontFace(f.family, bytes, { weight: f.weight });
    await face.load();
    document.fonts.add(face);
  }
}, FONTS);
await page.addScriptTag({ content: libSrc });
await page.addScriptTag({ content: sceneSrc });
await page.addScriptTag({ content: harness });

const { duration, fps, sfx } = await page.evaluate(() => window.__info());
const totalFrames = Math.round(duration * fps);

if (previewAt) {
  const secs = previewAt.split(',').map(Number);
  for (const s of secs) {
    const f = Math.min(totalFrames - 1, Math.round(s * fps));
    const b64 = await page.evaluate(([f]) => window.__frame(f, true), [f]);
    const file = outPath.replace(/\.mp4$/, `_t${s}.png`);
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
    console.log('preview', file);
  }
  await browser.close();
  process.exit(0);
}

// Звук
const wavPath = outPath.replace(/\.mp4$/, '.wav');
const audioIn = sfx.length
  ? ['-i', renderSfx(sfx, duration, wavPath)]
  : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];

const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
  ...audioIn,
  '-map', '0:v', '-map', '1:a', '-shortest',
  '-c:v', 'libx264',
  ...(draft ? ['-preset', 'veryfast', '-crf', '20'] : ['-preset', 'slow', '-crf', '17', '-tune', 'animation']),
  '-pix_fmt', 'yuv420p', '-r', String(fps),
  '-c:a', 'aac', '-b:a', '192k',
  '-movflags', '+faststart',
  outPath,
], { stdio: ['pipe', 'inherit', 'inherit'] });

const started = Date.now();
for (let f = 0; f < totalFrames; f++) {
  const b64 = await page.evaluate(([f, png]) => window.__frame(f, png), [f, !draft]);
  if (!ff.stdin.write(Buffer.from(b64, 'base64'))) {
    await new Promise(r => ff.stdin.once('drain', r));
  }
  if (f % (fps * 5) === 0) {
    process.stdout.write(`frame ${f}/${totalFrames}  ${((Date.now() - started) / 1000).toFixed(0)}s\n`);
  }
}
ff.stdin.end();
await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
await browser.close();
if (sfx.length) fs.rmSync(wavPath, { force: true });
console.log(`done: ${outPath}  (${duration.toFixed(1)}s, ${totalFrames} frames, ${((Date.now() - started) / 1000).toFixed(0)}s render)`);
