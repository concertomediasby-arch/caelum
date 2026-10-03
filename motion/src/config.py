"""Single source of truth for the CAELUM opening.

Every timing, color, size and effect parameter lives here. Effect code reads
from this module and contains no magic numbers of its own.

Units: times in seconds, positions in pixels of the 1920x1080 master canvas,
colors as hex strings, opacities 0..1. Blur values are Gaussian sigma in px.
"""
from pathlib import Path

# ---------------------------------------------------------------- paths

MOTION = Path(__file__).resolve().parents[1]
ASSETS = MOTION / "assets"
BUILD = MOTION / "build"
LETTERS_DIR = BUILD / "letters"
PLATES_DIR = BUILD / "plates"
STILLS_DIR = MOTION / "stills"
OUT_DIR = MOTION / "out"

# ---------------------------------------------------------------- global

SEED = 20261003

CANVAS = {"width": 1920, "height": 1080, "fps": 60, "duration": 50.0}
PREVIEW = {"width": 960, "height": 540, "fps": 30}
UHD = {"width": 3840, "height": 2160, "workers": 2}   # 4K delivery (user request); ~1 GB RAM per worker

# CLAUDE.md section 9
ENCODE = {
    "final": ["-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
              "-profile:v", "high", "-level", "4.2",
              "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
              "-movflags", "+faststart"],
    # same as final; level 5.2 is required for 3840x2160 at 60 fps. Fewer encoder
    # threads and a shorter lookahead keep x264's memory in check at 4K.
    "final_uhd": ["-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
                  "-profile:v", "high", "-level", "5.2", "-threads", "8", "-x264-params", "rc-lookahead=20",
                  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                  "-movflags", "+faststart"],
    "preview": ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
                "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                "-movflags", "+faststart"],
}

# Light seeded dither before 8-bit quantisation, to stop dark gradients banding.
GRAIN = {"amplitude": 1.5 / 255}

# ---------------------------------------------------------------- sources

SOURCES = {
    "astrum": "1_Astrum_end.png",
    "aurora": "2_Aurora_end.png",
    "nox": "3_Nox_end.png",
    "umbra": "4_Umbra_end.png",
    "caelum": "5b_Caelum_final.png",
    "emblem": "Caelum_emblem.png",
}

# Letter boxes measured in CLAUDE.md 5.3: (letter, x0, x1), inclusive px.
WORDS = {
    "astrum": {
        "source": "astrum",
        "y": (475, 604),
        "letters": [("A", 479, 593), ("S", 665, 748), ("T", 822, 901),
                    ("R", 981, 1064), ("U", 1144, 1229), ("M", 1313, 1441)],
    },
    "aurora": {
        "source": "aurora",
        "y": (477, 601),
        "letters": [("A", 479, 588), ("U", 663, 746), ("R", 833, 913),
                    ("O", 984, 1104), ("R", 1185, 1266), ("A", 1331, 1441)],
    },
    "nox": {
        "source": "nox",
        "y": (460, 618),
        "letters": [("N", 670, 799), ("O", 901, 1049), ("X", 1137, 1248)],
    },
    "umbra": {
        "source": "umbra",
        "y": (468, 609),
        "letters": [("U", 516, 609), ("M", 702, 841), ("B", 934, 1018),
                    ("R", 1112, 1203), ("A", 1278, 1402)],
    },
    "caelum": {
        "source": "caelum",
        "y": (766, 874),
        "letters": [("C", 243, 389), ("A", 525, 669), ("E", 811, 899),
                    ("L", 1042, 1117), ("U", 1259, 1360), ("M", 1509, 1677)],
        # other layers in the same source: (name, x0, y0, x1, y1) inclusive, measured.
        # The emblem's bottom tip ends at y 713; the line runs y 714-718.
        "objects": [("emblem", 822, 204, 1098, 713), ("line", 540, 714, 1380, 718)],
    },
    "emblem": {                       # standalone emblem (Caelum_emblem.png), used for the reveal
        "source": "emblem",
        "letters": [],
        "objects": [("emblem", 770, 202, 1149, 876)],
    },
}

