"""Easing curves and keyframe helpers. No bounce, no overshoot: every curve
maps [0, 1] monotonically onto [0, 1]."""
import math

import numpy as np


def clamp01(x):
    return min(max(x, 0.0), 1.0)


def linear(x):
    return x


def in_out_sine(x):
    return 0.5 - 0.5 * math.cos(math.pi * x)


def in_out_cubic(x):
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def in_out_quint(x):
    return 16 * x ** 5 if x < 0.5 else 1 - (-2 * x + 2) ** 5 / 2


def out_sine(x):
    return math.sin(math.pi * x / 2)


def out_cubic(x):
    return 1 - (1 - x) ** 3


def out_quint(x):
    return 1 - (1 - x) ** 5


def in_cubic(x):
    return x ** 3


EASINGS = {f.__name__: f for f in
           (linear, in_out_sine, in_out_cubic, in_out_quint, out_sine, out_cubic, out_quint, in_cubic)}


def ease(name, x):
    return EASINGS[name](clamp01(x))


def progress(t, window):
    start, end = window
    return clamp01((t - start) / (end - start))


def eased(t, window, easing):
    """Eased progress of t through window=(start, end)."""
    return ease(easing, progress(t, window))


def lerp(a, b, x):
    if isinstance(a, (tuple, list)):
        return type(a)(lerp(p, q, x) for p, q in zip(a, b))
    return a + (b - a) * x


def bump(x):
    """0 -> 1 -> 0 over [0, 1], smooth at both ends (for arcs and glows)."""
    return math.sin(math.pi * clamp01(x)) ** 2


def keyframes(t, frames, easing="in_out_cubic"):
    """Interpolate [(time, value), ...] at t. Values may be numbers, tuples or
    numpy arrays; each segment uses `easing`. Holds the end values outside."""
    if t <= frames[0][0]:
        return frames[0][1]
    for (t0, v0), (t1, v1) in zip(frames, frames[1:]):
        if t <= t1:
            return lerp(v0, v1, ease(easing, (t - t0) / (t1 - t0)))
    return frames[-1][1]


def hex_rgb(color):
    """'#RRGGBB' -> float32 array in 0..1."""
    c = color.lstrip("#")
    return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
