"""Mix narration, tap clicks and a soft ambient pad, then mux with the rendered video."""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import config as C  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
VARIANT = sys.argv[1] if len(sys.argv) > 1 else "full"
BUILD = ROOT / "build" / VARIANT
SR = 48000
rng = np.random.default_rng(7)


def read_wav(path):
    with wave.open(str(path)) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def db(x):
    return 10 ** (x / 20)


def tap_sound():
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    env = np.exp(-t * 90)
    s = 0.6 * np.sin(2 * np.pi * 1900 * t) * env + 0.4 * rng.standard_normal(n) * np.exp(-t * 220)
    return s / np.abs(s).max()


def pad(total):
    n = int(total * SR)
    t = np.arange(n) / SR
    out = np.zeros(n, np.float32)
    # gentle Fmaj9 cluster with slow swells
    for i, f in enumerate([174.61, 220.0, 261.63, 329.63, 392.0]):
        lfo = 0.6 + 0.4 * np.sin(2 * np.pi * (0.05 + 0.013 * i) * t + i)
        out += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)) * lfo
    out /= np.abs(out).max()
    fade = np.minimum(1, np.minimum(t / 2.0, (total - t) / 2.5)).clip(0)
    return out * fade


def main():
    tl = json.loads((BUILD / "timeline.json").read_text())
    taps = json.loads((BUILD / "taps.json").read_text())
    total = tl["total"]
    mix = np.zeros(int(total * SR) + SR, np.float32)
    for s in tl["scenes"]:
        v = read_wav(BUILD / f"narr_{s['id']}.wav") * db(C.NARR_GAIN_DB)
        i = int(s["narr_start"] * SR)
        mix[i:i + len(v)] += v
    ts = tap_sound() * db(C.TAP_GAIN_DB)
    for t in taps:
        i = int(t * SR)
        mix[i:i + len(ts)] += ts
    p = pad(total) * db(C.PAD_GAIN_DB)
    mix[:len(p)] += p
    mix = mix[:int(total * SR)]
    peak = np.abs(mix).max()
    if peak > 0.95:
        mix *= 0.95 / peak
    out = BUILD / "audio.wav"
    with wave.open(str(out), "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    print("audio", out, f"{total:.2f}s peak {peak:.2f}")

    ver = sys.argv[2] if len(sys.argv) > 2 else "v01"
    final = ROOT / "out" / f"{tl['out']}_{ver}.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(BUILD / "video_noaudio.mp4"), "-i", str(out),
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-shortest", "-movflags", "+faststart", str(final)], check=True)
    print("video", final)


main()
