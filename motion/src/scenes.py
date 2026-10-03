"""Timeline logic. Each scene turns a time t into a Plan: which backgrounds,
which letter layers with which transforms, and how far the frame has locked
onto the full source PNG. Plans are pure functions of t; drawing happens in
render.compose()."""
from dataclasses import dataclass, field
from functools import lru_cache

import numpy as np

from . import assets
from . import config as C
from . import easing as E
from . import smoke
from .layers import Transform, placed_box


@dataclass
class Plan:
    backgrounds: list                                 # [(word, weight)]
    gain: float = 1.0                                 # brightness of everything behind the letters (fade from black)
    placements: list = field(default_factory=list)    # [(Layer, Transform)]
    lock_word: str = None                             # word whose letters at rest replace the animated ones
    lock: float = 0.0                                 # 0..1 crossfade into those exact source letters
    smoke: list = field(default_factory=list)         # smoke looks behind the letters (see smoke.look)
    smoke_front: list = field(default_factory=list)   # smoke looks in front of the letters (UMBRA reveal)
    bokeh: float = 0.0                                # bokeh density 0..1
    dust: list = field(default_factory=list)          # [(Layer, Transform, progress, mode)]
    waveform: dict = None                             # {'amplitude', 'opacity'}
    sweep: dict = None                                # {'progress', optional EFFECTS['sweep'] overrides}
    glow: dict = None                                 # {'x', 'y', 'strength'}
    blooms: list = field(default_factory=list)        # [(Layer, Transform, strength)]
    rims: list = field(default_factory=list)          # [(Layer, Transform, strength)]
    camera: float = 1.0                               # global push-in scale about the frame centre


def _appear(t, start, cfg):
    """Opacity 0->1, blur->0, drift up into place (CLAUDE.md letter entrance).
    Returns (transform, progress)."""
    p = E.eased(t, (start, start + cfg["duration"]), cfg["easing"])
    return Transform(dy=(1 - p) * cfg["rise"], opacity=p, blur=(1 - p) * cfg["blur_from"]), p


def _dissolve(t, start, cfg):
    p = E.eased(t, (start, start + cfg["duration"]), cfg["easing"])
    return Transform(dy=-p * cfg["rise"], opacity=1 - p, blur=p * cfg["blur_to"]), p


def _sweep(t, cfg):
    sw = cfg["sweep"]
    extra = {k: v for k, v in sw.items() if k not in ("window", "easing")}
    return {"progress": E.eased(t, sw["window"], sw["easing"]), **extra}


def _move(t, src, dst, move, lift=0.0):
    """Glide src's glyph onto dst's glyph (position and size), optionally on an arc."""
    p = E.eased(t, move["window"], move["easing"])
    (sx, sy), (tx, ty) = src.center, dst.center
    target_scale = (dst.glyph[3] - dst.glyph[1]) / (src.glyph[3] - src.glyph[1])
    arc = lift * E.bump(E.progress(t, move["window"]))
    return Transform(dx=(tx - sx) * p, dy=(ty - sy) * p - arc, scale=1 + (target_scale - 1) * p)


# ---------------------------------------------------------------- scenes

def astrum(t):
    cfg = C.TIMELINE["astrum"]
    gain = E.eased(t, cfg["bg_fade"]["window"], cfg["bg_fade"]["easing"])
    look = smoke.look(cfg)
    look["opacity"] *= gain
    Wv = cfg["waveform"]
    plan = Plan([("astrum", 1.0)], gain=gain, lock_word="astrum",
                lock=E.eased(t, cfg["source_lock"]["window"], cfg["source_lock"]["easing"]),
                smoke=[look], bokeh=cfg["bokeh_density"],
                waveform={"amplitude": Wv["amplitude"],
                          "opacity": Wv["opacity"] * E.eased(t, Wv["fade"], "in_out_sine")},
                sweep=_sweep(t, cfg))
    L = cfg["letters"]
    for i, layer in enumerate(assets.letters("astrum")):
        tr, _ = _appear(t, L["first_start"] + i * L["stagger"], L)
        if tr.opacity > 0:
            plan.placements.append((layer, tr))
    return plan


