# Shorter paid cuts of master v5, made only from its finished picture and sound, cut at scene and sentence boundaries.
import json, subprocess, sys
P = json.load(open('plan.json')); K = P['K']; IMPL = K['became'] + 1.35; VE = K['voend']
CUTS = {
 '20s': [(0, K['zoom'] + .75), (K['addup'] - .25, K['ownnone'] - .3), (K['whatif'] - .3, IMPL + 1.2), (K['buildyours'] - .15, VE + 3.25)],
 '30s': [(0, K['calendly'] + .8), (K['howmany'] - .15, K['login'] - .3), (K['addup'] - .25, K['ownnone'] - .3), (K['whatif'] - .3, IMPL + 1.2), (K['buildyours'] - .15, VE + 5.6)],
 '60s': [(0, K['login'] - .3), (K['addup'] - .25, K['ownnone'] - .3), (K['whatif'] - .3, K['watch'] - .2), (K['watch'] - .2, K['already'] - .2), (K['sale'] - .2, K['runall'] - .2), (K['buildfree'] - .2, K['flexible'] - .2), (K['stop'] - .2, VE + 5.6)],
}
import os, tempfile
SRC = '/home/claude/deedmade-media/hd/Deedmade-MASTER-keynote-TM-1080p-9x16-v5.mp4'
for name, parts in CUTS.items():
    tmp = tempfile.mkdtemp(dir='/tmp/claude-0'); lst = []
    for i, (s, e) in enumerate(parts):
        s, e = round(s, 3), round(e, 3); d = round(e - s, 3); p = f'{tmp}/p{i}.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(s), '-i', SRC, '-t', str(d), '-af', f'afade=t=in:d=0.03,afade=t=out:st={d - .06:.3f}:d=0.06', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'pcm_s16le', '-ar', '48000', p.replace('.mp4', '.mov')], check=True)
        lst.append(f"file '{p.replace('.mp4', '.mov')}'")
    open(f'{tmp}/l.txt', 'w').write('\n'.join(lst))
    tot = sum(e - s for s, e in parts)
    out = f'/home/claude/deedmade-media/hd/Deedmade-MASTER-keynote-TM-1080p-9x16-v5-{name}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-af', f'afade=t=out:st={tot - .5:.2f}:d=0.5,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.8:level=disabled', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '10M', '-bufsize', '20M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
    subprocess.run(['rm', '-rf', tmp]); print(name, round(tot, 2), out)
