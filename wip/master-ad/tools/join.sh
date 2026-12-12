#!/bin/bash
# join.sh V NAME : concat scene files, add the mix, write to media/hd under a temp name, rename on success
set -e; V=$1; NAME=$2; cd /dev/shm/nv/out
ls v${V}_s*.mp4 | grep -v tmp | sort -V | sed "s/^/file '/; s/$/'/" > v$V.list
ffmpeg -v error -y -f concat -safe 0 -i v$V.list -c copy v$V.video.mp4
DUR=$(python3 -c "import json;print(json.load(open('/dev/shm/nv/audio/v$V.json'))['dur'])")
OUT=/home/claude/deedmade-media/hd/$NAME.mp4
ffmpeg -v error -y -i v$V.video.mp4 -i /dev/shm/nv/audio/v$V.mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -t $DUR -movflags +faststart /dev/shm/nv/out/v$V.final.tmp.mp4
mv /dev/shm/nv/out/v$V.final.tmp.mp4 /dev/shm/nv/out/v$V.final.mp4
cp /dev/shm/nv/out/v$V.final.mp4 $OUT.tmp.mp4 && mv $OUT.tmp.mp4 $OUT
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate,pix_fmt -of compact $OUT
