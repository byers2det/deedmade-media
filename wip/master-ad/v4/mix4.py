# Soundtrack for master v4: James's voice on top, the keynote score under it (nearly out under the songs),
# the musicals' own sung lines, sound from the generated shots, design hits.
import numpy as np, subprocess, os, scipy.io.wavfile as wf
SR = 48000; DUR = 129.0; N = int(SR * DUR)
D = '/home/claude/deedmade-media/wip/master-ad/v4/'; D3 = '/home/claude/deedmade-media/wip/master-ad/v3/'; G = '/home/claude/nv/gen/'
OUT = '/home/claude/nv/out/master4.wav'

def load(p):
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(a, np.float32).reshape(-1, 2).copy()

def put(b, x, t, g=1.0):
    i = int(t * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x)); b[i:j] += x[:j - i] * g

def fades(x, fi=.02, fo=.05):
    x = x.copy(); a = int(fi * SR); b = int(fo * SR)
    if a: x[:a] *= np.linspace(0, 1, a)[:, None]
    if b: x[-b:] *= np.linspace(1, 0, b)[:, None]
    return x

def follow(target, att, rel):  # smooth a 0..1 control signal
    sm = np.zeros(N); g = 0; a, r = np.exp(-48 / (att * SR)), np.exp(-48 / (rel * SR))
    for n in range(0, N, 48):
        tg = target[n]; g = tg + (g - tg) * (a if tg > g else r); sm[n:n + 48] = g
    return sm

# the voice: James (cloned), lines placed on the picture
VO = [('J1', .15), ('J2', 10.0), ('J3', 21.7), ('J4', 32.4), ('J5', 44.0), ('J6', 52.6), ('J7', 62.0), ('J8', 70.4), ('J9', 78.3),
      ('J10t', 85.9), ('J11', 96.0), ('J12', 106.3), ('J13', 111.6), ('J14', 120.7)]
voice = np.zeros((N, 2))
for k, t in VO: put(voice, fades(load(D + k + '.mp3'), .01, .04), t)
env = np.sqrt(np.convolve(voice.mean(1) ** 2, np.ones(960) / 960, 'same')) + 1e-5
g = np.convolve(np.minimum(1, (0.12 / env) ** 0.35), np.ones(480) / 480, 'same'); voice *= g[:, None]
voice /= np.abs(voice).max(); voice *= .9

# the songs, sung by the characters
SONGS = [('m1', 16.9), ('m2', 29.85), ('m3', 38.3), ('m4', 76.4), ('m5', 104.0)]
sing = np.zeros((N, 2))
for k, t in SONGS: put(sing, fades(load(D + k + '.wav'), .015, .08), t)
sing /= np.abs(sing).max() + 1e-9; sing *= .85

# the score: under the voice it dips, under a song it nearly goes
mu = load(D + 'music_v4.mp3'); music = np.zeros((N, 2))
# the score ends about 121 s; under the m3 song (where it is nearly silent) it steps back 5 s so its big finish lands on the end card
XF = int(.3 * SR); A = mu[:int(39.15 * SR)].copy(); A[-XF:] *= np.linspace(1, 0, XF)[:, None]; put(music, A, 0)
B = mu[int(34.0 * SR):].copy(); B[:XF] *= np.linspace(0, 1, XF)[:, None]; put(music, B, 38.85)
e = np.convolve(np.abs(voice).max(1), np.ones(1440) / 1440, 'same')
von = follow(np.clip(np.convolve((e > .03).astype(float), np.ones(14400) / 14400, 'same') * 2.5, 0, 1), .05, .45)
son = np.zeros(N)
for k, t in SONGS:
    a = int((t - .15) * SR); b = int((t + len(load(D + k + '.wav')) / SR + .1) * SR); son[a:min(N, b)] = 1
son = follow(son, .08, .35)
gain = (1 - .78 * von) * (1 - .9 * son)
fade = np.ones(N); fade[int(127.6 * SR):] = np.linspace(1, 0, N - int(127.6 * SR))
music *= (gain * fade)[:, None] * .6

# sound from the generated shots, and design hits
fx = np.zeros((N, 2))
for name, t, s0, s1, gn in [('tired', 9.8, 0, 3.8, .5), ('landlord', 13.6, 0, 3.3, .6), ('barber', 106.25, 0, 5.3, .35), ('glassv', 22.95, 1.83, 3.4, .7)]:
    p = G + name + '.mp4'
    if os.path.exists(p):
        x = load(p)[int(s0 * SR):int(s1 * SR)]
        if len(x): put(fx, fades(x, .05, .2), t, gn)
imp = load(D3 + 'sfx_implode.mp3'); pk = np.argmax(np.abs(imp).max(1)) / SR; put(fx, imp, 24.35 - pk, .9)

mix = voice + music + sing + fx
mix /= max(1.0, np.abs(mix).max())
os.makedirs(os.path.dirname(OUT), exist_ok=True)
wf.write(OUT, SR, (mix * 32767 * .97).astype(np.int16)); print('ok', OUT)
