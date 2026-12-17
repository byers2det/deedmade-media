# Writes <work>/takes.json: how many frames each recording has, and the top colour of each phone recording
# (the strip above the page inside the phone, behind the camera cut-out, takes that colour).   python3 takes.py <work folder>
import os, sys, json
from PIL import Image
W = sys.argv[1]; out = {}
for n in sorted(os.listdir(W + '/takes')):
    fs = sorted(f for f in os.listdir(f'{W}/takes/{n}') if f.endswith('.jpg'))
    if not fs: continue
    out[n] = {'n': len(fs)}
    if n.endswith('_phone'): out[n]['top'] = list(Image.open(f'{W}/takes/{n}/{fs[0]}').convert('RGB').getpixel((30, 4)))
json.dump(out, open(W + '/takes.json', 'w')); print(len(out), 'takes')
