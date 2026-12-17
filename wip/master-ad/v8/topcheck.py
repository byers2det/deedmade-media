# Is anything sliced by a screen's top edge while a shot rests?   python3 -I topcheck.py <work folder> [<out.json>]
# For every device shot, at its start, at each recording's first and last frame (the rest positions) and at its end, this reads
# the recording frame that shows and passes it when the page is at its very top (scroll 0, from the take's meta.json, so its
# header is whole), or when (a) the filming's own test of the page's element boxes found nothing crossing the top edge and
# nothing starting within 12 px of it, and (b) in the picture itself the top 10 rows are flat (no column changes down them).
# The builder is one continuous film of a page that never scrolls: every 15th frame of it is tested in the picture.
import sys, json, os, numpy as np
from PIL import Image
W = sys.argv[1]; P = json.load(open(W + '/play.json')); res = []; bad = []
def flat(path, edge=0):
    im = Image.open(path).convert('RGB'); k = im.size[0] / (1440 if im.size[0] > im.size[1] else 390); A = np.asarray(im).astype(int); y0 = int(round(edge * k)); band = A[y0:y0 + int(round(10 * k))]
    ch = (band.max(0) - band.min(0)).max(1); return float((ch > 14).mean())   # share of columns that change down the top 10 rows
for s in P['shots']:
    for name, frames in s['recordings'].items():
        mp = f'{W}/takes/{name}/meta.json'; meta = json.load(open(mp)) if os.path.exists(mp) else None
        pts = sorted(set([frames[0], frames[-1]] + ([0, meta['frames'] - 1] if meta else list(range(frames[0], frames[-1], 15)))))
        pts = [f for f in pts if frames[0] <= f <= frames[-1]]
        for f in pts:
            y = meta['scrollY'][f] if meta and meta.get('scrollY') else 0; e = None
            if meta and y: e = meta['start'] if y == meta['start']['y'] else meta['end'] if y == meta['end']['y'] else {'top': False, 'off': ['mid-scroll'], 'edge': 0}
            share = flat(f'{W}/takes/{name}/f{f:05d}.jpg', e['edge'] if e else 0)
            ok = (y == 0) if not e else (e['top'] and share < .004)
            if not meta: ok = share < .004   # the builder: its top bar must sit flat against the top edge
            r = {'shot': s['set'], 'recording': name, 'frame': f, 'scrollY': y, 'atPageTop': y == 0, 'boxesClear': None if not e else e['top'], 'bottomBetweenLines': None if not e else e.get('bottom'), 'columnsChangingInTop10Rows': round(share, 4), 'ok': bool(ok)}
            res.append(r); bad += [] if ok else [r]
print('rest frames checked:', len(res), '| at the page top:', sum(r['atPageTop'] for r in res), '| resting lower with a clear top edge:', sum((not r['atPageTop']) and r['ok'] for r in res), '| FAILED:', len(bad))
for r in res:
    if not r['atPageTop'] or not r['ok']: print(' ', r)
if len(sys.argv) > 2: json.dump({'checked': len(res), 'failed': bad, 'all': res}, open(sys.argv[2], 'w'))
sys.exit(1 if bad else 0)