# ---------------------------------------------------------------- extraction

EXTRACT = {
    "crop_pad": 6,            # px around each letter box when cutting
    "mask_pad": 10,           # px around letter boxes excluded from the first plate pass
    "plate_downscale": 4,     # background fill is solved at 1/4 resolution
    "plate_sigma": 12,        # Gaussian sigma (in downscaled px) of the normalised-convolution fill
    "plate_feather": 4,       # px blend between filled and original background
    "plate_grain": 1.6,       # /255 std of grain added to filled areas (measured in the sources)
    "rough_median": 15,       # median kernel (downscaled px) of the rough background estimate
    "refine_threshold": 6,    # /255 RGB distance from it that marks stroke pixels to fill
    "refine_dilate": 9,       # px dilation of that mask
    "ref_threshold": 20,      # /255 distance of a faint stroke that can still anchor edge alpha
    "noise_floor": 8,         # /255 RGB distance treated as background noise (alpha 0)
    "interior_threshold": 45, # /255 RGB distance above which a pixel can be letter interior
    "strong_threshold": 90,   # /255 distance that is opaque even on 1-2 px thin strokes
    "edge_reference_px": 5,   # window that finds the nearest interior colour for edge alpha
    "verify_max_mad": 3.0,    # /255 mean abs difference allowed in letter regions
}

# ---------------------------------------------------------------- background reference

# CLAUDE.md 4.1. The renderer uses clean plates reconstructed from the source
# PNGs (they are these gradients, measured exactly); this table is the QA reference.
BACKGROUNDS = {
    "astrum": {"glow": "#2A2C2F", "mid": "#23282B", "edge": "#141112", "corner": "#050909"},
    "aurora": {"glow": "#342218", "mid": "#311F17", "edge": "#130F0E", "corner": "#0A0505"},
    "nox":    {"glow": "#29334C", "mid": "#232E47", "edge": "#131D31", "corner": "#090E1B"},
    "umbra":  {"glow": "#2F1B0D", "mid": "#2C1B10", "edge": "#070406", "corner": "#030101"},
    "caelum": {"glow": "#1F130F", "mid": "#1D140E", "edge": "#0F0A09", "corner": "#040605"},
}

# ---------------------------------------------------------------- atmosphere

# Procedural smoke: ridged fractal noise with domain warping, evaluated on a
# fixed low-res grid (same look at every output size), animated by time only.
SMOKE = {
    "grid": (480, 270),
    "texture_size": 1024,
    "texture_band": (2, 28),      # cycles per texture kept by the FFT filter (low = long smooth curves)
    "texture_beta": 2.0,          # spectral slope (higher = smoother)
    "scale": 2.2,                 # canvas px per texel
    "drift": (3.4, -1.4),         # texels/s, the whole field slowly flows
    "warp": {"amp": 48.0, "scale": 0.5, "speed": (1.5, -1.0)},
    "detail_ratio": 1.93,
    "detail_amp": 0.3,
    # Each strand = a thin bright core + a wide soft veil: (width, sharpness, weight).
    # Cores repeat at several noise levels -> parallel silky filaments.
    "ridges": [(0.07, 1.4, 0.45), (0.5, 2.2, 0.5)],
    "core_levels": [(-0.42, 0.5), (-0.2, 0.8), (0.0, 1.0), (0.22, 0.75), (0.45, 0.45)],  # (level, weight)
    "haze": 0.12,                 # faint volume between strands (relative to strands)
    "body": {"scale": 0.35, "speed": (0.3, 0.15), "low": -0.5, "high": 1.0},
    "x_fade": 260,                # px fade at the left/right frame edges
    "upscale_blur": 2.5,          # px softening after upscaling
}

