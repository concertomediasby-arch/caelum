"""Scene backgrounds.

Each scene's background is the clean plate rebuilt from its source PNG (the
radial gradient + vignette of CLAUDE.md 4.1, measured exactly, with the
source's own grain), so the crossfade into the full source PNG at the end of
a transition never shows a jump. qa.py checks the plates against the
reference colours in config.BACKGROUNDS."""
from functools import lru_cache

import cv2
import numpy as np

from . import assets


def _resize(img, width, height):
    if img.shape[1] == width and img.shape[0] == height:
        return img
    up = width > img.shape[1]
    return cv2.resize(img, (width, height), interpolation=cv2.INTER_CUBIC if up else cv2.INTER_AREA)


@lru_cache(maxsize=2)    # a worker renders consecutive frames: at most two plates at once (4K plates are 100 MB)
def plate(word, width, height):
    """Background without letters. Read-only: copy before drawing on it."""
    img = _resize(assets.plate(word), width, height)
    img.flags.writeable = False
    return img


def mix(weights, width, height, gain=1.0):
    """New frame from weighted plates: weights = [(word, weight), ...]."""
    frame = np.zeros((height, width, 3), np.float32)
    for word, w in weights:
        if w > 0:
            cv2.scaleAdd(plate(word, width, height), w * gain, frame, dst=frame)
    return frame


def crossfade(a, b, x):
    if x <= 0:
        return a
    if x >= 1:
        return b.copy()
    return cv2.addWeighted(a, 1 - x, b, x, 0)
