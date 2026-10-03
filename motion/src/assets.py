"""Load the source PNGs, rebuild clean background plates, cut letter layers
without changing their pixels, cache them to motion/build/, and verify."""
import hashlib
import json
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np

from . import config as C
from .layers import Layer


def load_source(source):
    """Source PNG as float32 RGB in 0..1."""
    img = cv2.imread(str(C.ASSETS / C.SOURCES[source]), cv2.IMREAD_COLOR)
    if img is None:
        raise FileNotFoundError(C.ASSETS / C.SOURCES[source])
    return img[..., ::-1].astype(np.float32) / 255


def object_boxes(word, pad=0):
    """[(layer name, (x0, y0, x1, y1))] for the word's letters, then its other
    objects (emblem, line). Exclusive ends, padded and clipped to the canvas."""
    spec = C.WORDS[word]
    W, H = C.CANVAS["width"], C.CANVAS["height"]
    boxes = [(f"{word}_{i}_{ch}", (x0, spec["y"][0], x1, spec["y"][1]))
             for i, (ch, x0, x1) in enumerate(spec["letters"])]
    boxes += [(f"{word}_{name}", (x0, y0, x1, y1)) for name, x0, y0, x1, y1 in spec.get("objects", [])]
    return [(name, (max(x0 - pad, 0), max(y0 - pad, 0), min(x1 + 1 + pad, W), min(y1 + 1 + pad, H)))
            for name, (x0, y0, x1, y1) in boxes]


def boxes_mask(word, pad):
    m = np.zeros((C.CANVAS["height"], C.CANVAS["width"]), np.uint8)
    for _, (x0, y0, x1, y1) in object_boxes(word, pad):
        m[y0:y1, x0:x1] = 1
    return m


def _owners(word):
    """Index of the nearest (unpadded) object box for every pixel, so padded
    crops that touch (emblem tip / line) never share a pixel."""
    H, W = C.CANVAS["height"], C.CANVAS["width"]
    ys, xs = np.mgrid[0:H, 0:W]
    best = np.full((H, W), np.inf, np.float32)
    owner = np.zeros((H, W), np.int32)
    for k, (_, (x0, y0, x1, y1)) in enumerate(object_boxes(word)):
        dx = np.maximum(np.maximum(x0 - xs, xs - (x1 - 1)), 0)
        dy = np.maximum(np.maximum(y0 - ys, ys - (y1 - 1)), 0)
        d = np.hypot(dx, dy).astype(np.float32)
        closer = d < best
        owner[closer] = k
        best[closer] = d[closer]
    return owner


def _disk(radius):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * radius + 1, 2 * radius + 1))


