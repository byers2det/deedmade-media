#!/bin/bash
# render parts in sequence: batch.sh "a b name" ...
cd /home/claude/nv/k3
for part in "$@"; do set -- $part; [ -f /home/claude/nv/out/$3.mp4 ] && continue; node rend3.mjs ${PAGE:-master3.html} $1 $2 /home/claude/nv/out/$3.mp4 >> /home/claude/nv/out/batch.log 2>&1; done
echo BATCH DONE >> /home/claude/nv/out/batch.log
