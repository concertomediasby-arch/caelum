"""Light effects: waveform line, light sweep (copper pixels only), warm
background glow and letter bloom. All closed-form functions of time."""
import math
from dataclasses import replace

import cv2
import numpy as np

from . import config as C
from . import easing as E
from .layers import Layer, draw


def _smoothstep(lo, hi, x):
    y = np.clip((x - lo) / (hi - lo), 0, 1)
    return y * y * (3 - 2 * y)


# ---------------------------------------------------------------- waveform

def waveform_y(x, t, amplitude):
    """Canvas y of the waveform at canvas x (array)."""
    Wv = C.EFFECTS["waveform"]
    x0, x1 = Wv["x"]
    env = np.sin(np.pi * np.clip((x - x0) / (x1 - x0), 0, 1)) ** Wv["envelope_power"]
    total = sum(w for _, _, w, _ in Wv["waves"])
    wave = sum(w * np.sin(2 * np.pi * (x - speed * t) / length + phase)
               for length, speed, w, phase in Wv["waves"]) / total
    return Wv["y"] + amplitude * env * wave


def draw_waveform(frame, t, wave):
    """wave = {'amplitude': px, 'opacity': 0..1} (behind the letters)."""
    if wave is None or wave["opacity"] <= 0:
        return
    Wv = C.EFFECTS["waveform"]
    h, w = frame.shape[:2]
    s = w / C.CANVAS["width"]
    x0, x1 = Wv["x"]
    cols = np.arange(max(int(x0 * s), 0), min(int(np.ceil(x1 * s)), w))
    xc = (cols + 0.5) / s
    yc = waveform_y(xc, t, wave["amplitude"]) * s - 0.5          # output pixel coords

    reach = wave["amplitude"] + 4 * Wv["glow_width"]
    r0 = max(int((Wv["y"] - reach) * s), 0)
    r1 = min(int(np.ceil((Wv["y"] + reach) * s)) + 1, h)
    rows = np.arange(r0, r1, dtype=np.float32)[:, None]
    d = (rows - yc[None, :]) / s                                  # canvas px
    core = np.exp(-0.5 * (d / Wv["core_width"]) ** 2)
    glow = Wv["glow_strength"] * np.exp(-0.5 * (d / Wv["glow_width"]) ** 2)
    ends = _smoothstep(x0, x0 + Wv["end_fade"], xc) * _smoothstep(x1, x1 - Wv["end_fade"], xc)
    a = np.clip((core + glow) * ends[None, :] * wave["opacity"], 0, 1)[..., None]
    roi = frame[r0:r1, cols[0]:cols[-1] + 1]
    roi += (E.hex_rgb(Wv["color"]) - roi) * a


# ---------------------------------------------------------------- light sweep

def draw_sweep(frame, alpha, sweep):
    """Diagonal band of warm light gliding left -> right, added only where the
    letters are (alpha), stronger on bright metal so edges glint.
    sweep = {'progress': 0..1, optional overrides of EFFECTS['sweep']}."""
    if sweep is None or not 0 < sweep["progress"] < 1:
        return
    progress = sweep["progress"]
    Sw = {**C.EFFECTS["sweep"], **{k: v for k, v in sweep.items() if k != "progress"}}
    h, w = frame.shape[:2]
    s = w / C.CANVAS["width"]
    rows = np.nonzero(alpha.any(axis=1))[0]
    if len(rows) == 0:
        return
    r0, r1 = rows[0], rows[-1] + 1
    xs = (np.arange(w, dtype=np.float32) + 0.5) / s
    ys = (np.arange(r0, r1, dtype=np.float32)[:, None] + 0.5) / s
    centre = E.lerp(*Sw["travel"], progress)
    u = xs[None, :] + math.tan(math.radians(Sw["angle_deg"])) * (ys - C.CANVAS["height"] / 2)
    band = np.exp(-0.5 * ((u - centre) / Sw["width"]) ** 2) * Sw["strength"] * E.bump(progress) ** 0.25
    roi = frame[r0:r1]
    lum = roi @ np.float32([0.2126, 0.7152, 0.0722])
    metal = 1 - Sw["metal_response"] + Sw["metal_response"] * np.clip(lum / Sw["metal_white"], 0, 1)
    roi += E.hex_rgb(Sw["color"]) * (band * alpha[r0:r1] * metal)[..., None]


