# v8's film: every frame rendered new (rend8.mjs), plus v7's soundtrack unchanged (mix7.py).   python3 assemble8.py <frames folder> <master7.wav> <out.mp4>
import sys, subprocess
out, wav, dst = sys.argv[1:4]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{out}/f%05d.jpg', '-i', wav, '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-maxrate', '14M', '-bufsize', '28M',
    '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', dst], check=True); print('ok', dst)
