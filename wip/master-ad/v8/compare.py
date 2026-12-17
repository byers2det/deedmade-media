# python3 -I compare.py <compare folder> <work folder>     one picture per device shot: the device as it is in the film (start, middle,
# end of the push) with the raw recording frame beside it at the same size, to see that nothing of the recording is cut
import sys, json
from PIL import Image
D, W = sys.argv[1:3]; L = json.load(open(D + '/list.json')); shots = sorted({x['shot'] for x in L})
for sh in shots:
    rows = [x for x in L if x['shot'] == sh]; tiles = []
    for x in rows:
        f = Image.open(x['file']).convert('RGB'); bx, by, bw, bh = x['box']; sx, sy, sw, sh_ = x['screen']
        crop = f.crop((int(bx) - 10, int(by) - 10, int(bx + bw) + 10, int(by + bh) + 10))
        raw = Image.open(W + x['src']).convert('RGB'); raw = raw.resize((int(sw), int(sw * raw.size[1] / raw.size[0])), Image.LANCZOS)
        tiles.append((crop, raw))
    lap = rows[0]['screen'][2] > rows[0]['screen'][3]
    if lap:
        w = max(c.size[0] for c, r in tiles); h1 = max(c.size[1] for c, r in tiles); h2 = max(r.size[1] for c, r in tiles); out = Image.new('RGB', (w * 3 + 40, h1 + h2 + 20), (40, 0, 60))
        for i, (c, r) in enumerate(tiles): out.paste(c, (i * (w + 20), 0)); out.paste(r, (i * (w + 20) + (w - r.size[0]) // 2, h1 + 20))
    else:
        w = max(c.size[0] + r.size[0] + 10 for c, r in tiles); h = max(max(c.size[1], r.size[1]) for c, r in tiles); out = Image.new('RGB', (w * 3 + 40, h), (40, 0, 60))
        for i, (c, r) in enumerate(tiles): out.paste(c, (i * (w + 20), 0)); out.paste(r, (i * (w + 20) + c.size[0] + 10, 10))
    out.save(f"{D}/cmp-{sh}-{rows[0]['set']}.jpg", quality=90); print(sh, rows[0]['set'], out.size)