# Golden bokeh at multiple depths. Each particle has a rank in [0, 1); a scene's
# density shows the particles whose rank is below it (sparse -> dense over time).
BOKEH = {
    "count": 220,
    "margin": 80,                 # px off-screen wrap margin
    "radius": (1.1, 15.0),        # px, far -> near
    "depth_power": 2.4,           # most particles are small and far
    "alpha": (0.55, 0.08),        # additive strength, far -> near
    "disc_softness": 0.45,        # edge falloff of near discs, fraction of radius
    "colors": ("#E8B887", "#F5D3A8"),
    "speed": (2.0, 9.0),          # px/s, far -> near (slow drift)
    "direction_deg": (-120, -60), # mostly upward
    "wander": {"amp": 7.0, "freq": (0.04, 0.12)},
    "twinkle": {"depth": 0.4, "freq": (0.1, 0.35)},
    "visibility_soft": 0.05,
    "front_depth": 0.86,          # particles nearer than this are drawn over the letters
    "front_clear": {"x": (430, 1490), "y": (430, 650), "soft": 70, "strength": 0.95},
}

# Copper dust for dissolving / forming letters, sampled from letter alpha.
DUST = {
    "grains_per_px": 0.07,        # grains per fully opaque letter pixel
    "sigma": 0.9,                 # px, grain softness
    "gain": 1.3,                  # additive brightness of a grain at its peak
    "dissolve": {"delay_spread": 0.55, "top_bias": 0.35, "life": 0.45,
                 "rise": (40.0, 110.0), "spread": 36.0, "wobble": 9.0, "wobble_freq": 0.6},
    "form": {"delay_spread": 0.45, "top_bias": 0.0, "life": 0.55,
             "rise": (30.0, 80.0), "spread": 46.0, "wobble": 9.0, "wobble_freq": 0.6},
}

# Light effects (CLAUDE.md 4.3 and 6)
EFFECTS = {
    "waveform": {
        "x": (300, 1620),         # line extent, canvas px
        "y": 540,
        "color": "#C08A66",
        "core_width": 0.9,        # px sigma of the bright line
        "glow_width": 6.0,        # px sigma of its soft glow
        "glow_strength": 0.22,
        "end_fade": 260,          # px opacity fade at both ends
        "envelope_power": 1.5,    # amplitude tapers toward the ends
        # (wavelength px, speed px/s, weight, phase rad)
        "waves": [(430, 38, 1.0, 0.0), (240, -22, 0.55, 1.3), (135, 16, 0.25, 2.1)],
    },
    "sweep": {
        "color": "#FFF1DE",
        "angle_deg": 22,          # band leans right at the top
        "width": 70,              # px sigma across the band
        "strength": 0.42,
        "travel": (250, 1700),    # band centre x from -> to
        "metal_response": 0.65,   # how much brighter metal catches more light
        "metal_white": 0.85,      # luminance treated as full highlight
    },
    "glow": {
        "color": "#B8754A",
        "sigma": (520, 300),      # px
    },
    # Bloom that follows a letter's own shape (moon glow): (blur sigma px, strength)
    "bloom": {"passes": [(5.0, 0.2), (22.0, 0.4), (60.0, 0.35)]},
    # Thin copper rim light along a letter's outline (UMBRA reveal)
    "rim": {"color": "#F7C7A2", "width": 2, "softness": 0.8,
            "blur_factor": 0.2},  # rim stays crisp while its letter is still blurred
    # Travelling point of light (emblem reveal): bright core, copper halo, short trail above it
    "light_point": {"core_color": "#FFF1DE", "core_sigma": 5.0, "core_strength": 0.9,
                    "halo_color": "#E8B887", "halo_sigma": 38.0, "halo_strength": 0.3,
                    "trail_length": 150.0, "trail_sigma": 2.5, "trail_strength": 0.45},
}

# ---------------------------------------------------------------- timeline

