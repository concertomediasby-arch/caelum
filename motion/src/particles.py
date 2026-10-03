"""Golden bokeh (multi-depth, seeded, drifting) and copper dust sampled from
letter pixels. Positions are closed-form functions of time, so every frame
renders independently."""
import zlib
from functools import lru_cache

import cv2
import numpy as np

from . import config as C
from . import easing as E
from .layers import transform_points


def _smoothstep(lo, hi, x):
    y = np.clip((x - lo) / (hi - lo), 0, 1)
    return y * y * (3 - 2 * y)


def _lerp(a, b, x):
    return a + (b - a) * x


# ---------------------------------------------------------------- bokeh

@lru_cache(maxsize=None)
def _bokeh():
    B = C.BOKEH
    n, m = B["count"], B["margin"]
    W, H = C.CANVAS["width"], C.CANVAS["height"]
    rng = np.random.default_rng(C.SEED + 202)
    z = rng.random(n) ** B["depth_power"]           # 0 far .. 1 near
    ang = np.radians(rng.uniform(*B["direction_deg"], n))
    speed = _lerp(*B["speed"], z)
    c0, c1 = (E.hex_rgb(c) for c in B["colors"])
    return {
        "x0": rng.uniform(-m, W + m, n), "y0": rng.uniform(-m, H + m, n), "z": z,
        "rank": rng.random(n),
        "vx": speed * np.cos(ang), "vy": speed * np.sin(ang),
        "wf": rng.uniform(*B["wander"]["freq"], n), "wp": rng.random((n, 2)) * 2 * np.pi,
        "tf": rng.uniform(*B["twinkle"]["freq"], n), "tp": rng.random(n) * 2 * np.pi,
        "color": c0 + (c1 - c0) * rng.random(n)[:, None],
        "radius": _lerp(*B["radius"], z), "alpha": _lerp(*B["alpha"], z),
    }


def _disc(frame, cx, cy, r, color):
    """Add a soft bokeh disc (slightly brighter rim) centred at sub-pixel (cx, cy)."""
    h, w = frame.shape[:2]
    ext = r + 2.5
    x0, x1 = max(int(cx - ext), 0), min(int(cx + ext) + 2, w)
    y0, y1 = max(int(cy - ext), 0), min(int(cy + ext) + 2, h)
    if x1 <= x0 or y1 <= y0:
        return
    xs = np.arange(x0, x1, dtype=np.float32) + 0.5 - cx
    ys = np.arange(y0, y1, dtype=np.float32)[:, None] + 0.5 - cy
    d = np.sqrt(xs * xs + ys * ys)
    if r < 2.0:                                   # far: soft point
        sigma = max(r * 0.6, 0.55)
        shape = np.exp(-0.5 * (d / sigma) ** 2)
    else:                                         # near: soft out-of-focus disc
        edge = C.BOKEH["disc_softness"] * r
        shape = _smoothstep(r + edge, r - edge, d) * (0.85 + 0.15 * _smoothstep(0.4 * r, r, d))
    frame[y0:y1, x0:x1] += shape[..., None] * color


def draw_bokeh(frame, t, density, gain, layer):
    """layer='back' (far particles, behind smoke) or 'front' (near, over letters)."""
    if density <= 0 or gain <= 0:
        return
    B, P = C.BOKEH, _bokeh()
    W, H = C.CANVAS["width"], C.CANVAS["height"]
    s = frame.shape[1] / W
    m = B["margin"]

    vis = _smoothstep(0, B["visibility_soft"], density - P["rank"])
    twinkle = 1 - B["twinkle"]["depth"] * (0.5 + 0.5 * np.sin(2 * np.pi * P["tf"] * t + P["tp"]))
    amp = B["wander"]["amp"]
    x = np.mod(P["x0"] + P["vx"] * t + amp * np.sin(2 * np.pi * P["wf"] * t + P["wp"][:, 0]) + m, W + 2 * m) - m
    y = np.mod(P["y0"] + P["vy"] * t + amp * np.sin(2 * np.pi * P["wf"] * t + P["wp"][:, 1]) + m, H + 2 * m) - m
    a = P["alpha"] * vis * twinkle * gain

    front = P["z"] >= B["front_depth"]
    if layer == "front":
        fc = B["front_clear"]
        clear = (_smoothstep(fc["x"][0] - fc["soft"], fc["x"][0], x) * (1 - _smoothstep(fc["x"][1], fc["x"][1] + fc["soft"], x))
                 * _smoothstep(fc["y"][0] - fc["soft"], fc["y"][0], y) * (1 - _smoothstep(fc["y"][1], fc["y"][1] + fc["soft"], y)))
        a = a * (1 - fc["strength"] * clear)
        sel = front
    else:
        sel = ~front

    for i in np.nonzero(sel & (a > 0.002))[0]:
        _disc(frame, x[i] * s, y[i] * s, P["radius"][i] * s, P["color"][i] * a[i])


