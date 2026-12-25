"""Cut out exactly the frames and picture area an edit needs and enlarge them to 2160 lines with the anime upscaler. usage: prep.py edl.json scenes.json src_dir out_dir"""
import sys, json, os, subprocess, time
import numpy as np, onnxruntime as ort
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
E, SC, D, O = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]; os.makedirs(O, exist_ok=True); P = .6096; FAST = os.environ.get('FAST')
o = ort.SessionOptions(); o.intra_op_num_threads = 4; net = ort.InferenceSession(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.ai', 'models', 'anime_x4.onnx'), o, providers=['CPUExecutionProvider'])
mf = os.path.join(O, 'meta.json'); meta = json.load(open(mf)) if os.path.exists(mf) else {}; pool = ThreadPoolExecutor(4 if FAST else 2); t0 = time.time(); total = 0
for e in E:
    k = str(e['k']); sig = json.dumps([e[x] for x in ('src', 'tin', 'sp', 'f0', 'f1', 'sq', 'n', 'pre', 'post')])
    if meta.get(k, {}).get('sig') == sig: continue
    sc = [s for s in SC[e['src']] if s['t0'] - .02 <= e['tin'] < s['t1']][0]; hi = sc['t1']
    if e['k'] == 12: hi = 47.5  # one continuous take that the scene detector split
    lo = max(sc['t0'] + .04, e['tin'] - e['pre'] * e['sp']); hi = min(hi - .05, e['tin'] + (e['n'] * P + e['post']) * e['sp']); fps = 60 if e['src'] in ('eren_titan', 'mikasa2') else 30
    w = min(1, .3164 / e['sq'] * 1.14); a, b = min(e['f0'][0], e['f1'][0]), max(e['f0'][0], e['f1'][0]); w = min(1, w + b - a); x0 = min(max((a + b) / 2 - w / 2, 0), 1 - w); px, pw = int(x0 * 1920) // 2 * 2, int(w * 1920) // 8 * 8; px = min(px, 1920 - pw)
    n = int((hi - lo) * fps) + 1; raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{lo:.4f}', '-i', f"{D}/{e['src']}.mp4", '-an', '-vf', f'fps={fps},crop={pw}:1080:{px}:0', '-frames:v', str(n), '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout
    A = np.frombuffer(raw, np.uint8).reshape(-1, 1080, pw, 3); d = os.path.join(O, k); os.makedirs(d, exist_ok=True); idx, last, u = [], None, 0
    for f in A:
        s = f[:1080 // 12 * 12, :pw // 8 * 8].reshape(90, 12, pw // 8, 8, 3).mean((1, 3), dtype=np.float32)
        if last is None or np.abs(s - last).max() > 5 or np.abs(s - last).mean() > .5:
            if FAST: im = Image.fromarray(f); u += 1; pool.submit(lambda im=im, u=u: im.resize((im.width * 2, 2160), Image.BICUBIC).save(f'{d}/{u}.jpg', quality=88)); last = s; idx.append(u); continue
            q4 = Image.fromarray(f).resize((pw * 3 // 4, 810), Image.LANCZOS)  # TV anime is drawn below 1080p: 810p in, x4, then down to 2160p looks the same as 1080p in and is 40 % faster
            y = net.run(None, {'x': (np.asarray(q4).transpose(2, 0, 1)[None].astype(np.float32) / 255)})[0][0]; im = Image.fromarray((y.transpose(1, 2, 0) * 255 + .5).astype(np.uint8)); im = im.resize((pw * 2, 2160), Image.LANCZOS); u += 1; pool.submit(im.save, f'{d}/{u}.jpg', quality=96, subsampling=0); last = s
        idx.append(u)
    q = np.sort(A[::6, ::8, ::8].reshape(-1, 3) @ np.array([.2126, .7152, .0722])) / 255; total += u
    meta[k] = dict(sig=sig, fps=fps, lo=lo, idx=idx, crop=[px / 1920, pw / 1920], q=[round(float(q[int(p * (len(q) - 1))]), 3) for p in (.02, .1, .25, .5, .75, .9, .98)], unique=u); json.dump(meta, open(mf, 'w')); print(f"{k}: {len(idx)} frames, {u} unique, {pw}px, {time.time() - t0:.0f}s", flush=True)
pool.shutdown(); print('PREP-DONE', total)
