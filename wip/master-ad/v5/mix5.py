# Soundtrack for master v5: James's one continuous take (cut only at sentence gaps), the keynote score under it,
# the "Stop renting. Own it." jingle at the end and as two short stingers, sound effects for the aha moments.
import numpy as np, subprocess, os, json, scipy.io.wavfile as wf
D = '/home/claude/deedmade-media/wip/master-ad/v5/'; D3 = '/home/claude/deedmade-media/wip/master-ad/v3/'; G = '/home/claude/nv/gen/'
P = json.load(open(D + 'plan.json')); K = P['K']; J = P['jing']
SR = 48000; DUR = (round((J['at'] + J['len'] + .6) * 30 + .4999)) / 30; N = int(SR * DUR)
OUT = '/home/claude/nv/out/master5.wav'
IMPL = K['became'] + 1.35

def load(p):
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(a, np.float32).reshape(-1, 2).copy()
def put(b, x, t, g=1.0):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x)); b[i:j] += x[:j - i] * g
def fades(x, fi=.02, fo=.05):
    x = x.copy(); a = int(fi * SR); b = int(fo * SR)
    if a: x[:a] *= np.linspace(0, 1, a)[:, None]
    if b: x[-b:] *= np.linspace(1, 0, b)[:, None]
    return x
def follow(target, att, rel):
    sm = np.zeros(N); g = 0; a, r = np.exp(-48 / (att * SR)), np.exp(-48 / (rel * SR))
    for n in range(0, N, 48):
        tg = target[n]; g = tg + (g - tg) * (a if tg > g else r); sm[n:n + 48] = g
    return sm
def peak(x): return np.argmax(np.abs(x).max(1)) / SR

# James: one take, placed sentence by sentence
vo = load(D + 'vo.mp3'); voice = np.zeros((N, 2))
for s in P['segs']: put(voice, fades(vo[int(s['a'] * SR):int(s['b'] * SR)], .015, .04), s['out'])
voice /= np.abs(voice).max(); voice *= .9

# the jingle: whole at the end, and its choir "Own it!" as stingers on the two big reveals
jg = load(D + 'jingle.mp3'); sing = np.zeros((N, 2))
put(sing, fades(jg, .005, .3), J['at'], .6)
st = jg[int(4.6 * SR):int(6.7 * SR)]
for t in J['mid']: put(sing, fades(st, .03, .5), t, .75)
sing *= .88 / (np.abs(jg).max() + 1e-9)

# the score, ducked under the voice and out under the singing
mu = load(D + 'music_v4.mp3'); music = np.zeros((N, 2)); put(music, mu, 0)
e = np.convolve(np.abs(voice).max(1), np.ones(1440) / 1440, 'same')
von = follow(np.clip(np.convolve((e > .03).astype(float), np.ones(14400) / 14400, 'same') * 2.5, 0, 1), .05, .45)
son = np.zeros(N)
for t in J['mid']: son[int((t - .1) * SR):int((t + 2.0) * SR)] = 1
son[int((J['at'] - .3) * SR):] = 1
son = follow(son, .08, .4)
fade = np.ones(N); i0 = int((J['at'] - .8) * SR); fade[i0:] = np.linspace(1, 0, N - i0) ** 2
music *= ((1 - .78 * von) * (1 - .92 * son) * fade)[:, None] * .6

# sound for the pictures
fx = np.zeros((N, 2))
for name, t, s0, s1, gn in [('tired', K['login'] - .3, 0, K['addup'] - K['login'] + .1, .45), ('landlord', K['ownnone'] - .25, 0, K['whatif'] - K['ownnone'] + .1, .55), ('barber', K['accounts'] - .2, 0, 4.8, .35)]:
    p = G + name + '.mp4'
    if os.path.exists(p):
        x = load(p)[int(s0 * SR):int(s1 * SR)]
        if len(x): put(fx, fades(x, .05, .2), t, gn)
pr = load(D + 'sfx_printer.mp3'); put(fx, fades(pr, .02, .3), K['addup'] + .1, .4)
sp = load(D + 'sfx_stamp.mp3'); put(fx, sp, K['forever'] - peak(sp), .8)
imp = load(D3 + 'sfx_implode.mp3'); put(fx, imp, IMPL - peak(imp), .9); put(fx, sp, K['zero'] - .05 - peak(sp), .55)

mix = voice + music + sing + fx
mix /= max(1.0, np.abs(mix).max())
os.makedirs(os.path.dirname(OUT), exist_ok=True)
wf.write(OUT, SR, (mix * 32767 * .97).astype(np.int16)); print('ok', OUT, DUR)
