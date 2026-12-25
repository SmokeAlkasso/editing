// Edit brain: turns audio + shots + text into a frame-exact timeline.
import { beatFrame } from './audio.mjs'; import { solveTone, toneQ } from './clips.mjs'; import { focusPath, alignWords } from './ai.mjs';
import { mean, quantile, clamp, rng, FPS } from './dsp.mjs';
const Z = a => { const m = mean(a), s = Math.sqrt(mean(a.map(v => (v - m) ** 2))) || 1; return v => (v - m) / s; };
const syl = w => Math.max(1, (w.toLowerCase().replace(/e\b/, '').match(/[aeiouyäöü]+/g) || []).length) + .5;
export function plan(P, A, shots, preset, W, H) {
  const seed = P.seed ?? 7, R = rng(seed), F = t => beatFrame(t), drop = F(A.drop), tail = P.sign && preset.sign.where === 'outro' ? Math.max(preset.tail, preset.sign.len) : preset.sign.where === 'outro' ? 8 : preset.tail, endT = P.end ?? Math.min(A.end + .2, A.dur - tail / FPS);
  // ---- slots on the grid
  const bf = k => F(A.first + k * A.period);
  let k = 0, cuts = [drop], i = 0; const pat = P.beatPattern || preset.beatPattern, k0 = Math.round((A.drop - A.first) / A.period);
  while (true) { k += pat[i % pat.length]; i++; const f = bf(k0 + k); if (f / FPS > endT + A.period * .4 || f / FPS > A.dur - .1) break; cuts.push(f); if (cuts.length > 400) break; }
  if (cuts.length < 3) cuts = [drop, Math.round((drop + endT * FPS) / 2), Math.round(endT * FPS)];
  const last = cuts.at(-1), N = Math.min(last + tail, Math.floor(A.dur * FPS));
  const slots = cuts.slice(0, -1).map((a, j) => ({ a, b: cuts[j + 1], beats: pat[j % pat.length] }));
  // ---- intro slots: cut on the strongest hits near even spacing (refs hold 2-5 s per intro shot)
  const introN = Array.isArray(P.intro) ? P.intro.length : clamp(Math.round(drop / 85), 1, 8), ic = [0];
  for (let j = 1; j < introN; j++) { const tgt = drop * j / introN; let bi = Math.round(tgt), bs = -1; for (const o of A.onsets) { const f = F(o.t); if (Math.abs(f - tgt) < 22 && f - ic.at(-1) > 20 && drop - f > 20) { const s = o.s * (1 - Math.abs(f - tgt) / 40); if (s > bs) { bs = s; bi = f; } } } ic.push(bi); } ic.push(drop); if (Array.isArray(P.intro)) P.intro.forEach((q, j) => { if (j && q.from != null) ic[j] = Math.round(q.from * FPS); }); // explicit intro cut times win
  // ---- features
  const zm = Z(shots.map(s => s.motion)), zd = Z(shots.map(s => Math.log(s.m.detail + .01))), zw = Z(shots.map(s => s.m.warm)), zl = Z(shots.map(s => s.m.luma)), zc = Z(shots.map(s => s.m.sd));
  const len = s => s.t1 - s.t0, ze = Z(slots.map(s => mean(A.env.rms.slice(s.a, s.b))));
  // readability: the subject must be lit and separated from its background at the start, middle and end of the moment
  const murk = s => (s.size ? .45 : 1) * [s.s, s.m, s.t].reduce((c, f) => c + 2.6 * clamp((.3 - f.lit) / .3, 0, 1) ** 1.3 + 1.6 * clamp((.22 - f.read) / .22, 0, 1), 0);
  const faces = shots.some(s => s.size > 0), big = s => (s.size || 0) >= 3; // shot size from face / eye detection
  const introPick = [];
  if (Array.isArray(P.intro)) for (const q of P.intro) { const name = typeof q === 'string' ? q : q.clip, at = q.at ?? 0; const c = shots.filter(s => s.file.includes(name)); if (!c.length) throw new Error('intro clip not found: ' + name); introPick.push({ s: c.find(s => at >= s.t0 && at < s.t1) || c[0], at: q.at }); }
  else { const used = new Set(); for (let j = 0; j < introN; j++) { const need = (ic[j + 1] - ic[j]) / FPS; let b = null, bs = 1e9; shots.forEach((s, x) => { if (used.has(x) || s.win) return; const c = murk(s) + Math.max(0, need - len(s)) * 2.2 - (s.size >= 2 ? 1.2 : 0) + 3 * clamp(toneQ(s, s.t0, s.t0 + need)[13] - .55, 0, .4) + /* white captions need a darker middle */ zm(s.motion) * .7 + zd(Math.log(s.m.detail + .01)) * .3 + (j ? .5 * Math.abs(zw(s.m.warm) - zw(introPick[j - 1].s.m.warm)) : 0); if (c < bs) { bs = c; b = x; } }); if (b == null) b = 0; if (shots.length > introN + slots.length) used.add(b); introPick.push({ s: shots[b] }); } }
  // ---- drop: beam search. Pair weights follow what the 4 references actually do (n=68 cuts): neighbours share colour temperature
  // and detail level, brightness contrasts slightly. Focal-point continuity was NOT above chance there, so it stays a light tie-breaker.
  const unary = (s, j) => { const S = slots[j], n = (S.b - S.a) / FPS; let c = murk(s) - .25 * zc(s.m.sd) + .3 * Math.abs(clamp(ze(mean(A.env.rms.slice(S.a, S.b))), -2, 2) - clamp(zm(s.motion), -2, 2)) + Math.max(0, n * .45 - len(s)) * 6;
    if (S.beats < 1) c -= .5 * zm(s.motion); if (j === 0) c -= .5 * zm(s.motion) + .4 * zc(s.m.sd); if (faces) c += [.15, -.05, -.25, -.45, -.45][s.size]; if (faces && j === 0 && big(s)) c += .9; // refs: 38 % close-ups, none of the drops opens on one
    if (j === slots.length - 1) c += .4 * zm(s.motion) - .3 * zc(s.m.sd) + (faces ? [1.2, .4, -.5, -1.8, -2.1][s.size] : 1.1 * zd(Math.log(s.m.detail + .01))); return c; };
  const pair = (p, q) => .9 * Math.abs(zw(p.t.warm) - zw(q.s.warm)) + .7 * Math.abs(zd(Math.log(p.t.detail + .01)) - zd(Math.log(q.s.detail + .01))) - .3 * Math.min(2, Math.abs(zl(p.t.luma) - zl(q.s.luma))) + .8 * Math.hypot(p.t.fx - q.s.fx, p.t.fy - q.s.fy) + (p.file === q.file && Math.abs(p.t0 - q.t0) < 3 ? 1.2 : 0) + (faces ? (big(p) === big(q) ? .3 : 0) + (!p.size && !q.size ? .35 : 0) : 0);
  const pinned = P.drop_clips || [];
  let beam = [{ c: 0, seq: [] }];
  for (let j = 0; j < slots.length; j++) { const nx = []; const pin = pinned[j]; for (const b of beam) shots.forEach((s, x) => { if (pin ? !s.file.includes(pin) || s.win : !s.win && len(s) > 2) return; const uses = b.seq.filter(y => y === x).length, prev = b.seq.at(-1), rec = b.seq.slice(-3).reduce((c, y, q, a) => c + (shots[y].scene === s.scene ? [3.2, 1.4, .7][a.length - 1 - q] : 0), 0) + .25 * b.seq.filter(y => shots[y].scene === s.scene).length; // refs change scene on every cut if (prev === x && shots.length > 1 && !pin) return;
      nx.push({ c: b.c + unary(s, j) + (prev != null ? pair(shots[prev], s) : 0) + uses * 5 + (pin ? 0 : rec) + (introPick.some((p, n) => p.s.file === s.file && s.t0 < p.s.t0 + (ic[n + 1] - ic[n]) / FPS && s.t1 > p.s.t0) ? 1.5 : 0) + (P.order === 'files' && prev != null && x < prev ? 6 : 0), seq: [...b.seq, x] }); }); nx.sort((u, v) => u.c - v.c); beam = nx.slice(0, 120); if (!beam.length) throw new Error('no clip fits slot ' + j); }
  const seq = beam[0].seq;
  // ---- timeline
  const T = { W, H, fps: FPS, N, drop, last, seed, shots: [], cuts: [], texts: [], beats: A.beats.map(F) };
  const used = {}, add = (s, a, b, kind, at) => {
    const n = (b - a) / FPS, L = len(s), pre = kind === 'drop' ? .98 : 1; let d = Math.min(n, Math.max(.05, L - .07)); const u = (used[shots.indexOf(s)] = (used[shots.indexOf(s)] || 0) + 1);
    let st = at != null ? at : kind === 'drop' ? clamp(s.peak - .3 * d + (u - 1) * d * .8, s.t0 + .03, Math.max(s.t0 + .03, s.t1 - d - .04)) : clamp(s.t0 + .02 + (u - 1) * n, s.t0, Math.max(s.t0, s.t1 - d - .04)); if (at != null) d = Math.max(.1, Math.min(n, s.t1 - at - .03));
    const foc = focusPath(s, Math.min(1, (W / H) / (s.w * s.bars[2] / (s.h * s.bars[3]) * preset.squeeze))).map(([t, x, y]) => [+(t - st).toFixed(3), x, y]);
    const lens = preset.lens, tn = P.rawColor ? null : solveTone(toneQ(s, st, st + d), lens.sh, lens.hi, s.skin);
    T.shots.push({ a, b, kind, file: s.file, still: s.still, bars: s.bars, w: s.w, h: s.h, st, d, foc, size: s.size, vel: kind === 'drop' && d > .2 ? .7 : 0, tone: tn, cold: preset.tintCold ? +clamp((.03 - s.m.warm) / .07, 0, 1).toFixed(2) : 0 }); };
  if (preset.hook) { const h = faces ? shots.filter(s => s.win || len(s) <= 2).reduce((m, s) => (s.size * 1.2 + zc(s.m.sd) - murk(s)) > (m.size * 1.2 + zc(m.m.sd) - murk(m)) ? s : m) : shots.reduce((m, s) => (zd(Math.log(s.m.detail + .01)) * -.4 + zc(s.m.sd) + zm(s.motion) * .1) > (zd(Math.log(m.m.detail + .01)) * -.4 + zc(m.m.sd) + zm(m.motion) * .1) ? s : m); add(shots[seq.at(-1)] === undefined ? h : h, 0, preset.hook, 'drop'); ic[0] = preset.hook; T.cuts.push({ f: preset.hook, type: 'hard' }); }
  introPick.forEach((p, j) => { add(p.s, ic[j], ic[j + 1], 'intro', p.at); if (j) T.cuts.push({ f: ic[j], type: preset.introCut }); });
  if (preset.xfadeLast && introPick.length > 1) T.cuts.at(-1).type = 'xfade';
  seq.forEach((x, j) => add(shots[x], slots[j].a, slots[j].b, 'drop'));
  const mix = P.transitions || preset.mix;
  slots.forEach((s, j) => { let type = j === 0 && preset.dropCut ? preset.dropCut : mix[(preset.dropCut ? j - 1 : j) % mix.length]; const L = s.b - s.a, Lp = j ? slots[j - 1].b - slots[j - 1].a : 99; if ((type === 'pip' || type === 'doors') && Lp < 9) type = 'invertHit'; if (Lp < 7 && (type === 'whip' || type === 'zoomInvert')) type = 'hard';
    const c = { f: s.a, type, v: R() }; c.dark = !!preset.darkAt && j > 0 && preset.darkAt.includes((j - 1) % mix.length); T.cuts.push(c); });
  T.cuts.push({ f: last, type: preset.endFlash ? 'endFlash' : 'black' });
  // ---- text
  const lines = (Array.isArray(P.captions) ? P.captions : String(P.captions || '').split(/\n|\|/)).map(l => typeof l === 'string' ? { text: l } : l).filter(l => l.text?.trim());
  if (lines.length) {
    const vo = A.env.voice.slice(0, drop), th = quantile(vo, .9) * .22, on = A.onsets.map(o => F(o.t)).filter(f => f < drop), act = vo.map(v => v > th ? 1 : 0), lim = drop - 2;
    const words = []; lines.forEach((l, li) => { const big = /^!/.test(l.text.trim()), ws = l.text.trim().replace(/^!/, '').split(/\s+/); ws.forEach((w, wi) => words.push({ w, li, wi, big, sy: syl(w) + (wi === ws.length - 1 ? .8 : 0), t: l.words?.[wi] ?? (wi === 0 ? l.t : undefined) })); });
    const cum = []; let c = 0; for (let f = 0; f < lim; f++) { c += act[f] || 0; cum.push(c); } const inv = q => { let f = 0; while (f < lim - 1 && cum[f] < q) f++; return f; };
    if (P.heard && words.some(w => w.t == null)) { const al = alignWords(words.map(w => w.w.replace(/_/g, ' ')), P.heard.filter(h => h.t < lim / FPS)); words.forEach((w, i) => { if (w.t == null && al[i] != null) w.t = al[i]; }); }
    const fixed = words.map(w => w.t != null ? Math.round(w.t * FPS) : null), total = words.reduce((s, w) => s + w.sy, 0); let acc = 0, pv = -9;
    const anchor = (idx) => { let l = idx; while (l >= 0 && fixed[l] == null) l--; let r = idx; while (r < words.length && fixed[r] == null) r++; return [l, r]; };
    words.forEach((w, x) => { let f; if (fixed[x] != null) f = fixed[x]; else { const [l, r] = anchor(x), q0 = l >= 0 ? cum[Math.min(lim - 1, fixed[l])] : 0, q1 = r < words.length ? cum[Math.min(lim - 1, fixed[r])] : c, s0 = l >= 0 ? words.slice(l, x).reduce((s, w) => s + w.sy, 0) : acc, s1 = l >= 0 || r < words.length ? words.slice(Math.max(0, l), r).reduce((s, w) => s + w.sy, 0) : total; f = inv(q0 + (q1 - q0) * s0 / s1 + 1); const nr = on.reduce((m, o) => Math.abs(o - f) < Math.abs(m - f) ? o : m, -99); if (Math.abs(nr - f) <= 4) f = nr; }
      f = Math.max(f, pv + 3); pv = f; w.f = Math.min(f, lim); acc += w.sy; });
    lines.forEach((l, li) => { const ws = words.filter(w => w.li === li), nx = words.find(w => w.li === li + 1), big = ws[0].big; const e0 = l.end != null ? Math.round(l.end * FPS) : Math.min((nx ? nx.f : big ? drop : drop - 2), ws.at(-1).f + (big ? 60 : 32));
      T.texts.push({ kind: big ? 'title' : 'caption', words: ws.map(w => ({ w: w.w.replace(/_/g, ' '), f: w.f })), end: e0 }); });
  }
  if (P.sign) { const s = preset.sign, a = s.where === 'outro' ? last + 1 : s.intro ? Math.round(drop * .35) : cuts[Math.min(4, cuts.length - 2)]; T.texts.push({ kind: 'sign', words: [{ w: P.sign, f: a }], end: a + s.len }); }
  T.report = { bpm: A.bpm, dropFrame: drop, slots: slots.length, clipsUsed: new Set(seq).size, momentsAvailable: shots.filter(s => s.win || len(s) <= 2).length, introCuts: ic };
  return T;
}
