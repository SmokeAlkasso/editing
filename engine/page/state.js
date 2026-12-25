// Pure frame -> state logic. Offsets are frames relative to the cut frame c (the beat). Each case cites the frames it was read from.
export const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const curve = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, u] = pts[i - 1], [b, v] = pts[i]; return Math.exp(Math.log(u) + (Math.log(v) - Math.log(u)) * (x - a) / (b - a)); } return pts.at(-1)[1]; };
const RAMP = new Set(['zoomInvert', 'strobe', 'whip', 'flash', 'through']);
const SMALL = [[-1, 1.12], [0, 1.09], [1, 1.05], [2, 1.02], [4, 1]];
// first frame where the incoming shot is the main image, per type
export const LAND = { zoomInvert: 1, slideInvert: 0, strobe: 1, hard: 0, whip: 0, invertHit: 0, double: 1, flash: 0, through: 1, invDouble: 0, bands: 1, doors: 0, pip: 0, pipGrey: 2, soft: 0, xfade: 0, black: 0, endFlash: 0 };
export function frameState(f, T, P) {
  const cuts = T.cuts, S = T.shots; let i = 0; while (i < S.length - 1 && f >= S[i].b + LAND[cuts[i].type]) i++;
  const cin = i > 0 ? cuts[i - 1] : null, cout = cuts[i], oi = cin ? f - cin.f : 1e3, oo = f - cout.f;
  const pose = (k, x, extra = {}) => { // continuous pose of shot k at (float) frame x
    const s = S[k], ci = k > 0 ? cuts[k - 1] : null, co = cuts[k]; let z = 1 + P.push * cl((x - s.a) / (s.b - s.a), 0, 1), r = 0, w = 0, dx = 0, dy = 0;
    if (co && RAMP.has(co.type)) { const u = x - co.f; z *= curve(P.out, u); if (co.type === 'whip') { const p = cl((u + 3) / 3, 0, 1); r += P.rot * p * p * (co.v > .5 ? 1 : -1); w += P.warp * p; } if (co.v > .66 && u > -4) dy += .05 * cl((u + 4) / 4, 0, 1) ** 2; else if (co.v < .33 && u > -4) dx -= .05 * cl((u + 4) / 4, 0, 1) ** 2; }
    if (co?.type === 'bands' && x > co.f - .5) z *= 1.9; if (co?.type === 'invDouble' && x > co.f - 1.6) z *= 1.08;
    if (ci) { const u = x - ci.f - LAND[ci.type], t = ci.type; if (['zoomInvert', 'strobe', 'whip', 'through'].includes(t)) z *= curve(P.into, u); else if (['flash', 'bands', 'invDouble', 'doors', 'pip', 'pipGrey'].includes(t)) z *= curve(SMALL, u); if (t === 'whip') { const p = cl(1 - (u + 1) / 4, 0, 1); r -= P.rot * p * p * (ci.v > .5 ? 1 : -1); w += P.warp * p; } }
    return { z, r, w, dx, dy };
  };
  const layer = (k, o = {}) => { const h = o.shut ?? .5, a = pose(k, f - h), b = pose(k, f + h); return { k, a, b, dir: o.dir || [0, 0], inv: o.inv || 0, band: o.band || 0, exp: 1, gain: 1, grey: o.grey || 0, src: srcTime(S[k], f) }; };
  const R = { A: null, B: null, comp: null, flash: 0, black: 0 };
  const type = cin?.type;
  // ----- incoming side (offset oi from last cut)
  let A = layer(i);
  if (cin) {
    if (type === 'zoomInvert') { if (oi === 1) A = layer(i, { inv: 1, shut: .9, dir: [.03, .03] }); else if (oi === 2) A = layer(i, { shut: .8, dir: [.02, .015] }); }           // r1 283-285
    else if (type === 'slideInvert') { if (oi === 0) A = layer(i, { inv: 1, dir: [.2, 0] }); else if (oi <= 2) A = layer(i, { dir: [oi === 1 ? .15 : .12, 0] }); }          // r1 312-314, 449-451
    else if (type === 'strobe') { if (oi === 2) A = layer(i, { inv: 1 }); }                                                                                              // r2 679-682, 693-696
    else if (type === 'invertHit') { if (oi === 0) A = layer(i, { inv: 1 }); }                                                                                           // r3 417, 427, 439, 462, 486
    else if (type === 'double') { if (oi === 1) A = layer(i, { inv: 1 }); }                                                                                              // r3 404-405
    else if (type === 'flash') { if (oi <= 1) R.flash = oi === 1 && cin.v > .55 ? .6 : 1; }                                                                              // r4 472, 523, 535, 598
    else if (type === 'invDouble') { if (oi === 0) A = layer(i, { inv: 1, dir: [.02, .02] }); }                                                                          // r4 444-447, 660-663
    else if (type === 'bands') { if (oi === 1) A = layer(i, { inv: 1, dir: [.03, 0] }); }                                                                                // r4 457-460, 571-574
    else if (type === 'doors' || (type === 'pip' && P.flicker === 'dark')) { if (oi <= 1) R.flash = type === 'pip' && oi === 1 ? .6 : 1; }                               // r4 408, 674, 624
    else if (type === 'pip') { if (oi === 0) A = layer(i, { inv: 1, dir: [.14, 0] }); else if (oi <= 2) A = layer(i, { dir: [.12, 0] }); }                               // r1 312
    else if (type === 'pipGrey') { if (oi === 3) A = layer(i, { inv: 1 }); }                                                                                             // r3 263-267
    else if (type === 'soft') { if (oi === 0) A = layer(i, { dir: [.045, .045], shut: .9 }); }                                                                           // r1 163, 230; r4 58
    else if (type === 'through' && oi <= 2) A = layer(i, { shut: .8 });
    if (type === 'xfade' && oi < P.xfadeLast) { R.B = A; A = layer(i - 1); R.comp = { mode: 'xfade', t: (oi + 1) / (P.xfadeLast + 1) }; }                                 // r2 572-580
  }
  // ----- outgoing side (offset oo to next cut)
  const n = i + 1 < S.length ? i + 1 : -1, ot = cout.type;
  if (ot === 'zoomInvert' && oo === 0) A = layer(i, { inv: 1, shut: .7 });
  if (ot === 'strobe' && oo === 0) A = layer(i, { inv: 1, shut: .1 });
  if (ot === 'double' && oo === 0) A = layer(i, { inv: 1 });
  if (ot === 'soft' && oo === -1) A = layer(i, { dir: [.03, .03] });
  if (ot === 'invDouble' && oo === -2) A = layer(i, { inv: 1 }); if (ot === 'invDouble' && oo === -1) A = layer(i, { dir: [.03, .02] });
  if (ot === 'bands') { if (oo === -1) A = layer(i, { band: 1, shut: .01 }); if (oo === 0) A = layer(i, { band: 2, dir: [.02, .02], shut: .01 }); }
  if (ot === 'black' && oo === -1) A = layer(i, { dir: [.012, .02] });
  if (n > 0) {
    if (ot === 'doors' && oo >= -6 && oo < 0) { R.B = layer(n, { dir: [.02 + .03 * (oo + 6), 0] }); R.comp = { mode: 'doors', w: [.985, .955, .915, .81, .56, .27][oo + 6] }; }     // r4 402-407, 668-673
    if (ot === 'pip') { const flat = P.flicker === 'dark'; const KF = flat ? [[-7, .98, .5, .125, .1], [-6, .62, .5, .125, .09], [-5, .53, .5, .125, .03], [-4, .5, .5, .125, 0], [-3, .51, .5, .135, .0], [-2, .5, .5, .22, .05], [-1, .5, .5, .5, .12]] : [[-5, .62, .82, .18, 0], [-4, .62, .82, .18, 0], [-3, .5, .84, .18, 0], [-2, .5, .5, .185, .02], [-1, .51, .5, .19, .03]]; const q = KF.find(q => q[0] === oo); if (q) { R.B = layer(n, { dir: [q[4], 0] }); R.comp = { mode: 'pip', x: q[1], y: q[2], s: q[3], soft: q[4] }; } } // r4 516-523, 617-623; r1 307-311
    if (ot === 'pipGrey') { if (oo === 0) A = layer(i, { inv: 1 }); if (oo === 1) { A = layer(i); A.a.z *= 1.28; A.b.z *= 1.28; R.B = layer(n, { grey: 1 }); R.comp = { mode: 'pip', x: .5, y: .5, s: .25, soft: 0 }; } }
  }
  if (ot === 'black' && oo >= 0) R.black = 1; if (ot === 'endFlash' && oo >= 0) { R.flash = [1, .6][oo] || 0; R.black = oo >= 2 ? 1 : 0; }
  if (P.tail <= 5 && ot === 'black') { if (oo >= -2) { A.gain = [.7, .4][oo + 2] ?? 0; } }                                                                                 // r3 496-497
  // ----- exposure flicker
  const kind = S[i].kind, j = hash(f, 3, T.seed) - .5;
  if (P.flicker === 'tri') { const g = [.72, .95, 1.23][(f + (hash(Math.floor(f / 14), 9) * 3 | 0)) % 3] + j * .12; const h = kind === 'drop' ? 1 + (g - 1) * .8 : g; A.exp = 1 + (h - 1) * .12; A.gain *= 1 + (h - 1) * .72; if (R.B) { R.B.exp = A.exp; R.B.gain = A.gain; } }          // r3: 3-frame cycle
  if (P.flicker === 'film' && kind === 'drop') { A.exp = 1 + j * .42; A.satJ = 1 + (hash(f, 8) - .5) * .9; }                                                              // r2: random per frame
  if (P.flicker === 'dark' && cin?.dark && kind === 'drop') { const hit = ['flash', 'pip', 'doors'].includes(type), o = oi - (hit ? 2 : LAND[type]); if (o >= 0) { const g = (hit ? [.04, .62, 1.25, 1.18, .12, .12, 1.15, 1.25, .5, 1, .1, .5] : [.95, 1.25, 1.3, .16, .26, 1.1, 1.35, 1, .05, 1, 1.3])[o] ?? 1; if (g > 1) A.exp = g; else A.gain = g; } }  // r4 474-483, 424-430
  R.A = A; R.i = i; return R;
}
export function srcTime(s, f) { const n = s.b - s.a; let u = cl((f - s.a) / Math.max(1, n), 0, 1); if (s.vel) u = u + s.vel * Math.sin(2 * Math.PI * u) / (2 * Math.PI); return u * s.d; } // fast-slow-fast velocity
export function textState(f, T, P) {
  const out = []; for (let q = 0; q < T.texts.length; q++) {
    const t = T.texts[q], st = P[t.kind]; if (f < t.words[0].f - (t.kind === 'caption' && st.mode === 'slice' ? 0 : 0) || f >= t.end) { if (!(t.kind === 'title' && st.fade && f >= t.end && f < t.end + st.fade)) continue; }
    const vis = t.words.filter(w => w.f <= f), lastw = vis.at(-1), since = f - lastw.f, nx = t.words[vis.length], next = nx ? nx.f - f : t.end - f, r = hash(f, q, T.seed), r2 = hash(f, q + 50, T.seed);
    let text = vis.map(w => w.w).join(' '); if (st.upper) text = text.toUpperCase(); if (st.lower) text = text.toLowerCase();
    const o = { kind: t.kind, st, text, x: st.x ?? .5, y: st.y ?? .5, sy: 1, sx: 1, wave: 0, slice: 0, blur: 0, op: 1, seed: f, glowBox: 0 };
    if (t.kind === 'caption') {
      if (st.mode === 'stretch1') { if (since === 0) { o.sy = 9.5; o.wave = .5; } else if (since > 1 && next > 1 && r < st.blink) continue; else if (since > 1 && r2 < st.warp) o.slice = .5; else if (since === 1) o.skew = .06; }      // r1 24, 29, 135
      if (st.mode === 'stretchFull') { if (since <= 1) { o.sy = 60; } else if (since === 2 && r < .7) continue; else if (r2 < st.blink) continue; }                                                                    // r3 28-29, 104-107
      if (st.mode === 'slice') { if ((since <= 1 && vis.length > 1) || (next === 1 && nx)) o.slice = 1; }                                                                                                            // r2 79-80, 295-296
      if (st.mode === 'blink') { if (since === 1 || since === 3) continue; o.x += (r - .5) * st.jitter * 2; o.y += (r2 - .5) * st.jitter * 2; }                                                                          // r4 10-14
    } else if (t.kind === 'title') {
      o.text = st.upper ? lastw.w.toUpperCase() : lastw.w; if (P.title.pop === 'liquid' && vis.length > 1 && t.pairs) o.text = text;
      if (st.pop === 'stretch' && since === 0) { o.sy = 2.45; o.wave = .15; } if (st.pop === 'liquid' && ((since === 0 && vis.length > 1) || (next === 1 && t.end < T.drop - 1))) { o.wave = 1; o.blur = .8; }                                       // r1 264; r4 330, 351, 377
      if (since > 1 && next > 1 && r < st.blink) continue; if (f >= t.end) o.op = 1 - (f - t.end + 1) / (st.fade + 1);
    } else { const e = f - t.words[0].f, L = t.end - t.words[0].f; if (st.where === 'outro') { if (e === 1 || e === 3) continue; if (e <= 4) { o.dirblur = 1; } o.op = cl((L - e) / 9, 0, 1); } else if (e > 1 && r < st.blink) continue; if (e === 0 && st.where !== 'outro') { o.sy = 3; o.wave = .3; } }   // r4 738-762; r1 346-351
    out.push(o);
  } return out;
}
