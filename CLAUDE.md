# CAELUM — Logo Opening Motion

Brand opening video for **CAELUM**, a luxury power amplifier brand. The video moves through the product series from lowest to highest — **ASTRUM → AURORA → NOX → UMBRA** — and ends on the **CAELUM** brand logo.

Mood: dark, elegant, luxurious, professional corporate. Slow and controlled. Copper/rose-gold 3D embossed letters on deep dark gradient backgrounds, with thin smoke and soft golden bokeh.

Talk to the user in **Bahasa Indonesia**. Code, comments and file names stay in English.

---

## 1. Golden rules (read first)

1. **The PNGs in `motion/assets/` are the source of truth.** Never redraw, retype, trace or "improve" the letters or the emblem. Every held frame must match its source PNG.
2. **Text must read exactly:** `ASTRUM`, `AURORA`, `NOX`, `UMBRA`, `CAELUM`. No extra, missing or leftover letters during or after any transition (an earlier AI attempt produced "NROX" — this must never happen).
3. **Still frames before full render.** Always render and check the checkpoint stills (section 8) and show them to the user. Only run the full render after the user approves.
4. **Output:** MP4, H.264, 60 fps, 1920×1080, into `motion/out/`.
5. All timings, colors, smoke, bokeh and audio settings live in **one config file** (`motion/src/config.*`). No magic numbers scattered in code.
6. Deterministic output: seed every random/noise generator so re-renders are identical.

---

## 2. Folder layout

```
motion/
  assets/
    1_Astrum_end.png
    2_Aurora_end.png
    3_Nox_end.png
    4_Umbra_end.png
    5b_Caelum_final.png      # emblem + line + wordmark (final hold frame)
    Caelum_emblem.png        # emblem only, larger, centered
    Caelum_wordmark.png      # wordmark only (different proportions, see 5.3)
    fonts/
      Jost-Regular.ttf
      CenturyGothic.ttf      # user must supply (commercial font, not bundled)
  src/                       # renderer + config
  build/letters/             # extracted letter / emblem layers (generated)
  stills/                    # checkpoint PNGs for review (generated)
  out/                       # final MP4s
```

If asset files arrive with suffixes like `__1_` or `__2_`, rename them to the names above. If a font file is missing, tell the user; do not substitute silently.

---

## 3. Canvas & global settings

| Setting | Value |
|---|---|
| Resolution | 1920 × 1080 |
| Frame rate | 60 fps |
| Duration | ~50 s (3000 frames) |
| Color space | sRGB / Rec.709, 8-bit |
| Easing | smooth ease-in-out only; no bounce, no overshoot, no camera shake |

---

## 4. Color reference (measured from the source PNGs)

### 4.1 Backgrounds — radial gradient + strong vignette

All series backgrounds are a soft radial glow fading to near-black corners. On Astrum, Aurora and Nox the glow sits slightly **upper-right of center** (around x≈1300, y≈300). On Umbra the glow is **centered** behind the word. Caelum is a very even dark brown-black.

| Scene | Glow (brightest) | Mid / center | Edge (x≈100) | Corner |
|---|---|---|---|---|
| Astrum (cool charcoal) | `#2A2C2F` | `#23282B` | `#141112` | `#050909` |
| Aurora (warm brown) | `#342218` | `#311F17` | `#130F0E` | `#0A0505` |
| Nox (midnight navy) | `#29334C` | `#232E47` | `#131D31` | `#090E1B` |
| Umbra (deep dark brown, centered glow) | `#2F1B0D` | `#2C1B10` | `#070406` | `#030101` |
| Caelum (brown-black) | `#1F130F` | `#1D140E` | `#0F0A09` | `#040605` |

Background color changes between scenes are smooth crossfades.

### 4.2 Copper / rose-gold letters

| Role | Hex |
|---|---|
| Bevel shadow edge | `#8C6750` |
| Face (mid) | `#D39775` |
| Highlight | `#F7C7A2` |
| Brightest glint (Caelum) | `#F9E0B9` |

### 4.3 Atmosphere

