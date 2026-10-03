"""Procedural smoke: thin silky strands from ridged fractal noise with domain
warping. Pure function of time: no simulation state, so any frame can be
rendered on its own. Computed on a fixed low-res grid and upscaled."""
from functools import lru_cache

import cv2
import numpy as np

from . import config as C
from . import easing as E


@lru_cache(maxsize=None)
def _textures():
    """Three seeded, perfectly tileable band-limited noise textures (FFT-filtered
    white noise), normalised to zero mean and unit std."""
    S = C.SMOKE
    n = S["texture_size"]
    rng = np.random.default_rng(C.SEED + 101)
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.rfftfreq(n)[None, :] * n
    r = np.hypot(fx, fy)
    lo, hi = S["texture_band"]
    filt = np.where((r >= lo) & (r <= hi), 1.0 / np.maximum(r, 1.0) ** S["texture_beta"], 0.0)
    out = []
    for _ in range(3):
        tex = np.fft.irfft2(np.fft.rfft2(rng.normal(size=(n, n))) * filt, s=(n, n))
        out.append(((tex - tex.mean()) / tex.std()).astype(np.float32))
    return out


@lru_cache(maxsize=None)
def _grid():
    gw, gh = C.SMOKE["grid"]
    W, H = C.CANVAS["width"], C.CANVAS["height"]
    xs = ((np.arange(gw) + 0.5) * W / gw).astype(np.float32)
    ys = ((np.arange(gh) + 0.5) * H / gh).astype(np.float32)
    return np.meshgrid(xs, ys)


def _sample(tex, u, v):
    n = tex.shape[0]
    return cv2.remap(tex, np.mod(u, n).astype(np.float32), np.mod(v, n).astype(np.float32),
                     cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


def _smoothstep(lo, hi, x):
    y = np.clip((x - lo) / (hi - lo), 0, 1)
    return y * y * (3 - 2 * y)


def density(t, look):
    """Smoke density in [0, 1] on the low-res grid (H, W)."""
    S = C.SMOKE
    T0, T1, T2 = _textures()
    X, Y = _grid()
    u, v = X / S["scale"], Y / S["scale"]

    Wp = S["warp"]
    wu = u * Wp["scale"] + Wp["speed"][0] * t
    wv = v * Wp["scale"] + Wp["speed"][1] * t
    uu = u + Wp["amp"] * _sample(T1, wu, wv) + S["drift"][0] * t
    vv = v + Wp["amp"] * _sample(T2, wu + 37.0, wv + 91.0) + S["drift"][1] * t

    k = S["detail_ratio"]
    n = _sample(T0, uu, vv) + S["detail_amp"] * _sample(T0, uu * k + 211.0, vv * k + 113.0)
    (core_w, core_s, core_k), (veil_w, veil_s, veil_k) = S["ridges"]
    core = sum(lw * np.clip(1 - np.abs(n - level) / core_w, 0, 1) ** core_s for level, lw in S["core_levels"])
    veil = np.clip(1 - np.abs(n) / veil_w, 0, 1) ** veil_s
    ridge = core_k * core + veil_k * veil
    haze = S["haze"] * _smoothstep(-1.0, 1.5, n)

    B = S["body"]
    body = _sample(T1, u * B["scale"] + B["speed"][0] * t + 400.0, v * B["scale"] + B["speed"][1] * t + 250.0)
    body = _smoothstep(B["low"], B["high"], body)
    floor = look.get("body_floor", 0.0)      # keep strands present everywhere in this look
    body = floor + (1 - floor) * body

    W = C.CANVAS["width"]
    edges = _smoothstep(0, S["x_fade"], X) * _smoothstep(0, S["x_fade"], W - X)
    if "spots" in look:      # local wisps around given points (smoke in front of letters)
        mask = np.zeros_like(X)
        for x, y, rx, ry, w in look["spots"]:
            mask = np.maximum(mask, w * np.exp(-0.5 * (((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2)))
    elif "edge_only" in look:  # thin smoke only near the frame edges (final hold)
        H = C.CANVAS["height"]
        r = np.hypot((X - W / 2) / (W / 2), (Y - H / 2) / (H / 2))
        mask = _smoothstep(*look["edge_only"], r)
    else:
        mask = np.exp(-0.5 * ((Y - look["band_y"]) / look["band_sigma"]) ** 2)
    if "reach" in look:      # smoke front spreading out from look['x'], denser at the leading edge
        dist = np.abs(X - look["x"])
        edge = 1 + look["edge_boost"] * np.exp(-0.5 * ((dist - look["reach"] + look["soft"]) / look["edge_width"]) ** 2)
        mask = mask * _smoothstep(look["reach"], look["reach"] - look["soft"], dist) * edge
    return np.clip(ridge + haze, 0, 1) * body * mask * edges


def look(scene_cfg):
    """Smoke parameters of a scene as numbers (colour as an RGB array)."""
    sm = scene_cfg["smoke"]
    return {"color": E.hex_rgb(sm["color"]), "opacity": sm["opacity"],
            "band_y": sm["band_y"], "band_sigma": sm["band_sigma"]}


def blend(a, b, x):
    return {k: a[k] + (b[k] - a[k]) * x for k in a}


def draw(frame, t, looks):
    """Composite smoke layers (list of looks) over the frame."""
    h, w = frame.shape[:2]
    s = w / C.CANVAS["width"]
    for look in looks:
        if look["opacity"] <= 0:
            continue
        a = cv2.resize(density(t, look), (w, h), interpolation=cv2.INTER_CUBIC)
        a = cv2.GaussianBlur(a, (0, 0), C.SMOKE["upscale_blur"] * s)
        a = np.clip(a * look["opacity"], 0, 1)[..., None]
        frame += (look["color"] - frame) * a
