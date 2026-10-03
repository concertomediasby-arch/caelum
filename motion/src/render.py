"""CLI and output pipeline.

    python -m motion.src.render --frame 42.5          one still (several times allowed)
    python -m motion.src.render --stills              every CLAUDE.md checkpoint + contact sheet
    python -m motion.src.render --preview             960x540, 30 fps -> out/preview_vXX.mp4
    python -m motion.src.render --final               1920x1080, 60 fps -> out/caelum_opening_vXX.mp4
    python -m motion.src.render --range 21 34         part of the video (final settings; add --preview for low-res)
"""
import argparse
import os
from collections import deque
from itertools import islice
import re
import shutil
import subprocess
import sys
import time
from multiprocessing import Pool

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from . import assets
from . import config as C
from . import effects
from . import particles
from . import scenes
from . import smoke
from .background import crossfade, mix
from .layers import Transform, draw, zoom


# ---------------------------------------------------------------- frames

def _letters(base, placements, s):
    """Letters over a copy of base; returns (frame, letter coverage)."""
    frame = base.copy()
    alpha = np.zeros(frame.shape[:2], np.float32)
    for layer, tr in placements:
        draw(frame, layer, tr, s, alpha=alpha)
    return frame, alpha


def compose(t, width, height, atmosphere=True):
    """Float frame at time t. Layer order:
    background -> glow -> bokeh (back) -> smoke -> waveform -> letters
    -> rim light -> smoke (front) -> light sweep -> bloom -> light point
    -> copper dust -> bokeh (front) -> fade -> camera push-in.

    The source lock crossfades the animated letters into the lock word's
    extracted letters at rest; over the clean plate those reproduce the source
    PNG exactly, while smoke and bokeh keep moving behind them.
    atmosphere=False leaves out glow, bokeh, smoke and waveform, keeping only
    letter material (letters, sweep, copper dust) for QA letter counting."""
    plan = scenes.plan_at(t)
    s = width / C.CANVAS["width"]
    base = mix(plan.backgrounds, width, height, plan.gain)
    if atmosphere:
        effects.draw_glow(base, plan.glow)
        particles.draw_bokeh(base, t, plan.bokeh, plan.gain, "back")
        smoke.draw(base, t, plan.smoke)
        effects.draw_waveform(base, t, plan.waveform)

    if plan.lock < 1:
        frame, alpha = _letters(base, plan.placements, s)
    if plan.lock > 0:
        rest, rest_alpha = _letters(base, [(l, Transform()) for l in assets.layers(plan.lock_word)], s)
        if plan.lock >= 1:
            frame, alpha = rest, rest_alpha
        else:
            frame = crossfade(frame, rest, plan.lock)
            alpha = crossfade(alpha, rest_alpha, plan.lock)

    effects.draw_rims(frame, plan.rims)
    if atmosphere:
        smoke.draw(frame, t, plan.smoke_front)
    effects.draw_sweep(frame, alpha, plan.sweep)
    effects.draw_blooms(frame, plan.blooms)
    effects.draw_lights(frame, plan.lights)
    particles.draw_dust(frame, t, plan.dust)
    if atmosphere:
        particles.draw_bokeh(frame, t, plan.bokeh, plan.gain, "front")
    if plan.fade < 1:
        frame *= plan.fade
    return zoom(frame, plan.camera)


def quantize(frame, t):
    """8-bit RGB with seeded triangular dither (deterministic per t)."""
    h, w = frame.shape[:2]
    rng = np.random.default_rng([C.SEED, int(round(t * 10000))])
    amp = C.GRAIN["amplitude"]
    noise = (rng.random((h, w, 1), np.float32) - rng.random((h, w, 1), np.float32)) * amp
    return np.clip((frame + noise) * 255 + 0.5, 0, 255).astype(np.uint8)


def render_frame(t, width=C.CANVAS["width"], height=C.CANVAS["height"], atmosphere=True):
    return quantize(compose(t, width, height, atmosphere), t)


# ---------------------------------------------------------------- stills

def _label(t):
    return next((label for ct, label in C.CHECKPOINTS if abs(ct - t) < 1e-9), "frame")


def _still_job(args):
    t, width, height = args
    start = time.perf_counter()
    img = render_frame(t, width, height)
    elapsed = time.perf_counter() - start
    path = C.STILLS_DIR / f"t{t:.1f}_{_label(t)}.png"
    cv2.imwrite(str(path), img[..., ::-1])
    return t, path, elapsed


def render_stills(times, width, height, workers):
    C.STILLS_DIR.mkdir(parents=True, exist_ok=True)
    limit = scenes.implemented_until()
    todo = [t for t in times if t <= limit]
    for t in times:
        if t > limit:
            print(f"skip t={t:g}s ({_label(t)}): scene not built yet (implemented up to {limit:g}s)")
    with Pool(min(workers, len(todo)) or 1) as pool:
        results = sorted(pool.map(_still_job, [(t, width, height) for t in todo]))
    for t, path, elapsed in results:
        print(f"t={t:5.1f}s  {elapsed * 1000:6.0f} ms  {path.relative_to(C.MOTION)}")
    return results


