"""Records every line in speech.js and writes the packs in voice/.

    pip install sherpa-onnx numpy        (ffmpeg and node are needed too)
    python tools/record.py MODEL_FOLDER [--all]

MODEL_FOLDER is kokoro-multi-lang-v1_0, unpacked from
https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models
Only lines without a recording are made, and recordings no longer used are dropped. --all makes everything again.
"""
import base64, json, multiprocessing as mp, os, re, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'voice')

# Who speaks with which of the model's voices, and how much higher than the recording (children).
VOICE = {
    '': ('bf_emma', 1), 'Milo': ('am_puck', 1.22), 'Amina': ('af_nova', 1), 'Theo': ('am_liam', 1.2), 'Farmer Joy': ('af_bella', 1), 'Sam': ('bm_fable', 1.2),
    'Mr Okafor': ('bm_george', .97), 'Rosa': ('af_jessica', 1), 'Ines': ('af_aoede', 1), 'Dana': ('af_sarah', 1), 'Ravi': ('am_eric', 1), 'Jo': ('am_fenrir', 1),
    'Mrs Lindqvist': ('bf_isabella', .96), 'Yusuf': ('am_michael', 1), 'Kit': ('am_echo', 1.06), 'Bea': ('bf_lily', 1), 'Lucía': ('af_kore', 1), 'Pip': ('af_heart', 1.25),
    'Noor': ('bf_alice', 1), 'Two neighbours': ('am_adam', 1), 'Teacher Ana': ('af_alloy', 1), 'Mei': ('af_river', 1), 'Ash': ('bm_lewis', 1.07), 'Walt': ('am_onyx', .95), 'Mrs Bello': ('af_sky', .95),
}
SECOND = {'Two neighbours': ('bm_daniel', 1)}   # answers every other sentence
IDS = ('af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky am_adam am_echo am_eric am_fenrir am_liam '
       'am_michael am_onyx am_puck am_santa bf_alice bf_emma bf_isabella bf_lily bm_daniel bm_fable bm_george bm_lewis').split()
# The model silently skips words that are not in its list, so these are added to a copy of it.
SAY = {'Amina': 'ɐ m ˈ i ː n ə', 'Theo': 'θ ˈ i ː Q', 'Okafor': 'Q k ˈ ɑ ː f ɔ ː', 'Inez': 'I n ˈ ɛ z', 'Ines': 'ɪ n ˈ ɛ s', 'Dana': 'd ˈ ɑ ː n ə', 'Lindqvist': 'l ˈ ɪ n d k v ɪ s t',
       'Yusuf': 'j ˈ u ː s ʊ f', 'Bea': 'b ˈ i ː', 'Lucía': 'l u ː s ˈ i ː ə', 'Noor': 'n ˈ ʊ ə', 'Mei': 'm ˈ A', 'Walt': 'w ˈ ɔ ː l t', 'enemies': 'ˈ ɛ n ə m i z', 'asked': 'ˈ ɑ ː s k t', 'happened': 'h ˈ a p ə n d'}
# Short lines that came out unclear, with the ending and speed that the listening check understood best.
TAKES = {**{k: ('.', .97) for k in ('|Pay your share', '|Help Theo', '|Help Amina', '|Help Pip', '|Help Yusuf', '|Offer them a plaster', '|Check their teeth', '|Count the steps')},
         '|Help Mr Okafor': (',', .95), '|You paid 8 coins.': ('', .9), '|Let your friend off and fine a stranger': ('', .9),
         'Teacher Ana|Cars come past the school far too fast.': ('', .9), 'Teacher Ana|It’s worst at half past three.': ('', .9)}
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split()