| Element | Color |
|---|---|
| Smoke — Astrum | cool gray, ~`#9AA0A8` at 15–25% opacity |
| Smoke — Aurora | soft amber, ~`#C89A72` at 15–25% |
| Smoke — Nox | pale bluish mist, ~`#8E9BB8` at 15–25%, low in frame |
| Smoke — Umbra / Caelum | copper-lit silky strands, ~`#C08A66` at 20–35% |
| Bokeh / specks | warm gold `#E8B887` → `#F5D3A8`, mostly small, a few large soft out-of-focus discs |
| Light sweep / shine | warm white `#FFF1DE`, additive, only on copper pixels |

---

## 5. Typography & material

### 5.1 Fonts

- **Series names** (ASTRUM, AURORA, NOX, UMBRA): **Jost Regular**, uppercase, very wide tracking.
- **Brand wordmark** (CAELUM): **Century Gothic Regular**, uppercase, very wide tracking.

The fonts are documented so the letterforms are understood and so any vector rebuild can be verified. **Default approach is still to use the PNG pixels.** Only rebuild a letter from the font if extraction fails, and then the rebuilt letter must be visually indistinguishable from the PNG at 100% zoom (compare side by side in a still).

### 5.2 Material — 3D emboss (applies to every letter and the emblem)

- Copper/rose-gold metal face with a soft vertical gradient (lighter top, slightly darker bottom).
- Narrow inner bevel: highlight on the upper/left edges, darker shadow edge on the lower/right edges — light comes from the top-left.
- Raised, embossed look; no outline stroke, no hard drop shadow (at most a very faint soft shadow).
- Satin metal, not mirror chrome, not glossy gold.

### 5.3 Letter bounding boxes (px, 1920×1080, measured)

Use these to cut individual letter layers. Re-measure from the PNG if anything looks off.

| Word | Letters (x range) | y range |
|---|---|---|
| ASTRUM | A 479–593 · S 665–748 · T 822–901 · R 981–1064 · U 1144–1229 · M 1313–1441 | 475–604 |
| AURORA | A 479–588 · U 663–746 · R 833–913 · O 984–1104 · R 1185–1266 · A 1331–1441 | 477–601 |
| NOX | N 670–799 · O 901–1049 · X 1137–1248 | 460–618 |
| UMBRA | U 516–609 · M 702–841 · B 934–1018 · R 1112–1203 · A 1278–1402 | 468–609 |
| CAELUM (in `5b_Caelum_final`) | C 243–389 · A 525–669 · E 811–899 · L 1042–1117 · U 1259–1360 · M 1509–1677 | 766–874 |
| CAELUM (in `Caelum_wordmark`) | C 364–486 · A 598–718 · E 835–909 · L 1028–1091 · U 1208–1293 · M 1416–1556 | 499–578 |

**Note:** `Caelum_wordmark.png` is **not** a scaled copy of the wordmark in `5b_Caelum_final.png` (cap height ratio ≈1.37 but width ratio ≈1.20). Do not scale it into the final layout. For the final logo scene, cut the CAELUM letters from `5b_Caelum_final.png`. Use `Caelum_wordmark.png` as letterform/material reference only, unless the user asks for a standalone wordmark beat.

### 5.4 Emblem & line

| Element | `Caelum_emblem.png` (standalone) | `5b_Caelum_final.png` (final) |
|---|---|---|
| Emblem bbox | x 776–1143, y 204–874 | x 822–1098, y 204–711 |
| Emblem center | (960, 539) | (960, 458) |
| Scale standalone → final | ≈ 0.755 | — |

The emblem: a tall diamond with a central vertical line from top tip to bottom tip, a middle diamond across the widest point, and a small thin inner diamond. All lines thin, even, embossed copper.

Horizontal line (final frame only): y 714–718, x ≈556–1361, color ≈`#573F2F` at center, fading to transparent at both ends. The emblem's bottom tip touches the line.

### 5.5 Extracting layers without changing pixels

1. Crop each letter (or the emblem/line) by its bounding box + ~6 px padding.
2. Build alpha with a luminance/chroma key against the local background: copper pixels (high R, R − B > ~35) opaque, background transparent, soft edge on the bevel falloff. Estimate the local background by heavily blurring the source image with letters masked out, then derive alpha from the difference — this keeps bevel edges clean with no dark halo or visible box.
3. Save to `motion/build/letters/<word>_<index>_<letter>.png` with its original top-left position.
4. Verify: compositing all extracted letters back over the reconstructed background must match the source PNG (mean absolute difference in letter regions < 3/255). Report the number.
5. At the end of every letter transition, crossfade the cut-out letters into the **full source PNG** so held frames are exactly the original.

