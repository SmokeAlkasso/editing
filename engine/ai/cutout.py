"""Character masks for the `cutout` transition (skytnt/anime-seg, Apache-2.0). usage: cutout.py edl.json film.json up_dir
Only the frames around cuts that need them. Masks are saved next to the frames as <n>.m.jpg."""
import sys, json, os, time
import numpy as np, onnxruntime as ort
from PIL import Image
E, C, U = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3]; M = json.load(open(U + '/meta.json')); mp = U + '/motion.json'; MO = json.load(open(mp)) if os.path.exists(mp) else {}
o = ort.SessionOptions(); o.intra_op_num_threads = 4; net = ort.InferenceSession(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.ai', 'models', 'isnetis.onnx'), o, providers=['CPUExecutionProvider']); S = 1024; t0 = time.time(); n = 0; kp = U + '/masks.json'; ok = json.load(open(kp)) if os.path.exists(kp) else {}
for e in E:
    if e.get('move') != 'cutout' and not e.get('paper'): continue
    k = str(e['k']); a = C['first'] + C['period'] * e['k']; m = MO.get(k); last = int((a + (9 if e.get('paper') else .52)) * 60); ids = sorted({r[i] for q, r in enumerate(m['rows']) if m['f0'] + q <= last for i in ((0, 1) if r[3] >= 0 else (0,))}) if m else sorted(set(M[k]['idx']))
    cov = []
    for u in ids:
        im = Image.open(f'{U}/{k}/{u}.jpg').convert('RGB'); w, h = im.size; s = S / max(w, h); nw, nh = int(w * s), int(h * s); x = np.zeros((1, 3, S, S), np.float32); px, py = (S - nw) // 2, (S - nh) // 2
        x[0, :, py:py + nh, px:px + nw] = (np.asarray(im.resize((nw, nh), Image.BILINEAR), np.float32) / 255).transpose(2, 0, 1); y = net.run(None, {net.get_inputs()[0].name: x})[0][0, 0][py:py + nh, px:px + nw]; Image.fromarray((np.clip(y, 0, 1) * 255).astype(np.uint8)).save(f'{U}/{k}/{u}.m.jpg', quality=92); cov.append(float(y.mean())); n += 1
    ok[k] = round(float(np.median(cov)), 2); print(k, len(ids), 'masks, character fills', ok[k], f'{time.time() - t0:.0f}s', flush=True)
json.dump(ok, open(U + '/masks.json', 'w')); print('MASKS-DONE', n)