def number(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + (' ' + ONES[n % 10] if n % 10 else '')
    if n < 1000: return ONES[n // 100] + ' hundred' + (' and ' + number(n % 100) if n % 100 else '')
    return number(n // 1000) + ' thousand' + (' ' + number(n % 1000) if n % 1000 else '')
def spoken(t):
    t = re.sub(r'\d+', lambda m: number(int(m[0])), t.replace('’', "'")).replace('moving-in', 'moving in').replace('THEY', 'they')
    return t if t[-1] in '.!?' else t + '.'
def take(who, text):
    # A full stop after a short label makes the model add a sound at the end, so labels go without.
    label = text[-1] not in '.!?' and len(text.split()) <= 4
    end, speed = TAKES.get(f'{who}|{text}', ('', .9) if label else (None, .97)); t = spoken(text)
    return (t if end is None else t.rstrip('.!') + end), speed

def lexicon(model):
    known = {}
    for line in open(os.path.join(model, 'lexicon-gb-en.txt'), encoding='utf8'):
        w = line.split()
        if w: known.setdefault(w[0].lower(), ' '.join(w[1:]))
    known.update({k.lower(): v for k, v in SAY.items()})
    def find(w):
        if w in known: return known[w]
        for end in ("'s", 'es') if re.search('(ss|sh|ch|x)es$', w) else ("'s", 's'):
            if w.endswith(end) and (w[:-len(end)] in known):
                p = known[w[:-len(end)]]; last = p.split()[-1]
                return p + (' ɪ z' if last in 's z ʃ ʒ ʧ ʤ'.split() else ' s' if last in 'p t k f θ'.split() else ' z')
    return known, find

def worker(model, lex, jobs, done):
    import numpy as np, sherpa_onnx as so
    m = lambda f: os.path.join(model, f)
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1, kokoro=so.OfflineTtsKokoroModelConfig(
        model=m('model.onnx'), voices=m('voices.bin'), tokens=m('tokens.txt'), data_dir=m('espeak-ng-data'), lexicon=lex + ',' + m('lexicon-zh.txt')))))
    for pack, who, text in iter(jobs.get, None):
        (whole, speed), out = take(who, text), []; parts = [whole]
        if who in SECOND: parts = re.findall(r'[^.!?]+[.!?]', parts[0])
        for i, part in enumerate(parts):
            voice, up = (SECOND if i % 2 else VOICE)[who]
            a = tts.generate(part.strip(), sid=IDS.index(voice), speed=speed)
            x = np.array(a.samples, dtype=np.float32); loud = np.flatnonzero(np.abs(x) > .01)
            x = x[max(0, loud[0] - 700):loud[-1] + 2200]
            x = x * min(.085 / np.sqrt(np.mean(x ** 2)), .95 / np.abs(x).max())   # everyone about as loud
            rate = 24000
            if up != 1:
                f = f'asetrate={int(rate * up)},aresample={rate},atempo={1 / up ** .8:.4f}'
                x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', f, '-f', 'f32le', '-'], input=x.tobytes(), stdout=subprocess.PIPE, check=True).stdout, dtype=np.float32)
            out += [x, np.zeros(2600, dtype=np.float32)]
        mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-b:a', '40k', '-f', 'mp3', '-'], input=np.concatenate(out[:-1]).tobytes(), stdout=subprocess.PIPE, check=True).stdout
        done.put((pack, who, text, base64.b64encode(mp3).decode()))

def read(pack):
    try: return json.loads(open(os.path.join(OUT, pack + '.js'), encoding='utf8').read().split('(', 1)[1].split(',', 1)[1].rsplit(')', 1)[0])
    except OSError: return {}
def write(pack, clips):
    with open(os.path.join(OUT, pack + '.js'), 'w', encoding='utf8') as f:
        f.write(f'VOICE({json.dumps(pack)},{{\n' + ',\n'.join(f'{json.dumps(k, ensure_ascii=False)}:{json.dumps(v)}' for k, v in clips.items()) + '\n})\n')

def main():
    model = sys.argv[1]; packs = json.loads(subprocess.run(['node', os.path.join(HERE, 'script.cjs')], capture_output=True, check=True).stdout)
    known, find = lexicon(model); words = {w.lower() for p in packs.values() for _, t in p for w in re.findall(r"[^\W\d_]+(?:'[^\W\d_]+)?", spoken(t))}
    words |= {'x-ray'}
    lost = sorted(w for w in words if not find(w))
    if lost: sys.exit('Add how to say these to SAY: ' + ', '.join(lost))
    print('worked out:', {w: find(w) for w in sorted(words) if w not in known})
    lex = tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False, encoding='utf8')
    extra = {w: find(w) for w in words}; known.update(extra); lex.write(''.join(f'{k} {v}\n' for k, v in known.items())); lex.close()
    have = {p: {} if '--all' in sys.argv else read(p) for p in packs}
    todo = [(p, w, t) for p, l in packs.items() for w, t in l if f'{w}|{t}' not in have[p]]
    print(len(todo), 'lines to record', flush=True)
    jobs, done = mp.Queue(), mp.Queue(); crew = [mp.Process(target=worker, args=(model, lex.name, jobs, done), daemon=True) for _ in range(min(3, len(todo)))]
    for j in todo + [None] * len(crew): jobs.put(j)
    for c in crew: c.start()
    for i in range(len(todo)):
        while True:
            try: p, w, t, clip = done.get(timeout=5); break
            except Exception:
                if any(c.exitcode for c in crew): sys.exit('A recording process stopped')
        have[p][f'{w}|{t}'] = clip
        if i % 50 == 49 or i == len(todo) - 1:
            print(i + 1, 'done', flush=True)
            for q in packs: write(q, {f'{w}|{t}': have[q][f'{w}|{t}'] for w, t in packs[q] if f'{w}|{t}' in have[q]})
    os.unlink(lex.name)
if __name__ == '__main__': main()
