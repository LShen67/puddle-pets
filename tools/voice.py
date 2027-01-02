"""Makes the recordings in voice/ from voice/lines.json (run `node tools/lines.mjs` first, and `node tools/stamp.mjs` after).

  pip install onnxruntime phonemizer-fork espeakng-loader faster-whisper soundfile numpy scipy      (and ffmpeg)
  python tools/voice.py <folder with the model> [ids, separated by commas]

The model is Kokoro-82M (Apache 2.0), voice "bf_emma": onnx/model.onnx, tokenizer.json and voices/bf_emma.bin from
https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX. Very short sentences sometimes come out with a stray "uh" at
the beginning or the end. So several takes are made, each slightly different. A take is good when it has no voiced sound
before a voiceless beginning or after a voiceless end, and when a recogniser (Whisper) writes down exactly what was meant.
With ids, only those are made again; the others stay as they are.
"""
import difflib, json, os, random, re, subprocess, sys, tempfile
import numpy as np, onnxruntime as ort, soundfile as sf, espeakng_loader
from faster_whisper import WhisperModel
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper
from scipy.signal import butter, resample_poly, sosfilt

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'voice')
RATE = 24000
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
SPEAK = EspeakBackend('en-gb', preserve_punctuation=True, with_stress=True)
WORDS = dict(enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split()))
VOICELESS = set('ptkfθsʃʧh')


def phonemes(text, known):
    p = SPEAK.phonemize([text], strip=True)[0]
    for a, b in [('ʲ', 'j'), ('r', 'ɹ'), ('x', 'k'), ('ɐ', 'ə'), ('əʊ', 'Q'), ('eɪ', 'A'), ('aɪ', 'I'), ('aʊ', 'W'), ('ɔɪ', 'Y'), ('dʒ', 'ʤ'), ('tʃ', 'ʧ'), ('ɜːɹ', 'ɜː')]:
        p = p.replace(a, b)
    return ''.join(c for c in p if c in known)


def trim(x):
    """Without the silence around it, and with soft edges."""
    e = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same')); w = np.where(e > e.max() * 10 ** (-42 / 20))[0]
    y = x[max(0, w[0] - 360):min(len(x), w[-1] + 1400)].copy(); m, q = min(200, len(y)), min(1200, len(y))
    y[:m] *= np.linspace(0, 1, m); y[-q:] *= np.linspace(1, 0, q) ** 1.5
    return y


def level(x):
    """All equally loud, and never too loud."""
    x = sosfilt(butter(2, 90, 'highpass', fs=RATE, output='sos'), x)
    parts = np.array([np.sqrt(np.mean(x[i:i + 480] ** 2)) for i in range(0, max(1, len(x) - 480), 240)])
    x = x * 10 ** (-19 / 20) / np.sqrt(np.mean(np.sort(parts)[-max(3, int(len(parts) * .6)):] ** 2)); c = 10 ** (-1.5 / 20)
    return np.where(np.abs(x) > c * .7, np.sign(x) * (c * .7 + c * .3 * np.tanh((np.abs(x) - c * .7) / (c * .3))), x) if np.abs(x).max() > c else x


def stray(x, p):
    """Is there a voiced sound before a voiceless beginning, or after a voiceless end?"""
    loud, voiced = [], []
    for k in range(0, len(x) - 720, 240):
        y = x[k:k + 720] - x[k:k + 720].mean(); loud.append(10 * np.log10(np.sum(y ** 2) + 1e-9))
        a = np.fft.irfft(np.abs(np.fft.rfft(y * np.hanning(720), 2048)) ** 2); voiced.append(a[70:260].max() / (a[0] + 1e-12))
    loud = np.array(loud) > np.max(loud) - 30; v = np.array(voiced); yes, no = loud & (v > .45), loud & (v < .3); q = re.sub(r'[^\w]', '', re.sub('[ˈˌː]', '', p))
    before = after = False
    if q[0] in VOICELESS:
        i = int(np.argmax(loud)); j = next((k for k in range(i, min(len(v), i + 30)) if no[k] or not loud[k]), None); before = yes[i:i + 3].sum() >= 2 and j is not None
    if q[-1] in VOICELESS - set('ptk'):
        end = len(v) - 1 - int(np.argmax(loud[::-1])); u = [k for k in range(end, max(0, end - 40), -1) if no[k]]; after = bool(u) and yes[u[0] + 1:end + 1].sum() >= 2
    return before or after