---

## 6. Recurring elements

- **Waveform line:** thin horizontal copper line at screen center behind the text, like an audio signal. Gentle undulating waveform on Astrum, calmer on Aurora, almost flat on Nox, flattens and fades during Nox fade-out. Becomes the straight final line under the emblem.
- **Smoke:** separate layer, above the background and **behind the letters** (except during the Umbra smoke spread, where it curls around letters). Thin, translucent, silky strands that curl like ink in water — never thick fog. Procedural (layered curl/flow noise), seeded.
- **Bokeh:** soft golden particles at multiple depths, slow drift, gentle twinkle. Sparse on Astrum, increasing toward Umbra.
- **Light sweep:** soft diagonal band of warm light gliding left→right across copper pixels only.

---

## 7. Motion timeline (60 fps)

### Part 1 — ASTRUM, AURORA, NOX: slow-motion letter transitions

Dreamy, floating, weightless. Roughly half the speed of a normal logo animation. Smoke and particles move in slow motion.

| Time (s) | Action |
|---|---|
| 0.0–1.5 | Pure black. |
| 1.5–7.5 | **ASTRUM.** Waveform line fades in and undulates. Cool-gray smoke. Letters appear left→right, ~0.25 s stagger, each: opacity 0→1, blur 20→0 px, drift up 15 px. One slow light sweep. Charcoal background. Hold matching `1_Astrum_end`. |
| 7.5–14.5 | **ASTRUM → AURORA** (shared A, U, R). S, T, M dissolve into slow copper dust with blur and upward drift. **A stays in place** (same position). **R** glides left to AURORA's first R (981→833). **U** glides left to AURORA's U (1144→663) on a soft arc slightly above R so they never overlap. New O, second R, last A form from the dust with blur-in. Background crossfades charcoal → warm brown; warm glow rises from below, smoke turns amber. Light sweep, crossfade to full `2_Aurora_end`, hold. |
| 14.5–21.5 | **AURORA → NOX** (shared O). All letters except O dissolve with blur and drift. O glows softly like a full moon, then glides from center (1044, 540) to (975, 539) and scales ×1.23 to NOX's O. Background cools to midnight navy; smoke becomes low bluish mist. N and X fade in with blur-in. Waveform almost flat. Crossfade to full `3_Nox_end`, hold. |

### Part 2 — NOX → UMBRA: smoke spread + letter-by-letter zoom in (top series)

Umbra is the highest series, so its transition is deliberately different: **no letters carried over**; Umbra is born from spreading smoke. Smooth and continuous — no hard cuts, no flashes, no shake.

| Time (s) | Action |
|---|---|
| 21.5–24.0 | **NOX fade out:** whole word fades evenly, blur 0→10 px, slight upward drift. Waveform fades. Background crossfades navy → deep dark brown with a warm glow growing at center. |
| 24.0–27.0 | **Smoke spreads** from the exact center outward to left and right along the UMBRA text line, like ink in water. Smoke color warms from pale blue-gray to copper. Golden bokeh drifts around it. |
| 25.5–32.0 | **UMBRA letters appear one by one** exactly when the smoke reaches each position: **B** → **M + R** → **U + A** (~1 s between steps). Each letter emerges from inside the smoke (strands curl around it, then thin away) with a **slow zoom in**: scale 80%→100%, blur 15→0 px, opacity 0→1 over ~2 s, soft ease-out, no overshoot. Each letter first shows a thin copper rim light, then its face lights up. Whole scene pushes in 100%→104% during the reveal. One slow, rich light sweep, then crossfade to full `4_Umbra_end` (at the pushed-in scale, centered). |
| 32.0–34.0 | Hold. Smoke curls softly around the word without covering it; bokeh floats. |

### Part 3 — UMBRA → CAELUM: smooth brand climax

