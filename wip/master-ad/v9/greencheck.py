# Leftover chroma green in the finished frames, outside the screens (the recordings themselves may be green).
# python3 -I greencheck.py <frames folder> <playcheck.json>     (v9: the frames are twice the stage's size, K = 2)
import sys, json, numpy as np
from PIL import Image
out, pj = sys.argv[1:3]; F = json.load(open(pj))['frames']; worst = (0, None); tot = 0
for f, boxes in F.items():
    A = np.asarray(Image.open(f'{out}/f{int(f):05d}.jpg').convert('RGB')).astype(np.int16); g = (A[..., 1] - np.maximum(A[..., 0], A[..., 2]) > 40) & (A[..., 1] > 90)
    K = A.shape[1] // 1080
    for x, y, w, h in boxes: g[max(0, K * y - 6 * K):K * (y + h) + 6 * K, max(0, K * x - 6 * K):K * (x + w) + 6 * K] = False
    n = int(g.sum()); tot += n
    if n > worst[0]: worst = (n, f)
print('frames checked', len(F), '| chroma-green pixels outside screens, all frames together:', tot, '| worst frame:', worst)
