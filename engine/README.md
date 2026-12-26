# Beat edit engine

Clips + one sound in, finished 9:16 edit out. Built with three.js shaders and plain code. Style study: [STYLE.md](STYLE.md) and [STYLE2.md](STYLE2.md).

## Setup (once)
```bash
npm install
```
```bash
./setup-ai.sh
```
The second command adds Whisper (caption timing) and face / eye detection, about 1.7 GB in `.ai/`. The engine also runs without them, but then captions need your own times and close-ups are not recognised. Needs Node, Python 3, ffmpeg and Playwright with Chromium.

## Make an edit
Put your clips in a folder and write a `project.json`:
```json
{ "clips": "clips", "sound": "sound.mp3" }
```
**1. Compare the four styles** (ranking with reasons, plus a picture of your clips in every style):
```bash
node make.mjs project.json --styles
```
**2. Render** with the style you chose (`"style": "flash"` in the project file):
```bash
node make.mjs project.json
```

## Options
| Key | Meaning | Default |
|---|---|---|
| `style` | `noir` (ref 1), `grain` (ref 2), `ember` (ref 3), `flash` (ref 4), `auto` | `auto` |
| `size` | `[1080,1920]`, `[1080,1080]`, `[1440,1080]` … | 9:16 |
| `sign` | signature | `SMOKE` |
| `captions` | left out: taken from the voice. Or your own lines; the times still come from the voice. `!` makes a giant title, `_` keeps words together: `"!SAY SAY_THAT"`. `false`: none | from the voice |
| `language` | language of the voice, for example `"ja"` or `"de"` | detected |
| `intro` | `[{"clip":"name","at":2.0,"from":1.9}]` | chosen |
| `drop_clips` | `["name", …]` forces the order after the drop | chosen |
| `drop`, `bpm`, `end` | seconds / tempo, if the detection is wrong | detected |
| `transitions`, `seed`, `rawColor`, `ai` | own transition order, other random values, no grade, `false` = no helpers | |

`--plan` writes only the timeline, `--frames 100,200-210 --out folder` only single frames.

Always read the captions before publishing: Whisper can mishear words, above all under loud music. Measured on the four references: 102 of 103 words found, median timing error 3 frames (0.1 s), 94 % within 10 frames. Wrong or late words can be fixed with exact times: `{ "text": "i remember", "words": [0.13, 0.33], "end": 1.9 }`.

Start here for a new edit: [DEFAULTS.md](DEFAULTS.md).

## Story edits
For edits told along the lyrics, with 25 different transitions at 60 fps: [film/README.md](film/README.md).

## Third-party parts
Real-ESRGAN anime model (BSD-3), RIFE 4.25 lite (MIT), anime-seg character cutout (Apache-2.0), 
faster-whisper and its model (MIT), deepghs anime face detector (MIT), anime eye detector (OpenRAIL), deepghs real face detector (no license stated on its page), three.js (MIT), fonts under open licenses. The models are downloaded by the setup script and are not part of this repository.
