# Soundtrack for master v6 (16 Dec 2026, after James's notes on the outreach videos: "the narration keeps cutting out",
# "the transition swipe and sound is distracting"):
#   - James's one continuous take, placed sentence by sentence, at ONE fixed gain (no leveller)
#   - the score as a low, level bed for the whole film: it dips about 2 dB under the voice with slow slopes, never pumps
#   - no sound effects (the printer, the stamps and the implosion are gone)
#   - the jingle eases in under the last line and fades out with the picture
# Usage: python3 mix6.py <out.wav>
import numpy as np, subprocess, os, sys, json, scipy.io.wavfile as wf
D = os.path.dirname(os.path.abspath(__file__)) + '/'
P = json.load(open(D + 'plan.json')); K = P['K']; J = P['jing']
SR = 48000; DUR = (round((J['at'] + J['len'] + .6) * 30 + .4999)) / 30; N = int(SR * DUR)
OUT = sys.argv[1] if len(sys.argv) > 1 else D + 'master6.wav'
BED, DIP = .19, .22            # the bed's level, and how far it eases down while James speaks (about 2 dB)
def load(p):
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(a, np.float32).reshape(-1, 2).copy()
def put(b, x, t, g=1.0):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x)); b[i:j] += x[:j - i] * g
def fades(x, fi=.02, fo=.05):
    x = x.copy(); a = int(fi * SR); b = int(fo * SR)
    if a: x[:a] *= (np.sin(np.linspace(0, np.pi / 2, a)) ** 2)[:, None]
    if b: x[-b:] *= (np.cos(np.linspace(0, np.pi / 2, b)) ** 2)[:, None]
    return x
def follow(target, att, rel):
    sm = np.zeros(N); g = 0; a, r = np.exp(-48 / (att * SR)), np.exp(-48 / (rel * SR))
    for n in range(0, N, 48):
        tg = target[n]; g = tg + (g - tg) * (a if tg > g else r); sm[n:n + 48] = g
    return sm
def ramp(t0, t1, up=True):   # a smooth 0..1 (or 1..0) between two times
    x = np.clip((np.arange(N) / SR - t0) / (t1 - t0), 0, 1); s = np.sin(x * np.pi / 2) ** 2; return s if up else 1 - s

# James: one take, placed sentence by sentence, the same gain throughout
vo = load(D + 'vo.mp3'); voice = np.zeros((N, 2))
for s in P['segs']: put(voice, fades(vo[int(s['a'] * SR):int(s['b'] * SR)], .012, .04), s['out'])
voice /= np.abs(voice).max(); voice *= .9

# the jingle: eased in after the last line, out with the picture; its "Own it!" twice, softly, on the two reveals
jg = load(D + 'jingle.mp3'); jg /= (np.abs(jg).max() + 1e-9); sing = np.zeros((N, 2))
put(sing, fades(jg, .6, .3), J['at'], .42)
st = jg[int(4.6 * SR):int(6.7 * SR)]
for t in J['mid']: put(sing, fades(st, .25, .7), t, .34)
sing *= (ramp(DUR - 4.2, DUR - .15, up=False))[:, None]

# the score: one level, a slow gentle dip under the voice, a little room for the two sung moments, handed to the jingle
mu = load(D + 'music_v4.mp3'); music = np.zeros((N, 2))
# the score was written for a shorter film and fades from two minutes in: it is eased into an earlier stretch of itself,
# so the bed holds its level under the closing lines (v5 played them almost dry)
X0, XL = 112.0, 5.0
put(music, mu[:int((X0 + XL) * SR)] * ramp(X0, X0 + XL, up=False)[:int((X0 + XL) * SR), None], 0)
put(music, mu[int(60 * SR):] * (np.sin(np.clip(np.arange(len(mu) - int(60 * SR)) / (XL * SR), 0, 1) * np.pi / 2) ** 2)[:, None], X0)
e = np.convolve(np.abs(voice).max(1), np.ones(4800) / 4800, 'same')
von = follow(np.clip(np.convolve((e > .02).astype(float), np.ones(48000) / 48000, 'same') * 2.0, 0, 1), .35, 1.6)
son = np.zeros(N)
for t in J['mid']: son[int((t - .2) * SR):int((t + 1.9) * SR)] = 1
son = follow(son, .3, .9)
hand = ramp(J['at'] - .2, J['at'] + 1.6, up=False)      # the score gives way as the jingle comes in
music *= (BED * (1 - DIP * von) * (1 - .3 * son) * hand * ramp(0, .8))[:, None]

mix = voice + music + sing
# one fixed gain for everything, then a limiter that only catches the few loudest peaks (it does not ride the level):
# the voice sits at about -16 LUFS, as in the outreach videos
GAIN = 10 ** (5.5 / 20)
tmp = OUT.replace('.wav', '.pre.wav')
os.makedirs(os.path.dirname(OUT) or '.', exist_ok=True)
def save(path, x):
    wf.write(tmp, SR, (x * GAIN).astype(np.float32))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'alimiter=limit=0.84:attack=4:release=60:level=0', '-c:a', 'pcm_s16le', path], check=True); os.remove(tmp)
save(OUT, mix); print('ok', OUT, DUR)
if '--stems' in sys.argv:
    for n, x in (('voice', voice), ('music', music), ('sing', sing)): save(OUT.replace('.wav', f'-{n}.wav'), x)
