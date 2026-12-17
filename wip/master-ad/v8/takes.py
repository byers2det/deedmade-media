# Counts the frames of every recording in <work>/takes, notes each phone recording's top colour (for the status bar) and each
# recording's average colour (for the light its screen throws on the setting), lists the settings: writes takes.json and v8/settings.json.
# python3 -I takes.py <work folder>
import json, os, sys, glob
from PIL import Image
W = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); out = {}
for d in sorted(glob.glob(W + '/takes/*')):
    fs = sorted(glob.glob(d + '/f*.jpg')); n = os.path.basename(d); o = {'n': len(fs)}
    im = Image.open(fs[len(fs) // 2]).convert('RGB')
    if n.endswith('_phone'): o['top'] = list(Image.open(fs[0]).convert('RGB').getpixel((4, 4)))
    o['w'] = 390 if n.endswith('_phone') else 1440; o['h'] = round(o['w'] * im.size[1] / im.size[0])   # the size it was filmed at
    a = im.resize((1, 1), Image.BOX).getpixel((0, 0)); o['avg'] = [int(x * .75) for x in a]
    out[n] = o
json.dump(out, open(W + '/takes.json', 'w'))
B = json.load(open(HERE + '/boxes.json')); S = {}
for n, box in B.items():
    if n == '_': continue
    s = json.load(open(f'{W}/set/{n}.json')); S[n] = {'kind': 'dev', 'screen': s['screens'][0], 'box': box}
for n in ['t1', 't2', 't3', 't4']: S[n] = {'kind': 'bg'}
for n in ['p_tired', 'p_empty', 'p_barber']: S[n] = {'kind': 'ai', 'frames': len(glob.glob(f'{W}/gen/{n}/f*.jpg'))}
json.dump(S, open(HERE + '/settings.json', 'w'), indent=1); print(len(out), 'recordings,', len(S), 'settings')
