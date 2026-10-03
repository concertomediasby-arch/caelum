#!/usr/bin/env node
// Motion render engine.
// Serves motion/ over a local HTTP server, opens an animation page in headless
// Chromium (Playwright), calls window.renderAt(t) for every (sub-)frame, takes a
// screenshot, and lets ffmpeg average sub-frames (motion blur) and encode.
//
// Page contract:
//   window.DURATION     total length in seconds (number)
//   window.renderAt(t)  draw the frame at time t seconds; may return a Promise.
//                       Must be a pure function of t (no Date.now / Math.random).
//   window.READY        optional Promise, awaited once before rendering.

import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

const USAGE = `Usage: node render.mjs [options]
  --page <file>      page inside motion/ (default: contoh.html)
  --name <name>      output name (default: page file name without extension)
  --width <px>       viewport width (default: 1920)
  --height <px>      viewport height (default: 1080)
  --fps <n>          frames per second (default: 60)
  --sub <n>          sub-frames averaged per frame for motion blur (default: 6, 1 = off)
  --stills <list>    only save PNGs at these seconds, e.g. 1.5,4,9 (no video)
  --crf <n>          x264 quality (default: 18)`;

const { values: args } = parseArgs({
  options: {
    page: { type: 'string', default: 'contoh.html' },
    name: { type: 'string' },
    width: { type: 'string', default: '1920' },
    height: { type: 'string', default: '1080' },
    fps: { type: 'string', default: '60' },
    sub: { type: 'string', default: '6' },
    stills: { type: 'string' },
    crf: { type: 'string', default: '18' },
    help: { type: 'boolean', short: 'h' },
  },
});

if (args.help) {
  console.log(USAGE);
  process.exit(0);
}

const width = toInt(args.width, 'width');
const height = toInt(args.height, 'height');
const fps = toInt(args.fps, 'fps');
const sub = toInt(args.sub, 'sub');
const crf = toInt(args.crf, 'crf');
const name = args.name ?? path.parse(args.page).name;
const ffmpegBin = process.env.FFMPEG ?? 'ffmpeg';

function toInt(value, label) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < (label === 'crf' ? 0 : 1)) {
    console.error(`Invalid --${label}: ${value}\n\n${USAGE}`);
    process.exit(1);
  }
  return n;
}

// ---------- static server ----------

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
};