# Each scene owns [start, end). Letter indices refer to WORDS[...]["letters"].
TIMELINE = {
    "astrum": {
        "start": 0.0,
        "end": 7.5,
        "black_until": 1.5,
        "bg_fade": {"window": (1.5, 3.5), "easing": "in_out_sine"},
        "letters": {
            "first_start": 2.0,
            "stagger": 0.25,
            "duration": 2.4,
            "easing": "out_cubic",
            "blur_from": 20.0,
            "rise": 15.0,           # px the letter drifts up while appearing
        },
        "source_lock": {"window": (5.8, 6.6), "easing": "in_out_sine"},
        "smoke": {"color": "#9AA0A8", "opacity": 0.22, "band_y": 560, "band_sigma": 190},
        "bokeh_density": 0.15,
        "waveform": {"fade": (1.8, 3.8), "amplitude": 14.0, "opacity": 0.55},
        "sweep": {"window": (4.8, 6.7), "easing": "in_out_sine"},   # done before the 7.0 s hold check
    },
    "astrum_to_aurora": {
        "start": 7.5,
        "end": 14.5,
        "bg_crossfade": {"window": (8.2, 12.6), "easing": "in_out_sine"},
        "dissolve": {                # S, T, M leave
            "letters": [1, 2, 5],
            "first_start": 7.6,
            "stagger": 0.2,
            "duration": 1.8,
            "easing": "in_out_sine",
            "blur_to": 16.0,
            "rise": 30.0,
        },
        # Carried letters glide onto their AURORA counterpart (position and size;
        # AURORA's letters are ~3% smaller). A stays in place and only settles.
        "moves": [                   # (from astrum index, to aurora index)
            {"from": 0, "to": 0, "window": (8.6, 11.4), "easing": "in_out_sine", "arc": False},
            {"from": 3, "to": 2, "window": (8.6, 11.4), "easing": "in_out_cubic", "arc": False},
            {"from": 4, "to": 1, "window": (8.8, 11.8), "easing": "in_out_cubic", "arc": True},
        ],
        "arc_clearance": 14.0,       # px kept between the arcing U and R
        "form": {                    # new O, R, A appear
            "letters": [3, 4, 5],
            "first_start": 10.4,
            "stagger": 0.35,
            "duration": 2.2,
            "easing": "out_cubic",
            "blur_from": 20.0,
            "rise": 15.0,
        },
        "source_lock": {"window": (12.9, 13.8), "easing": "in_out_sine"},
        # smoke and bokeh blend from the ASTRUM look to this one with bg_crossfade
        "smoke": {"color": "#C89A72", "opacity": 0.22, "band_y": 580, "band_sigma": 210},
        "bokeh_density": 0.26,
        "waveform": {"amplitude": 7.0, "opacity": 0.5},              # calmer; blends with bg_crossfade
        "sweep": {"window": (12.0, 13.8), "easing": "in_out_sine"},  # done before the 14.0 s hold check
        "glow": {"window": (8.2, 13.6), "x": 960, "y": (1350, 820), "strength": 0.10},  # rises from below
    },
    "aurora_to_nox": {
        "start": 14.5,
        "end": 21.5,
        "bg_crossfade": {"window": (15.4, 19.6), "easing": "in_out_sine"},
        "dissolve": {                # every letter but O, outside in
            "letters": [0, 5, 1, 4, 2],
            "first_start": 14.6,
            "stagger": 0.18,
            "duration": 1.9,
            "easing": "in_out_sine",
            "blur_to": 16.0,
            "rise": 30.0,
        },
        # O glides from AURORA's O (centre 1044, 540) onto NOX's O (975, 539), x1.24
        "moves": [{"from": 3, "to": 1, "window": (16.8, 19.6), "easing": "in_out_cubic", "arc": False}],
        "moon_glow": {               # O glows like a full moon: (time, strength) keyframes
            "keys": [(15.0, 0.0), (16.6, 1.0), (18.8, 1.0), (20.0, 0.0)],
            "easing": "in_out_sine",
        },
        "form": {                    # N and X appear
            "letters": [0, 2],
            "first_start": 18.4,
            "stagger": 0.35,
            "duration": 2.2,
            "easing": "out_cubic",
            "blur_from": 20.0,
            "rise": 15.0,
        },
        "source_lock": {"window": (20.2, 20.9), "easing": "in_out_sine"},
        "smoke": {"color": "#8E9BB8", "opacity": 0.2, "band_y": 840, "band_sigma": 140},  # low bluish mist
        "bokeh_density": 0.36,
        "waveform": {"amplitude": 1.5, "opacity": 0.4},             # almost flat
    },
    "nox_to_umbra": {
        "start": 21.5,
        "end": 34.0,
        "bg_crossfade": {"window": (21.8, 24.6), "easing": "in_out_sine"},
        "nox_fade": {"window": (21.5, 24.0), "easing": "in_out_sine", "blur_to": 10.0, "rise": 12.0},
        "waveform_fade": {"window": (21.5, 23.6), "easing": "in_out_sine"},
        "mist_fade": {"window": (22.0, 24.6), "easing": "in_out_sine"},   # NOX's low mist thins out
        "center_glow": {"keys": [(22.0, 0.0), (24.6, 0.06), (27.5, 0.03), (32.0, 0.0)],
                        "easing": "in_out_sine", "x": 960, "y": 540},
        # Smoke spreads from the exact centre outward along the text line.
        # reach = half-width (px) of the smoke front.
        "spread": {
            "x": 960,
            "reach_keys": [(24.0, 0.0), (25.5, 200.0), (26.5, 380.0), (27.5, 590.0), (29.5, 1000.0)],
            "easing": "in_out_sine",
            "soft": 120,
            "edge_boost": 0.8,       # leading edge of the smoke is denser, like ink pushing out
            "edge_width": 70,
            "body_floor": 0.65,      # strands present all along the text line
            "opacity": 0.38,
            "color_from": "#8E9BB8",
            "color_window": (24.0, 27.5),
        },
        # Each letter starts when the smoke front passes its centre + margin
        # -> B, then M + R, then U + A, about 1 s apart (derived, not hand-set).
        "reveal": {
            "reach_margin": 180.0,   # the smoke is already around a letter when it starts
            "duration": 2.0,
            "easing": "out_cubic",
            "scale_from": 0.8,
            "blur_from": 15.0,
            # times relative to the letter's start
            "rim_keys": [(0.0, 0.0), (0.5, 1.0), (1.3, 0.55), (2.3, 0.0)],
            "face_keys": [(0.0, 0.2), (0.6, 0.25), (1.9, 1.0)],
            "front_smoke_keys": [(-0.4, 0.0), (0.2, 1.0), (1.2, 0.6), (2.4, 0.0)],
            "front_smoke_radius": (120, 105),
        },
        "camera": {"window": (25.5, 32.0), "easing": "in_out_sine", "scale": (1.0, 1.04)},
        "sweep": {"window": (29.8, 32.4), "easing": "in_out_sine", "strength": 0.45, "width": 95},
        "source_lock": {"window": (31.8, 32.6), "easing": "in_out_sine"},
        "smoke": {"color": "#C08A66", "opacity": 0.3, "band_y": 545, "band_sigma": 115},
        "bokeh_density": 0.5,
    },
    "umbra_to_caelum": {
        "start": 34.0,
        "end": 50.0,
        "bg_crossfade": {"window": (34.0, 38.0), "easing": "in_out_sine"},
        "camera": {"window": (34.0, 37.0), "easing": "in_out_sine", "scale": (1.04, 1.0)},
        "dissolve": {                # reverse order: U + A, then M + R, B last
            "groups": [[0, 4], [1, 3], [2]],
            "first_start": 34.0,
            "stagger": 0.8,
            "duration": 1.6,
            "easing": "in_out_sine",
            "blur_to": 14.0,
            "rise": 30.0,
        },
        "band_fade": {"window": (34.0, 36.5), "easing": "in_out_sine"},   # UMBRA's smoke band leaves
        # copper smoke rises from each dissolving letter and gathers at the upper centre
        "gather": {
            "target": (960, 470),
            "travel": 2.4,           # s from a letter's dissolve start to the target
            "easing": "in_out_sine",
            "radius": (110, 170),
            "letter_keys": [(0.0, 0.0), (0.5, 1.0), (2.4, 0.8), (3.6, 0.0)],   # relative to dissolve start
            "cloud_radius": (260, 300),
            "cloud_keys": [(35.4, 0.0), (36.8, 1.0), (37.6, 0.9), (38.8, 0.0)],  # thins and opens for the emblem
            "opacity": 0.34,
            "body_floor": 0.6,
        },
        # emblem (standalone) revealed by a mask following a point of light top -> bottom,
        # spreading from the central line out to the diamonds
        "reveal": {
            "window": (37.4, 39.4),
            "easing": "in_out_sine",
            "spread": 0.35,          # how much later the outer diamonds reveal than the centre line
            "soft": 0.08,
            "light_keys": [(37.2, 0.0), (37.6, 1.0), (38.9, 1.0), (39.5, 0.0)],
        },
        "emblem_move": {"window": (39.4, 40.5), "easing": "in_out_cubic"},   # x0.76 into the final lock-up
        # starts as the emblem's bottom tip arrives (< 0.5 px from its final place), so they never cross
        "line": {"window": (40.4, 41.6), "easing": "out_cubic", "x": 960, "half_length": 440, "soft": 40},
        "letters": {                 # C A E L U M
            "first_start": 41.0,
            "stagger": 0.35,
            "duration": 0.9,
            "easing": "out_cubic",
            "blur_from": 8.0,
            "rise": 8.0,
        },
        "source_lock": {"window": (43.5, 44.1), "easing": "in_out_sine"},
        "sweep": {"window": (43.5, 45.0), "easing": "in_out_sine",          # the shine: narrow, glinting
                  "width": 30, "strength": 0.75, "metal_response": 0.85, "travel": (150, 1800)},
        "edge_smoke": {"window": (39.0, 42.0), "edge_only": (0.55, 1.05), "opacity": 0.26},
        "bokeh": {"window": (38.0, 45.0), "density": 0.14},                # a few
        "fade_out": {"window": (48.5, 50.0), "easing": "in_out_sine"},
        "smoke": {"color": "#C08A66", "opacity": 0.34, "band_y": 540, "band_sigma": 120},
    },
}

