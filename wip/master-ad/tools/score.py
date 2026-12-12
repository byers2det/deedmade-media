# An original music bed + effects for each video, built to its timeline (after video/engine/score.py).
#   python3 score.py spec.json out.wav
import json, sys, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000
sp = json.load(open(sys.argv[1])); DUR = sp['dur']; N = int(SR * (DUR + .5))
rng = np.random.default_rng(sp.get('seed', 7))
L = np.zeros(N); R = np.zeros(N)
BPM = sp.get('bpm', 116); BEAT = 60 / BPM; BAR = 4 * BEAT
def put(sig, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    if i < 0: sig = sig[-i:]; i = 0
    j = min(N, i + len(sig)); s = sig[:j - i] * g
    L[i:j] += s * np.sqrt(.5 * (1 - pan)) * 1.41; R[i:j] += s * np.sqrt(.5 * (1 + pan)) * 1.41
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], 'band', output='sos'), x)
def saw(f, n): t = np.arange(n) / SR; return 2 * ((f * t) % 1) - 1
def nt(m): return 440 * 2 ** ((m - 69) / 12)
def kick():
    n = int(.45 * SR); t = np.arange(n) / SR; f = 45 + 120 * np.exp(-t * 32)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 1.7)
def hat(o=False):
    n = int((.16 if o else .045) * SR); x = hp(rng.standard_normal(n), 8000); return x * np.exp(-np.arange(n) / SR * (16 if o else 75)) * .5
def clap():
    n = int(.3 * SR); x = bp(rng.standard_normal(n), 1000, 5000); t = np.arange(n) / SR
    e = sum(np.exp(-np.maximum(0, t - d) * 55) * (t >= d) for d in (0, .011, .023)) + np.exp(-t * 13) * .5; return x * e * .45
def impact(big=1.0):
    n = int(2.6 * SR); t = np.arange(n) / SR; f = 32 + 70 * np.exp(-t * 9)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8)
    nz = lp(rng.standard_normal(n), 2200) * np.exp(-t * 6) * .6
    return np.tanh((sub * 1.3 + nz) * 1.2) * big
def whoosh(d=.45):
    n = int(d * SR); t = np.arange(n) / SR; x = rng.standard_normal(n); out = np.zeros(n); seg = 512
    for k in range(0, n, seg):
        q = k / n; fc = 300 + 4500 * q ** 2; out[k:k + seg] = bp(x[k:k + seg + 64], fc, min(fc * 2.2, SR / 2 - 200))[:len(out[k:k + seg])]
    return out * np.sin(np.pi * t / d) ** 2
def riser(d=1.5):
    n = int(d * SR); t = np.arange(n) / SR; q = t / d
    x = bp(rng.standard_normal(n), 500, 9000) * q ** 2 * .5
    tone = sum(np.sin(2 * np.pi * np.cumsum(220 * 2 ** (2 * q) * k) / SR) / k for k in (1, 2, 3)) * q ** 3 * .2
    return x + tone
def key():  # a soft keyboard tick
    n = int(.05 * SR); t = np.arange(n) / SR; return (hp(rng.standard_normal(n), 2500) * np.exp(-t * 140) * .6 + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 200) * .3)
def click():  # trackpad click
    n = int(.06 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 160) * .7 + hp(rng.standard_normal(n), 3000) * np.exp(-t * 220) * .4
def tap():  # a finger tap: a soft pop
    n = int(.12 * SR); t = np.arange(n) / SR; f = 900 * np.exp(-t * 40) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 45) * .8
def bell(m, d=1.4):
    n = int(d * SR); t = np.arange(n) / SR; f = nt(m)
    return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + .25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)) * np.exp(-t * 3.2) * .5
