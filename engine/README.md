# Beat edit engine

Clips + one sound + your lines in, finished edit out. Built with three.js shaders and plain code. Style study: [STYLE.md](STYLE.md).

```bash
npm install
node make.mjs project.json
```

```json
{
  "style": "flash",
  "clips": "clips",
  "sound": "sound.mp3",
  "sign": "YOURNAME",
  "captions": ["i remember what you said", "so are you here", "!HUHHH?"],
  "out": "edit.mp4"
}
```

- `style`: `noir` (ref 1), `grain` (ref 2), `ember` (ref 3), `flash` (ref 4)
- `captions`: one line per sentence. `!` makes a giant title. Join words with `_` to show them together: `!SAY SAY_THAT`.
- **Caption timing:** give each line a start time, `{ "text": "i remember", "t": 0.13 }`. Tested on refs 1 and 4, words then land with a median error of 2 frames. Without start times it is 16-48 frames, which is not usable.
- Exact word times, in seconds: `{ "text": "i remember", "words": [0.13, 0.33], "end": 1.9 }`

Optional: `size` [1080,1920], `drop` (seconds), `bpm`, `intro` [{"clip":"name","at":2.0,"from":1.9}], `drop_clips` ["name", …] to force the order, `order` "files", `transitions` [...], `rawColor` true to skip the grade, `seed`, `end`.

Check before rendering: `--plan` writes the timeline only, `--frames 100,200-210 --out folder` writes single frames.

Needs Node, ffmpeg and Playwright with Chromium.
