"""Procedural sound for the CAELUM opening (CLAUDE.md section 10).

    python -m motion.src.audio                       -> out/caelum_audio_vXX.wav
    python -m motion.src.audio --mux out/preview_v01.mp4
                                                     -> out/preview_with_audio_v01.mp4 (AAC)

Everything is synthesised with numpy from seeded noise and sine partials.
Cue times are read from config.TIMELINE (and the derived UMBRA reveal
times), so the sound stays in sync when the animation is re-timed.
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
import wave

import numpy as np

from . import assets
from . import config as C
from . import easing as E
from . import scenes

A = C.AUDIO
SR = A["rate"]


# ---------------------------------------------------------------- helpers

def curve(tt, keys):
    """Smooth (cosine) interpolation of [(time, value)] keys at times tt."""
    ts = np.array([k[0] for k in keys], np.float64)
    vs = np.array([k[1] for k in keys], np.float64)
    i = np.clip(np.searchsorted(ts, tt, side="right") - 1, 0, len(ts) - 2)
    f = np.clip((tt - ts[i]) / (ts[i + 1] - ts[i]), 0, 1)
    return vs[i] + (vs[i + 1] - vs[i]) * (0.5 - 0.5 * np.cos(np.pi * f))


def pan_gains(p):
    """Equal-power pan, p in -1 (left) .. 1 (right)."""
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.cos(a), np.sin(a)


def x_to_pan(x, width=0.6):
    return (x / C.CANVAS["width"] * 2 - 1) * width


class Mix:
    def __init__(self, seconds):
        self.n = int(round(seconds * SR))
        self.buf = np.zeros((self.n, 2))
        self.rng = np.random.default_rng(C.SEED + 303)

    def add(self, start, mono, pan):
        """Add a mono signal at `start` seconds with a (possibly per-sample) pan."""
        i0 = int(round(start * SR))
        if i0 >= self.n:
            return
        mono = mono[: self.n - i0]
        gl, gr = pan_gains(pan if np.ndim(pan) == 0 else np.asarray(pan)[: len(mono)])
        self.buf[i0:i0 + len(mono), 0] += mono * gl
        self.buf[i0:i0 + len(mono), 1] += mono * gr

    def noise(self, n):
        return self.rng.normal(size=n)


def _spectral(x, weight):
    """Filter a signal by a magnitude response weight(freq_hz) (zero phase)."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    y = np.fft.irfft(np.fft.rfft(x) * weight(np.maximum(f, 1.0)), len(x))
    return y / (y.std() + 1e-12)


