# Soundtrack for master v7 (17 Dec 2026, after James's notes on v6: the sung "Own it!" felt random, the jingle was not premium,
# "pick the best music, it should have some soul to it"):
#   - James's one continuous take (the same take and timings as v6), placed sentence by sentence, at ONE fixed gain
#   - ONE score (score.mp3) for the whole film as a low bed: a gentle dip under the voice with slow slopes, never pumping;
#     it is let up a little in the opening seconds, at the reveal (the pause before "This is Deedmade") and on the end card
#   - no singing, no jingle, no sound effects. The score's own ending lands on the end card; the film then fades to black.
# Usage: python3 mix7.py <out.wav> [--stems]
import numpy as np, subprocess, os, sys, json, scipy.io.wavfile as wf
D = os.path.dirname(os.path.abspath(__file__)) + '/'
P = json.load(open(D + 'plan.json')); K = P['K']
SR = 48000; DUR = 136.6; N = int(round(SR * DUR))
OUT = sys.argv[1] if len(sys.argv) > 1 else D + 'master7.wav'
UNDER = -17.0      # the bed sits this many dB under James's speaking level
DIP = .16          # and eases down about 1.5 dB more while he speaks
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
def ramp(t0, t1, up=True):
    x = np.clip((np.arange(N) / SR - t0) / (t1 - t0), 0, 1); s = np.sin(x * np.pi / 2) ** 2; return s if up else 1 - s
db = lambda d: 10 ** (d / 20)

vo = load(D + 'vo.mp3'); voice = np.zeros((N, 2))
for s in P['segs']: put(voice, fades(vo[int(s['a'] * SR):int(s['b'] * SR)], .012, .04), s['out'])
voice /= np.abs(voice).max(); voice *= .9
e = np.convolve(np.abs(voice).max(1), np.ones(4800) / 4800, 'same'); talk = e > .02
vrms = np.sqrt((voice[talk] ** 2).mean())

mu = load(D + 'score.mp3'); music = np.zeros((N, 2)); put(music, mu, 0)
t = np.arange(N) / SR; body = (t > 40) & (t < 110)
music *= vrms * db(UNDER) / np.sqrt((music[body] ** 2).mean())
von = follow(np.clip(np.convolve(talk.astype(float), np.ones(48000) / 48000, 'same') * 2.0, 0, 1), .35, 1.6)
IMPL = K['became'] + 1.35
lift = np.zeros(N)                                           # in dB, all slow slopes
lift += 4.0 * ramp(22.0, 27.0, up=False)                     # the score's quiet opening is let up a little
lift += 8.0 * ramp(IMPL - .6, IMPL + .6) * ramp(K['thisis'] - .9, K['thisis'] + .2, up=False)   # the reveal
lift += 10.0 * ramp(K['voend'] - .1, K['voend'] + 1.8)        # the end card
music *= (db(lift) * (1 - DIP * von) * ramp(0, .6) * ramp(DUR - 1.6, DUR - .1, up=False))[:, None]

mix = voice + music
GAIN = db(5.5)
tmp = OUT.replace('.wav', '.pre.wav'); os.makedirs(os.path.dirname(OUT) or '.', exist_ok=True)
def save(path, x):
    wf.write(tmp, SR, (x * GAIN).astype(np.float32))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'alimiter=limit=0.84:attack=4:release=60:level=0', '-c:a', 'pcm_s16le', path], check=True); os.remove(tmp)
save(OUT, mix); print('ok', OUT, DUR)
if '--stems' in sys.argv:
    for n, x in (('voice', voice), ('music', music)): save(OUT.replace('.wav', f'-{n}.wav'), x)
