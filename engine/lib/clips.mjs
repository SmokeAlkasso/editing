// Clip brain: splits footage into shots and measures what matters for matching (tone, colour temperature, detail, motion, focal point).
import { run, quantile, mean, clamp } from './dsp.mjs';
import fs from 'node:fs'; import path from 'node:path';
const VID = /\.(mp4|mov|mkv|webm|m4v|avi|gif)$/i, IMG = /\.(png|jpe?g|webp)$/i;
export const listMedia = dir => fs.readdirSync(dir).filter(f => VID.test(f) || IMG.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(f => path.join(dir, f));
export function analyzeClip(file) {
  const still = IMG.test(file), pr = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate,duration:format=duration', '-of', 'json', file]));
  const st = pr.streams[0], dur = still ? 4 : +(st.duration || pr.format.duration), w = 64, h = 48, fps = dur > 180 ? 12 : 30;
  const raw = run('ffmpeg', ['-v', 'error', ...(still ? ['-loop', '1', '-t', '0.4'] : []), '-i', file, '-an', '-vf', `fps=${fps},scale=${w}:${h}:flags=area`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']);
  const n = Math.floor(raw.length / (w * h * 3)), P = w * h, L = [], D = new Float32Array(n), C = new Float32Array(n).fill(1);
  const rowMax = new Float32Array(h), colMax = new Float32Array(w);
  for (let i = 0; i < n; i++) { const g = new Float32Array(P); for (let p = 0; p < P; p++) { const o = (i * P + p) * 3; g[p] = (.2126 * raw[o] + .7152 * raw[o + 1] + .0722 * raw[o + 2]) / 255; const y = p / w | 0, x = p % w; if (g[p] > rowMax[y]) rowMax[y] = g[p]; if (g[p] > colMax[x]) colMax[x] = g[p]; } L.push(g); }
  for (let i = 1; i < n; i++) { const a = L[i], b = L[i - 1], ma = mean(a), mb = mean(b); let s = 0, x = 0, y = 0, d = 0; for (let p = 0; p < P; p++) { d += Math.abs(a[p] - b[p]); s += (a[p] - ma) * (b[p] - mb); x += (a[p] - ma) ** 2; y += (b[p] - mb) ** 2; } D[i] = d / P; C[i] = (s + 1e-3) / (Math.sqrt(x * y) + 1e-3); }
  // letterbox / pillarbox removal: only when both sides are pure black, symmetric, and the picture that is left has a real film/TV ratio
  const edge = (m, len) => { let i = 0; while (i < len && m[i] < .035) i++; let j = 0; while (j < len && m[len - 1 - j] < .035) j++; return [i, j]; };
  const [bt, bb] = edge(rowMax, h), [bl, br] = edge(colMax, w), AR = st.width / st.height, sym = (a, b, len) => a / len > .04 && a / len < .3 && Math.abs(a - b) <= 1;
  let bars = [0, 0, 1, 1]; if (sym(bt, bb, h)) { const f = 1 - (bt + bb) / h, r = AR / f; if (r > 1.6 && r < 2.8) bars = [0, bt / h, 1, f]; } else if (sym(bl, br, w)) { const f = 1 - (bl + br) / w, r = AR * f; if (r > .5 && r < 1.5 && AR > 1.6) bars = [bl / w, 0, f, 1]; }
  const cuts = [0]; for (let i = 1; i < n; i++) { const loc = quantile(D.slice(Math.max(1, i - 6), i + 7), .5); if (C[i] < .55 && D[i] > .07 && D[i] > 2.5 * loc && i - cuts.at(-1) >= 5) cuts.push(i); } cuts.push(n);
  const shots = [];
  for (let c = 0; c + 1 < cuts.length; c++) {
    let a = cuts[c], b = cuts[c + 1]; const dark = i => { let k = 0; for (const v of L[i]) if (v > .2) k++; return k / P < .04; }; { let best = [a, a], r = a; for (let i = a; i <= b; i++) if (i === b || dark(i)) { if (i - r > best[1] - best[0]) best = [r, i]; r = i + 1; } if (best[1] - best[0] > 2) [a, b] = best; } /* keep the longest stretch that is not black: removes fades and stray poster frames */ if (b - a < (still ? 1 : cuts.length === 2 ? 2 : 6)) continue;
    const feat = i => {
      const g = L[i], hist = Float32Array.from(g).sort(); let e = 0, sx = 0, sy = 0, sw = 0, mu = mean(g), R = 0, B = 0, sat = 0;
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const p = y * w + x, q = Math.hypot(g[p + 1] - g[p - 1], g[p + w] - g[p - w]), k = (q + .15 * Math.abs(g[p] - mu)) ** 1.5; e += q; sx += k * x; sy += k * y; sw += k; }
      for (let p = 0; p < P; p++) { const o = (i * P + p) * 3; R += raw[o]; B += raw[o + 2]; sat += Math.max(raw[o], raw[o + 1], raw[o + 2]) - Math.min(raw[o], raw[o + 1], raw[o + 2]); }
      const cen = []; for (let y = Math.round(h * .12); y < h * .88; y++) for (let x = Math.round(w * .16); x < w * .84; x++) cen.push(g[y * w + x]); const cs = Float32Array.from(cen).sort(), inn = []; for (let y = Math.round(h * .24); y < h * .78; y++) for (let x = Math.round(w * .3); x < w * .7; x++) inn.push(g[y * w + x]); const ns = Float32Array.from(inn).sort(); // centre-weighted: the subject decides the grade
      const q = []; for (let k = 0; k <= 20; k++) { const at = a => a[Math.min(a.length - 1, Math.round(k / 20 * (a.length - 1)))]; q.push(.5 * at(ns) + .35 * at(cs) + .15 * at(hist)); } const pn = v => ns[Math.round((ns.length - 1) * v)], read = pn(.85) - pn(.1); let sd = 0; for (const v of g) sd += (v - mu) ** 2; sd = Math.sqrt(sd / P);
      return { luma: mu, q, fx: sx / (sw || 1) / w, fy: sy / (sw || 1) / h, warm: (R - B) / P / 255, sat: sat / P / 255, detail: e / P / (sd + .05), sd, read, lit: pn(.72) };
    };
    const s = feat(Math.min(b - 1, a + 2)), m = feat((a + b) >> 1), t = feat(Math.max(a, b - 3));
    if (m.sd < .02 && s.sd < .02) continue; // blank
    const mot = Array.from(D.slice(a + 1, b)), peak = mot.length ? a + 1 + mot.indexOf(Math.max(...mot)) : a;
    const scene = file + '#' + c, qs = []; if (!still && b - a > 2 * fps) for (let i = a + 2; i < b - 2; i += fps >> 1) qs.push([+(i / fps).toFixed(2), feat(i).q.map(v => +v.toFixed(3))]); shots.push({ qs, file, scene, still, w: st.width, h: st.height, bars, t0: a / fps, t1: still ? 4 : b / fps, motion: mean(mot), peak: peak / fps, peakV: mot.length ? Math.max(...mot) : 0, s, m, t });
    // long takes also become several short "moments" (best motion + contrast first) so the drop never has to repeat a clip
    const len = b - a, wl = Math.round(1.25 * fps); if (!still && len > 2 * fps) { const ws = []; for (let q = a + 1; q + wl < b; q += wl) { const mm = Array.from(D.slice(q + 1, q + wl)), M = feat(q + (wl >> 1)); if (M.sd < .03) continue; ws.push({ q, mm, M, v: mean(mm) * 12 + M.sd }); }
      ws.sort((x, y) => y.v - x.v).slice(0, 10).sort((x, y) => x.q - y.q).forEach(({ q, mm, M }) => shots.push({ file, scene, still, w: st.width, h: st.height, bars, win: true, t0: q / fps, t1: (q + wl) / fps, motion: mean(mm), peak: (q + 1 + mm.indexOf(Math.max(...mm))) / fps, peakV: Math.max(...mm), s: feat(q + 1), m: M, t: feat(q + wl - 2) })); }
  }
  return shots;
}
// brightness distribution of exactly the part of a take that is used
export function toneQ(s, t0, t1) { const Q = (s.qs || []).filter(([t]) => t > t0 - .3 && t < t1 + .3); return Q.length ? Q[0][1].map((_, i) => mean(Q.map(q => q[1][i]))) : s.m.q; }
// Reference tone statistic: how much of the frame is crushed to shadow / blown to light. Solve a sigmoid that puts THIS shot there.
export function solveTone(q, sh, hi, skin) {
  const at = p => { const k = clamp(p, 0, 1) * 20, i = Math.min(19, k | 0); return q[i] + (q[i + 1] - q[i]) * (k - i); };
  const share = v => { let i = 0; while (i < 20 && q[i + 1] < v) i++; return clamp((i + (v - q[i]) / Math.max(1e-3, q[i + 1] - q[i])) / 20, 0, 1); };
  const S = clamp(.65 * sh + .35 * share(.3), .12, .85), H = clamp(.65 * hi + .35 * (1 - share(.7)), .05, .6);
  let lo = at(S), up = at(1 - H); if (up - lo < .12) { const c = (up + lo) / 2; lo = c - .06; up = c + .06; }
  const k = clamp(2.58 / (up - lo), 5, 17); let m = (lo + up) / 2 + .44 / k;
  if (skin && skin[1] > .02) { const want = .8, mx = skin[1] - Math.log(want / (1 - want)) / k; const floor = at(1 - Math.min(.5, hi + .15)) - .85 / k; m = clamp(Math.min(m, Math.max(mx, floor, m - .2)), .02, 1); } // lit skin must reach the highlight range, as in all four references, but never by washing out the rest of the picture
  return { k: +k.toFixed(3), m: +m.toFixed(4) }; // logistic: .15 at lo, .7 at up
}
