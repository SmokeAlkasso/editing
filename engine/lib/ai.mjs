// Optional helpers (setup-ai.sh): Whisper word times and face / eye detection. Everything still works without them.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url'; import { run } from './dsp.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PY = path.join(ROOT, '.ai/venv/bin/python');
export const hasAI = () => fs.existsSync(PY) && fs.existsSync(path.join(ROOT, '.ai/models/anime_face.onnx'));
const tmp = n => path.join(os.tmpdir(), `bee-${process.pid}-${n}`);
export function transcribe(file, lang = 'auto', end) { const o = tmp('w.json'); run(PY, [path.join(ROOT, 'ai/words.py'), file, o, lang, ...(end ? [end.toFixed(2)] : [])], { stdio: ['ignore', 'pipe', 'pipe'] }); const r = JSON.parse(fs.readFileSync(o)); fs.rmSync(o); return r; }
export function addFaces(shots) {
  const jobs = []; shots.forEach((s, i) => { const L = s.t1 - s.t0, ts = s.still ? [0] : [s.t0 + Math.min(.08, L * .1), s.t0 + L / 2, s.t1 - Math.min(.12, L * .15)]; s._t = ts; ts.forEach((t, k) => jobs.push({ id: i + '_' + k, size: [s.w, s.h], ...(s.still ? { image: s.file } : { file: s.file, t }) })); });
  const a = tmp('j.json'), b = tmp('f.json'); fs.writeFileSync(a, JSON.stringify(jobs)); run(PY, [path.join(ROOT, 'ai/faces.py'), a, b], { stdio: ['ignore', 'pipe', 'pipe'] }); const R = JSON.parse(fs.readFileSync(b)); fs.rmSync(a); fs.rmSync(b);
  const by = Object.fromEntries(R.map(r => [r.id, r]));
  shots.forEach((s, i) => { const [bx, by_, bw, bh] = s.bars, fix = q => ({ x: (q.x + q.w / 2 - bx) / bw, y: (q.y + q.h / 2 - by_) / bh, w: q.w / bw, h: q.h / bh, p: q.p, lo: q.lo, hi: q.hi });
    s.size = 0; s.look = s._t.map((t, k) => { const r = by[i + '_' + k], F = r.faces.map(fix).sort((u, v) => v.w * v.h * v.p - u.w * u.h * u.p), E = r.eyes.map(fix), ew = Math.max(0, ...E.map(e => e.w)), f = F[0]; let z = 0, pts = [];
      if (ew > .17) { z = 4; const w = E.filter(e => e.w > ew * .5); pts = [{ x: w.reduce((c, e) => c + e.x, 0) / w.length, y: w.reduce((c, e) => c + e.y, 0) / w.length, w: ew }]; }
      else if (f) { z = f.h > .42 ? 3 : f.h > .2 ? 2 : 1; pts = F.filter(g => g.w * g.h > .45 * f.w * f.h).slice(0, 2); } else if (E.length) { z = 3; pts = [E[0]]; }
      s.size = Math.max(s.size, z); return { t, z, pts }; }); delete s._t; const fb = s.look.flatMap(l => l.pts).filter(q => q.hi != null && q.h > .15 && q.p > .5); if (fb.length) s.skin = [Math.min(...fb.map(q => q.lo)), fb.reduce((c, q) => c + q.hi, 0) / fb.length]; });
}
export const SIZES = ['no face', 'small face', 'medium', 'close-up', 'eyes'];
// Where the 9:16 window should sit, as [seconds from shot start, x, y] keys. `vis` = share of the source width that stays visible.
export function focusPath(s, vis) {
  const L = s.look; let K = (L || []).filter(l => l.pts.length).map(l => { const [a, b] = l.pts; const both = b && Math.abs(a.x - b.x) + (a.w + b.w) / 2 < vis * .92; return [l.t, both ? (a.x + b.x) / 2 : a.x, both ? (a.y + b.y) / 2 : a.y]; });
  if (!K.length) K = [s.s, s.m, s.t].map((f, i) => [s.t0 + (s.t1 - s.t0) * i / 2, .5 + (f.fx - .5) * 1.3, .5 + (f.fy - .5) * .6]);
  const xs = K.map(k => k[1]), spread = Math.max(...xs) - Math.min(...xs); if (spread < .09) { const m = xs.reduce((a, b) => a + b) / xs.length; K = [[K[0][0], m, K.reduce((c, k) => c + k[2], 0) / K.length]]; } return K.map(k => k.map(v => +v.toFixed(4)));
}
// Match the user's own words to what Whisper heard, in order; unmatched words are filled in by the planner.
const norm = w => w.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return 1 - d[a.length][b.length] / Math.max(a.length, b.length, 1); };
export function alignWords(mine, heard) {
  const n = mine.length, m = heard.length, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), sim = (i, j) => { const v = lev(norm(mine[i]), norm(heard[j].w)); return v > .55 ? v : -1; };
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const v = sim(i, j); D[i][j] = Math.max(D[i + 1][j], D[i][j + 1], v > 0 ? v + D[i + 1][j + 1] : 0); }
  const o = new Array(n).fill(null); let i = 0, j = 0; while (i < n && j < m) { const v = sim(i, j); if (v > 0 && Math.abs(D[i][j] - v - D[i + 1][j + 1]) < 1e-9) { o[i] = heard[j].t; i++; j++; } else if (D[i + 1][j] >= D[i][j + 1]) i++; else j++; } return o;
}
// Captions straight from the voice: one thought per line, long ones split at the longest pause; the end of the last line before the drop becomes the giant title.
export function autoCaptions(tr, drop) {
  const W = tr.lines.flatMap(l => l.words).filter(w => w.p > .25 && w.t < drop - .05), L = []; let cur = [];
  W.forEach((w, i) => { const p = W[i - 1]; if (cur.length && (w.t - p.e > .45 || /[.!?…]$/.test(p.w) || (/,$/.test(p.w) && cur.length > 1))) { L.push(cur); cur = []; } cur.push(w); }); if (cur.length) L.push(cur);
  const size = l => l.reduce((c, w) => c + w.w.length + 1, 0), split = l => { if (l.length < 4 || (l.length <= 6 && size(l) <= 30)) return [l]; let b = 1, bs = -9; for (let i = 2; i <= l.length - 2; i++) { const s = (l[i].t - l[i - 1].e) * 4 - Math.abs(i / l.length - .5) * 1.2; if (s > bs) { bs = s; b = i; } } return [...split(l.slice(0, b)), ...split(l.slice(b))]; };
  let title = null; const e = L.at(-1); if (e && drop - e.at(-1).e < 2.2) { const k = e.length <= 2 ? e.length : e.at(-1).w.replace(/\W/g, '').length < 5 ? 2 : 1; title = e.splice(e.length - k, k); if (!e.length) L.pop(); } const S = L.flatMap(split);
  const mk = (l, big, end) => ({ text: (big ? '!' : '') + l.map((w, i) => w.w.replace(/,$/, '').replace(i === l.length - 1 ? /\.$/ : /$^/, '')).join(' '), words: l.map(w => w.t), end });
  return [...S.map((l, i) => mk(l, false, Math.min(drop, l.at(-1).e + .7, S[i + 1]?.[0].t ?? 1e9, title && i === S.length - 1 ? title[0].t : 1e9))), ...(title ? [mk(title, true, drop)] : [])];
}
