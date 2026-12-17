# The sound numbers for the report.   python3 soundcheck.py <mix.wav> <voice stem.wav> <music stem.wav>
import numpy as np, sys, json, os, subprocess, scipy.io.wavfile as wf
D = os.path.dirname(os.path.abspath(__file__)) + '/'; P = json.load(open(D + 'plan.json')); K = P['K']
def rd(p): sr, x = wf.read(p); return sr, x.astype(np.float32) / 32768
sr, mix = rd(sys.argv[1]); _, v = rd(sys.argv[2]); _, m = rd(sys.argv[3]); n = min(len(mix), len(v), len(m)); mix, v, m = mix[:n], v[:n], m[:n]; t = np.arange(n) / sr
dB = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
e = np.convolve(np.abs(v).max(1), np.ones(4800) / 4800, 'same'); talk = e > .02
# voice steadiness: the level of every sentence as placed
lv = [dB(v[int(s['out'] * sr):int((s['out'] + s['b'] - s['a']) * sr)][talk[int(s['out'] * sr):int((s['out'] + s['b'] - s['a']) * sr)]]) for s in P['segs']]
print('voice per sentence dB: min %.1f max %.1f (one fixed gain; the spread is James\'s own delivery)' % (min(lv), max(lv)))
win = (t > 36) & (t < 120)
quiet = np.convolve((~talk).astype(float), np.ones(sr // 2) / (sr // 2), 'same') > .99
print('music in pauses %.1f dB, under speech %.1f dB, difference %.1f dB (36-120 s)' % (dB(m[win & quiet]), dB(m[win & talk]), dB(m[win & quiet]) - dB(m[win & talk])))
print('voice over music while speaking: %.1f dB' % (dB(v[win & talk]) - dB(m[win & talk])))
# clipped word starts: a sentence whose first 12 ms are already loud was cut into
W = json.load(open(D + 'words_b.json'))['words']; bad = 0
for s in P['segs']:
    i = int(s['out'] * sr); head = np.abs(v[i:i + int(.012 * sr)]).max(); body = np.abs(v[i:i + int(.6 * sr)]).max()
    first = min((w['start'] for w in W if w.get('type', 'word') == 'word' and w['start'] >= s['a'] - .02), default=s['a'])
    if head > .25 * body or first - s['a'] < 0: bad += 1
print('clipped sentence starts:', bad, 'of', len(P['segs']))
for a, b in ((0, 6), (24, 32), (len(mix) / sr - 6, len(mix) / sr)):
    print('%.1f-%.1f s, second by second, mix dB:' % (a, b), ' '.join('%.0f' % dB(mix[int(x * sr):int((x + 1) * sr)]) for x in np.arange(a, b - .5, 1)))
r = subprocess.run(['ffmpeg', '-nostats', '-i', sys.argv[1], '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
print([l.strip() for l in r.splitlines() if l.strip().startswith(('I:', 'Peak:', 'LRA:'))][-3:])
