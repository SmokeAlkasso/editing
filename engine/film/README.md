# Film engine for story edits (60 fps)

For edits where the clips tell a story to the lyrics, one beat per shot. Built after the Kaneki reference: "Fell in Love with a Killer".

## What the reference does (measured, 1,037 frames, 60 fps, 1:1)
- Same song as the edit: audio match 0.995. A new shot on every beat (0.61 s), one shot held for 3 beats at 13.4 s.
- Lyrics: `i` 0.38 · `fell` 0.64 · `in` 1.21 · `love` 1.68 · `WITH` 3.66 · `A` 4.04 · `KIL-` 4.31 · `KILLER` 4.89 to 5.52 s.
- Hardly any transition repeats: zoom blur, white bloom (fades over about 0.4 s), side pan, liquid melt, dive into black, inset box, half-screen panel, side doors, vertical slide, red smear.
- No inverted frames. High contrast, red kept as the accent colour.
- Captions: small italic in a black box. Titles: tall serif, neutral grey to black and white, soft shadow.

## Files
- `film.js` renderer (camera with real motion blur, colour, glow, embers, text), `moves.js` 25 transitions plus the ending, each used once
- `../film.mjs` runs it, `../ai/prep.py` cuts out and upscales only the frames that are visible
- `example/` the edit list, scene detection and settings of the Eren and Mikasa edit. Clips and music are not in this repository.

```bash
.ai/venv/bin/python ai/prep.py edl.json scenes.json src up
```
```bash
node film.mjs path/to/edit
```
`FAST=1` before the first command and `--src fast` give a quick preview without upscaling.

Upscaler: Real-ESRGAN `realesr-animevideov3` (BSD-3), converted by `ai/build_upscaler.py`.

## Smooth version
`"motion": "smooth"` in `film.json` switches to a calm set of three transition families instead of 25: `flow` (zoom that runs through the cut), `glideL` / `glideR` (both pictures slide together) and `bloom` (light), plus one `drop` flash and a fade at the end. No shaking, no jolts on the beat.

`ai/motion.py` calculates the character movement between the drawn frames for every output frame (RIFE 4.25 lite, MIT). It stores only the motion; the renderer moves the full-size frames with it. Where a movement is too wild, the drawn frame is kept.

```bash
.ai/venv/bin/python ai/motion.py edl.json film.json up
```
`REUSE=other/up` before `ai/prep.py` takes over frames that were already upscaled for an earlier version.

`blood.js`: a drop falls and hits a title on the beat, the blood spreads through the letters and runs down. Mark the title with `"blood": true` and add `"blood": {"fall": 0.38}`.

## Transitions learned from r5 to r12 (smooth version)
Set as `move` in the edit list:
- `match`: flies into the subject, goes out of focus, and the next subject appears at the same spot.
- `cutout`: the next character appears before its background. Needs masks: `.ai/venv/bin/python ai/cutout.py edl.json film.json up`. Start on a calm moment, because very fast hands are cut out badly. If no clear figure is found (for example in an extreme close-up), `match` is used instead.
- `ripple`: water rings spread from the subject and reveal the next picture.

`node film.mjs dir --from 9.8 --seconds 15.9` renders only that section, with the matching part of the song.