@lru_cache(maxsize=None)
def _arc_lift():
    """Smallest lift that keeps the arcing letter clear of every other moving
    letter (plus clearance) for the whole move. Derived, not hand-tuned."""
    cfg = C.TIMELINE["astrum_to_aurora"]
    A, B = assets.letters("astrum"), assets.letters("aurora")
    arc = next(m for m in cfg["moves"] if m["arc"])
    others = [m for m in cfg["moves"] if not m["arc"]]
    clearance = cfg["arc_clearance"]
    need = 0.0
    for t in np.linspace(*arc["window"], 600):
        b = E.bump(E.progress(t, arc["window"]))
        if b < 1e-3:
            continue
        ux0, uy0, ux1, uy1 = placed_box(A[arc["from"]], _move(t, A[arc["from"]], B[arc["to"]], arc))
        for m in others:
            ox0, oy0, ox1, oy1 = placed_box(A[m["from"]], _move(t, A[m["from"]], B[m["to"]], m))
            if ux0 < ox1 + clearance and ux1 > ox0 - clearance:
                need = max(need, (uy1 - oy0 + clearance) / b)
    return need


def astrum_to_aurora(t):
    cfg = C.TIMELINE["astrum_to_aurora"]
    A, B = assets.letters("astrum"), assets.letters("aurora")
    prev = C.TIMELINE["astrum"]
    x = E.eased(t, cfg["bg_crossfade"]["window"], cfg["bg_crossfade"]["easing"])
    G = cfg["glow"]
    g = E.progress(t, G["window"])
    plan = Plan([("astrum", 1 - x), ("aurora", x)], lock_word="aurora",
                lock=E.eased(t, cfg["source_lock"]["window"], cfg["source_lock"]["easing"]),
                smoke=[smoke.blend(smoke.look(prev), smoke.look(cfg), x)],
                bokeh=E.lerp(prev["bokeh_density"], cfg["bokeh_density"], x),
                waveform={k: E.lerp(prev["waveform"][k], cfg["waveform"][k], x) for k in ("amplitude", "opacity")},
                sweep=_sweep(t, cfg),
                glow={"x": G["x"], "y": E.lerp(*G["y"], E.ease("out_cubic", g)), "strength": G["strength"] * E.bump(g)})

    D = cfg["dissolve"]
    for n, i in enumerate(D["letters"]):
        tr, p = _dissolve(t, D["first_start"] + n * D["stagger"], D)
        if tr.opacity > 0:
            plan.placements.append((A[i], tr))
        plan.dust.append((A[i], tr, p, "dissolve"))

    for m in cfg["moves"]:
        lift = _arc_lift() if m["arc"] else 0.0
        plan.placements.append((A[m["from"]], _move(t, A[m["from"]], B[m["to"]], m, lift)))

    F = cfg["form"]
    for n, i in enumerate(F["letters"]):
        tr, p = _appear(t, F["first_start"] + n * F["stagger"], F)
        if tr.opacity > 0:
            plan.placements.append((B[i], tr))
        plan.dust.append((B[i], tr, p, "form"))
    return plan


def aurora_to_nox(t):
    cfg = C.TIMELINE["aurora_to_nox"]
    prev = C.TIMELINE["astrum_to_aurora"]
    A, B = assets.letters("aurora"), assets.letters("nox")
    x = E.eased(t, cfg["bg_crossfade"]["window"], cfg["bg_crossfade"]["easing"])
    plan = Plan([("aurora", 1 - x), ("nox", x)], lock_word="nox",
                lock=E.eased(t, cfg["source_lock"]["window"], cfg["source_lock"]["easing"]),
                smoke=[smoke.blend(smoke.look(prev), smoke.look(cfg), x)],
                bokeh=E.lerp(prev["bokeh_density"], cfg["bokeh_density"], x),
                waveform={k: E.lerp(prev["waveform"][k], cfg["waveform"][k], x) for k in ("amplitude", "opacity")})

    D = cfg["dissolve"]
    for n, i in enumerate(D["letters"]):
        tr, p = _dissolve(t, D["first_start"] + n * D["stagger"], D)
        if tr.opacity > 0:
            plan.placements.append((A[i], tr))
        plan.dust.append((A[i], tr, p, "dissolve"))

    G = cfg["moon_glow"]
    for m in cfg["moves"]:
        tr = _move(t, A[m["from"]], B[m["to"]], m)
        plan.placements.append((A[m["from"]], tr))
        plan.blooms.append((A[m["from"]], tr, E.keyframes(t, G["keys"], G["easing"])))

    F = cfg["form"]
    for n, i in enumerate(F["letters"]):
        tr, p = _appear(t, F["first_start"] + n * F["stagger"], F)
        if tr.opacity > 0:
            plan.placements.append((B[i], tr))
        plan.dust.append((B[i], tr, p, "form"))
    return plan


def _spread_reach(t):
    S = C.TIMELINE["nox_to_umbra"]["spread"]
    return E.keyframes(t, S["reach_keys"], S["easing"])