| Time (s) | Action |
|---|---|
| 34.0–37.0 | UMBRA letters dissolve into copper smoke in reverse order (**U + A** → **M + R** → **B** last). Scale eases back 104%→100%. Smoke rises and gathers toward the upper center. Background stays deep brown-black. |
| 37.0–39.5 | **Emblem reveal** (from `Caelum_emblem.png`, standalone size, centered): gathered smoke thins and opens; a soft point of copper light appears at the top tip and travels down the central vertical line; the emblem is revealed by an animated mask following the light trail top→bottom, spreading outward to the diamond shapes. |
| 39.5–41.0 | Emblem glides up and scales ×0.755 into its final position (center 960, 458). As the bottom tip arrives, the horizontal line draws from center outward to both ends. |
| 41.0–43.5 | **CAELUM letters fade in one by one**, left→right C, A, E, L, U, M, ~0.35 s apart. Each: opacity 0→1 over ~1 s, blur 8→0 px, drift up 8 px, ending exactly in place. No scaling. |
| 43.5–45.0 | Crossfade to full `5b_Caelum_final`. **Shine:** one narrow diagonal band of warm light glides left→right across wordmark, line and emblem (~1.5 s, ease-in-out), copper pixels only, edges glint as it passes. |
| 45.0–48.5 | Final hold. Smoke thin, only at the frame edges; a few bokeh. Frame matches `5b_Caelum_final`. |
| 48.5–50.0 | Fade to black. |

---

## 8. Still-frame QA (mandatory before full render)

Render these frames to `motion/stills/` as PNG (name: `t<seconds>_<label>.png`), plus one contact sheet of all of them:

| Time (s) | Check |
|---|---|
| 4.0 | ASTRUM mid-appear: stagger, blur, smoke level |
| 7.0 | ASTRUM hold ≈ `1_Astrum_end` |
| 10.5 | ASTRUM→AURORA mid: A fixed, U arcs above R, no overlap |
| 14.0 | AURORA hold ≈ `2_Aurora_end` |
| 17.5 | O alone glowing, background mid-change |
| 21.0 | NOX hold ≈ `3_Nox_end`, text reads exactly "NOX" |
| 23.0 | NOX fading, warm glow starting |
| 26.0 | smoke spreading, B appearing |
| 29.0 | M + R mid-zoom |
| 33.0 | UMBRA hold ≈ `4_Umbra_end` (at 104%) |
| 38.5 | emblem light trail mid-reveal |
| 40.5 | emblem moving to final, line drawing |
| 42.5 | CAELUM letters mid-fade |
| 44.2 | shine passing |
| 47.0 | final hold ≈ `5b_Caelum_final` |

For every hold frame, report the pixel difference against its source PNG in the letter/emblem regions. Confirm visually that no frame shows wrong text. Then **stop and ask the user to approve** before rendering the full video. A short low-res preview (e.g. 960×540, 30 fps) is fine for checking motion timing if the user wants it.

---

## 9. Final render

- Render frames from the renderer and pipe them to ffmpeg (avoid writing 3000 PNGs unless needed).
- Video settings:

```
ffmpeg -y -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 60 -i - \
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p \
  -profile:v high -level 4.2 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -movflags +faststart \
  motion/out/caelum_opening_v01.mp4
```

- Increment the version suffix for each new render; never overwrite an approved version.
- Dark gradients band easily: add very light, seeded film grain/dither (≈1–2/255) before encoding.
- After rendering, verify with `ffprobe`: H.264, 1920×1080, 60 fps, expected duration.

---

## 10. Sound (optional, only if the user asks for it)

Generate a separate `motion/out/caelum_audio_v01.wav` and mux into a second file (`..._with_audio_v01.mp4`, AAC 320 kbps). Cues: soft ambient drone from Astrum growing deeper toward Nox; soft whooshes on letter moves; airy shimmer on light sweeps; drone fades nearly silent at Nox fade-out; warm swelling tone with the Umbra smoke spread; a soft resonant tone per Umbra letter building into a chord; gentle rising notes for the CAELUM letters; one deep clean sub-bass hit at the end of the shine; soft resonant tail. Dark, luxurious, minimal — no beats, no harsh sounds.

---

## 11. Don'ts

- Don't redraw or re-render text with a font unless extraction fails (and then verify against the PNG).
- Don't let letters overlap, warp, flicker or leave fragments.
- Don't let smoke cover the letters in any held frame.
- Don't use fast cuts, bounce, overshoot or camera shake.
- Don't change the colors of the source PNGs.
- Don't run the full render before the still-frame check is approved.
