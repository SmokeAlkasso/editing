// Audio brain: onsets, tempo + phase (a rigid beat grid), and the drop.
// The four references cut on a fixed grid (0.4-1.4 frame error), NOT on single onsets, so the grid is what we fit.
import { decodeAudio, fft, mean, quantile, clamp, FPS } from './dsp.mjs';
export const CUT_LAG = 1.4; // frames: measured on the references, cuts sit just after the transient
export const beatFrame = t => Math.round(t * FPS + CUT_LAG);
export function analyzeAudio(file, opt = {}) {
  const { sr, x } = decodeAudio(file), N = 1024, hopS = 0.01, hop = Math.round(sr * hopS), n = Math.floor(x.length / hop);
  const win = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), bins = N / 2, hz = sr / N;
  let prev = new Float64Array(bins); const flux = new Float64Array(n), low = new Float64Array(n), lowFlux = new Float64Array(n), rms = new Float64Array(n), voice = new Float64Array(n);
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let t = 0; t < n; t++) {
    let e = 0; for (let i = 0; i < N; i++) { const v = x[t * hop - N / 2 + i] || 0; re[i] = v * win[i]; im[i] = 0; e += v * v; }
    fft(re, im); const cur = new Float64Array(bins); let f = 0, l = 0, lf = 0, vo = 0;
    for (let k = 1; k < bins; k++) {
      const m = Math.hypot(re[k], im[k]), h = k * hz; cur[k] = Math.log1p(50 * m); const d = Math.max(0, cur[k] - prev[k]); f += d;
      if (h < 150) { l += m * m; lf += d; } if (h > 250 && h < 3500) vo += m * m;
    }
    flux[t] = f; low[t] = Math.sqrt(l); lowFlux[t] = lf; rms[t] = Math.sqrt(e / N); voice[t] = Math.sqrt(vo); prev = cur;
  }
  const dur = x.length / sr, avg = (a, s, e) => mean(a.slice(Math.max(0, s | 0), Math.min(n, e | 0)));
  // --- drop: the biggest sustained jump in bass + loudness, refined to the strongest transient beside it
  let drop = opt.drop;
  if (drop == null) {
    const bL = quantile(low, .5) * .15 + 1e-3, bR = quantile(rms, .5) * .15 + 1e-4; let best = -1, bt = 0;
    for (let t = 150; t < n - 200; t += 2) {
      if (t < n * .2 || t > n * .85) continue;
      const jl = Math.log((avg(low, t, t + 300) + bL) / (avg(low, t - 300, t) + bL)), jr = Math.log((avg(rms, t, t + 300) + bR) / (avg(rms, t - 300, t) + bR));
      const s = jl + jr; if (s > best) { best = s; bt = t; }
    }
    const A = Math.max(0, bt - 60), B = Math.min(n, bt + 100), mf = Math.max(...flux.slice(A, B)), ml = Math.max(...lowFlux.slice(A, B));
    let p = bt, pv = -1; for (let t = A; t < B; t++) { const s = flux[t] / mf + lowFlux[t] / ml - Math.abs(t - bt) * .002; if (s > pv) { pv = s; p = t; } }
    drop = p * hopS;
  }
  // --- tempo: autocorrelation of flux after the drop, then a fine comb fit of period + phase
  const a = Math.round(drop / hopS), b = n - 20, mxF = quantile(flux, .99), mxL = quantile(lowFlux, .99) || 1, q = Array.from({ length: b - a }, (_, i) => flux[a + i] / mxF + .7 * lowFlux[a + i] / mxL), mu = mean(q), cap = quantile(q, .98); const c = q.map(v => Math.min(v, cap) - mu);
  const ac = l => { let s = 0; for (let i = 0; i + l < c.length; i++) s += c[i] * c[i + l]; return s / (c.length - l); }, a0 = ac(0) || 1;
  const cand = []; for (let bpm = 75; bpm <= 200; bpm += .5) { const l = 6000 / bpm, v = L => { const i = Math.floor(L), f = L - i; return ac(i) * (1 - f) + ac(i + 1) * f; }; const s = (v(l) + .6 * v(2 * l) + .4 * v(4 * l)) / a0 - .18 * Math.abs(Math.log2(bpm / 137)); cand.push([s, bpm]); }
  cand.sort((u, v) => v[0] - u[0]); let bpm = opt.bpm || cand[0][1];
  const smooth = i => { let s = 0; for (let k = -2; k <= 2; k++) s += (c[i + k] || 0) * [.4, .8, 1, .8, .4][k + 2]; return s; };
  let bb = [-1e9, bpm, 0]; const span = opt.bpm ? .004 : .02;
  for (let r = -span; r <= span; r += .00025) { const P = 6000 / (bpm * (1 + r)); for (let ph = 0; ph < P; ph += .5) { let s = 0, k = 0; for (let t = ph; t < c.length; t += P) { s += smooth(Math.round(t)); k++; } s /= k; const near = Math.min(ph, P - ph) / P; s *= 1 - .35 * near; if (s > bb[0]) bb = [s, bpm * (1 + r), ph]; } }
  // regression pass: pull every beat to its local transient, refit a straight line (removes slow drift)
  { let P = 6000 / bb[1], ph = bb[2];
    for (const reach of [6, 4, 3]) { let sw = 0, sk = 0, st = 0, skk = 0, skt = 0; for (let k = 0; ph + k * P < c.length; k++) { const g = ph + k * P; let bi = 0, bv = -1; for (let d = -reach; d <= reach; d++) { const v = smooth(Math.round(g) + d); if (v > bv) { bv = v; bi = Math.round(g) + d; } } const w = Math.max(0, bv); sw += w; sk += w * k; st += w * bi; skk += w * k * k; skt += w * k * bi; }
      const den = sw * skk - sk * sk; if (den > 0) { const P2 = (sw * skt - sk * st) / den; if (Math.abs(P2 / P - 1) < .012) { ph = (st - P2 * sk) / sw; P = P2; } } }
    bb[1] = 6000 / P; bb[2] = ph; }
  bpm = bb[1]; const period = 60 / bpm; let first = drop + bb[2] * hopS; if (bb[2] * hopS > period * .5) first -= period;
  const beats = []; for (let t = first; t < dur - .05; t += period) beats.push(+t.toFixed(4));
  // --- onsets (used for captions, not for cuts)
  const on = []; for (let i = 3; i < n - 3; i++) { const w = flux.slice(Math.max(0, i - 40), i + 40), th = quantile(w, .5) + .5 * Math.sqrt(mean(w.map(v => v * v)) - mean(w) ** 2); let m = true; for (let k = -3; k <= 3; k++) if (flux[i + k] > flux[i]) m = false; if (m && flux[i] > th * 1.2) on.push({ t: i * hopS, s: flux[i] }); }
  // where the music ends (tail is black)
  let end = n - 1; const lr = quantile(rms, .9); while (end > 0 && rms[end] < lr * .22) end--;
  const per = k => Math.round(1 / FPS / hopS * k), env = (arr) => { const o = []; for (let f = 0; f < dur * FPS; f++) o.push(+avg(arr, f * 100 / FPS, f * 100 / FPS + per(1) + 1).toFixed(4)); return o; };
  return { file, dur, bpm: +bpm.toFixed(2), period, drop, first, beats, onsets: on, end: end * hopS, env: { rms: env(rms), low: env(low), voice: env(voice) } };
}
