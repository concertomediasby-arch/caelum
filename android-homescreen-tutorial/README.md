# Tutorial video: web icon to Android home screen

Vertical (1080×1920, 30 fps) tutorial with Indonesian narration showing how to add
`mawarsharon.github.io/mawarsharon` to the Android home screen via Chrome.

The phone UI is an illustration built in HTML (`src/tutorial.html`); the website page and
its icon are placeholders (the real site could not be fetched from this environment).

## Rebuild

```
pip install edge-tts numpy
python3 src/build_audio.py --force       # narration (edge-tts, id-ID-GadisNeural) + build/timeline.json
node src/render.js stills 15.5,49.1      # optional check frames -> build/stills/
node src/render.js video                 # build/video_noaudio.mp4
python3 src/mix.py tutorial_ikon_homescreen_android_v01.mp4   # narration + taps + pad, mux -> out/
```

Texts, captions and timing live in `src/config.py`; on-screen event times are in the
`TAPS`, `RINGS` and `CAM` tables of `src/tutorial.html`.
