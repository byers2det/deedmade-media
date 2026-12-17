# v9's settings (v8's method at twice the size), made ready for the stage.   python3 -I prep9.py <raw stills folder> <work folder>/set
# Each device setting is one generated still whose screens are flat chroma green. This finds every green screen, measures
# its four corners (lines fitted to its edges, so rounded corners and a notch don't pull them in), cuts the green out as a
# soft hole (so bezels, rounded corners and anything in front stay real), takes the green spill off the things near the
# screen, and writes: <name>.webp (the still with holes), <name>-glow.png (where a screen's light falls) and <name>.json.
import sys, json, numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage
RAW, OUT = sys.argv[1:3]; W, H = 2304, 4096; KS = W / 1728   # v9: twice the stills' own size (v8: 1728x3072); every pixel measure below scales with it
DEV = ['desk', 'studio_l', 'studio_p', 'home', 'bakery', 'yoga', 'kitchen', 'pass', 'consult_l', 'consult_p', 'club_l', 'club_p', 'cafe']
PLAIN = ['t1', 't2', 't3', 't4', 'p_tired', 'p_empty', 'p_barber']
def line(xs, ys):  # x = a*y + b
    a, b = np.polyfit(ys, xs, 1); return a, b
def corners(m):
    ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); hh, ww = y1 - y0, x1 - x0
    rows = [y for y in range(y0, y1) if .15 < (y - y0) / hh < .35 or .65 < (y - y0) / hh < .85]
    cols = [x for x in range(x0, x1) if .12 < (x - x0) / ww < .3 or .7 < (x - x0) / ww < .88]
    L = line([np.nonzero(m[y])[0].min() for y in rows], rows); R = line([np.nonzero(m[y])[0].max() + 1 for y in rows], rows)
    T = line([np.nonzero(m[:, x])[0].min() for x in cols], cols); B = line([np.nonzero(m[:, x])[0].max() + 1 for x in cols], cols)  # y = a*x + b
    def X(v, h):  # vertical line x=a*y+b with horizontal y=c*x+d
        a, b = v; c, d = h; y = (c * b + d) / (1 - a * c); return [a * y + b, y]
    return [X(L, T), X(R, T), X(R, B), X(L, B)]
for n in DEV:
    im = Image.open(f'{RAW}/{n}.png').convert('RGB').resize((W, H), Image.LANCZOS); A = np.asarray(im).astype(np.float32); r, g, b = A[..., 0], A[..., 1], A[..., 2]
    gn = np.clip((g - np.maximum(r, b) - 30) / 80, 0, 1); lab, k = ndimage.label(gn > .5); sizes = ndimage.sum(gn > .5, lab, range(1, k + 1)); order = np.argsort(-sizes)
    screens = []; hole = np.zeros((H, W), np.float32)
    for i in order[:1]:
        if sizes[i] < 20000 * KS * KS: break
        m = ndimage.binary_fill_holes(lab == i + 1) if False else (lab == i + 1); q = corners(m)
        cx, cy = np.mean([p[0] for p in q]), np.mean([p[1] for p in q]); q = [[p[0] + np.sign(p[0] - cx) * .8 * KS, p[1] + np.sign(p[1] - cy) * .8 * KS] for p in q]   # under a pixel past the green's edge, so no dark hairline shows and nothing of the recording hides under the bezel
        wq = (q[1][0] - q[0][0] + q[2][0] - q[3][0]) / 2; hq = (q[3][1] - q[0][1] + q[2][1] - q[1][1]) / 2
        screens.append({'kind': 'lap' if wq > hq else 'ph', 'q': [[round(p[0] / W, 5), round(p[1] / H, 5)] for p in q], 'aspect': round(wq / hq, 4)})
        hole = np.maximum(hole, gn * ndimage.binary_dilation(m, iterations=round(6 * KS)))
    a = np.asarray(Image.fromarray((hole * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.9 * KS))).astype(np.float32) / 255; a = np.clip(a * 1.5, 0, 1)
    # green spill: only near the screens, so plants and grass elsewhere keep their colour
    near = np.asarray(Image.fromarray(((hole > .5) * 255).astype('uint8')).resize((W // 8, H // 8)).filter(ImageFilter.GaussianBlur(70 * KS)).resize((W, H))).astype(np.float32) / 255
    near = np.clip(near * 6, 0, 1); sp = np.clip(g - np.maximum(r, b), 0, None); spill = sp * near
    w = (np.clip((g - (r + b) / 2) * near / 40, 0, 1) * .9)[..., None]; L = (A[..., 0] * .6 + A[..., 2] * .4)[..., None]
    A[..., 1] = g - spill * .98   # the green goes, and what it lit turns to a quiet, slightly cool grey; the real screen's own colour is added in the stage
    A = A * (1 - w) + L * np.array([.86, .93, 1.08], np.float32) * w; r, g, b = A[..., 0], A[..., 1], A[..., 2]
    glow = np.clip(spill / 90, 0, 1) * (1 - a)   # where the green light fell is where the real screen's light should fall
    glow = np.maximum(glow, np.asarray(Image.fromarray(((hole > .5) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(60 * KS))).astype(np.float32) / 255 * .35 * (1 - a))
    gl = Image.fromarray((np.clip(glow, 0, 1) * 255).astype('uint8')).resize((432, 768), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
    Image.merge('LA', [Image.new('L', gl.size, 255), gl]).save(f'{OUT}/{n}-glow.png')   # the glow is the picture's alpha, which is what a CSS mask reads
    rgba = np.dstack([A.clip(0, 255), (1 - a) * 255]).astype('uint8'); Image.fromarray(rgba, 'RGBA').save(f'{OUT}/{n}.webp', quality=95, method=4)
    left = float(((np.clip(A, 0, 255)[..., 1] - np.maximum(A[..., 0], A[..., 2]) > 40) & (a < .05)).mean())
    json.dump({'screens': screens, 'leftoverGreen': left}, open(f'{OUT}/{n}.json', 'w')); print(n, json.dumps(screens), 'green left', left)
    # a picture with a grid and the measured corners, to mark the device boxes from
    gimg = im.resize((864, 1536)); d = ImageDraw.Draw(gimg)
    for i in range(1, 20): d.line([(i * 43.2, 0), (i * 43.2, 1536)], fill=(255, 255, 255) if i % 2 == 0 else (120, 120, 120)); d.text((i * 43.2 + 2, 2), str(i * 5), fill=(255, 255, 0))
    for i in range(1, 40): d.line([(0, i * 38.4), (864, i * 38.4)], fill=(255, 255, 255) if i % 4 == 0 else (120, 120, 120)); d.text((2, i * 38.4 + 1), str(i * 2.5), fill=(255, 255, 0))
    for s in screens: d.polygon([(p[0] * 864, p[1] * 1536) for p in s['q']], outline=(255, 0, 0))
    gimg.save(f'{OUT}/../raw-grid-{n}.jpg', quality=85)
for n in PLAIN:
    Image.open(f'{RAW}/{n}.png').convert('RGB').resize((W, H), Image.LANCZOS).save(f'{OUT}/{n}.jpg', quality=95)