# ---------------------------------------------------------------- rim light

_rims = {}


def rim_layer(layer):
    """Thin outline of the letter's own alpha, lit in warm copper (cached)."""
    if layer.name not in _rims:
        R = C.EFFECTS["rim"]
        a = layer.rgba[..., 3]
        k = R["width"]
        inner = cv2.erode(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1)))
        rim = cv2.GaussianBlur(np.clip(a - inner, 0, 1), (0, 0), R["softness"])
        rgba = np.concatenate([E.hex_rgb(R["color"]) * rim[..., None], rim[..., None]], axis=2)
        _rims[layer.name] = Layer(layer.name + "_rim", rgba.astype(np.float32), layer.x, layer.y, layer.glyph)
    return _rims[layer.name]


def draw_rims(frame, rims):
    """rims = [(letter layer, transform, strength)], added over the letters."""
    s = frame.shape[1] / C.CANVAS["width"]
    for layer, tr, strength in rims:
        if strength > 0:
            rim_tr = replace(tr, opacity=strength, blur=tr.blur * C.EFFECTS["rim"]["blur_factor"], gain=1.0)
            draw(frame, rim_layer(layer), rim_tr, s, mode="add")


# ---------------------------------------------------------------- bloom

def draw_blooms(frame, blooms):
    """Soft additive glow in the letter's own shape: blooms = [(layer, transform, strength)]."""
    s = frame.shape[1] / C.CANVAS["width"]
    for layer, tr, strength in blooms:
        if strength <= 0:
            continue
        for sigma, k in C.EFFECTS["bloom"]["passes"]:
            draw(frame, layer, replace(tr, blur=sigma, opacity=strength * k), s, mode="add")


# ---------------------------------------------------------------- travelling light

def draw_lights(frame, lights):
    """lights = [(x, y, strength, trail_top)] canvas px: bright core, copper halo
    and a short fading trail above the point (it travels downward), never
    reaching above trail_top."""
    Lp = C.EFFECTS["light_point"]
    h, w = frame.shape[:2]
    s = w / C.CANVAS["width"]
    for x, y, strength, top in lights:
        if strength <= 0:
            continue
        reach = 4 * Lp["halo_sigma"]
        x0, x1 = max(int((x - reach) * s), 0), min(int((x + reach) * s) + 1, w)
        y0 = max(int((y - max(reach, Lp["trail_length"] * 2)) * s), 0)
        y1 = min(int((y + reach) * s) + 1, h)
        if x1 <= x0 or y1 <= y0:
            continue
        xs = (np.arange(x0, x1, dtype=np.float32) + 0.5) / s - x
        ys = (np.arange(y0, y1, dtype=np.float32)[:, None] + 0.5) / s - y
        r2 = xs * xs + ys * ys
        core = Lp["core_strength"] * np.exp(-0.5 * r2 / Lp["core_sigma"] ** 2)
        halo = Lp["halo_strength"] * np.exp(-0.5 * r2 / Lp["halo_sigma"] ** 2)
        trail = (Lp["trail_strength"] * np.exp(-0.5 * (xs / Lp["trail_sigma"]) ** 2)
                 * np.exp(np.minimum(ys, 0) / Lp["trail_length"]) * (ys <= 0) * (ys + y >= top))
        roi = frame[y0:y1, x0:x1]
        roi += ((core + trail)[..., None] * E.hex_rgb(Lp["core_color"])
                + halo[..., None] * E.hex_rgb(Lp["halo_color"])) * strength


# ---------------------------------------------------------------- glow

def draw_glow(frame, glow):
    """Additive soft elliptical glow; glow = {'x', 'y', 'strength'} (canvas px)."""
    if glow is None or glow["strength"] <= 0:
        return
    G = C.EFFECTS["glow"]
    h, w = frame.shape[:2]
    s = w / C.CANVAS["width"]
    xs = (np.arange(w, dtype=np.float32) + 0.5) / s
    ys = (np.arange(h, dtype=np.float32) + 0.5) / s
    gx = np.exp(-0.5 * ((xs - glow["x"]) / G["sigma"][0]) ** 2)
    gy = np.exp(-0.5 * ((ys - glow["y"]) / G["sigma"][1]) ** 2)
    frame += np.outer(gy, gx)[..., None] * (E.hex_rgb(G["color"]) * glow["strength"])