def contact_sheet(results, path):
    cs = C.CONTACT_SHEET
    tw = cs["thumb_width"]
    th = round(tw * C.CANVAS["height"] / C.CANVAS["width"])
    cols = min(cs["columns"], len(results))
    rows = -(-len(results) // cols)
    cell_h = th + cs["label_height"]
    gap = cs["gap"]
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * gap, rows * cell_h + (rows + 1) * gap), cs["background"])
    ink = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype(str(C.ASSETS / "fonts" / "Jost-VariableFont_wght.ttf"), 20)
    except OSError:
        font = ImageFont.load_default()
    for n, (t, still, _) in enumerate(results):
        x = gap + (n % cols) * (tw + gap)
        y = gap + (n // cols) * (cell_h + gap)
        sheet.paste(Image.open(still).convert("RGB").resize((tw, th), Image.LANCZOS), (x, y))
        ink.text((x + 4, y + th + 6), f"{t:.1f}s  {_label(t)}", fill=cs["text"], font=font)
    sheet.save(path)
    print(f"contact sheet {path.relative_to(C.MOTION)}")


# ---------------------------------------------------------------- video

def _next_version(base):
    C.OUT_DIR.mkdir(parents=True, exist_ok=True)
    versions = [int(m.group(1)) for p in C.OUT_DIR.glob(f"{base}_v*.mp4")
                if (m := re.fullmatch(rf"{re.escape(base)}_v(\d+)\.mp4", p.name))]
    return C.OUT_DIR / f"{base}_v{max(versions, default=0) + 1:02d}.mp4"


def _video_job(args):
    return render_frame(*args).tobytes()


def _clock(sec):
    sec = int(sec)
    return f"{sec // 3600}:{sec // 60 % 60:02d}:{sec % 60:02d}"


def render_video(t0, t1, width, height, fps, preset, base, workers):
    limit = scenes.implemented_until()
    if t1 > limit:
        sys.exit(f"Scenes are built up to {limit:g}s only; use --range START END with END <= {limit:g}.")
    times = [i / fps for i in range(round(t0 * fps), round(t1 * fps))]
    out = _next_version(base)
    ffmpeg = os.environ.get("FFMPEG") or shutil.which("ffmpeg") or "ffmpeg"
    cmd = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{width}x{height}", "-r", str(fps), "-i", "-",
           # setparams tags the frames, otherwise x264 writes primaries/transfer as "unknown"
           "-vf", "scale=out_color_matrix=bt709:out_range=tv,"
                  "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv",
           *C.ENCODE[preset], str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    print(f"{len(times)} frames, {width}x{height} @ {fps} fps, {workers} workers -> {out.relative_to(C.MOTION)}")

    start = time.perf_counter()
    with Pool(workers) as pool:
        # Bounded pipeline: at most `window` frames in flight, so finished frames
        # never pile up in memory faster than ffmpeg can encode them.
        window = 2 * workers
        pending, upcoming = deque(), iter(times)
        for t in islice(upcoming, window):
            pending.append(pool.apply_async(_video_job, ((t, width, height),)))
        n = 0
        while pending:
            buf = pending.popleft().get()
            nxt = next(upcoming, None)
            if nxt is not None:
                pending.append(pool.apply_async(_video_job, ((nxt, width, height),)))
            proc.stdin.write(buf)
            n += 1
            if n % fps == 0 or n == len(times):
                elapsed = time.perf_counter() - start
                bar = "#" * int(30 * n / len(times))
                print(f"\r[{bar:30s}] {n}/{len(times)}  {n / elapsed:5.1f} fps  "
                      f"elapsed {_clock(elapsed)}  eta {_clock(elapsed / n * (len(times) - n))}", end="", flush=True)
    print()
    proc.stdin.close()
    if proc.wait() != 0:
        sys.exit("ffmpeg failed")
    print(f"video {out.relative_to(C.MOTION)}")
    return out


# ---------------------------------------------------------------- CLI

def main():
    ap = argparse.ArgumentParser(prog="python -m motion.src.render", description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--frame", type=float, nargs="+", metavar="SEC", help="render stills at these times")
    ap.add_argument("--stills", action="store_true", help="all checkpoints + contact sheet")
    ap.add_argument("--sheet", action="store_true", help="also make a contact sheet for --frame")
    ap.add_argument("--preview", action="store_true", help="960x540, 30 fps")
    ap.add_argument("--final", action="store_true", help="1920x1080, 60 fps")
    ap.add_argument("--range", type=float, nargs=2, metavar=("START", "END"), help="render only this part")
    ap.add_argument("--uhd", action="store_true", help="3840x2160 (4K) instead of 1920x1080 for --final/--range/stills")
    ap.add_argument("--workers", type=int, default=None)
    args = ap.parse_args()

    W, H = C.CANVAS["width"], C.CANVAS["height"]
    if args.uhd:
        W, H = C.UHD["width"], C.UHD["height"]
    if args.workers is None:
        args.workers = C.UHD["workers"] if args.uhd else max(1, min((os.cpu_count() or 2) - 1, 8))
    if args.frame or args.stills:
        times = args.frame if args.frame else [t for t, _ in C.CHECKPOINTS]
        results = render_stills(times, W, H, args.workers)
        if results and (args.stills or args.sheet):
            contact_sheet(results, C.STILLS_DIR / "contact_sheet.png")
    elif args.preview or args.final or args.range:
        t0, t1 = args.range or (0.0, C.CANVAS["duration"])
        if args.preview:
            w, h, fps, preset, base = C.PREVIEW["width"], C.PREVIEW["height"], C.PREVIEW["fps"], "preview", "preview"
        elif args.uhd:
            w, h, fps, preset, base = W, H, C.CANVAS["fps"], "final_uhd", "caelum_opening_4k"
        else:
            w, h, fps, preset, base = W, H, C.CANVAS["fps"], "final", "caelum_opening"
        if args.range:
            base += f"_range_{t0:g}-{t1:g}"
        render_video(t0, t1, w, h, fps, preset, base, args.workers)
    else:
        ap.print_help()


if __name__ == "__main__":
    main()
