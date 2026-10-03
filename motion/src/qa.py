"""Automatic checks. Run: python -m motion.src.qa [--video PATH]

- extraction: extracted letters over the rebuilt plate vs the source PNG
- background: plate colours vs the CLAUDE.md 4.1 reference table
- holds: rendered hold frames vs the source PNG in the letter regions
- letter count: copper connected components in every hold frame
- overlap: no two visible letters intersect during transitions
- video: ffprobe codec / size / fps / duration
"""
import argparse
import json
import shutil
import subprocess
import sys

import cv2
import numpy as np

from . import assets
from . import config as C
from . import easing as E
from . import scenes
from .layers import placed_box, zoom
from .render import render_frame

results = []


def report(name, ok, detail):
    results.append(ok)
    print(f"[{'PASS' if ok else 'FAIL'}] {name}: {detail}")


def implemented_words():
    limit = scenes.implemented_until()
    return [w for t, w in C.QA["holds"].items() if t <= limit]


def check_extraction():
    words = implemented_words()
    words += [extra for w in words for extra in C.QA["also_extract"].get(w, [])]
    for word in words:
        v = assets.verify(word)
        report(f"extraction {word}", v["mad"] < C.EXTRACT["verify_max_mad"],
               f"MAD {v['mad']:.2f}/255 (limit {C.EXTRACT['verify_max_mad']}), p99.9 {v['p999']:.1f}, max {v['max']:.1f}")


def check_backgrounds():
    # sample points used for the CLAUDE.md table: glow (1300, 300), edge (100, 540), corner
    points = {"glow": (1300, 300), "edge": (100, 540), "corner": (20, 20)}
    for word in implemented_words():
        pl = cv2.GaussianBlur(assets.plate(word), (0, 0), 4)
        worst = 0.0
        parts = []
        for key, (x, y) in points.items():
            got = pl[y, x] * 255
            ref = E.hex_rgb(C.BACKGROUNDS[word][key]) * 255
            err = float(np.abs(got - ref).max())
            worst = max(worst, err)
            parts.append(f"{key} {err:.0f}")
        report(f"background {word}", worst <= 6, f"max channel error vs CLAUDE.md table /255: {', '.join(parts)}")


def copper_components(frame, word, camera=1.0):
    plate = zoom(cv2.resize(assets.plate(word), (frame.shape[1], frame.shape[0]), interpolation=cv2.INTER_AREA), camera)
    d = np.linalg.norm(frame.astype(np.float32) / 255 - plate, axis=2) * 255
    mask = cv2.morphologyEx((d > C.QA["copper_threshold"]).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask)
    return sorted((s for s in stats[1:] if s[4] >= C.QA["min_component_area"]), key=lambda s: s[0])


def letter_alpha(word):
    """Full-canvas alpha of the word's extracted letters at rest."""
    a = np.zeros((C.CANVAS["height"], C.CANVAS["width"]), np.float32)
    for layer in assets.layers(word):
        y, x = int(layer.y), int(layer.x)
        a[y:y + layer.h, x:x + layer.w] = np.maximum(a[y:y + layer.h, x:x + layer.w], layer.rgba[..., 3])
    return a


def check_holds():
    limit = scenes.implemented_until()
    for t, word in C.QA["holds"].items():
        if t > limit:
            continue
        frame = render_frame(t)
        camera = scenes.plan_at(t).camera          # compare at the pushed-in scale
        src = zoom(assets.load_source(C.WORDS[word]["source"]), camera) * 255
        diff = np.abs(frame.astype(np.float32) - src).max(axis=2)
        alpha = zoom(letter_alpha(word), camera)
        mad = float(diff[alpha > 0.5].mean())
        report(f"hold t={t:g}s vs {C.SOURCES[word]}" + (f" at {camera * 100:g}%" if camera != 1 else ""),
               mad < C.QA["hold_max_mad"], f"MAD {mad:.2f}/255 on letter pixels (limit {C.QA['hold_max_mad']})")

        # smoke / bokeh / dust must not cover the letters: opaque letter
        # interiors have to equal the source up to dither
        worst = float(np.percentile(diff[alpha > 0.999], 99.9))
        report(f"letters uncovered t={t:g}s", worst <= C.QA["uncovered_max"],
               f"p99.9 difference inside letters {worst:.1f}/255 (limit {C.QA['uncovered_max']})")

        # same frame without smoke/bokeh (copper dust stays: it is letter material)
        comps = copper_components(render_frame(t, atmosphere=False), word, camera)
        logo = C.QA["logo_components"].get(word, 0)
        expected = len(C.WORDS[word]["letters"]) + logo
        boxes = ", ".join(f"{s[0]}-{s[0] + s[2] - 1}" for s in comps)
        report(f"letter count t={t:g}s {word.upper()}" + (" + logo" if logo else ""), len(comps) == expected,
               f"{len(comps)} components, expected {expected} [{boxes}]")


def _intersect(a, b):
    return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


def check_overlap():
    fps = C.QA["overlap_sample_fps"]
    for name, _ in scenes.SCENES:
        cfg = C.TIMELINE[name]
        hits, closest = [], None
        for i in range(round(cfg["start"] * fps), round(cfg["end"] * fps)):
            t = i / fps
            plan = scenes.plan_at(t)
            vis = [(l.name, placed_box(l, tr)) for l, tr in plan.placements if tr.opacity > 0.02]
            for n, (na, ba) in enumerate(vis):
                for nb, bb in vis[n + 1:]:
                    if _intersect(ba, bb):
                        hits.append(f"{t:.2f}s {na}/{nb}")
        report(f"no overlap {name}", not hits, f"{len(hits)} overlapping samples" + (f": {hits[:4]}" if hits else ""))
    if "astrum_to_aurora" in dict(scenes.SCENES):
        print(f"       U arc lift derived from clearance: {scenes._arc_lift():.0f} px")
    if "nox_to_umbra" in dict(scenes.SCENES):
        starts = ", ".join(f"{l.name.split('_')[-1]} {s:.2f}s"
                           for l, s in zip(assets.letters("umbra"), scenes.umbra_reveal_starts()))
        print(f"       UMBRA letters start when the smoke reaches them: {starts}")


def check_video(path):
    ffprobe = shutil.which("ffprobe") or "ffprobe"
    out = subprocess.run([ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=codec_name,width,height,r_frame_rate:format=duration", "-of", "json", str(path)],
                         capture_output=True, text=True, check=True)
    info = json.loads(out.stdout)
    st, fmt = info["streams"][0], info["format"]
    ok = (st["codec_name"] == "h264" and st["width"] == C.CANVAS["width"] and st["height"] == C.CANVAS["height"]
          and st["r_frame_rate"] == f"{C.CANVAS['fps']}/1"
          and abs(float(fmt["duration"]) - C.CANVAS["duration"]) < 1 / C.CANVAS["fps"] + 1e-3)
    report(f"video {path}", ok, f"{st['codec_name']} {st['width']}x{st['height']} {st['r_frame_rate']} {float(fmt['duration']):.3f}s")


def main():
    ap = argparse.ArgumentParser(prog="python -m motion.src.qa")
    ap.add_argument("--video", help="also check an encoded file with ffprobe")
    args = ap.parse_args()
    print(f"scenes built up to {scenes.implemented_until():g}s\n")
    check_extraction()
    check_backgrounds()
    check_holds()
    check_overlap()
    if args.video:
        check_video(args.video)
    print(f"\n{sum(results)}/{len(results)} checks passed")
    sys.exit(0 if all(results) else 1)


if __name__ == "__main__":
    main()