def swish(): return whoosh(.28) * 1.2
# harmony: bright and moving (E major: E B C#m A), one chord per bar
PROG = [(52, [64, 68, 71, 75]), (47, [63, 66, 71, 75]), (49, [64, 68, 73, 76]), (45, [64, 69, 73, 76])]
end = sp['land']; cuts = [c for c in sp['cuts'] if .05 < c < end - .05]
t = 0.0; k = 0
while t < end - .02:
    bar = int(t / BAR); ch = PROG[bar % 4]; first = t < BAR * 1  # lighter first bar
    put(kick(), t, .5 if not first or k % 2 == 0 else .0)
    put(hat(), t + BEAT / 2, .22, .3); put(hat(), t + BEAT / 4, .09, -.3); put(hat(), t + 3 * BEAT / 4, .09, .2)
    if k % 2 == 1 and not first: put(clap(), t, .3)
    for h in range(2):
        n = int(BEAT / 2 * SR); s = lp(saw(nt(ch[0] - 12), n) + .5 * saw(nt(ch[0] - 12) * 1.004, n), 520)
        env = np.minimum(1, np.arange(n) / (.01 * SR)) * np.exp(-np.arange(n) / SR * 3)
        if h == 0: env *= np.minimum(1, (np.arange(n) / SR) / .1)
        put(s * env, t + h * BEAT / 2, .2)
    for h in range(4):
        m = ch[1][(k * 4 + h) % 4]; n = int(.25 * SR); tt = np.arange(n) / SR
        s = (np.sin(2 * np.pi * nt(m) * tt) + .35 * np.sin(2 * np.pi * nt(m) * 2 * tt)) * np.exp(-tt * 14)
        put(s, t + h * BEAT / 4, .06, (-.45 if h % 2 else .45))
    if k % 4 == 0:
        n = int(BAR * SR); tt = np.arange(n) / SR; s = np.zeros(n)
        for m in ch[1]:
            for dt in (-.07, .07): s += saw(nt(m - 12) * 2 ** (dt / 12), n)
        env = np.minimum(1, tt / .3) * np.minimum(1, (BAR - tt) / .3)
        put(lp(s, 1500) * env, t, .03)
    t += BEAT; k += 1
put(impact(.8), 0, .5)
for c in cuts: put(whoosh(.4), c - .3, .16, rng.uniform(-.5, .5))
for x in sp.get('ticks', []): put(key(), x, .35, rng.uniform(-.2, .2))
for x in sp.get('clicks', []): put(click(), x, .45)
for x in sp.get('taps', []): put(tap(), x, .5)
for x in sp.get('swish', []): put(swish(), x - .12, .32, rng.uniform(-.4, .4))
for x in sp.get('whoosh', []): put(whoosh(.5), x - .2, .3)
if 'chime' in sp:
    for i, m in enumerate((76, 80, 83, 88)): put(bell(m), sp['chime'] + i * .07, .32, (-.3 + .2 * i))
if 'open' in sp:
    for i, m in enumerate((71, 76)): put(bell(m, 1.0), sp['open'] + i * .09, .22)
put(riser(1.5), end - 1.5, .4)
put(impact(1.15), end, .6)
n = int((DUR - end + .5) * SR); tt = np.arange(n) / SR; s = np.zeros(n)
for m in (40, 52, 59, 64, 68, 71):
    for dt in (-.08, .08): s += saw(nt(m) * 2 ** (dt / 12), n)
put(lp(s, 2000) * np.minimum(1, tt / .04) * np.exp(-tt * .45), end, .045)
for i, m in enumerate((76, 80, 83)): put(bell(m, 2.0), end + .05 + i * .06, .2)
mix = np.stack([L, R], 1); mix = hp(mix.T, 28).T
fade = np.ones(len(mix)); fo = int(.6 * SR); e = int(SR * DUR); fade[e - fo:e] = np.linspace(1, 0, fo); fade[e:] = 0; mix *= fade[:, None]
mix = mix / max(1e-6, np.abs(mix).max()) * .89
wavfile.write(sys.argv[2], SR, (mix[:int(SR * DUR)] * 32767).astype(np.int16))
print('score', DUR, 'cuts', len(cuts))
