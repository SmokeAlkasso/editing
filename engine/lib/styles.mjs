// Style check: which of the four looks suits this sound and these clips? Sound profiles are measured on the references themselves;
// the clip part is a rule of thumb, because the references' ungraded footage is not available.
import { mean, clamp } from './dsp.mjs';
const db = v => 20 * Math.log10(v + 1e-5);
export function soundProfile(A) { const d = Math.round(A.drop * 30), r = A.env.rms, l = A.env.low, I = r.slice(0, d), D = r.slice(d, Math.round(A.end * 30)); return { bpm: A.bpm, intro: db(mean(I)), jump: db(mean(D)) - db(mean(I)), bass: db(mean(l.slice(d, Math.round(A.end * 30)))) - db(mean(l.slice(0, d))), dropAt: A.drop / A.dur }; }
export const REF = { // measured with soundProfile() on the four reference sounds
  noir: { bpm: 118.4, intro: -19.8, jump: 13.7, bass: 21.3 }, grain: { bpm: 129.3, intro: -9.3, jump: 4.9, bass: 12.2 }, ember: { bpm: 155.3, intro: -7.1, jump: 1.5, bass: 1.7 }, flash: { bpm: 142.2, intro: -9.3, jump: 9.6, bass: 18.4 } };
const LOOK = {
  noir: { want: 'calm, dark, serious faces; muted colours', f: c => .9 * (1 - c.sat) + .7 * c.close + .4 * (1 - c.motion) },
  grain: { want: 'emotional scenes, strong colours, two people', f: c => .9 * c.sat + .5 * (1 - c.motion) + .4 * c.face + .2 * c.bright },
  ember: { want: 'warm, red or fire scenes, fights, armour', f: c => 1.2 * c.warm + .6 * c.motion + .2 * c.dark },
  flash: { want: 'fast action, impacts, many different clips', f: c => 1.1 * c.motion + .5 * c.contrast + .4 * c.many } };
export function rankStyles(A, shots) {
  const s = soundProfile(A), M = shots.filter(x => x.win || x.t1 - x.t0 <= 2), m = f => mean(M.map(f)), scenes = new Set(shots.map(x => x.scene)).size;
  const c = { sat: clamp(m(x => x.m.sat) / .35, 0, 1), warm: clamp((m(x => x.m.warm) + .02) / .2, 0, 1), motion: clamp(m(x => x.motion) / .06, 0, 1), dark: clamp((.45 - m(x => x.m.luma)) / .3, 0, 1), bright: clamp((m(x => x.m.luma) - .35) / .3, 0, 1), contrast: clamp(m(x => x.m.sd) / .28, 0, 1), close: m(x => (x.size >= 3 ? 1 : 0)), face: m(x => (x.size > 0 ? 1 : 0)), many: clamp(scenes / 25, 0, 1) };
  const R = Object.entries(REF).map(([k, r]) => { const bp = Math.min(...[.5, 1, 2].map(q => Math.abs(s.bpm * q - r.bpm))); const sound = Math.exp(-((bp / 13) ** 2) * .5) * .4 + Math.exp(-(((s.intro - r.intro) / 6) ** 2) * .5) * .2 + Math.exp(-(((s.jump - r.jump) / 4.5) ** 2) * .5) * .25 + Math.exp(-(((s.bass - r.bass) / 8) ** 2) * .5) * .15, look = LOOK[k].f(c) / 2; return { style: k, score: .55 * sound + .45 * clamp(look, 0, 1), sound: +sound.toFixed(2), clips: +clamp(look, 0, 1).toFixed(2), suits: LOOK[k].want }; }).sort((a, b) => b.score - a.score).map(r => ({ ...r, score: +r.score.toFixed(2) }));
  return { sound: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, +v.toFixed(1)])), clips: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, +v.toFixed(2)])), scenes, ranking: R };
}
