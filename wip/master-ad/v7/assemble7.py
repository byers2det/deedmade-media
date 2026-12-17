# v7's film: every frame rendered new (rend7.mjs), plus the soundtrack (mix7.py).   python3 assemble7.py <frames folder> <master7.wav> <out.mp4>
import sys, subprocess
out, wav, dst = sys.argv[1:4]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{out}/f%05d.jpg', '-i', wav, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M',
    '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', dst], check=True); print('ok', dst)
