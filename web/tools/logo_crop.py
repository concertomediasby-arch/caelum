"""Crop the brand's transparent logo files (web/tools/logos) into web/img.

Run from the repository root:  python3 web/tools/logo_crop.py
The pixels are not changed; files are only cropped and, for the small
nav marks, scaled down. Series words share one crop window so the four
names keep the same letter size relative to each other.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "logos"
OUT = ROOT.parent / "img"

WORD_BOX = (280, 590, 1720, 830)   # same window for ASTRUM, AURORA, NOX, UMBRA
PAD = 16                           # px around tight crops
JOBS = {  # out name: (source, crop box or None for tight, max width)
    "word-astrum": ("astrum", WORD_BOX, 1440),
    "word-aurora": ("aurora", WORD_BOX, 1440),
    "word-nox": ("nox", WORD_BOX, 1440),
    "word-umbra": ("umbra", WORD_BOX, 1440),
    "wordmark": ("wordmark", None, 900),
    "emblem": ("emblem", None, 340),
    "logo": ("logo", None, 1400),
}


def tight(im):
    l, t, r, b = im.getchannel("A").point(lambda a: 255 if a > 4 else 0).getbbox()
    return (max(l - PAD, 0), max(t - PAD, 0), min(r + PAD, im.width), min(b + PAD, im.height))


for name, (src, box, maxw) in JOBS.items():
    im = Image.open(SRC / f"{src}.webp").convert("RGBA")
    im = im.crop(box or tight(im))
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", lossless=True, method=6)
    print(name, im.size)