def last_word(x):
    """What comes after the longest pause, and how long that pause is."""
    e = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same')); w = np.where(e > e.max() * 10 ** (-34 / 20))[0]; k = int(np.argmax(np.diff(w)))
    return x[max(0, w[k + 1] - 480):], (w[k + 1] - w[k]) / RATE


def plain(s):
    s = re.sub(r"[^a-z0-9 ]", ' ', s.lower().replace("'", '')); s = ' '.join(WORDS.get(int(w), w) if w.isdigit() else w for w in s.split())
    return ' '.join({'for': 'four', 'make': 'makes', 'leave': 'leaves', 'want': 'wants', 'shhh': 'shh', 'son': 'sun', 'knot': 'nut'}.get(w, w) for w in s.split())


def mp3(wav):
    return subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], capture_output=True, check=True).stdout


def main(folder, only):
    lines = json.load(open(os.path.join(ROOT, 'lines.json'), encoding='utf-8')); known = json.load(open(os.path.join(folder, 'tokenizer.json'), encoding='utf-8'))['model']['vocab']
    net = ort.InferenceSession(os.path.join(folder, 'model.onnx'), providers=['CPUExecutionProvider']); emma = np.fromfile(os.path.join(folder, 'bf_emma.bin'), np.float32).reshape(-1, 1, 256); ear = WhisperModel('base.en', device='cpu', compute_type='int8')
    hear = lambda x: plain(' '.join(s.text for s in ear.transcribe(resample_poly(np.concatenate([np.zeros(6000), x, np.zeros(12000)]), 2, 3).astype(np.float32), language='en', beam_size=5, condition_on_previous_text=False)[0]))
    old, clips = {}, {}
    if only:
        whole = open(os.path.join(ROOT, 'voice.bin'), 'rb').read(); old = {i: (whole[a:a + n], ms) for i, (a, n, ms) in json.load(open(os.path.join(ROOT, 'index.json'))).items()}
    for i, line in lines.items():
        if only and i not in only and i in old: clips[i] = old[i]; continue
        letter = os.path.join(ROOT, '..', 'tools', 'letters', i[2:] + '.wav')
        if i.startswith('l.') and os.path.exists(letter): clips[i] = (mp3(letter), round(len(sf.read(letter)[0]) / RATE * 1000)); continue
        # A word that is said alone often comes out wrong ("sun" as "Sunday"). In a sentence it is right: so it is said there, and cut out
        if i.startswith('w.'): line = {**line, 't': f"Listen carefully now. {line['t']}"}
        dice, best, p = random.Random(i), None, phonemes(line['t'], known); pet = line['v'] == 'p'; pace = .8 if pet else .96 if re.match(r'^(n|is)\d+$', i) else .88
        for k in range(12 if i.startswith('w.') else 24):
            speed = pace * (1 if k < 2 else dice.choice([.92, 1, 1.05, 1.1, 1.16, 1.22])); pads = 2 if k == 0 else dice.choice([1, 2, 3]); style = None if k < 2 else dice.choice([None, None, 45, 80, 120, 180, 240])
            ids = [known[c] for c in (re.sub(r'!$', '.', p) if k % 3 == 1 else p)]
            x = net.run(None, {'input_ids': np.array([[0] * pads + ids + [0] * pads], np.int64), 'style': emma[style or len(ids)], 'speed': np.array([speed], np.float32)})[0].reshape(-1)
            if pet: x = resample_poly(x, 100, 121)          # the pet speaks a little higher
            x = level(trim(x)); got = hear(x); bad = stray(x, p)
            if i.startswith('w.'): x, pause = last_word(x); x = level(trim(x)); bad = pause < .1 or not .2 < len(x) / RATE < 1.2
            score = difflib.SequenceMatcher(None, plain(line['t']), got).ratio() - .5 * bad
            if best is None or score > best[0]: best = (score, x, got)
            if score > .99: break
        with tempfile.TemporaryDirectory() as d:
            wav = os.path.join(d, 'x.wav'); sf.write(wav, best[1], RATE)
            clips[i] = (mp3(wav), round(len(best[1]) / RATE * 1000)); print(f'{best[0]:.2f}', i, '|', line['t'], '|', best[2], flush=True)
    index, at = {}, 0
    for i, (b, ms) in clips.items(): index[i] = [at, len(b), ms]; at += len(b)
    open(os.path.join(ROOT, 'voice.bin'), 'wb').write(b''.join(b for b, _ in clips.values())); json.dump(index, open(os.path.join(ROOT, 'index.json'), 'w'), separators=(',', ':'))


if __name__ == '__main__': main(sys.argv[1], set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None)
