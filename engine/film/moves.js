// 25 different transitions plus the ending. u = seconds relative to the beat. out/in return camera changes, mix/fx return shader values.
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), P = (u, a, b) => cl((u - a) / (b - a)), eo = x => 1 - (1 - x) ** 3, eo5 = x => 1 - (1 - x) ** 5, ei = x => x * x * x, ei2 = x => x * x, io = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, lz = (x, m) => Math.exp(x * Math.log(m)), dec = (u, k) => u < 0 ? 0 : Math.exp(-u / k);
// ---- smooth set: three families whose speed runs through the cut without a break
const S5 = x => x * x * x * (x * (6 * x - 15) + 10), HW = .2, phi = u => S5(P(u, -HW, HW)), glide = d => ({ pre: .2, post: .2, sh: 1.7, mode: 20, dir: d, out: u => ({ x: -d * phi(u) }), in: u => ({ x: d * (1 - phi(u)) }), mix: u => phi(u) });
const bloom = (col, top, len = .46) => ({ pre: .06, post: .06, sh: 1, out: u => ({ z: 1 + .07 * S5(P(u, -.3, .1)) }), in: u => ({ z: 1 + .1 * (1 - eo(P(u, -.08, .55))) }), mix: u => S5(P(u, -.06, .06)), fx: u => ({ flash: u < 0 ? top * S5(P(u, -.15, 0)) : top * (1 - P(u, 0, len)) ** 2.4, col }) });
export const SMOOTH = {
  flow: { pre: .075, post: .075, sh: 2, out: u => ({ z: lz(phi(u), 2.05) }), in: u => ({ z: lz(phi(u) - 1, 1.9) }), mix: u => S5(P(u, -.07, .07)) },
  glideL: glide(1), glideR: glide(-1), bloom: bloom([1, 1, 1], .9), redbloom: bloom([.97, .95, .95], .86, .30),
  drop: { pre: .02, post: .02, sh: 2, out: u => ({ z: lz(S5(P(u, -.26, .06)), 1.9) }), in: u => ({ z: lz(1 - eo5(P(u, 0, .5)), 1.42) }), mix: u => P(u, -.017, .017), fx: u => ({ flash: u < 0 ? .97 * ei(P(u, -.12, 0)) : .97 * (1 - P(u, 0, .4)) ** 3, col: [1, .97, .93] }) },
  // --- learned from refs 5, 6, 11 and 12
  // match: the camera flies into the subject and lands on the next one at the same spot, out of focus in the middle (r12 555-566, 698-708, 722-732)
  match: { pre: .085, post: .085, sh: 1.6, align: 1, out: u => ({ z: lz(phi(u), 1.75), al: phi(u) }), in: u => ({ z: lz(phi(u) - 1, 1.5), al: phi(u) - 1 }), mix: u => S5(P(u, -.055, .055)), fx: u => ({ dof: Math.cos(Math.PI / 2 * cl(u / .2, -1, 1)) ** 2 }) },
  // cutout: the next character arrives first, its world follows out of the light (r6 786-806 and 1020-1050, r12 92-99)
  cutout: { pre: .19, post: .52, sh: 1, mode: 21, out: u => ({ z: 1 + .10 * S5(P(u, -.3, .15)) }), in: u => ({ z: 1 + .09 * (1 - eo(P(u, -.19, .6))) }), mix: u => S5(P(u, -.02, .06)), geo: u => [S5(P(u, -.19, -.03)), u < 0 ? S5(P(u, -.13, .0)) : (1 - P(u, .02, .5)) ** 2, 0, 0] },
  // ripple: water rings run out from the subject and leave the next picture behind (r5 303-309, 363-367)
  ripple: { pre: .13, post: .46, sh: 1, mode: 22, out: u => ({ z: 1 + .05 * S5(P(u, -.2, .2)) }), in: u => ({ z: 1 + .07 * (1 - eo(P(u, -.1, .55))) }), mix: u => 1 - (1 - P(u, -.13, .46)) ** 1.7 },
  fade: { pre: 0, post: 0, sh: 1, out: u => ({ z: 1 + .22 * S5(P(u, -.55, .25)) }), mix: () => 0, fx: u => ({ gain: 1 - S5(P(u, -.36, 0)) }) }
};
// ---- hard set, read off the Guts reference: few kinds, very fast, each one clean
const HP = .11, ph = u => S5(P(u, -HP, HP)), whip = d => ({ pre: .105, post: .105, sh: 1.9, mode: 20, dir: d, mix: ph, out: u => ({ x: -d * ph(u) }), in: u => ({ x: d * (1 - ph(u)) }) });
const flicker = u => u >= 0 && u < .30 && Math.floor((u * 60 + .5) / 2) % 2 === 0 && u > .012 ? 1 : 0; // two frames inverted, two normal (0.88-1.18 s, 2.05-2.72 s, 3.92-4.25 s)
export const HARD = {
  zoom: { pre: .06, post: .06, sh: 2.2, out: u => ({ z: lz(ph(u), 2.3) }), in: u => ({ z: lz(ph(u) - 1, 2.0) }), mix: u => S5(P(u, -.045, .045)), fx: u => ({ dof: .30 * Math.max(0, 1 - Math.abs(u) / .11) }) },
  whipL: whip(1), whipR: whip(-1),
  flick: { pre: .03, post: .03, sh: 1.6, out: u => ({ z: lz(ei(P(u, -.1, .02)), 1.5) }), in: u => ({ z: lz(1 - eo(P(u, -.02, .36)), 1.16), x: .012 * Math.sin(u * 95) * (1 - P(u, 0, .3)) }), mix: u => P(u, -.02, .012), fx: u => ({ inv: flicker(u), dof: u < 0 ? .5 * P(u, -.07, 0) : .62 * (1 - P(u, .03, .33)) ** 1.3 }) },
  flash: { pre: .02, post: .02, sh: 2, out: u => ({ z: lz(ei(P(u, -.12, .02)), 1.85) }), in: u => ({ z: lz(1 - eo(P(u, 0, .30)), 1.38) }), mix: u => u >= 0 ? 1 : 0, fx: u => ({ flash: u < 0 ? 0 : u < .05 ? 1 : (1 - P(u, .05, .20)) ** 1.6, dof: u < 0 ? .3 * P(u, -.07, 0) : .5 * (1 - P(u, .04, .20)), shake: .009 * dec(u, .10), rgb: 5 * dec(u, .09) }) },
  hard: { pre: 0, post: 0, sh: 1.4, in: u => ({ z: lz(1 - eo(P(u, 0, .16)), 1.14) }), mix: u => u >= 0 ? 1 : 0, fx: u => ({ dof: u < 0 ? 0 : .28 * (1 - P(u, 0, .06)) }) },
  window: { pre: .265, post: .06, sh: 1, mode: 4, mix: u => u, geo: u => { const a = P(u, -.265, -.235), g = eo(P(u, -.265, -.13)), f = ei(P(u, -.085, .02)); return [.13 + .03 * g + .60 * f, a, .001 + .10 * Math.sin(Math.PI * cl(f)), 0]; }, fx: u => ({ flash: u < 0 ? 0 : .8 * (1 - P(u, 0, .12)) ** 1.5 }) },
  dark: { pre: .02, post: .02, sh: 2, out: u => ({ z: lz(ei(P(u, -.12, .02)), 1.9) }), in: u => ({ z: 1 + .10 * (1 - eo(P(u, 0, .5))) }), mix: u => u >= 0 ? 1 : 0, fx: u => ({ flash: u < 0 ? 0 : u < .05 ? 1 : (1 - P(u, .05, .13)) ** 2, gain: u < .05 ? 1 : .10 + .90 * S5(P(u, .11, .52)) }) },
  drop: { pre: .02, post: .02, sh: 2.4, out: u => ({ z: lz(ei2(P(u, -.40, 0)), 5.2), eye: 1 }), in: u => ({ z: lz(1 - eo5(P(u, 0, .34)), 1.7) }), mix: u => u >= 0 ? 1 : 0, fx: u => ({ gain: u < 0 ? 1 - .9 * ei(P(u, -.12, 0)) : 1, flash: u < 0 ? 0 : u < .067 ? 1 : (1 - P(u, .067, .26)) ** 1.6, dof: u < 0 ? 0 : .7 * (1 - P(u, .06, .24)), shake: .030 * dec(u, .15), rgb: 12 * dec(u, .12) }) },
  end: { pre: 0, post: 0, sh: 1, mix: () => 0 }
};
// ---- flash set: no blends, no blur. n = frame relative to the cut; every effect moves in hard steps of one or two frames
const nf = u => Math.floor(u * 60 + 1e-4), step = (n, a, d = 1) => n < 0 ? d : a[n] ?? d, inSet = (n, ...a) => a.includes(n) ? 1 : 0, cutAt = u => u >= 0 ? 1 : 0;
const SNAP = [1.62, 1.62, 1.30, 1.30, 1.13, 1.13, 1.05, 1.05], hit = (o, z = SNAP) => ({ pre: 0, post: .02, sh: .5, mix: cutAt, in: u => ({ z: step(nf(u), z) }), ...o });
export const FLASH = {
  strobe: hit({ fx: u => { const n = nf(u); return { inv: inSet(n, -2, -1, 2, 3, 6, 7, 10, 11), flash: step(n, [1, 1], 0), shake: .020 * dec(u, .10), rgb: 16 * dec(u, .08) }; } }),
  white: hit({ fx: u => { const n = nf(u); return { flash: n === 2 || n === 3 ? 0 : step(n, [1, 1, 0, 0, 1, .62, .40, .24, .13, .06], 0), gain: n === 2 || n === 3 ? 0 : 1, shake: .026 * dec(u, .11), rgb: 22 * dec(u, .07) }; } }),
  slices: hit({ fx: u => { const n = nf(u); return { split: n < -4 || n > 7 ? 0 : [.10, .16, .24, .34, .42, .42, .30, .30, .18, .18, .08, .08][n + 4], inv: inSet(n, 0, 1), shake: .014 * dec(u, .1), rgb: 20 * Math.exp(-Math.abs(u) / .07) }; } }, [1.4, 1.4, 1.2, 1.2, 1.08, 1.08]),
  bands: hit({ fx: u => { const n = nf(u); return { band: n < -2 || n > 7 ? 0 : [1, 1, 2, 2, 1, 1, 3, 3, 4, 4][n + 2], shake: .018 * dec(u, .1), rgb: 12 * dec(u, .08) }; } }),
  ink: hit({ fx: u => { const n = nf(u); return { thr: n >= -2 && n < 8 ? 1 : 0, inv: inSet(n, -2, -1, 2, 3, 6, 7), shake: .022 * dec(u, .1), rgb: 14 * dec(u, .07) }; } }, [1.8, 1.8, 1.45, 1.45, 1.2, 1.2, 1.08, 1.08]),
  red: hit({ fx: u => { const n = nf(u); return { flash: step(n, [1, 1], 0), duo: n >= 2 && n < 8 ? 1 : 0, shake: .024 * dec(u, .11), rgb: 12 * dec(u, .08) }; } }),
  stutter: { ...hit({}), pre: .135, mix: u => { const n = nf(u); return n >= 0 || inSet(n, -8, -7, -4, -3) ? 1 : 0; }, fx: u => { const n = nf(u); return { flash: step(n, [1, 1], 0), inv: inSet(n, -7, -3, 4, 5), shake: .022 * dec(u, .1), rgb: 16 * dec(u, .08) }; } },
  cut: hit({ fx: u => ({ inv: inSet(nf(u), 0), shake: .012 * dec(u, .07), rgb: 12 * dec(u, .05) }) }, [1.28, 1.28, 1.10, 1.10, 1.03]),
  dark: hit({ in: u => ({ z: 1.12 }), fx: u => { const n = nf(u); return { flash: step(n, [1, 1, 1], 0), gain: n < 3 ? 1 : n >= 34 || (n >= 11 && n < 14) || (n >= 22 && n < 26) ? 1 : .035, inv: inSet(n, 11, 22, 23, 34, 35), rgb: 14 * dec(u, .06) }; } }),
  roar: hit({ fx: u => { const n = nf(u); return { flash: step(n, [1, 1], 0), inv: inSet(n, 2, 3, 6, 7), rgb: 18 * dec(u, .1) }; } }),
  drop: { ...hit({}), out: u => ({ z: u < -.373 ? 1 : u < -.280 ? 1.35 : u < -.187 ? 1.85 : u < -.093 ? 2.6 : 3.9, eye: 1 }), in: u => ({ z: step(nf(u), [2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 1.7, 1.7, 1.35, 1.35, 1.15, 1.15, 1.06, 1.06]) }), fx: u => { const n = nf(u); return { flash: inSet(n, 0, 1, 2, 7, 8) || (n > 8 ? step(n - 9, [.5, .3, .15], 0) : 0), gain: inSet(n, -2, -1, 3, 4) ? 0 : 1, inv: inSet(n, 5, 6, 12, 13), shake: .050 * dec(u, .16), rgb: 34 * dec(u, .14) }; } },
  end: { pre: 0, post: 0, sh: .5, mix: () => 0 }
};
// the same set with about half the flashing: one accent per hit instead of a strobe ("level": "mid" in film.json)
export const FLASH_MID = {
  strobe: hit({ fx: u => ({ inv: inSet(nf(u), 0, 1, 2), shake: .020 * dec(u, .10), rgb: 16 * dec(u, .08) }) }),
  white: hit({ fx: u => ({ flash: step(nf(u), [1, 1, .72, .48, .30, .18, .09], 0), shake: .026 * dec(u, .11), rgb: 22 * dec(u, .07) }) }),
  slices: hit({ fx: u => { const n = nf(u); return { split: n < -4 || n > 7 ? 0 : [.10, .16, .24, .34, .42, .42, .30, .30, .18, .18, .08, .08][n + 4], shake: .014 * dec(u, .1), rgb: 20 * Math.exp(-Math.abs(u) / .07) }; } }, [1.4, 1.4, 1.2, 1.2, 1.08, 1.08]),
  bands: hit({ fx: u => { const n = nf(u); return { band: n < 0 || n > 5 ? 0 : n < 3 ? 1 : 3, shake: .018 * dec(u, .1), rgb: 12 * dec(u, .08) }; } }),
  ink: hit({ fx: u => { const n = nf(u); return { thr: n >= 0 && n < 9 ? 1 : 0, inv: inSet(n, 0, 1, 2), shake: .022 * dec(u, .1), rgb: 14 * dec(u, .07) }; } }, [1.8, 1.8, 1.45, 1.45, 1.2, 1.2, 1.08, 1.08]),
  red: hit({ fx: u => ({ duo: nf(u) >= 0 && nf(u) < 6 ? 1 : 0, shake: .024 * dec(u, .11), rgb: 12 * dec(u, .08) }) }),
  stutter: { ...hit({}), pre: .135, mix: u => { const n = nf(u); return n >= 0 || inSet(n, -5, -4, -3) ? 1 : 0; }, fx: u => ({ shake: .022 * dec(u, .1), rgb: 16 * dec(u, .08) }) },
  cut: hit({ fx: u => ({ shake: .012 * dec(u, .07), rgb: 12 * dec(u, .05) }) }, [1.28, 1.28, 1.10, 1.10, 1.03]),
  dark: hit({ in: u => ({ z: 1.12 }), fx: u => { const n = nf(u); return { flash: step(n, [1, 1, .6, .3], 0), gain: n < 4 ? 1 : n >= 34 || (n >= 17 && n < 21) ? 1 : .05, rgb: 14 * dec(u, .06) }; } }),
  roar: hit({ fx: u => { const n = nf(u); return { flash: step(n, [1, .6, .3], 0), rgb: 18 * dec(u, .1) }; } }),
  drop: { ...FLASH.drop, fx: u => { const n = nf(u); return { flash: step(n, [1, 1, 1, 0, 0, 0, 0, .5, .3, .15], 0), gain: inSet(n, -2, -1) ? 0 : 1, inv: inSet(n, 3, 4, 5, 6), shake: .050 * dec(u, .16), rgb: 34 * dec(u, .14) }; } }
};
export const pulseFx = (kind, n) => n < 0 || n > 9 ? {} : { zoom: {}, neg: { inv: inSet(n, 0, 1, 2) }, inv: { inv: inSet(n, 0, 1) }, dbl: { inv: inSet(n, 0, 1, 4, 5) }, white: { flash: step(n, [.95, .6, .32, .15], 0) }, split: { split: step(n, [.34, .34, .20, .20, .08, .08], 0), inv: inSet(n, 0) }, band: { band: step(n, [1, 1, 2, 2], 0) }, ink: { thr: n < 6 ? 1 : 0, inv: inSet(n, 2, 3) }, red: { duo: n < 4 ? 1 : 0 } }[kind];
export const pulseZoom = n => n < 0 ? 1 : [1.16, 1.16, 1.08, 1.08, 1.03, 1.03][n] ?? 1;
export const MOVES = {
  zoom:     { pre: .13, post: .22, sh: 3.2, out: u => ({ z: lz(ei(P(u, -.13, .03)), 2.8) }), in: u => ({ x: -.13 * (1 - eo(P(u, -.03, .22))), z: lz(1 - eo(P(u, -.03, .16)), 1.18) }), mix: u => P(u, -.04, .025) },
  bloom:    { pre: .06, post: .55, sh: 1, out: u => ({ z: 1 + .06 * P(u, -.06, 0) }), in: u => ({ z: lz(1 - eo(P(u, 0, .55)), 1.13) }), mix: u => P(u, -.03, .01), fx: u => ({ flash: u < 0 ? .9 * P(u, -.05, 0) : .96 * dec(u, .15) }) },
  pan:      { pre: .1, post: .2, sh: 2.6, out: u => ({ x: -.62 * ei(P(u, -.1, .02)) }), in: u => ({ x: .5 * (1 - eo5(P(u, -.02, .2))) }), mix: u => P(u, -.022, .022) },
  melt:     { pre: .12, post: .3, sh: 1, mode: 8, out: u => ({ z: 1 + .1 * P(u, -.12, .06) }), in: u => ({ z: lz(1 - eo(P(u, -.05, .3)), 1.16) }), mix: u => P(u, -.1, .1), fx: u => ({ flash: .5 * (u < 0 ? P(u, -.07, 0) : dec(u, .1)) }) },
  lightburn:{ pre: .17, post: .2, sh: 1, mode: 6, col: [1, .55, .2], par: [.75, .16], mix: u => io(P(u, -.17, .14)), in: u => ({ z: 1.06 - .06 * eo(P(u, -.1, .3)) }) },
  dive:     { pre: .16, post: .4, sh: 3, out: u => ({ z: lz(ei2(P(u, -.16, 0)), 4.2) }), in: u => ({ z: lz(1 - eo(P(u, 0, .4)), .9), r: .03 * (1 - eo(P(u, 0, .4))) }), mix: u => u >= 0 ? 1 : 0, fx: u => ({ gain: u < 0 ? 1 - ei2(P(u, -.13, -.01)) : eo(P(u, .02, .34)) }) },
  slash:    { pre: .07, post: .3, sh: 1.2, mode: 5, par: [-.52], mix: u => u < 0 ? 0 : io(P(u, 0, .27)), in: u => ({ z: lz(1 - eo(P(u, 0, .3)), 1.22) }), fx: u => ({ line: u < 0 ? P(u, -.07, -.01) : dec(u, .09) }) },
  redsmear: { pre: .11, post: .34, sh: 1, mode: 14, mix: u => P(u, -.11, .05), out: u => ({ z: 1 + .08 * P(u, -.1, 0) }), in: u => ({ z: lz(1 - eo(P(u, 0, .34)), 1.2) }), fx: u => ({ red: u < 0 ? P(u, -.09, 0) : dec(u, .13) }) },
  iris:     { pre: .05, post: .32, sh: 1.2, mode: 7, mix: u => eo(P(u, -.05, .3)), in: u => ({ z: lz(1 - eo(P(u, -.05, .36)), 2.1) }), out: u => ({ z: 1 + .2 * P(u, -.05, .3) }) },
  leak:     { pre: .16, post: .3, sh: 1, mode: 16, col: [1, .74, .3], mix: u => P(u, -.16, .22) },
  impact:   { pre: .1, post: .42, sh: 2.4, out: u => ({ z: lz(ei(P(u, -.1, 0)), 1.9) }), in: u => ({ z: lz(1 - eo5(P(u, 0, .34)), 1.75) }), mix: u => u >= 0 ? 1 : 0, fx: u => ({ flash: u < 0 ? .85 * ei(P(u, -.06, 0)) : 1.0 * dec(u, .055), shake: .034 * dec(u, .15), rgb: 16 * dec(u, .13) }) },
  rise:     { pre: .1, post: .2, sh: 2.6, out: u => ({ y: .7 * ei(P(u, -.1, .02)) }), in: u => ({ y: -.55 * (1 - eo5(P(u, -.02, .2))) }), mix: u => P(u, -.02, .02) },
  panel:    { pre: .27, post: .16, sh: 1, mode: 2, mix: u => u, par: [0] },
  spin:     { pre: .12, post: .24, sh: 2.4, out: u => ({ r: 1.25 * ei(P(u, -.12, .01)), z: 1 + .5 * ei2(P(u, -.12, .01)) }), in: u => ({ r: -.95 * (1 - eo5(P(u, -.01, .24))), z: 1 + .45 * (1 - eo(P(u, -.01, .24))) }), mix: u => P(u, -.018, .012) },
  fire:     { pre: .2, post: .22, sh: 1, mode: 6, col: [1, .36, .06], par: [.12, .1], mix: u => io(P(u, -.2, .18)), in: u => ({ z: 1.08 - .08 * eo(P(u, -.1, .3)) }) },
  inset:    { pre: .26, post: .12, sh: 1, mode: 4, mix: u => u },
  punch:    { pre: .034, post: .4, sh: 1.6, mix: u => u >= 0 ? 1 : 0, in: u => { const d = dec(u, .085), w = Math.cos(u * 34); return { z: 1 + .34 * d * w, w: .1 * d }; }, fx: u => ({ gain: u < 0 ? .06 : 1, shake: .016 * dec(u, .12) }) },
  smoke:    { pre: .22, post: .24, sh: 1, mode: 12, mix: u => P(u, -.22, .22), in: u => ({ z: 1.07 - .07 * eo(P(u, -.1, .3)) }) },
  doors:    { pre: .24, post: .1, sh: 1, mode: 3, mix: u => u, out: u => ({ x: .012 * Math.sin(u * 60) * P(u, -.24, -.02) }), inDir: u => [.05 + .5 * P(u, -.12, 0) * (u < 0 ? 1 : 1 - P(u, 0, .1)), 0] },
  blinds:   { pre: .15, post: .2, sh: 1, mode: 9, mix: u => P(u, -.15, .2) },
  rays:     { pre: .08, post: .6, sh: 1.4, out: u => ({ z: 1 + .25 * ei(P(u, -.08, 0)) }), in: u => ({ z: lz(1 - eo(P(u, 0, .6)), 1.3) }), mix: u => u >= 0 ? 1 : 0, fx: u => ({ rays: u < 0 ? .8 * P(u, -.06, 0) : dec(u, .22), flash: .5 * dec(u, .06), shake: .02 * dec(u, .2) }) },
  glitch:   { pre: .1, post: .13, sh: 1, mode: 10, mix: u => P(u, -.1, .13), fx: u => ({ rgb: 12 * (1 - Math.abs(cl(u / .11, -1, 1))) }) },
  pullback: { pre: .13, post: .26, sh: 3, out: u => ({ z: lz(ei(P(u, -.13, .02)), .42) }), in: u => ({ z: lz(1 - eo5(P(u, -.02, .26)), 2.6) }), mix: u => P(u, -.03, .015) },
  silhouette:{ pre: .24, post: .14, sh: 1, mode: 11, mix: u => P(u, -.24, .12), out: u => ({ z: 1 + .05 * P(u, -.24, .1) }) },
  eyezoom:  { pre: .22, post: .3, sh: 2.6, out: u => ({ z: lz(ei2(P(u, -.22, .03)), 6.5), eye: 1 }), in: u => ({ z: lz(1 - eo(P(u, -.05, .3)), .62) }), mix: u => P(u, -.05, .03) },
  smear:    { pre: .14, post: .0, sh: 1, mode: 13, mix: u => P(u, -.14, 0), out: u => ({ z: 1 + .12 * P(u, -.14, 0) }) }
};
// panel / inset / doors geometry over time
export const geom = {
  panel: u => { const s = eo5(P(u, -.27, -.13)), f = ei(P(u, -.045, .05)); return [.46 * s + (1 - .46 * s) * f, .5 * (1 - s) + .24 * s * (1 - f) + .3 * Math.sin(Math.PI * f), .3 * (1 - s) + .55 * Math.sin(Math.PI * f), 0]; },
  inset: u => { const a = P(u, -.26, -.2), g = eo(P(u, -.26, -.08)), f = ei(P(u, -.075, .05)); return [.15 + .045 * g + .62 * f, a, .002 + .16 * Math.sin(Math.PI * cl(f)), 0]; },
  doors: u => { const s = eo(P(u, -.24, -.14)), f = ei(P(u, -.12, .015)); return [1 - .13 * s - .87 * f, 0, 0, 0]; }
};
