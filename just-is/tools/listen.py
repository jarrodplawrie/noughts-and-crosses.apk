"""Listens to every recording with a speech-to-text model and lists the ones that don't match the script.

    python tools/listen.py WHISPER_FOLDER [part/parts] [keys.json]

WHISPER_FOLDER is sherpa-onnx-whisper-small.en, from https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models
Names are often heard with another spelling, so read the list: it is a list of things to check, not of mistakes.
"""
import base64, difflib, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, sherpa_onnx as so
from record import OUT, number, read
m = os.path.join(sys.argv[1], 'small.en-'); part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '1/1').split('/'))
asr = so.OfflineRecognizer.from_whisper(encoder=m + 'encoder.int8.onnx', decoder=m + 'decoder.int8.onnx', tokens=m + 'tokens.txt', num_threads=1)
def plain(t):
    t = re.sub(r'\d+', lambda x: number(int(x[0])), t.lower().replace('’', "'").replace(',', '')); t = re.sub(r'\bmister\b', 'mr', t)
    return re.sub(r"[^a-zà-ÿ ]", '', t.replace('-', ' ')).split()
only = set(json.load(open(sys.argv[3]))) if len(sys.argv) > 3 else None   # a JSON list of keys
clips = [c for c in [(p[:-3], k, v) for p in sorted(os.listdir(OUT)) for k, v in read(p[:-3]).items()] if not only or c[1] in only][part - 1::parts]
bad = 0
for pack, key, v in clips:
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'], input=base64.b64decode(v), stdout=subprocess.PIPE, check=True).stdout, dtype=np.float32)
    s = asr.create_stream(); s.accept_waveform(16000, x); asr.decode_stream(s)
    want, got = plain(key.split('|', 1)[1]), plain(s.result.text)
    score = difflib.SequenceMatcher(None, ''.join(want), ''.join(got)).ratio()
    if want != got and score < .93: bad += 1; print(f'{score:.2f} {len(x) / 16000:.1f}s [{pack}] {key}  =>  {s.result.text.strip()}', flush=True)
print(f'listened to {len(clips)}, {bad} to check')
