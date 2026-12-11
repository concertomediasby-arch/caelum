"""Cut the Astrum product photos out of their studio background and relight them.

Run from the repository root:  python3 web/tools/product_cutout.py
Needs: pip install rembg  (downloads the isnet-general-use model once).
Writes web/img/astrum-<view>.webp as transparent images cropped to the
product plus CROP_PAD px. The crop box of each view is printed; the front
view's box is what the page's pin positions are measured against.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "photos"
OUT = ROOT.parent / "img"
VIEWS = ["front", "angle", "top", "side-left", "side-right"]

MODEL = "isnet-general-use"
LOW_PCT, HIGH_PCT = 0.5, 99.6   # levels taken from product pixels only
GAMMA = 0.82                    # < 1 lifts the dark green body
CONTRAST = 0.18                 # strength of the gentle S-curve
SATURATION = 1.08
SHARPEN = dict(radius=1.6, percent=60, threshold=2)
EDGE_ERODE = 3                  # px of alpha min-filter to drop white fringe
CROP_PAD = 24                   # px of empty space kept around the product


def relight(rgb, alpha):
    x = rgb.astype(np.float32) / 255
    lum = x @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    m = alpha > 0.9
    lo, hi = np.percentile(lum[m], [LOW_PCT, HIGH_PCT])
    x = np.clip((x - lo) / max(hi - lo, 1e-3), 0, 1)
    x = x ** GAMMA
    s = 0.5 - 0.5 * np.cos(np.pi * x)            # smooth S-curve
    x = (1 - CONTRAST) * x + CONTRAST * s
    g = (x @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
    x = np.clip(g + (x - g) * SATURATION, 0, 1)
    return (x * 255 + 0.5).astype(np.uint8)


def defringe(rgb, alpha):
    """Replace edge colours with the nearest solid product colours."""
    solid = (alpha > 0.98).astype(np.float32)
    acc = rgb.astype(np.float32) * solid[..., None]
    w = solid.copy()
    for r in (2, 4, 8):
        k = Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(r))
        wk = np.asarray(k, np.float32) / 255
        ck = np.stack([np.asarray(Image.fromarray(np.clip(acc[..., c], 0, 255).astype(np.uint8))
                       .filter(ImageFilter.BoxBlur(r)), np.float32) for c in range(3)], -1)
        fill = ck / np.maximum(wk[..., None], 1e-4)
        edge = (alpha < 0.98) & (wk > 0.02)
        rgb = np.where(edge[..., None], fill, rgb)
    return np.clip(rgb, 0, 255).astype(np.uint8)


def main():
    session = new_session(MODEL)
    OUT.mkdir(exist_ok=True)
    for v in VIEWS:
        src = Image.open(SRC / f"astrum-{v}.jpg").convert("RGB")
        cut = remove(src, session=session, post_process_mask=True)
        a = cut.getchannel("A").filter(ImageFilter.MinFilter(EDGE_ERODE))
        a = a.filter(ImageFilter.GaussianBlur(0.6))
        alpha = np.asarray(a, np.float32) / 255
        rgb = relight(np.asarray(src), alpha)
        rgb = defringe(rgb, alpha)
        img = Image.fromarray(rgb).filter(ImageFilter.UnsharpMask(**SHARPEN))
        img.putalpha(a)
        l, t, r, b = img.getbbox()
        box = (max(l - CROP_PAD, 0), max(t - CROP_PAD, 0),
               min(r + CROP_PAD, img.width), min(b + CROP_PAD, img.height))
        img = img.crop(box)
        img.save(OUT / f"astrum-{v}.webp", quality=90, method=6)
        print(v, "crop", box, "size", img.size)


if __name__ == "__main__":
    main()
