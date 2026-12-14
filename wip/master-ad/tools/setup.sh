#!/bin/bash
# Rebuild the working folder /dev/shm/nv from scratch (it is lost when the machine restarts).
set -e
T=/home/claude/deedmade-media/wip/master-ad/tools; M=/home/claude/deedmade-media; E=/home/claude/deedmade-engine
mkdir -p /dev/shm/nv/{assets,x,stage,audio,out,clips}
cp $E/brand/*.svg $E/brand/fonts/*.woff2 /dev/shm/nv/assets/
F=/tmp/claude-0/sp-homepage/fonts/node_modules/@fontsource; cp $F/inter/files/inter-latin-{500,600,700,800}-normal.woff2 /dev/shm/nv/assets/
cp $M/wip/master-ad/stage/*.html /dev/shm/nv/stage/; cp $T/rend.mjs $T/stills.mjs /dev/shm/nv/stage/
cd $E
node $T/mkplat.mjs juniper-flow-yoga JUNIPER '["Flow Foundations",["Arrive and breathe","Sun salutation, slowly","Standing balance","Hips and hamstrings","The 20-minute home flow","Rest well"]]'
node $T/mkplat.mjs fretlight-guitar-school FRET '["Guitar From Zero",["Your first three chords","Strumming that swings","Changing chords cleanly","Your first full song","Fingerpicking basics","Playing with others"]]'
node $T/mkplat.mjs steady-hand-barber-academy STEADY '["The Clean Fade",["Tools and setup","Clipper guards","The low fade","Blending","Line-up and finish","Booking your chair"]]'
node $T/mkplat.mjs playbook-fc PLAYBOOK; node $T/mkplat.mjs thunderclap-boxing-club THUNDER
cd $T
for s in brands imp ai; do node rec.mjs $s 2>&1 | grep filmed; done
for s in portal pphone members; do node rec2.mjs $s 2>&1 | grep filmed; done
C=/dev/shm/nv/clips; ex(){ mkdir -p $C/$1; ffmpeg -v error -y -ss $3 -t $4 -i $2 -vf "fps=30,scale=1080:1920" -q:v 3 $C/$1/f%05d.jpg; }
ex bills $M/wip/master-ad/gen/bills.mp4 0 6; ex owner $M/wip/master-ad/gen/owner.mp4 0 6
for s in goldleaf ridgeline-roast-club salt-and-ember-supper-club tierwell crown-and-coil black-lotus-ink-school field-and-frame rise-and-crumb-bread-school; do ex $s $M/live/$s-live-sound-9x16.mp4 2.5 3; done
echo SETUP DONE