function serve(root) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.join(root, rel);
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    fs.readFile(file, (err, data) => {
      if (err) return res.writeHead(404).end();
      const type = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(data);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

// ---------- ffmpeg ----------

// Sub-frames arrive at fps*sub. tmix averages each window of `sub` frames and
// select keeps only complete windows, giving one motion-blurred frame per frame.
function blurFilters() {
  if (sub === 1) return [];
  return [`tmix=frames=${sub}`, `select=eq(mod(n\\,${sub})\\,${sub - 1})`, `setpts=N/(${fps}*TB)`];
}

function startFfmpeg(outputArgs) {
  const input = ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(fps * sub), '-c:v', 'png', '-i', '-'];
  const proc = spawn(ffmpegBin, [...input, ...outputArgs], { stdio: ['pipe', 'inherit', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', (d) => (stderr += d));
  proc.stdin.on('error', () => {}); // reported via the exit code below
  const done = new Promise((resolve, reject) => {
    proc.on('error', (e) => reject(new Error(`Cannot start ffmpeg (${ffmpegBin}): ${e.message}`)));
    proc.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}\n${stderr}`)));
  });
  done.catch(() => {}); // surfaced by write()/finish()
  return {
    // Racing against `done` stops a dead ffmpeg from leaving us waiting for 'drain'.
    write: (buf) => (proc.stdin.write(buf) ? null : Promise.race([new Promise((r) => proc.stdin.once('drain', r)), done])),
    finish: () => (proc.stdin.end(), done),
  };
}

function videoArgs(output, audio) {
  const vf = [...blurFilters(), 'scale=out_color_matrix=bt709:out_range=tv', 'format=yuv420p'].join(',');
  const audioIn = audio ? ['-i', audio] : [];
  const audioOut = audio ? ['-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '320k', '-shortest'] : [];
  return [...audioIn, '-vf', vf,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-profile:v', 'high',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
    '-r', String(fps), ...audioOut, '-movflags', '+faststart', output];
}

function stillArgs(output) {
  const vf = [...blurFilters(), 'format=rgb24'].join(',');
  return ['-vf', vf, '-frames:v', '1', '-update', '1', output];
}

// ---------- rendering ----------

// Sub-frame k of frame f is sampled across the frame interval, centred on f/fps,
// so --sub 1 gives exactly t = f/fps.
function subTime(frame, k, duration) {
  const t = (frame + (k + 0.5) / sub - 0.5) / fps;
  return Math.min(Math.max(t, 0), duration);
}

// Raw CDP capture with optimizeForSpeed is ~3x faster than page.screenshot()
// (lighter PNG compression; pixels are identical).
async function renderFrame(page, cdp, frame, duration, encoder) {
  for (let k = 0; k < sub; k++) {
    await page.evaluate((t) => window.renderAt(t), subTime(frame, k, duration));
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
    await encoder.write(Buffer.from(data, 'base64'));
  }
}

function findAudio() {
  const candidates = [path.join(ROOT, 'out', `${name}.wav`), path.join(ROOT, `${name}.wav`)];
  return candidates.find((f) => fs.existsSync(f));
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  return `${m}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
}

async function main() {
  const pageFile = path.join(ROOT, args.page);
  if (!fs.existsSync(pageFile)) throw new Error(`Page not found: ${pageFile}`);

  const server = await serve(ROOT);
  const url = `http://127.0.0.1:${server.address().port}/${args.page.split(path.sep).join('/')}`;
  const browser = await chromium.launch();

  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error(`[page] ${e.message}`));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof window.renderAt === 'function', null, { timeout: 10000 });
    const duration = await page.evaluate(async () => {
      await window.READY;
      await document.fonts.ready;
      return window.DURATION;
    });
    if (!(duration > 0)) throw new Error('window.DURATION must be a positive number of seconds');
    const cdp = await page.context().newCDPSession(page);

    console.log(`${args.page}: ${duration}s, ${width}x${height}, ${fps} fps, ${sub} sub-frames`);

    if (args.stills) {
      const dir = path.join(ROOT, 'stills');
      fs.mkdirSync(dir, { recursive: true });
      for (const raw of args.stills.split(',')) {
        const sec = Number(raw);
        if (!Number.isFinite(sec) || sec < 0 || sec > duration) {
          console.warn(`skip still ${raw}: outside 0–${duration}s`);
          continue;
        }
        const output = path.join(dir, `t${sec}_${name}.png`);
        const encoder = startFfmpeg(stillArgs(output));
        await renderFrame(page, cdp, Math.round(sec * fps), duration, encoder);
        await encoder.finish();
        console.log(`still ${path.relative(ROOT, output)}`);
      }
      return;
    }

    const frames = Math.round(duration * fps);
    const audio = findAudio();
    const output = path.join(ROOT, 'out', `${name}.mp4`);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    if (audio) console.log(`audio ${path.relative(ROOT, audio)}`);

    const encoder = startFfmpeg(videoArgs(output, audio));
    const started = Date.now();
    for (let f = 0; f < frames; f++) {
      await renderFrame(page, cdp, f, duration, encoder);
      if ((f + 1) % fps === 0 || f + 1 === frames) {
        const elapsed = (Date.now() - started) / 1000;
        const eta = (elapsed / (f + 1)) * (frames - f - 1);
        process.stdout.write(`\rframe ${f + 1}/${frames}  elapsed ${formatTime(elapsed)}  eta ${formatTime(eta)}   `);
      }
    }
    process.stdout.write('\n');
    await encoder.finish();
    console.log(`video ${path.relative(ROOT, output)}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
