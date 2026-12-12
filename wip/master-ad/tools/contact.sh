#!/bin/bash
# contact.sh in.mp4 out.jpg : a frame every 1.5 s, labelled
IN=$1; OUT=$2
ffmpeg -v error -y -i "$IN" -vf "fps=2/3,scale=270:480,drawtext=fontfile=/dev/shm/nv/assets/../assets/x.ttf:text='%{pts\:hms}':x=6:y=6:fontsize=18:fontcolor=yellow:box=1:boxcolor=black@0.6" -frames:v 17 /dev/shm/nv/x/cs_%02d.png 2>/dev/null || ffmpeg -v error -y -i "$IN" -vf "fps=2/3,scale=270:480" -frames:v 17 /dev/shm/nv/x/cs_%02d.png
python3 - "$OUT" <<'PY'
import sys, glob
from PIL import Image, ImageDraw
fs = sorted(glob.glob('/dev/shm/nv/x/cs_*.png')); cols = 6; rows = (len(fs) + cols - 1) // cols
o = Image.new('RGB', (cols * 274, rows * 484), (30, 30, 30))
for k, f in enumerate(fs):
    im = Image.open(f).convert('RGB'); d = ImageDraw.Draw(im); t = k * 1.5
    d.rectangle((0, 0, 62, 22), fill=(0, 0, 0)); d.text((5, 5), f"{t:.1f}s", fill=(255, 220, 0))
    o.paste(im, ((k % cols) * 274 + 2, (k // cols) * 484 + 2))
o.save(sys.argv[1], quality=88)
PY
rm -f /dev/shm/nv/x/cs_*.png
