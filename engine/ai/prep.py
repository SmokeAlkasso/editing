"""Cut out exactly the frames and picture area an edit needs and enlarge them to 2160 lines with the anime upscaler. usage: prep.py edl.json scenes.json src_dir out_dir"""
import sys, json, os, subprocess, time, math, hashlib, shutil
import numpy as np, onnxruntime as ort
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
E, SC, D, O = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]; os.makedirs(O, exist_ok=True); CF = json.load(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), 'film.json'))); P = CF['period']; FAST = os.environ.get('FAST')
o = ort.SessionOptions(); o.intra_op_num_threads = 4; net = ort.InferenceSession(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.ai', 'models', 'anime_x4.onnx'), o, providers=['CPUExecutionProvider'])
mf = os.path.join(O, 'meta.json'); meta = json.load(open(mf)) if os.path.exists(mf) else {}; RATE = {}; pool = ThreadPoolExecutor(4 if FAST else 2); t0 = time.time(); total = 0
def rate(src):
    if src not in RATE: a, b = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', f'{D}/{src}.mp4'], capture_output=True, text=True).stdout.strip().split('/'); RATE[src] = round(int(a) / int(b))
    return RATE[src]
def shown(e, lo, fps, n):  # source frames that the 60 fps output really asks for; None = all (needed for in-between frames)
    if e.get('between', CF.get('motion') == 'smooth'): return None
    a = 0 if e['k'] == 0 else CF['first'] + P * e['k']; b = CF['first'] + P * (e['k'] + e['n']); s = set()
    for f in range(int((a - e['pre'] - .05) * 60), int((b + e['post'] + .05) * 60) + 1): x = ((f + .5) / 60 - a) / (b - a); s.add(min(n - 1, max(0, round((e['tin'] + warp(e, x) * (b - a) * e['sp'] - lo) * fps))))
    return s
def reuse(e, px, pw):  # frames already upscaled for an earlier version: found again by their exact pixels
    r = os.environ.get('REUSE')
    if not r: return {}
    m = json.load(open(os.path.join(r, 'meta.json'))).get(str(e['k'])); s = json.loads(m['sig']) if m else [None]
    if s[0] != e['src'] or abs(m['crop'][0] * 1920 - px) > .5 or abs(m['crop'][1] * 1920 - pw) > .5: return {}
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f"{m['lo']:.4f}", '-i', f"{D}/{e['src']}.mp4", '-an', '-vf', f"fps={m['fps']},crop={pw}:1080:{px}:0", '-frames:v', str(len(m['idx'])), '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout; n = pw * 1080 * 3; o = {}
    for i, u in enumerate(m['idx'][:len(raw) // n]):
        if i == 0 or m['idx'][i - 1] != u: o[hashlib.md5(raw[i * n:(i + 1) * n]).digest()] = os.path.join(r, str(e['k']), f'{u}.jpg')
    return o
warp = lambda e, x: x + e.get('vel', 0) * math.sin(2 * math.pi * x) / (2 * math.pi)  # speed curve inside a shot: quick, slow, quick
for e in E:
    k = str(e['k']); sig = json.dumps([e[x] for x in ('src', 'tin', 'sp', 'f0', 'f1', 'sq', 'n', 'pre', 'post') + (('vel',) if 'vel' in e else ())])
    if meta.get(k, {}).get('sig') == sig: continue
    sc = [s for s in SC[e['src']] if s['t0'] - .02 <= e['tin'] < s['t1']][0]; hi = e.get('hi', sc['t1'])
    lo = max(sc['t0'] + .04, e['tin'] + warp(e, -e['pre'] / (e['n'] * P)) * e['n'] * P * e['sp']); hi = min(hi - .05, e['tin'] + warp(e, 1 + e['post'] / (e['n'] * P)) * e['n'] * P * e['sp'] + .05); fps = rate(e['src'])
    w = min(1, .3164 / e['sq'] * 1.14); a, b = min(e['f0'][0], e['f1'][0]), max(e['f0'][0], e['f1'][0]); w = min(1, w + b - a); x0 = min(max((a + b) / 2 - w / 2, 0), 1 - w); px, pw = int(x0 * 1920) // 2 * 2, int(w * 1920) // 8 * 8; px = min(px, 1920 - pw)
    n = int((hi - lo) * fps) + 1; raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{lo:.4f}', '-i', f"{D}/{e['src']}.mp4", '-an', '-vf', f'fps={fps},crop={pw}:1080:{px}:0', '-frames:v', str(n), '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout
    A = np.frombuffer(raw, np.uint8).reshape(-1, 1080, pw, 3); d = os.path.join(O, k); os.makedirs(d, exist_ok=True); idx, last, u = [], None, 0; H, hit = reuse(e, px, pw), 0; need = shown(e, lo, fps, len(A)); wait = 0
    for q, f in enumerate(A):
        if need is not None and q not in need: (idx.append(u) if u else None); wait += 0 if u else 1; continue
        s = f[:1080 // 12 * 12, :pw // 8 * 8].reshape(90, 12, pw // 8, 8, 3).mean((1, 3), dtype=np.float32)
        if last is None or np.abs(s - last).max() > 5 or np.abs(s - last).mean() > .5:
            old = None if FAST or not H else H.get(hashlib.md5(f.tobytes()).digest())
            if old: u += 1; hit += 1; os.link(old, f'{d}/{u}.jpg') if not os.path.exists(f'{d}/{u}.jpg') else None; last = s; idx.append(u); continue
            if FAST: im = Image.fromarray(f); u += 1; pool.submit(lambda im=im, u=u: im.resize((im.width * 2, 2160), Image.BICUBIC).save(f'{d}/{u}.jpg', quality=88)); last = s; idx.append(u); continue
            q4 = Image.fromarray(f).resize((pw * 3 // 4, 810), Image.LANCZOS)  # TV anime is drawn below 1080p: 810p in, x4, then down to 2160p looks the same as 1080p in and is 40 % faster
            y = net.run(None, {'x': (np.asarray(q4).transpose(2, 0, 1)[None].astype(np.float32) / 255)})[0][0]; im = Image.fromarray((y.transpose(1, 2, 0) * 255 + .5).astype(np.uint8)); im = im.resize((pw * 2, 2160), Image.LANCZOS); u += 1; pool.submit(im.save, f'{d}/{u}.jpg', quality=96, subsampling=0); last = s
        idx.append(u)
    idx = [1] * wait + idx
    q = np.sort(A[::6, ::8, ::8].reshape(-1, 3) @ np.array([.2126, .7152, .0722])) / 255; total += u
    meta[k] = dict(sig=sig, fps=fps, lo=lo, idx=idx, crop=[px / 1920, pw / 1920], q=[round(float(q[int(p * (len(q) - 1))]), 3) for p in (.02, .1, .25, .5, .75, .9, .98)], unique=u); json.dump(meta, open(mf, 'w')); print(f"{k}: {len(idx)} frames, {u} unique, {hit} reused, {pw}px, {time.time() - t0:.0f}s", flush=True)
pool.shutdown(); print('PREP-DONE', total)
