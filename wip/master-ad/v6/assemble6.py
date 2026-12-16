# v6's picture: v5's finished picture, with the frames in ranges.py rendered again (out/full) or one screen replaced
# (out/beauty<i> through out/matte<i>), then the new soundtrack.   python3 assemble6.py <v5.mp4> <work/out> <master6.wav> <out.mp4>
import sys, os, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ranges import FULL, PATCH, DUR
v5, out, wav, dst = sys.argv[1:5]; W, H = 1080, 1920
def jpg(p):
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return np.frombuffer(a, np.uint8).reshape(H, W, 3)
full = {f for a, b, _ in FULL for f in range(a, b)}
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', v5, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-framerate', '30', '-i', '-', '-i', wav,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', dst], stdin=subprocess.PIPE)
n = {'kept': 0, 'full': 0, 'patched': 0}
for f in range(DUR):
    raw = dec.stdout.read(W * H * 3)
    fr = np.frombuffer(raw, np.uint8).reshape(H, W, 3) if len(raw) == W * H * 3 else None
    name = f'f{f:05d}.jpg'
    if f in full: fr = jpg(f'{out}/full/{name}'); n['full'] += 1
    else:
        if fr is None: raise SystemExit(f'v5 has no frame {f}')
        hit = False
        for i, (a, b, *_ ) in enumerate(PATCH):
            if a <= f < b:
                m = jpg(f'{out}/matte{i}/{name}').astype(np.float32).mean(2, keepdims=True) / 255; m = np.clip((m - .04) / .9, 0, 1)
                fr = (fr * (1 - m) + jpg(f'{out}/beauty{i}/{name}') * m + .5).astype(np.uint8); hit = True
        n['patched' if hit else 'kept'] += 1
    enc.stdin.write(fr.tobytes())
enc.stdin.close(); enc.wait(); dec.kill(); print(n, dst)
