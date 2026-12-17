# v9's films: every frame rendered new at 2160x3840 (rend9.mjs), plus v7's soundtrack unchanged (mix7.py).
# python3 assemble9.py <frames folder> <master7.wav> <out 4K.mp4> <out 1080p.mp4>
# 4K: x264 medium, crf 17 (slow was tried against the clock on two cores; at this crf the difference is file size, not picture).
# 1080p: the same frames scaled down (lanczos), x264 slow, crf 18.
import sys, subprocess
out, wav, dst4, dst1 = sys.argv[1:5]
A = ['-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest']
I = ['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{out}/f%05d.jpg', '-i', wav]
if dst1 != '-': subprocess.run(I + ['-vf', 'scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-maxrate', '16M', '-bufsize', '32M', '-pix_fmt', 'yuv420p', '-r', '30'] + A + [dst1], check=True); print('ok', dst1)
if dst4 != '-': subprocess.run(I + ['-c:v', 'libx264', '-preset', 'medium', '-crf', sys.argv[5] if len(sys.argv) > 5 else '17', '-maxrate', '45M', '-bufsize', '90M', '-pix_fmt', 'yuv420p', '-r', '30'] + A + [dst4], check=True); print('ok', dst4)
