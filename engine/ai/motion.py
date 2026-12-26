"""Smooth 60 fps character motion. For every output frame: which two drawn frames it lies between, and the motion between them (RIFE 4.25 lite, MIT).
Only the motion is stored; film.js moves the full-size frames with it, so no sharpness is lost. usage: motion.py edl.json film.json up_dir"""
import sys, json, os, math, time
import numpy as np, onnx, onnxruntime as ort
from PIL import Image
E, C, U = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3]; M = json.load(open(U + '/meta.json')); R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.ai', 'models'); FPS = 60; HL = 576
m = onnx.load(R + '/rife425lite.onnx'); g = m.graph; gs = [n for n in g.node if n.op_type == 'GridSample'][-2:]; sg = [n for n in g.node if n.op_type == 'Sigmoid'][-1]
names = [gs[0].input[1], gs[1].input[1], sg.output[0], gs[0].output[0], gs[1].output[0]]; del g.output[:]; g.output.extend([onnx.helper.make_tensor_value_info(n, 1, None) for n in names])
o = ort.SessionOptions(); o.intra_op_num_threads = 4; o.log_severity_level = 3; net = ort.InferenceSession(m.SerializeToString(), o, providers=['CPUExecutionProvider'])
beat = lambda k: C['first'] + C['period'] * k; P = C['period']; O = U + '/motion'; os.makedirs(O, exist_ok=True); ONLY = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None; out = json.load(open(U + '/motion.json')) if ONLY else {}; t0 = time.time(); calls = snap = 0
for e in E:
    k = str(e['k'])
    if (ONLY and k not in ONLY) or not e.get('between', C.get('motion') == 'smooth'): continue
    mt = M[k]; idx = mt['idx']; keys = []; W = None
    for i, u in enumerate(idx):
        if i == 0 or u != idx[i - 1]: keys.append((mt['lo'] + i / mt['fps'], u))
    K = [keys[0]]
    for a, b in zip(keys, keys[1:]):
        if b[0] - a[0] > .135: K.append((b[0] - .1, a[1]))  # a held drawing stays still, then moves on softly
        K.append(b)
    T, V = np.array([x[0] for x in K]), np.array([x[1] for x in K], float); pos = np.arange(len(K), dtype=float); a, b = (0 if e['k'] == 0 else beat(e['k'])), beat(e['k'] + e['n']); L = b - a; cache = {}
    def img(u):
        if u not in cache:
            im = Image.open(f'{U}/{k}/{u}.jpg').convert('RGB'); w = max(128, round(im.width * HL / 2160 / 64) * 64); cache[u] = (np.asarray(im.resize((w, HL), Image.BILINEAR), np.float32) / 255).transpose(2, 0, 1)[None]
        return cache[u]
    f0 = max(0, int((a - e['pre'] - .05) * FPS)); f1 = int((b + e['post'] + .03) * FPS) + 1; rows = []; bad = {}
    for f in range(f0, f1 + 1):
        x = ((f + .5) / FPS - a) / L; x = x + e.get('vel', 0) * math.sin(2 * math.pi * x) / (2 * math.pi); st = e['tin'] + x * L * e['sp']
        w = [.06, .24, .4, .24, .06]; q = sum(wi * float(np.interp(st + d, T, pos)) for wi, d in zip(w, (-.05, -.025, 0, .025, .05)))  # evens out the uneven 24-in-30 frame rhythm
        i = min(int(q), len(K) - 1); j = min(i + 1, len(K) - 1); fr = q - i; ua, ub = int(V[i]), int(V[j])
        if ua == ub or fr < .06 or fr > .94: rows.append([ub if fr > .5 else ua, 0, 0, -1]); continue
        if (ua, ub) in bad: rows.append([ub if fr > .5 else ua, 0, 0, -1]); snap += 1; continue
        A, B = img(ua), img(ub); ga, gb, mk, wa, wb = net.run(None, {'img0': A, 'img1': B, 'timestep': np.full((1, 1, 1, 1), fr, np.float32)}); calls += 1
        err, base = float(np.abs(wa - wb).mean()), float(np.abs(A - B).mean())
        if err > .052 and err > .5 * base: bad[(ua, ub)] = 1; rows.append([ub if fr > .5 else ua, 0, 0, -1]); snap += 1; continue  # movement too wild: keep the drawn frame
        h, w_ = A.shape[2:]; yy, xx = np.mgrid[-1:1:h * 1j, -1:1:w_ * 1j].astype(np.float32); D = np.stack([ga[0, ..., 0] - xx, -(ga[0, ..., 1] - yy), gb[0, ..., 0] - xx, -(gb[0, ..., 1] - yy)], -1) * .5
        n = f; D[::-1].astype(np.float16).tofile(f'{O}/{k}_{n}.f16'); (mk[0, 0][::-1] * 255).astype(np.uint8).tofile(f'{O}/{k}_{n}.m8'); W = (w_, h); rows.append([ua, ub, round(fr, 3), n])
    out[k] = dict(f0=f0, rows=rows, size=W); print(f"{k}: {len(rows)} frames, {sum(r[3] >= 0 for r in rows)} in-between, {len(bad)} pairs too wild, {time.time() - t0:.0f}s", flush=True)
    json.dump(out, open(U + '/motion.json', 'w'))
print('MOTION-DONE', calls, 'calculated,', snap, 'kept as drawn')
