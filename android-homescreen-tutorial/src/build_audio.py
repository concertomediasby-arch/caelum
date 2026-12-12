"""Generate narration clips with edge-tts and write build/timeline.json."""
import asyncio
import json
import os
import ssl
import subprocess
import sys
from pathlib import Path

import edge_tts
import edge_tts.communicate as ec

sys.path.insert(0, str(Path(__file__).parent))
import config as C  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
BUILD.mkdir(exist_ok=True)

# The session's HTTPS proxy re-terminates TLS: trust its CA bundle.
CA = os.environ.get("SSL_CERT_FILE", "/root/.ccr/ca-bundle.crt")
if os.path.exists(CA):
    ctx = ssl.create_default_context(cafile=CA)
    for name in ("SSL_CTX", "_SSL_CTX"):
        if hasattr(ec, name):
            setattr(ec, name, ctx)


def duration(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                   "-of", "csv=p=0", str(path)])
    return float(out.strip())


async def tts(text, path):
    com = edge_tts.Communicate(text, C.VOICE, rate=C.VOICE_RATE, proxy=os.environ.get("HTTPS_PROXY"))
    await com.save(str(path))


async def main():
    t = 0.0
    scenes = []
    for s in C.SCENES:
        mp3 = BUILD / f"narr_{s['id']}.mp3"
        if not mp3.exists() or "--force" in sys.argv:
            await tts(s["narr"], mp3)
        wav = BUILD / f"narr_{s['id']}.wav"
        # trim lead/trail silence and shorten long pauses to ~0.4 s
        af = ("silenceremove=start_periods=1:start_threshold=-45dB,"
              "silenceremove=stop_periods=-1:stop_duration=0.5:stop_threshold=-45dB:stop_silence=0.4,"
              "areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp3), "-af", af,
                        "-ar", "48000", "-ac", "1", str(wav)], check=True)
        d = duration(wav)
        dur = max(s["min_dur"], s["lead"] + d + s["tail"])
        scenes.append(dict(id=s["id"], start=round(t, 3), dur=round(dur, 3),
                           narr_start=round(t + s["lead"], 3), narr_dur=round(d, 3),
                           step=s["step"], title=s["title"]))
        print(f"{s['id']:6s} start {t:6.2f}  dur {dur:5.2f}  narr {d:5.2f}")
        t += dur
    tl = dict(fps=C.FPS, width=C.WIDTH, height=C.HEIGHT, total=round(t, 3),
              url=C.SITE_URL, icon_name=C.ICON_NAME, chat_name=C.CHAT_NAME, scenes=scenes)
    (BUILD / "timeline.json").write_text(json.dumps(tl, indent=2, ensure_ascii=False))
    print(f"total {t:.2f}s")


asyncio.run(main())
