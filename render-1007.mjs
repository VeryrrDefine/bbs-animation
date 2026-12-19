import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILM_URL = pathToFileURL(path.join(__dirname, 'film-1007.html')).href;
const FPS = 30;
const DURATION = 46;
const TOTAL_FRAMES = FPS * DURATION;
const EXECUTABLE = process.env.CHROMIUM_PATH || '/usr/bin/chromium';

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const getOption = (name, fallback) => {
  const prefix = `${name}=`;
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
};

const mode = hasFlag('--all')
  ? 'all'
  : hasFlag('--frames')
    ? 'frames'
    : hasFlag('--encode')
      ? 'encode'
      : 'preview';

function resolveWorkerCount() {
  const raw = getOption('--workers', process.env.WORKERS || '');
  const n = parseInt(raw, 10);
  if (Number.isFinite(n) && n > 0) return Math.min(n, 16, TOTAL_FRAMES);
  const cpus = typeof os.availableParallelism === 'function'
    ? os.availableParallelism()
    : os.cpus().length;
  // Each worker owns a headless Chromium instance (~300 MB RAM). Default to
  // 4 workers on an 8-core box; override with --workers=N if you have more RAM.
  return Math.max(1, Math.min(4, cpus - 1));
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function encodeVideo() {
  const framesDir = path.join(__dirname, 'frames-1007');
  const outFile = path.join(__dirname, 'bbs-story-1007.mp4');
  const audioFile = path.join(__dirname, 'audio-1007.wav');
  const ffArgs = [
    '-y',
    '-framerate', String(FPS),
    '-i', path.join(framesDir, '%05d.png')
  ];
  if (fs.existsSync(audioFile)) {
    ffArgs.push('-i', audioFile);
  }
  ffArgs.push(
    '-c:v', 'libx264',
    '-preset', 'slow',
    '-crf', '17',
    '-pix_fmt', 'yuv420p',
    '-r', String(FPS),
    '-movflags', '+faststart'
  );
  if (fs.existsSync(audioFile)) {
    ffArgs.push('-c:a', 'aac', '-b:a', '160k', '-shortest');
  }
  ffArgs.push(outFile);
  console.log('Encoding:', 'ffmpeg', ffArgs.join(' '));
  execFileSync('ffmpeg', ffArgs, { stdio: 'inherit' });
  console.log('Wrote', outFile);
}

async function openFilm() {
  const browser = await chromium.launch({
    executablePath: EXECUTABLE,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--font-render-hinting=none',
      '--disable-lcd-text'
    ]
  });
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1
  });
  page.on('pageerror', (err) => console.error('[pageerror]', err));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[console]', msg.text());
  });
  await page.goto(FILM_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.filmReady === true, null, { timeout: 30000 });
  return { browser, page };
}

async function renderFrame(page, time, filePath) {
  await page.evaluate((t) => {
    window.renderAt(t);
  }, time);
  await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
  await page.screenshot({ path: filePath, type: 'png' });
}

async function preview() {
  const times = getOption('--times', '0.9,4.6,5.8,7.2,7.7,8.5,9.0,10.5,13.5,15.4,17.8,19.9,20.4,21.5,22.3,22.6,22.9,23.2,23.4,23.75,23.95,24.3,24.8,25.1,25.6,25.95,26.3,26.7,29.8,30.8,31.3,31.5,31.65,32.2,33.6,34.5,36.0,37.4,38.5,41.8,45.0')
    .split(',')
    .map((x) => parseFloat(x.trim()))
    .filter((x) => Number.isFinite(x));
  const outDir = path.join(__dirname, 'preview-1007');
  ensureDir(outDir);
  const { browser, page } = await openFilm();
  try {
    for (const time of times) {
      const file = path.join(outDir, `t_${time.toFixed(2).replace('.', '_')}.png`);
      await renderFrame(page, time, file);
      console.log('Preview', time.toFixed(2), '->', path.relative(__dirname, file));
    }
  } finally {
    await browser.close();
  }
}

async function renderAllFrames() {
  const framesDir = path.join(__dirname, 'frames-1007');
  fs.rmSync(framesDir, { recursive: true, force: true });
  ensureDir(framesDir);

  const workers = resolveWorkerCount();
  const started = Date.now();
  let nextFrame = 0;
  let done = 0;
  let failed = false;

  console.log(`Rendering ${TOTAL_FRAMES} frames with ${workers} parallel Chromium worker(s) ...`);

  async function worker(workerId) {
    const { browser, page } = await openFilm();
    try {
      while (!failed) {
        const i = nextFrame++;
        if (i >= TOTAL_FRAMES) break;
        const time = i / FPS;
        const file = path.join(framesDir, `${String(i).padStart(5, '0')}.png`);
        try {
          await renderFrame(page, time, file);
        } catch (err) {
          failed = true;
          throw err;
        }
        done++;
        if (done % 150 === 0 || done === TOTAL_FRAMES) {
          const elapsed = (Date.now() - started) / 1000;
          console.log(
            `Rendered ${done}/${TOTAL_FRAMES} frames — ${elapsed.toFixed(1)}s ` +
            `(${(done / elapsed).toFixed(1)} fps, worker ${workerId})`
          );
        }
      }
    } finally {
      await browser.close();
    }
  }

  const results = await Promise.allSettled(
    Array.from({ length: workers }, (_, id) => worker(id))
  );
  const rejected = results.find((r) => r.status === 'rejected');
  if (rejected) throw rejected.reason;
  console.log(`All ${TOTAL_FRAMES} frames rendered in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

if (mode === 'preview') {
  await preview();
} else if (mode === 'frames') {
  await renderAllFrames();
} else if (mode === 'encode') {
  encodeVideo();
} else if (mode === 'all') {
  await renderAllFrames();
  encodeVideo();
}