def _fade_ends(sig, seconds=0.05):
    k = min(int(seconds * SR), len(sig) // 2)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, k))
    sig[:k] *= ramp
    sig[-k:] *= ramp[::-1]
    return sig


# ---------------------------------------------------------------- sounds

def drone(mix):
    D = A["drone"]
    tt = np.arange(mix.n) / SR
    f0 = curve(tt, D["pitch_keys"])
    rate, depth = D["breath"]
    env = curve(tt, D["gain_keys"]) * (1 - depth * (0.5 + 0.5 * np.sin(2 * np.pi * rate * tt)))
    total = sum(level for _, level in D["partials"])
    for ratio, level in D["partials"]:
        for ch, sign in ((0, -1), (1, 1)):
            phase = 2 * np.pi * np.cumsum(f0 * ratio + sign * D["detune_hz"] * ratio) / SR
            mix.buf[:, ch] += level / total * np.sin(phase + mix.rng.uniform(0, 2 * np.pi)) * env


def whoosh(mix, start, end, pan_from, pan_to, gain):
    W = A["whoosh"]
    n = int((end - start) * SR)
    u = np.linspace(0, 1, n)
    band = _spectral(mix.noise(n), lambda f: np.exp(-0.5 * (np.log2(f / W["centre_hz"]) / W["octaves"]) ** 2))
    pan = pan_from + (pan_to - pan_from) * (0.5 - 0.5 * np.cos(np.pi * u))
    mix.add(start, band * np.sin(np.pi * u) ** 1.5 * gain, pan)


def shimmer(mix, start, end, gain):
    S = A["shimmer"]
    n = int((end - start) * SR)
    u = np.linspace(0, 1, n)
    tl = np.arange(n) / SR
    sig = np.zeros(n)
    for _ in range(S["partials"]):
        f = np.exp(mix.rng.uniform(np.log(S["low_hz"]), np.log(S["high_hz"])))
        tw = mix.rng.uniform(*S["twinkle_hz"])
        sig += np.sin(2 * np.pi * f * tl + mix.rng.uniform(0, 6.3)) * \
            (0.5 + 0.5 * np.sin(2 * np.pi * tw * tl + mix.rng.uniform(0, 6.3)))
    sig /= sig.std() + 1e-12
    sig += S["noise_level"] * _spectral(mix.noise(n), lambda f: 1 / (1 + (S["noise_hp_hz"] / f) ** 4))
    pan = S["pan"][0] + (S["pan"][1] - S["pan"][0]) * u          # follows the light left -> right
    mix.add(start, sig * np.sin(np.pi * u) ** 1.5 * gain, pan)


def bell(mix, start, freq, attack, decay, length, gain, pan):
    n = int(length * SR)
    tl = np.arange(n) / SR
    env = np.sin(0.5 * np.pi * np.clip(tl / attack, 0, 1)) * np.exp(-tl / decay)
    sig = sum(level * np.sin(2 * np.pi * freq * ratio * tl + mix.rng.uniform(0, 6.3))
              for ratio, level in A["bell_partials"])
    mix.add(start, _fade_ends(sig * env, 0.3) * gain, pan)


def swell(mix):
    S = A["swell"]
    tt = np.arange(mix.n) / SR
    env = curve(tt, S["gain_keys"])
    live = env > 0
    t0, t1 = np.nonzero(live)[0][[0, -1]]
    tl = tt[t0:t1 + 1]
    norm = sum(1 / h ** 2 for h in range(1, S["harmonics"] + 1)) * len(S["notes"])
    for note in S["notes"]:
        for ch, sign in ((0, -1), (1, 1)):
            sig = sum(np.sin(2 * np.pi * (note * h + sign * 0.15) * tl + mix.rng.uniform(0, 6.3)) / h ** 2
                      for h in range(1, S["harmonics"] + 1))
            mix.buf[t0:t1 + 1, ch] += sig / norm * env[t0:t1 + 1]


def sub_hit(mix, start):
    H = A["sub_hit"]
    n = int(H["length"] * SR)
    tl = np.arange(n) / SR
    f = H["pitch"][1] + (H["pitch"][0] - H["pitch"][1]) * np.exp(-tl / H["glide"])
    phase = 2 * np.pi * np.cumsum(f) / SR
    env = np.sin(0.5 * np.pi * np.clip(tl / H["attack"], 0, 1)) * np.exp(-tl / H["decay"])
    sig = (np.sin(phase) + H["second_harmonic"] * np.sin(2 * phase)) * env
    mix.add(start, _fade_ends(sig, 0.2) * H["gain"], 0.0)


def reverb(x):
    R = A["reverb"]
    n_ir = int(R["length"] * SR)
    t = np.arange(n_ir) / SR
    rng = np.random.default_rng(C.SEED + 404)
    nfft = 1 << int(np.ceil(np.log2(len(x) + n_ir)))
    out = np.empty_like(x)
    for ch in range(2):
        ir = _spectral(rng.normal(size=n_ir), lambda f: 1 / (1 + (f / R["lowpass_hz"]) ** 2)) * np.exp(-t / R["decay"])
        ir = np.concatenate([np.zeros(int(R["predelay"] * SR)), ir])[:n_ir]
        ir /= np.sqrt((ir ** 2).sum())
        out[:, ch] = np.fft.irfft(np.fft.rfft(x[:, ch], nfft) * np.fft.rfft(ir, nfft), nfft)[:len(x)]
    return out


# ---------------------------------------------------------------- score

def compose():
    """Build the whole soundtrack from the timeline. Returns float (n, 2)."""
    T = C.TIMELINE
    mix = Mix(C.CANVAS["duration"])
    drone(mix)
    swell(mix)

    # light sweeps / shine -> airy shimmer
    for name in T:
        if "sweep" in T[name]:
            shimmer(mix, *T[name]["sweep"]["window"], A["shimmer"]["gain"])

    # letter moves -> soft whooshes (panned with the letter)
    moves = [("astrum", "aurora", m) for m in T["astrum_to_aurora"]["moves"]] + \
            [("aurora", "nox", m) for m in T["aurora_to_nox"]["moves"]]
    for src, dst, m in moves:
        a, b = assets.letters(src)[m["from"]], assets.letters(dst)[m["to"]]
        if abs(a.center[0] - b.center[0]) > 20:                 # the A that stays in place is silent
            whoosh(mix, *m["window"], x_to_pan(a.center[0]), x_to_pan(b.center[0]), A["whoosh"]["gain"])

    # UMBRA: one resonant tone per letter as it is born from the smoke -> a chord
    U = A["umbra_notes"]
    for layer, start, freq in zip(assets.letters("umbra"), scenes.umbra_reveal_starts(), U["freqs"]):
        bell(mix, start + U["delay"], freq, U["attack"], U["decay"], U["length"], U["gain"], x_to_pan(layer.center[0]))

    F = T["umbra_to_caelum"]
    # UMBRA dissolves in groups -> soft whooshes
    D = F["dissolve"]
    for g, group in enumerate(D["groups"]):
        start = D["first_start"] + g * D["stagger"]
        x = np.mean([assets.letters("umbra")[i].center[0] for i in group])
        whoosh(mix, start, start + D["duration"], x_to_pan(x), x_to_pan(x) * 0.5, A["move_whoosh_gain"])
    # travelling light on the emblem, then its glide into the lock-up
    shimmer(mix, *F["reveal"]["window"], A["light_shimmer_gain"])
    whoosh(mix, *F["emblem_move"]["window"], 0.0, 0.0, A["move_whoosh_gain"])

    # CAELUM letters -> gentle rising notes
    N, L = A["caelum_notes"], F["letters"]
    for i, (layer, freq) in enumerate(zip(assets.letters("caelum"), N["freqs"])):
        bell(mix, L["first_start"] + i * L["stagger"] + N["delay"], freq,
             N["attack"], N["decay"], N["length"], N["gain"], x_to_pan(layer.center[0]))

    # end of the shine -> one deep clean sub-bass hit and a soft resonant tail
    hit = F["sweep"]["window"][1]
    sub_hit(mix, hit)
    Tl = A["tail"]
    for k, freq in enumerate(Tl["freqs"]):
        bell(mix, hit, freq, Tl["attack"], Tl["decay"], Tl["length"], Tl["gain"], (k / (len(Tl["freqs"]) - 1) - 0.5) * 0.6)

    # space, master fade with the picture, gentle limiting
    R = A["reverb"]
    out = R["dry"] * mix.buf + R["wet"] * reverb(mix.buf)
    tt = np.arange(mix.n) / SR
    out *= (1 - curve(tt, [(F["fade_out"]["window"][0], 0.0), (F["fade_out"]["window"][1], 1.0)]))[:, None]
    M = A["master"]
    ref = np.percentile(np.abs(out), 99.99)
    out = np.tanh(out * (M["soft_clip_at"] / ref))
    return out * (10 ** (M["peak_dbfs"] / 20) / np.abs(out).max())


# ---------------------------------------------------------------- files

def _next_version(base, ext):
    C.OUT_DIR.mkdir(parents=True, exist_ok=True)
    found = [int(m.group(1)) for p in C.OUT_DIR.glob(f"{base}_v*.{ext}")
             if (m := re.fullmatch(rf"{base}_v(\d+)\.{ext}", p.name))]
    return C.OUT_DIR / f"{base}_v{max(found, default=0) + 1:02d}.{ext}"


def _latest(base, ext):
    found = sorted(C.OUT_DIR.glob(f"{base}_v*.{ext}"))
    return found[-1] if found else None


def write_wav(path, audio):
    """24-bit stereo PCM with seeded TPDF dither."""
    rng = np.random.default_rng(C.SEED + 505)
    scale = 2 ** 23 - 1
    dither = rng.random(audio.shape) - rng.random(audio.shape)
    pcm = np.clip(np.round(audio * scale + dither), -scale - 1, scale).astype("<i4")
    raw = pcm.reshape(-1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(raw)


def report(audio):
    db = lambda v: 20 * np.log10(max(v, 1e-9))
    print(f"duration {len(audio) / SR:.3f}s, peak {db(np.abs(audio).max()):.1f} dBFS, "
          f"rms {db(np.sqrt((audio ** 2).mean())):.1f} dBFS")
    sections = [(0, 1.5, "black"), (1.5, 7.5, "ASTRUM"), (7.5, 14.5, "->AURORA"), (14.5, 21.5, "->NOX"),
                (21.5, 24.0, "NOX fade"), (24.0, 34.0, "UMBRA"), (34.0, 45.0, "->CAELUM"),
                (45.0, 48.5, "hold"), (49.8, 50.0, "end")]
    print("  rms by section: " + ", ".join(
        f"{name} {db(np.sqrt((audio[int(a * SR):int(b * SR)] ** 2).mean())):.0f}" for a, b, name in sections))


def mux(video, wav):
    out = video.with_name(re.sub(r"_v(\d+)\.mp4$", r"_with_audio_v\1.mp4", video.name))
    ffmpeg = os.environ.get("FFMPEG") or shutil.which("ffmpeg") or "ffmpeg"
    subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(video), "-i", str(wav),
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", A["bitrate"],
                    "-shortest", "-movflags", "+faststart", str(out)], check=True)
    return out


def main():
    ap = argparse.ArgumentParser(prog="python -m motion.src.audio", description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--mux", metavar="VIDEO", help="add the latest soundtrack to this video (new file)")
    args = ap.parse_args()

    wav = _latest("caelum_audio", "wav")
    if not args.mux or wav is None:
        audio = compose()
        wav = _next_version("caelum_audio", "wav")
        write_wav(wav, audio)
        report(audio)
        print(f"audio {wav.relative_to(C.MOTION)}")
    if args.mux:
        video = (C.MOTION.parent / args.mux) if not os.path.isabs(args.mux) else args.mux
        video = video if os.path.exists(video) else C.MOTION / args.mux
        if not os.path.exists(video):
            sys.exit(f"video not found: {args.mux}")
        out = mux(type(C.MOTION)(video), wav)
        print(f"video with audio {out.relative_to(C.MOTION)}")


if __name__ == "__main__":
    main()
