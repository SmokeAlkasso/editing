"""Find faces and eyes. usage: faces.py jobs.json out.json   jobs = [{"id":..,"file":..,"t":seconds}]  (or "image": path)
Anime detector first, real-face detector as fallback, eye detector for extreme close-ups. Boxes are x,y,w,h in 0..1 of the frame."""
import sys, json, os, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np, onnxruntime as ort
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.ai', 'models'); N = 640
def load(n):
    o = ort.SessionOptions(); o.intra_op_num_threads = 2; o.log_severity_level = 3
    return ort.InferenceSession(os.path.join(M, n + '.onnx'), o, providers=['CPUExecutionProvider'])
S = {k: load(k) for k in ('anime_face', 'real_face', 'anime_eye')}
def grab(j):  # letterboxed 640x640; dark footage is lifted so shadowed faces are still found
    a = ['ffmpeg', '-v', 'error', *([] if 'image' in j else ['-ss', f"{max(0, j['t']):.3f}"]), '-i', j.get('image') or j['file'], '-frames:v', '1', '-vf', f'scale={N}:{N}:force_original_aspect_ratio=decrease,pad={N}:{N}:0:0', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']
    b = subprocess.run(a, capture_output=True).stdout
    if len(b) < N * N * 3: return None
    x = np.frombuffer(b[:N * N * 3], np.uint8).reshape(N, N, 3).astype(np.float32) / 255; W, H = j['size']; k = N / max(W, H); w, h = W * k, H * k
    hi = np.percentile(x[:int(h), :int(w)], 99); g = x if hi > .75 and x[:int(h), :int(w)].mean() > .2 else np.clip(x / max(hi, .15), 0, 1) ** .62
    return g.transpose(2, 0, 1)[None], w, h, x @ np.array([.2126, .7152, .0722], np.float32)
def det(name, x, w, h, th):
    o = S[name].run(None, {S[name].get_inputs()[0].name: x})[0][0]; o = o.T if o.shape[0] < o.shape[1] else o; s = o[:, 4:].max(1); o, s = o[s > th], s[s > th]; keep = []
    for i in np.argsort(-s):
        cx, cy, bw, bh = o[i, :4]; b = [cx - bw / 2, cy - bh / 2, bw, bh]
        def iou(c): ix = max(0, min(b[0] + b[2], c[0] + c[2]) - max(b[0], c[0])); iy = max(0, min(b[1] + b[3], c[1] + c[3]) - max(b[1], c[1])); return ix * iy / (b[2] * b[3] + c[2] * c[3] - ix * iy + 1e-6)
        if all(iou(k[0]) < .5 for k in keep): keep.append((b, float(s[i])))
    return [dict(x=round(float(b[0] / w), 3), y=round(float(b[1] / h), 3), w=round(float(b[2] / w), 3), h=round(float(b[3] / h), 3), p=round(p, 2)) for b, p in keep[:6]]
def work(j):
    g = grab(j)
    if g is None: return dict(id=j['id'], faces=[], eyes=[], kind=None)
    lum = g[3]; g = g[:3]; f, kind = det('anime_face', *g, .32), 'anime'
    if not f or f[0]['p'] < .5:
        r = det('real_face', *g, .4)
        if r and (not f or r[0]['p'] > f[0]['p'] + .1): f, kind = r, 'real'
    e = det('anime_eye', *g, .3)
    for b in f:  # brightness of the skin area, used by the grade
        c = lum[int(max(0, b['y'] + b['h'] * .2) * g[2]):int((b['y'] + b['h'] * .9) * g[2]), int(max(0, b['x'] + b['w'] * .15) * g[1]):int((b['x'] + b['w'] * .85) * g[1])]
        if c.size > 20: b['lo'], b['hi'] = round(float(np.percentile(c, 15)), 3), round(float(np.percentile(c, 70)), 3)
    return dict(id=j['id'], faces=f, eyes=e, kind=kind if f else None)
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as ex: json.dump(list(ex.map(work, json.load(open(sys.argv[1])))), open(sys.argv[2], 'w'))
