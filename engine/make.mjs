#!/usr/bin/env node
// node make.mjs project.json [--plan] [--frames 10,20-30] [--out file]
import fs from 'node:fs'; import path from 'node:path'; import { analyzeAudio } from './lib/audio.mjs'; import { analyzeClip, listMedia } from './lib/clips.mjs'; import { plan } from './lib/plan.mjs'; import { PRESETS } from './lib/presets.mjs'; import { render } from './lib/render.mjs';
const [, , pf, ...rest] = process.argv, opt = k => { const i = rest.indexOf('--' + k); return i < 0 ? null : rest[i + 1] ?? true; }; if (!pf) { console.log('usage: node make.mjs project.json [--plan] [--frames 10,20-30] [--out file]'); process.exit(1); }
const base = path.dirname(path.resolve(pf)), P = JSON.parse(fs.readFileSync(pf)), at = p => path.resolve(base, p), preset = structuredClone(PRESETS[P.style]); if (!preset) throw new Error('style must be one of ' + Object.keys(PRESETS));
for (const k of ['caption', 'title', 'sign']) Object.assign(preset[k], P[k + 'Style'] || {}); Object.assign(preset, P.tune || {}); const [W, H] = P.size || preset.size;
const A = analyzeAudio(at(P.sound), P); console.log(`sound: ${A.bpm} BPM, drop at ${A.drop.toFixed(2)}s, ${A.dur.toFixed(1)}s long`);
const files = Array.isArray(P.clips) ? P.clips.map(at) : listMedia(at(P.clips)), shots = files.flatMap(analyzeClip); console.log(`clips: ${files.length} files, ${shots.length} usable shots`); if (!shots.length) throw new Error('no usable shots');
const T = plan(P, A, shots, preset, W, H); console.log('plan:', JSON.stringify(T.report));
const out = path.resolve(opt('out') || at(P.out || 'edit.mp4')), tmp = path.join(base, '.work-' + path.basename(pf, '.json')); fs.writeFileSync(at(path.basename(pf, '.json') + '.timeline.json'), JSON.stringify(T, null, 1)); if (rest.includes('--plan')) process.exit(0);
let frames = opt('frames'); if (frames) { frames = frames.split(',').flatMap(s => { const [a, b] = s.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; }); fs.mkdirSync(out, { recursive: true }); }
await render(T, preset, at(P.sound), out, tmp, { frames }); fs.rmSync(tmp, { recursive: true, force: true }); console.log('done:', out);
