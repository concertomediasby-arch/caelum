"""RGBA layers (premultiplied float32) with position/scale/opacity/blur
transforms, rendered with cv2.warpAffine and composited onto a float frame."""
from dataclasses import dataclass, field

import cv2
import numpy as np


@dataclass
class Layer:
    name: str
    rgba: np.ndarray            # (h, w, 4) float32, premultiplied, master resolution
    x: float                    # top-left on the 1920x1080 canvas
    y: float
    glyph: tuple = None         # (x0, y0, x1, y1) canvas box where alpha > 0.5
    _scaled: dict = field(default_factory=dict, repr=False)

    @property
    def w(self):
        return self.rgba.shape[1]

    @property
    def h(self):
        return self.rgba.shape[0]

    @property
    def center(self):
        x0, y0, x1, y1 = self.glyph
        return ((x0 + x1) / 2, (y0 + y1) / 2)

    def at_scale(self, s):
        """Resampled copy for the render scale: area-downsampled below 1 (no
        aliasing), Lanczos-upsampled above 1 (4K). Returns (image, actual_factor)."""
        if s == 1:
            return self.rgba, 1.0
        if s not in self._scaled:
            w, h = max(1, round(self.w * s)), max(1, round(self.h * s))
            if s < 1:
                img = cv2.resize(self.rgba, (w, h), interpolation=cv2.INTER_AREA)
            else:
                img = cv2.resize(self.rgba, (w, h), interpolation=cv2.INTER_LANCZOS4)
                # Lanczos rings slightly: keep a valid premultiplied image (0 <= rgb <= alpha <= 1)
                img[..., 3] = np.clip(img[..., 3], 0, 1)
                img[..., :3] = np.clip(img[..., :3], 0, img[..., 3:4])
            self._scaled[s] = (img, w / self.w)
        return self._scaled[s]


@dataclass
class Transform:
    dx: float = 0.0
    dy: float = 0.0
    scale: float = 1.0
    opacity: float = 1.0
    blur: float = 0.0           # Gaussian sigma in canvas px
    anchor: tuple = None        # canvas px; defaults to the glyph centre
    gain: float = 1.0           # brightness of the colour only (alpha unchanged)


def transform_points(layer, tr, pts):
    """Canvas points (N, 2) on the layer at rest -> where the transform puts them."""
    ax, ay = tr.anchor or layer.center
    out = np.empty_like(pts)
    out[:, 0] = ax + tr.scale * (pts[:, 0] - ax) + tr.dx
    out[:, 1] = ay + tr.scale * (pts[:, 1] - ay) + tr.dy
    return out


def placed_box(layer, tr):
    """Canvas box of the layer's glyph after the transform."""
    ax, ay = tr.anchor or layer.center
    x0, y0, x1, y1 = layer.glyph
    f = lambda px, py: (ax + tr.scale * (px - ax) + tr.dx, ay + tr.scale * (py - ay) + tr.dy)
    (a, b), (c, d) = f(x0, y0), f(x1, y1)
    return (a, b, c, d)


def zoom(img, k):
    """Scale a whole frame by k about its centre (global camera push-in)."""
    if k == 1:
        return img
    h, w = img.shape[:2]
    # pixel-centre convention around the frame centre (w/2, h/2)
    M = np.float32([[k, 0, (1 - k) * w / 2 + 0.5 * k - 0.5],
                    [0, k, (1 - k) * h / 2 + 0.5 * k - 0.5]])
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def blur(img, sigma):
    """Gaussian blur; large sigmas run on a downsampled copy for speed."""
    if sigma < 0.3:
        return img
    if sigma <= 6:
        return cv2.GaussianBlur(img, (0, 0), sigma)
    h, w = img.shape[:2]
    f = int(sigma // 3)
    small = cv2.resize(img, (max(1, w // f), max(1, h // f)), interpolation=cv2.INTER_AREA)
    small = cv2.GaussianBlur(small, (0, 0), sigma / f)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)


def draw(frame, layer, tr, s, mode="over", alpha=None):
    """Composite `layer` with transform `tr` into `frame` (H, W, 3 float32)
    rendered at scale s = frame width / 1920. If `alpha` (H, W) is given, the
    layer's coverage is accumulated into it."""
    if tr.opacity <= 0:
        return
    img, k = layer.at_scale(s)
    ax, ay = tr.anchor or layer.center

    # canvas -> output: out = s * (A + scale * (P - A) + d); P = layer.xy + u / k
    a = s * tr.scale / k
    if a < 0.85:   # shrinking: pre-filter so thin strokes do not alias or flicker
        img = cv2.GaussianBlur(img, (0, 0), 0.5 * np.sqrt(1 / (a * a) - 1))
    ox = s * (ax * (1 - tr.scale) + tr.scale * layer.x + tr.dx)
    oy = s * (ay * (1 - tr.scale) + tr.scale * layer.y + tr.dy)
    sigma = tr.blur * s
    margin = 3 * sigma + 2

    H, W = frame.shape[:2]
    rx0 = max(int(np.floor(ox - margin)), 0)
    ry0 = max(int(np.floor(oy - margin)), 0)
    rx1 = min(int(np.ceil(ox + a * img.shape[1] + margin)), W)
    ry1 = min(int(np.ceil(oy + a * img.shape[0] + margin)), H)
    if rx1 <= rx0 or ry1 <= ry0:
        return

    # pixel-centre convention: out_i + 0.5 = a * (in_i + 0.5) + o
    M = np.float32([[a, 0, ox + 0.5 * a - 0.5 - rx0],
                    [0, a, oy + 0.5 * a - 0.5 - ry0]])
    warped = cv2.warpAffine(img, M, (rx1 - rx0, ry1 - ry0), flags=cv2.INTER_LINEAR,
                            borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    warped = blur(warped, sigma)
    if tr.opacity < 1:
        warped *= tr.opacity
    if tr.gain != 1:
        warped[..., :3] *= tr.gain

    roi = frame[ry0:ry1, rx0:rx1]
    if alpha is not None:
        aroi = alpha[ry0:ry1, rx0:rx1]
        aroi *= 1 - warped[..., 3]
        aroi += warped[..., 3]
    if mode == "over":
        roi *= 1 - warped[..., 3:4]
        roi += warped[..., :3]
    elif mode == "add":
        roi += warped[..., :3]
    else:
        raise ValueError(mode)
