// Small DSP helpers. No dependencies: ffmpeg only decodes, all maths is here.
import { spawnSync } from 'node:child_process';
export const FPS = 30;
export function run(cmd, args, opt = {}) {
  const r = spawnSync(cmd, args, { maxBuffer: 1 << 30, ...opt });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${String(r.stderr).slice(-800)}`);
  return r.stdout;
}
export function decodeAudio(file, sr = 22050) {
  let b; try { b = run('ffmpeg', ['-v', 'error', '-i', file, '-vn', '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-']); }
  catch { b = run('ffmpeg', ['-v', 'error', '-i', file, '-vn', '-af', 'pan=mono|c0=0.5*c0+0.5*c1', '-ar', String(sr), '-f', 'f32le', '-']); } // some TikTok files carry an unusual channel layout
  return { sr, x: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))) };
}
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
export const mean = a => { let s = 0; for (const v of a) s += v; return a.length ? s / a.length : 0; };
export const quantile = (a, q) => { const s = Float64Array.from(a).sort(); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))] : 0; };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
