# Style study of the four references

All 2,710 frames were viewed (ref 1: 493, ref 2: 957, ref 3: 497, ref 4: 763; all 30 fps). Frame numbers start at 1.
**Measured** = read from pixels or audio. **Conclusion** = my interpretation.

| | Ref 1 `noir` | Ref 2 `grain` | Ref 3 `ember` | Ref 4 `flash` |
|---|---|---|---|---|
| File | …2754586 | …2779003 | …2837258 | …2852918 |
| Format, length | 1:1, 16.4 s | 1:1, 31.9 s | 4:3, 16.6 s | 4:3, 25.4 s |
| Drop at | f282, 9.4 s (57 %) | f653, 21.7 s (68 %) | f263, 8.7 s (53 %) | f408, 13.6 s (53 %) |
| Tempo | 118.6 BPM | about 129–130 BPM | 154.3 BPM | 142.2 BPM |
| Shot length after the drop | 1 beat, always | 2-1-2-1-2-2-1-2-1-2 beats, then faster | 1 beat, two half-beat bursts | 1 beat, one 2-beat hold |
| Ending | cut to black, 14 f | cut to black, 40 f of music | 2-frame dim | white flash, black, glowing signature |

## 1. Structure (measured)
1. **Hook.** Refs 1 and 4 show the first word by frame 4–5. Ref 3 opens with 3 frames of its most intense close-up (it returns at f440), on a loud hit. Ref 2 opens on the scene, first caption at f64.
2. **Dialogue intro**, slow: shots hold 1–5 s and captions build word by word with the voice.
3. **Last line before the drop** is short: `ERE..?`, `HUHHH?` and `100 / MEN` are huge titles; ref 2 lets `CORNER OF YOUR HEART..` hang.
4. **Drop**, a new clip on nearly every beat, with the heaviest effects exactly on the beat.

*Conclusion:* the hook is an unfinished sentence. The drop is the answer.

## 2. Sound and cuts (measured)
- Cuts follow a **fixed beat grid**. Error against a straight line: 0.58 f, 1.35 f, 0.48 f, 0.40 f (refs 1–4).
- Cuts land about **1.4 frames after** the transient.
- Single onsets are not a reliable guide: in ref 3 only 14 % of cuts are within 1 frame of a detected onset (random points: 26 %). The engine therefore fits tempo and phase first.

## 3. Transitions, frame by frame (A = old clip, B = new clip, 0 = beat frame)
| Name | Frames | Seen at |
|---|---|---|
| `zoomInvert` | -4…-1 A zooms ×1.05, 1.20, 1.16, 1.20 per frame with blur · 0 A inverted · +1 B inverted + blurred · +2 B blurred · +3 sharp, settling | r1 282–285, 297–300, 327–330 |
| `slideInvert` | 0 B inverted with sideways blur · +1, +2 sideways blur · +3 sharp | r1 312–315, 449–452 |
| `strobe` | 0 A inverted · +1 B · +2 B inverted · +3 B | r2 679–682, 693–696, 721–724, 736–739 |
| `whip` | 3 frames out, 3 frames in: zoom, rotation, warp and curved blur, no invert | r3 273–277, 286–290, 379–383 |
| `invertHit` | 0 B inverted for one frame, then normal | r3 417, 427, 439, 462, 486 |
| `double` | 0 A inverted · +1 B inverted · +2 B | r3 404–406 |
| `flash` | A zooms ×1.04, 1.12, 1.24, 1.40 · 0, +1 white · +2 B, often with dark strobe | r4 472, 535, 598, 687 |
| `through` | A zooms straight into B, no flash | r4 419–421, 647–650, 696–700 |
| `invDouble` | -2 A inverted · -1 A · 0 B inverted · +1 B | r4 444–447, 558–561, 660–663, 710–713 |
| `bands` | -1 middle third inverted · 0 outer thirds inverted + zoom · +1 B inverted · +2 B | r4 457–460, 571–574 |
| `doors` | -6…-1 B closes in from both sides with sideways blur · 0 white | r4 402–408, 668–674 |
| `pip` | small window of B slides to the centre, holds 2–3 f, bursts on the beat | r1 307–312, r4 516–523, 617–624 |
| `soft` (intro) | last frame of A and first of B blurred | r1 162–163, 229–230, r4 58 |
| `xfade` | 9-frame dissolve, last calm moment before the drop | r2 572–580 |

## 4. Brightness flicker (measured)
- **Ref 3:** a 3-frame cycle for the whole edit, about ×0.72, ×0.95, ×1.23.
- **Ref 2:** calm intro (±2 %); after the drop random exposure per frame, plus saturation jumps.
- **Ref 4:** on selected beats the picture falls almost to black and back every 4–5 frames (f474–483: ×0.02, 0.68, 1.68, 1.32, 0.11, 0.11, 1.42, 1.76).
- **Ref 1:** none.