# ---------------------------------------------------------------- sound (CLAUDE.md section 10)

# Dark, luxurious, minimal: no beats, no harsh sounds. Cue times come from
# TIMELINE (and the derived UMBRA reveal times), so sound follows any re-timing.
AUDIO = {
    "rate": 48000,
    "bitrate": "320k",
    # ambient drone: root pitch sinks from ASTRUM to NOX, nearly silent at NOX fade-out
    "drone": {
        "pitch_keys": [(0.0, 55.0), (7.5, 55.0), (14.5, 43.65), (21.5, 36.71), (50.0, 36.71)],  # A1 -> F1 -> D1
        "gain_keys": [(1.5, 0.0), (4.5, 0.22), (14.5, 0.26), (21.5, 0.30), (24.0, 0.03), (30.0, 0.0)],
        "partials": [(1.0, 1.0), (2.0, 0.5), (3.0, 0.18), (4.0, 0.07), (6.0, 0.03)],  # (ratio, level)
        "detune_hz": 0.12,       # L/R detune per partial -> slow beating, stereo width
        "breath": (0.07, 0.15),  # slow amplitude LFO (Hz, depth)
    },
    "whoosh": {"centre_hz": 700, "octaves": 0.9, "gain": 0.045, "pan_width": 0.6},
    "shimmer": {"low_hz": 3000, "high_hz": 9000, "partials": 14, "twinkle_hz": (2.0, 6.0),
                "noise_hp_hz": 5000, "noise_level": 0.5, "gain": 0.05, "pan": (-0.7, 0.7)},
    "swell": {                   # warm tone with the UMBRA smoke spread
        "notes": [73.42, 110.0, 146.83, 174.61],          # D2 A2 D3 F3
        "harmonics": 8,
        "gain_keys": [(23.5, 0.0), (27.5, 0.15), (33.5, 0.15), (36.5, 0.05), (38.5, 0.0)],
    },
    "bell_partials": [(1.0, 1.0), (2.0, 0.35), (3.0, 0.12), (4.07, 0.05)],
    # one resonant tone per UMBRA letter (U M B R A), together a Dm9 chord
    "umbra_notes": {"freqs": [261.63, 220.0, 146.83, 174.61, 329.63], "delay": 0.3,
                    "attack": 0.25, "decay": 5.0, "length": 9.0, "gain": 0.11},
    # gentle rising notes for C A E L U M
    "caelum_notes": {"freqs": [293.66, 329.63, 349.23, 440.0, 523.25, 587.33], "delay": 0.1,
                     "attack": 0.08, "decay": 2.2, "length": 5.0, "gain": 0.07},
    "light_shimmer_gain": 0.035,  # the travelling point of light on the emblem
    "move_whoosh_gain": 0.035,    # emblem glide, UMBRA dissolve groups
    "sub_hit": {"pitch": (52.0, 36.0), "glide": 0.12, "attack": 0.01, "decay": 1.2,
                "length": 4.0, "gain": 0.5, "second_harmonic": 0.15},
    "tail": {"freqs": [73.42, 110.0, 146.83, 220.0, 349.23], "attack": 0.4, "decay": 3.5,
             "length": 6.0, "gain": 0.06},
    "reverb": {"length": 3.2, "decay": 0.9, "predelay": 0.02, "lowpass_hz": 6000, "wet": 0.3, "dry": 0.85},
    "master": {"soft_clip_at": 0.7, "peak_dbfs": -1.0},
}