# ---------------------------------------------------------------- copper dust

_grain_cache = {}


def _grains(layer):
    """Grain origins sampled from the letter's alpha (seeded per letter)."""
    if layer.name not in _grain_cache:
        a = layer.rgba[..., 3]
        n = max(1, int(a.sum() * C.DUST["grains_per_px"]))
        rng = np.random.default_rng([C.SEED, zlib.crc32(layer.name.encode())])
        idx = rng.choice(a.size, n, p=(a / a.sum()).ravel())
        ys, xs = np.divmod(idx, layer.w)
        pts = np.stack([layer.x + xs + rng.random(n), layer.y + ys + rng.random(n)], axis=1)
        straight = layer.rgba[ys, xs, :3] / np.maximum(a[ys, xs], 1e-6)[:, None]
        gy0, gy1 = layer.glyph[1], layer.glyph[3]
        ynorm = np.clip((pts[:, 1] - gy0) / (gy1 - gy0), 0, 1)
        _grain_cache[layer.name] = (pts, straight.astype(np.float32), rng.random((n, 5)), ynorm)
    return _grain_cache[layer.name]


def _splat(frame, pts, colors, sigma):
    """Additive soft dots; `colors` already carries each grain's strength."""
    if len(pts) == 0:
        return
    h, w = frame.shape[:2]
    s = w / C.CANVAS["width"]
    sig = max(sigma * s, 0.7)
    p = pts * s - 0.5
    pad = int(np.ceil(4 * sig)) + 2
    x0, y0 = max(int(p[:, 0].min()) - pad, 0), max(int(p[:, 1].min()) - pad, 0)
    x1, y1 = min(int(p[:, 0].max()) + pad, w), min(int(p[:, 1].max()) + pad, h)
    if x1 <= x0 or y1 <= y0:
        return
    buf = np.zeros((y1 - y0, x1 - x0, 3), np.float32)
    fx, fy = p[:, 0] - x0, p[:, 1] - y0
    ix, iy = np.floor(fx).astype(int), np.floor(fy).astype(int)
    ax, ay = (fx - ix)[:, None], (fy - iy)[:, None]
    for ox, oy, wgt in ((0, 0, (1 - ax) * (1 - ay)), (1, 0, ax * (1 - ay)), (0, 1, (1 - ax) * ay), (1, 1, ax * ay)):
        jx, jy = ix + ox, iy + oy
        ok = (jx >= 0) & (jx < buf.shape[1]) & (jy >= 0) & (jy < buf.shape[0])
        np.add.at(buf, (jy[ok], jx[ok]), (colors * wgt)[ok])
    buf = cv2.GaussianBlur(buf, (0, 0), sig) * (2 * np.pi * sig * sig)
    frame[y0:y1, x0:x1] += buf


def draw_dust(frame, t, items):
    """items: [(layer, transform, progress 0..1, 'dissolve' | 'form')]."""
    all_pts, all_cols = [], []
    for layer, tr, p, mode in items:
        if p <= 0 or p >= 1:
            continue
        D = C.DUST[mode]
        pts, col, r, ynorm = _grains(layer)
        delay = D["delay_spread"] * ((1 - D["top_bias"]) * r[:, 0] + D["top_bias"] * ynorm)
        life = np.clip((p - delay) / D["life"], 0, 1)
        strength = np.sin(np.pi * life)
        live = strength > 0.01
        if not live.any():
            continue
        if mode == "dissolve":      # leave the letter and drift up
            f = np.sin(0.5 * np.pi * life)
            angle = np.full_like(life, -np.pi / 2)
        else:                       # arrive from around the letter
            f = 1 - (0.5 - 0.5 * np.cos(np.pi * life))
            angle = r[:, 4] * 2 * np.pi
        dist = _lerp(*D["rise"], r[:, 1])
        wob = D["wobble"] * np.sin(2 * np.pi * (D["wobble_freq"] * t + r[:, 3]))
        off = np.stack([dist * np.cos(angle) + (r[:, 2] * 2 - 1) * D["spread"] + wob,
                        dist * np.sin(angle)], axis=1) * f[:, None]
        base = transform_points(layer, tr, pts)
        all_pts.append((base + off)[live])
        all_cols.append(col[live] * (strength[live] * C.DUST["gain"])[:, None])
    if all_pts:
        _splat(frame, np.concatenate(all_pts), np.concatenate(all_cols), C.DUST["sigma"])