## 5. Filters (measured, mean RGB per brightness band)
| | shadows | dark mids | light mids | highlights | frame in deep shadow |
|---|---|---|---|---|---|
| r1 drop | 7,7,9 | 62,68,78 | 141,144,151 | 219,215,214 | 50 % |
| r2 intro | 17,13,12 | 78,62,52 | 159,132,112 | 234,215,193 | 39 % |
| r2 drop | 11,10,12 | 78,58,82 | 184,126,172 | 236,197,231 | 60 % |
| r3 intro | 23,15,15 | 113,46,30 | 174,125,107 | 226,214,204 | 77 % |
| r3 cold shots | 19,17,20 | 73,63,79 | 140,138,156 | 211,213,223 | 42 % |
| r4 intro | 7,3,3 | 91,60,50 | 171,137,123 | 225,209,201 | 72 % |
| r4 drop | 8,6,9 | 69,63,75 | 153,140,143 | 221,216,214 | 45 % |

- Refs 1, 3, 4: soft glow on highlights. Ref 2: hard sharpening, strong grain, whites fully blown (30 % of the frame).
- Ref 3 lifts black to about 10–13. Refs 1 and 4 crush to 0.
- Ref 4 vignette grows with the square of the distance: white is 251 in the centre, 216 at the side, 193 in the corner.
- Inverted frames: r1 grey-white, r2 magenta (251,98,252), r3 cyan-white, r4 deep blue (7,7,68 → 56,67,143 → 162,173,207).

## 6. Text
| | Captions | Entrance of each word | Big titles |
|---|---|---|---|
| r1 | Roboto Italic, caps, centre, white, dark shadow left-down | 1 frame stretched ×9 tall and wavy, then flickers and warps | Roboto Italic, difference blend |
| r2 | Arial Italic squeezed to about 62 %, black box, bottom centre; box opaque in part 1, about 85 % in part 2 | 2-frame horizontal slice glitch | Georgia-type serif, very tall, difference |
| r3 | Arial Italic, caps, centre, small shadow | 1–2 frames stretched over the full height, 0–2 empty frames, then text | Didone serif full frame / Calibri-type numbers, difference |
| r4 | Montserrat Medium Italic, lower case, centre, shadow | on, off, on, off, on | Georgia-type, ×4 tall, 1 liquid frame at each change, difference; signature Times with glow |

Roboto and Arial were confirmed by shape matching (0.88 and 0.79). Montserrat, Georgia and the other title fonts were matched by eye. The engine uses free equivalents: Arimo for Arial, Gelasio for Georgia, Tinos for Times, Carlito for Calibri, Playfair Display for the Didone.
**Difference blend** is why big titles turn dark on light areas. They are fully opaque, not transparent.

## 7. Which clip goes with which (68 cuts, against random pairs of the same edit)
| Property | Real cuts | Random | Chance |
|---|---|---|---|
| Detail / shot size difference | 0.346 | 0.416 | 3 % |
| Warm–cold difference | 0.063 | 0.075 | 7 % |
| Brightness difference | 0.225 | 0.201 | 10 % (more contrast) |
| Distance of the focal point | 0.125 | 0.125 | 50 % (no effect) |

*Conclusion:* neighbours share detail level and colour temperature, while brightness changes. With 68 cuts and four tests this is a tendency, not proof. Visible patterns: eye cuts to eye (r1 387→391), silhouette to eye (r1 376→383), wide to face, a new scene on nearly every cut, subject always readable.

## 8. Shot sizes and framing (measured with face and eye detection, 76 shots after the drop)
| No face found | Small face | Medium | Close-up | Eyes only |
|---|---|---|---|---|
| 42 % | 7 % | 13 % | 26 % | 12 % |

- The detector misses some stylised or shadowed faces, so the real share of faces is somewhat higher.
- None of the four drops opens on a close-up. Refs 1 and 4 end on eyes.
- Close and wide shots alternate at 53 % of the cuts (random order: 46 %, P = 0.13). A weak tendency, not proof.
- Face position does not carry over from cut to cut (distance 0.269, random 0.270).
- Refs 1, 2 and 4 squeeze the picture horizontally (estimated by eye, about ×0.56 to ×0.75), which is why faces look narrow. In 9:16 the engine uses a milder squeeze (×0.62 to ×0.82) and follows the face.

*Conclusion:* the engine never opens the drop on a close-up if it can avoid it, ends on a face or eyes, and mixes close and wide.
