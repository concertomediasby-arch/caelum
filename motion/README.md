# Motion render engine

`render.mjs` turns an HTML animation page into an MP4 (or preview PNGs). It serves
this `motion/` folder over a local HTTP server, opens the page in headless Chromium
(Playwright) at the requested size, calls `window.renderAt(t)` for every frame, takes
a screenshot, and pipes the frames straight into ffmpeg — no frame files on disk.

## Requirements

- Node.js 18+ (tested on 24)
- ffmpeg on `PATH` (or set the `FFMPEG` env var to its full path)
- Playwright's Chromium

One-time setup, run inside `motion/`:

```bash
npm install
npx playwright install chromium
```

## Usage

```bash
# 1. Check a few stills first -> motion/stills/t<sec>_<name>.png
node render.mjs --page contoh.html --width 1080 --height 1350 --stills 1,1.5,4

# 2. Full render -> motion/out/<name>.mp4
node render.mjs --page contoh.html --width 1080 --height 1350
```

| Option | Default | Meaning |
|---|---|---|
| `--page` | `contoh.html` | Page to render, relative to `motion/` |
| `--name` | page file name | Output name: `out/<name>.mp4`, `stills/t<sec>_<name>.png` |
| `--width`, `--height` | `1920`, `1080` | Viewport / video size in px |
| `--fps` | `60` | Frames per second |
| `--sub` | `6` | Motion blur: sub-frames averaged per frame. `1` turns blur off (6× faster) |
| `--stills` | — | Comma-separated seconds, e.g. `1.5,4,9`. Saves only those PNGs, no video. Times outside the page duration are skipped with a warning |
| `--crf` | `18` | x264 quality (lower = better, bigger) |

`node render.mjs --help` prints the same list.

### Output

H.264 High profile, `yuv420p`, BT.709 color tags, `+faststart`, at `--fps`.

### Audio

If `out/<name>.wav` or `<name>.wav` (in `motion/`) exists, it is muxed in as AAC
320 kbps and the output is cut to the shorter of video and audio.

### Motion blur

Each frame is the average of `--sub` renders spread evenly across the frame interval,
centred on the frame time (`t = frame / fps`). With `--sub 1`, frame *n* is rendered at
exactly `n / fps`. Stills use the same averaging, so they match the video frame.

## Writing an animation page

Put the page in `motion/` (assets can be loaded with relative URLs, e.g.
`assets/1_Astrum_end.png`). It must define:

```js
window.DURATION = 5;            // seconds
window.renderAt = (t) => { ... } // draw the frame at time t (seconds)
```

- `renderAt` may be `async`; the renderer waits for it.
- It must be a **pure function of `t`**: no `Date.now()`, `performance.now()`,
  `requestAnimationFrame` loops, CSS animations/transitions, or unseeded `Math.random()`.
  Frames are rendered in order, but stills jump straight to a time.
- Optional `window.READY` (a Promise) is awaited once before rendering — use it to
  preload images or decode assets. Web fonts are awaited automatically.

`contoh.html` is a minimal example: a 5 s, 1080×1350 page where the CAELUM wordmark
enters letter by letter with ease-out (opacity, rise, blur) and a line draws beneath it.

## Speed

Each sub-frame screenshot takes about 50 ms at 1080×1350. A 5 s video at 60 fps with
`--sub 6` (1,800 screenshots) renders in about 1.5 minutes; budget roughly 15–20
minutes for a 50 s 1920×1080 render. Use `--sub 1` and/or a smaller size for quick timing previews.