@lru_cache(maxsize=None)
def umbra_reveal_starts():
    """Start time of each UMBRA letter: the moment the smoke front passes its
    centre plus a margin. Derived from the spread curve."""
    cfg = C.TIMELINE["nox_to_umbra"]
    cx = cfg["spread"]["x"]
    margin = cfg["reveal"]["reach_margin"]
    times = np.linspace(cfg["spread"]["reach_keys"][0][0], cfg["spread"]["reach_keys"][-1][0], 8001)
    reach = np.array([_spread_reach(t) for t in times])
    starts = []
    for layer in assets.letters("umbra"):
        need = abs(layer.center[0] - cx) + margin
        starts.append(float(times[np.argmax(reach >= need)]))
    return tuple(starts)


def nox_to_umbra(t):
    cfg = C.TIMELINE["nox_to_umbra"]
    prev = C.TIMELINE["aurora_to_nox"]
    N, U = assets.letters("nox"), assets.letters("umbra")
    x = E.eased(t, cfg["bg_crossfade"]["window"], cfg["bg_crossfade"]["easing"])
    Cam = cfg["camera"]
    G = cfg["center_glow"]
    plan = Plan([("nox", 1 - x), ("umbra", x)], lock_word="umbra",
                lock=E.eased(t, cfg["source_lock"]["window"], cfg["source_lock"]["easing"]),
                bokeh=E.lerp(prev["bokeh_density"], cfg["bokeh_density"], x),
                sweep=_sweep(t, cfg),
                glow={"x": G["x"], "y": G["y"], "strength": E.keyframes(t, G["keys"], G["easing"])},
                camera=E.lerp(*Cam["scale"], E.eased(t, Cam["window"], Cam["easing"])))

    # NOX's low mist thins out while the spreading smoke takes over
    mist = smoke.look(prev)
    mist["opacity"] *= 1 - E.eased(t, cfg["mist_fade"]["window"], cfg["mist_fade"]["easing"])
    S = cfg["spread"]
    spread = smoke.look(cfg)
    spread["color"] = E.lerp(E.hex_rgb(S["color_from"]), spread["color"], E.eased(t, S["color_window"], "in_out_sine"))
    spread.update(reach=_spread_reach(t), x=S["x"], soft=S["soft"], edge_boost=S["edge_boost"],
                  edge_width=S["edge_width"], body_floor=S["body_floor"], opacity=S["opacity"])
    plan.smoke = [mist, spread]

    Wv = prev["waveform"]
    plan.waveform = {"amplitude": Wv["amplitude"],
                     "opacity": Wv["opacity"] * (1 - E.eased(t, cfg["waveform_fade"]["window"], cfg["waveform_fade"]["easing"]))}

    F = cfg["nox_fade"]
    p = E.eased(t, F["window"], F["easing"])
    if p < 1:
        for layer in N:
            plan.placements.append((layer, Transform(dy=-p * F["rise"], opacity=1 - p, blur=p * F["blur_to"])))

    R = cfg["reveal"]
    spots = []
    for layer, start in zip(U, umbra_reveal_starts()):
        local = t - start
        spots.append((*layer.center, *R["front_smoke_radius"], E.keyframes(local, R["front_smoke_keys"], "in_out_sine")))
        q = E.eased(t, (start, start + R["duration"]), R["easing"])
        if q <= 0:
            continue
        tr = Transform(scale=E.lerp(R["scale_from"], 1.0, q), opacity=q, blur=(1 - q) * R["blur_from"],
                       gain=E.keyframes(local, R["face_keys"], "in_out_sine"))
        plan.placements.append((layer, tr))
        plan.rims.append((layer, tr, E.keyframes(local, R["rim_keys"], "in_out_sine")))
    front = smoke.look(cfg)
    front["spots"] = spots
    plan.smoke_front = [front]
    return plan


SCENES = [("astrum", astrum), ("astrum_to_aurora", astrum_to_aurora), ("aurora_to_nox", aurora_to_nox),
          ("nox_to_umbra", nox_to_umbra)]


def implemented_until():
    return C.TIMELINE[SCENES[-1][0]]["end"]


def plan_at(t):
    for name, fn in SCENES:
        cfg = C.TIMELINE[name]
        if cfg["start"] <= t < cfg["end"] or (name == SCENES[-1][0] and t == cfg["end"]):
            return fn(t)
    raise NotImplementedError(f"no scene implemented at t={t:g}s yet (implemented up to {implemented_until():g}s)")
