# Shorter paid cuts of master v9, made only from its finished picture and sound, cut at scene and sentence boundaries.
# v7: one fixed gain (no automatic leveller: it made the music breathe), and each cut eases to black at its end.
# python3 cuts.py [<v8.mp4> [<out folder>]]
import json, subprocess, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); P = json.load(open(HERE + '/plan.json')); K = P['K']; IMPL = K['became'] + 1.35; VE = K['voend']
CUTS = {
 '20s': [(0, K['zoom'] + .75), (K['addup'] - .25, K['ownnone'] - .3), (K['whatif'] - .3, IMPL + 1.2), (K['buildyours'] - .15, VE + 3.25)],
 '30s': [(0, K['calendly'] + .8), (K['howmany'] - .15, K['login'] - .3), (K['addup'] - .25, K['ownnone'] - .3), (K['whatif'] - .3, IMPL + 1.2), (K['buildyours'] - .15, VE + 5.6)],
 '60s': [(0, K['login'] - .3), (K['addup'] - .25, K['ownnone'] - .3), (K['whatif'] - .3, K['watch'] - .2), (K['watch'] - .2, K['already'] - .2), (K['sale'] - .2, K['runall'] - .2), (K['buildfree'] - .2, K['flexible'] - .2), (K['stop'] - .2, VE + 5.6)],
}
import os, tempfile
SRC = sys.argv[1] if len(sys.argv) > 1 else HERE + '/../../../hd/Deedmade-MASTER-keynote-TM-1080p-9x16-v9.mp4'
DST = sys.argv[2] if len(sys.argv) > 2 else HERE + '/../../../hd'
for name, parts in CUTS.items():
    tmp = tempfile.mkdtemp(); lst = []
    for i, (s, e) in enumerate(parts):
        s, e = round(s, 3), round(e, 3); d = round(e - s, 3); p = f'{tmp}/p{i}.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(s), '-i', SRC, '-t', str(d), '-af', f'afade=t=in:d=0.03,afade=t=out:st={d - .06:.3f}:d=0.06', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'pcm_s16le', '-ar', '48000', p.replace('.mp4', '.mov')], check=True)
        lst.append(f"file '{p.replace('.mp4', '.mov')}'")
    open(f'{tmp}/l.txt', 'w').write('\n'.join(lst))
    tot = sum(e - s for s, e in parts)
    out = f'{DST}/Deedmade-MASTER-keynote-TM-1080p-9x16-v9-{name}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-af', f'afade=t=out:st={tot - .9:.2f}:d=0.9', '-vf', f'fade=t=out:st={tot - .7:.2f}:d=0.7', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-maxrate', '14M', '-bufsize', '28M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
    subprocess.run(['rm', '-rf', tmp]); print(name, round(tot, 2), out)