# ---------------------------------------------------------------- QA

# CLAUDE.md section 8. (time, label)
CHECKPOINTS = [
    (4.0, "astrum_appear"),
    (7.0, "astrum_hold"),
    (10.5, "astrum_to_aurora"),
    (14.0, "aurora_hold"),
    (17.5, "o_glow"),
    (21.0, "nox_hold"),
    (23.0, "nox_fade"),
    (26.0, "smoke_spread"),
    (29.0, "m_r_zoom"),
    (33.0, "umbra_hold"),
    (38.5, "emblem_reveal"),
    (40.5, "emblem_move"),
    (42.5, "caelum_letters"),
    (44.2, "shine"),
    (47.0, "final_hold"),
]

QA = {
    # hold time -> word whose source PNG the frame must match
    "holds": {7.0: "astrum", 14.0: "aurora", 21.0: "nox", 33.0: "umbra", 47.0: "caelum"},    "logo_components": {"caelum": 1},   # emblem + line form one connected copper shape
    "also_extract": {"caelum": ["emblem"]},
    "hold_max_mad": 3.0,           # /255 on letter pixels
    "uncovered_max": 4.0,          # /255 inside opaque letter pixels (dither only)
    "copper_threshold": 40,        # /255 RGB distance from the clean plate = letter pixel
    "min_component_area": 30,      # px; smaller specks are ignored, larger ones count
    "overlap_sample_fps": 60,
}

CONTACT_SHEET = {"thumb_width": 640, "columns": 3, "label_height": 34, "gap": 8,
                 "background": "#111111", "text": "#DDDDDD"}
