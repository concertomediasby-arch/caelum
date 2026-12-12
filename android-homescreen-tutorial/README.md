# Tutorial video: web icon to Android home screen

Vertical (1080×1920, 30 fps) tutorial with Indonesian narration showing how to add
`mawarsharon.github.io/mawarsharon` to the Android home screen via Chrome.

The phone UI is an illustration built in HTML (`src/tutorial.html`); the website page and
its icon are placeholders (the real site could not be fetched from this environment).

## Rebuild

Two variants: `full` (~83 s, with recap) and `fast` (~30 s).

```
pip install edge-tts numpy
python3 src/build_audio.py fast --force      # narration (edge-tts) + build/fast/timeline.json
node src/render.js fast stills 5.5,14.3      # optional check frames -> build/fast/stills/
node src/render.js fast video                # build/fast/video_noaudio.mp4
python3 src/mix.py fast v01                  # -> out/tutorial_ikon_homescreen_android_cepat_v01.mp4
```

Texts, captions and timing live in `src/config.py` (`SCENES`, `SCENES_FAST`). Each step's
animation in `src/tutorial.html` is timed relative to that step's tap (`tap`, `ring`).
