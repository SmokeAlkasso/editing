"""Speech to words with timestamps. usage: words.py audio out.json [language|auto] [end_seconds]
Transcribes twice (as is, and with the music pushed back) and keeps the better result: voices buried in music make Whisper invent text otherwise."""
import sys, json, os, subprocess
import numpy as np
from faster_whisper import WhisperModel
here = os.path.dirname(os.path.abspath(__file__)); size = os.environ.get('WHISPER_MODEL', 'medium')
src, out = sys.argv[1], sys.argv[2]; lang = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] not in ('', 'auto') else None; end = sys.argv[4] if len(sys.argv) > 4 else None
model = WhisperModel(os.path.join(here, '..', '.ai', 'models', 'whisper-' + size), device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4)
def audio(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, *(['-t', end] if end else []), '-vn', '-af', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32)
FAKE = ('thanks for watching', 'thank you for watching', 'subscribe', 'subtitles by', 'like and share', 'see you next', 'ご視聴', 'untertitel', 'amara.org')  # typical inventions over music
def go(a, language, vad, shift=0.0):
    segs, info = model.transcribe(a, language=language, word_timestamps=True, beam_size=5, condition_on_previous_text=False, vad_filter=vad); lines = []
    for s in segs:
        if any(f in s.text.lower() for f in FAKE): continue
        ws = [dict(w=w.word.strip(), t=round(max(0, float(w.start) - shift), 3), e=round(float(w.end) - shift, 3), p=round(float(w.probability), 2)) for w in (s.words or []) if w.word.strip()]
        ws = [w for w in ws if w['e'] - w['t'] < 3]
        if ws: lines.append(dict(text=' '.join(w['w'] for w in ws), words=ws))
    return dict(language=info.language, confidence=round(float(info.language_probability), 2), score=round(sum(w['p'] ** 1.5 for l in lines for w in l['words']), 2), lines=lines)
VOICE = 'highpass=f=180,lowpass=f=4200,dynaudnorm=f=150:g=9'; best = None; o = audio('anull'); dur = len(o) / 16000
for name, f, vad, pad in (('original', 'anull', False, 0), ('voice', VOICE, False, 0), ('voice+pause', VOICE, False, .7), ('voice+vad', VOICE, True, 0), ('voice strong', 'highpass=f=250,lowpass=f=3400,dynaudnorm=f=80:g=5:p=.95', False, .3)):
    a = o if f == 'anull' else audio(f); r = dict(go(np.concatenate([np.zeros(int(pad * 16000), np.float32), a]), lang, vad, pad), source=name)
    if best is None or r['score'] > best['score'] + .5: best = r
    if name != 'original' and best['score'] > .9 * dur: break  # about one confident word per second: good enough
json.dump(best, open(out, 'w'), ensure_ascii=False, indent=1)
