"""Cut the copper brand art out of the dark source PNGs as transparent WebP.

The copper pixels are kept as they are; only the dark background is removed, so
the art can sit on the sky-blue web theme. Run from the repo root:

    python3 web/tools/cutout.py
"""
import numpy as np
from PIL import Image, ImageFilter

SRC = 'motion/assets/'
OUT = 'web/img/'
BG_BLUR = 40          # px, background estimate blur radius
MASK_GROW = 9         # px, how far the copper mask is widened before filling
ALPHA_FLOOR = 10.0    # colour distance (0-255) treated as pure background
ALPHA_RANGE = 55.0    # distance over which alpha ramps 0 -> 1

# name: (source, crop box, output size or None)
JOBS = {
    'logo':        ('5b_Caelum_final.png', (160, 150, 1760, 930), None),
    'emblem':      ('Caelum_emblem.png', (700, 170, 1220, 910), (260, 370)),
    'wordmark':    ('Caelum_wordmark.png', (330, 470, 1590, 610), (630, 70)),
    'word-astrum': ('1_Astrum_end.png', (360, 380, 1560, 700), None),
    'word-aurora': ('2_Aurora_end.png', (360, 380, 1560, 700), None),
    'word-nox':    ('3_Nox_end.png', (360, 380, 1560, 700), None),
    'word-umbra':  ('4_Umbra_end.png', (360, 380, 1560, 700), None),
}


def blur(a, r):
    """Near-Gaussian blur (three box passes per axis) of a float HxW or HxWxC array."""
    out = a.astype(np.float64)
    k = max(1, int(r))
    for axis in (0, 1):
        for _ in range(3):
            pad = [(0, 0)] * out.ndim
            pad[axis] = (k + 1, k)
            c = np.cumsum(np.pad(out, pad, mode='edge'), axis=axis)
            hi = np.take(c, range(2 * k + 1, c.shape[axis]), axis=axis)
            lo = np.take(c, range(0, c.shape[axis] - 2 * k - 1), axis=axis)
            out = (hi - lo) / (2 * k + 1)
    return out.astype(np.float32)


def cutout(path, box):
    img = np.asarray(Image.open(SRC + path).convert('RGB'), np.float32)
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    copper = ((r - b) > 30) & (r > 55)
    grown = np.asarray(Image.fromarray((copper * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(MASK_GROW * 2 + 1))) > 0
    keep = (~grown).astype(np.float32)
    # normalised convolution: average of background pixels only, fills the letters
    bg = blur(img * keep[..., None], BG_BLUR) / np.maximum(blur(keep, BG_BLUR), 1e-4)[..., None]
    dist = np.sqrt(((img - bg) ** 2).sum(-1))
    alpha = np.clip((dist - ALPHA_FLOOR) / ALPHA_RANGE, 0, 1)
    alpha *= blur(grown.astype(np.float32), 2) > 0.01        # drop grain far from the art
    a = np.maximum(alpha, 1e-3)[..., None]
    fg = np.clip(bg + (img - bg) / a, 0, 255)                # un-mix the background from soft edges
    rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)
    x0, y0, x1, y1 = box
    return Image.fromarray(rgba[y0:y1, x0:x1], 'RGBA')


for name, (src, box, size) in JOBS.items():
    im = cutout(src, box)
    if size:
        im = im.resize(size, Image.LANCZOS)
    im.save(OUT + name + '.webp', quality=90, method=6)
    print(name, im.size)