def _fill(src, mask, seed):
    """Replace masked pixels with a smooth normalised-convolution estimate of
    the surrounding background plus matching seeded grain."""
    E = C.EXTRACT
    H, W = mask.shape
    k = E["plate_downscale"]
    known = (1 - mask).astype(np.float32)
    small_known = cv2.resize(known, (W // k, H // k), interpolation=cv2.INTER_AREA)
    small = cv2.resize(src * known[..., None], (W // k, H // k), interpolation=cv2.INTER_AREA)
    num = cv2.GaussianBlur(small, (0, 0), E["plate_sigma"])
    den = cv2.GaussianBlur(small_known, (0, 0), E["plate_sigma"])
    filled = cv2.resize(num / np.maximum(den, 1e-6)[..., None], (W, H), interpolation=cv2.INTER_CUBIC)
    filled += np.random.default_rng(seed).normal(0, E["plate_grain"] / 255, (H, W, 3)).astype(np.float32)

    f = E["plate_feather"]
    weight = cv2.GaussianBlur(cv2.dilate(mask, _disk(f)).astype(np.float32), (0, 0), f / 2)
    weight = np.maximum(weight, mask)[..., None]
    return src * (1 - weight) + filled * weight


def _distance(a, b):
    return np.linalg.norm(a - b, axis=2) * 255


def _rough_background(src):
    """Median-filtered background: removes thin strokes (letters, emblem lines)
    but keeps the background between them, even inside large objects."""
    E = C.EXTRACT
    H, W = src.shape[:2]
    k = E["plate_downscale"]
    small = cv2.resize(src, (W // k, H // k), interpolation=cv2.INTER_AREA)
    med = cv2.medianBlur((small * 255).round().astype(np.uint8), E["rough_median"]).astype(np.float32) / 255
    return cv2.resize(med, (W, H), interpolation=cv2.INTER_LINEAR)


def build_plate(word, src):
    """Clean background of the word's source PNG (letters/objects removed):
    a tight mask of the actual stroke pixels found against a median background,
    filled from the surrounding original pixels."""
    E = C.EXTRACT
    seed = C.SEED + list(C.WORDS).index(word)
    region = boxes_mask(word, E["mask_pad"])
    tight = (_distance(src, _rough_background(src)) > E["refine_threshold"]).astype(np.uint8)
    tight = cv2.dilate(tight, _disk(E["refine_dilate"])) & region
    return _fill(src, tight, seed)


def extract_alpha(src, plate, region):
    """Alpha from the difference to the clean plate. Interior pixels are opaque;
    edge pixels get alpha relative to the nearest interior colour, so bevel
    falloff stays soft without a dark halo."""
    E = C.EXTRACT
    d = _distance(src, plate)
    interior = cv2.erode((d > E["interior_threshold"]).astype(np.uint8), np.ones((3, 3), np.uint8))
    interior |= (d > E["strong_threshold"]).astype(np.uint8)
    k = E["edge_reference_px"]
    # reference colour distance: the strongest nearby object pixel (interior or
    # a faint but clearly-above-noise stroke such as the line's fading ends)
    strong = (interior > 0) | (d > E["ref_threshold"])
    ref = cv2.dilate(np.where(strong, d, 0).astype(np.float32), np.ones((k, k), np.uint8))
    nf = E["noise_floor"]
    edge = np.clip((d - nf) / np.maximum(ref - nf, 1e-3), 0, 1) * (ref > 0)
    # Lower bound: the smallest alpha whose letter colour still fits in 0..1
    # (src = a*F + (1-a)*plate with 0 <= F <= 1). Keeps bright bevel edges and
    # the faint darker shadow edge intact.
    brighter = (src - plate) / np.maximum(1 - plate, 1e-3)
    darker = (plate - src) / np.maximum(plate, 1e-3)
    needed = np.clip(np.maximum(brighter, darker).max(axis=2), 0, 1)
    edge = np.maximum(edge, needed * ((d > nf) & (ref > 0)))   # only next to the letter, never on stray grain
    alpha = np.where(interior > 0, 1.0, edge).astype(np.float32)
    return alpha * region


def _params_hash(word):
    src = C.ASSETS / C.SOURCES[C.WORDS[word]["source"]]
    st = src.stat()
    blob = json.dumps([C.EXTRACT, C.WORDS[word], C.SEED, st.st_size, st.st_mtime_ns], sort_keys=True)
    code = Path(__file__).read_bytes()  # any change to the extractor invalidates the cache
    return hashlib.sha1(blob.encode() + code).hexdigest()[:16]


def _write_rgba16(path, premult):
    a = premult[..., 3:4]
    straight = np.where(a > 0, premult[..., :3] / np.maximum(a, 1e-6), 0)
    rgba = np.concatenate([straight, a], axis=2)
    out = np.round(np.clip(rgba, 0, 1) * 65535).astype(np.uint16)
    cv2.imwrite(str(path), out[..., [2, 1, 0, 3]])


def _read_rgba16(path):
    raw = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)[..., [2, 1, 0, 3]].astype(np.float32) / 65535
    raw[..., :3] *= raw[..., 3:4]
    return raw


def _write_rgb16(path, rgb):
    cv2.imwrite(str(path), np.round(np.clip(rgb, 0, 1) * 65535).astype(np.uint16)[..., ::-1])


def _read_rgb16(path):
    return cv2.imread(str(path), cv2.IMREAD_UNCHANGED)[..., ::-1].astype(np.float32) / 65535


def _glyph_box(alpha, x, y):
    ys, xs = np.nonzero(alpha > 0.5)
    if len(ys) == 0:                       # very faint objects (line ends)
        ys, xs = np.nonzero(alpha > 0.05)
    return (x + xs.min(), y + ys.min(), x + xs.max() + 1, y + ys.max() + 1)


def _extract(word):
    E = C.EXTRACT
    src = load_source(C.WORDS[word]["source"])
    plate = build_plate(word, src)
    alpha = extract_alpha(src, plate, boxes_mask(word, E["crop_pad"]))
    premult = np.clip(src - (1 - alpha[..., None]) * plate, 0, alpha[..., None])
    rgba = np.concatenate([premult, alpha[..., None]], axis=2)
    owner = _owners(word)

    layers = []
    for k, (name, (x0, y0, x1, y1)) in enumerate(object_boxes(word, E["crop_pad"])):
        crop = rgba[y0:y1, x0:x1] * (owner[y0:y1, x0:x1] == k)[..., None]
        layers.append(Layer(name, crop.astype(np.float32), x0, y0, _glyph_box(crop[..., 3], x0, y0)))
    return plate, layers


@lru_cache(maxsize=None)
def word_assets(word):
    """(plate, layers) for a word, from motion/build/ when up to date."""
    C.LETTERS_DIR.mkdir(parents=True, exist_ok=True)
    C.PLATES_DIR.mkdir(parents=True, exist_ok=True)
    index_path = C.LETTERS_DIR / f"{word}.json"
    plate_path = C.PLATES_DIR / f"{C.WORDS[word]['source']}.png"
    digest = _params_hash(word)

    if index_path.exists() and plate_path.exists():
        index = json.loads(index_path.read_text())
        if index["hash"] == digest:
            layers = [Layer(e["name"], _read_rgba16(C.LETTERS_DIR / f"{e['name']}.png"), e["x"], e["y"],
                            tuple(e["glyph"])) for e in index["layers"]]
            return _read_rgb16(plate_path), layers

    plate, layers = _extract(word)
    _write_rgb16(plate_path, plate)
    for layer in layers:
        _write_rgba16(C.LETTERS_DIR / f"{layer.name}.png", layer.rgba)
    index_path.write_text(json.dumps({
        "hash": digest,
        "layers": [{"name": l.name, "x": l.x, "y": l.y, "glyph": [int(v) for v in l.glyph]} for l in layers],
    }, indent=1))
    # reload so the cached copy has exactly the precision used at render time
    word_assets.cache_clear()
    return word_assets(word)


def layers(word):
    """All layers of a word: letters, then objects (emblem, line)."""
    return word_assets(word)[1]


def letters(word):
    return layers(word)[:len(C.WORDS[word]["letters"])]


def obj(word, name):
    return next(l for l in layers(word) if l.name == f"{word}_{name}")


def plate(word):
    return word_assets(word)[0]


def verify(word):
    """Composite all extracted layers back over the reconstructed plate and
    compare with the source PNG inside their boxes. Returns /255 stats."""
    src = load_source(C.WORDS[word]["source"])
    comp = plate(word).copy()
    for layer in layers(word):
        y, x = int(layer.y), int(layer.x)
        roi = comp[y:y + layer.h, x:x + layer.w]
        roi *= 1 - layer.rgba[..., 3:4]
        roi += layer.rgba[..., :3]
    region = boxes_mask(word, 0) > 0
    diff = np.abs(comp - src)[region] * 255
    return {"mad": float(diff.mean()), "max": float(diff.max()),
            "p999": float(np.percentile(diff, 99.9))}
