# Soundtrack for master v3 (keynote): narration on top, the keynote score under it, the musicals' own voices, sound design.
import numpy as np, subprocess, os, scipy.io.wavfile as wf
SR=48000; DUR=85.5; N=int(SR*DUR); D='/home/claude/deedmade-media/wip/master-ad/v3/'; G='/home/claude/nv/gen/'
def load(p):
    a=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(a,np.float32).reshape(-1,2).copy()
def put(b,x,t,g=1.0):
    i=int(t*SR)
    if i<0: x=x[-i:]; i=0
    j=min(N,i+len(x)); b[i:j]+=x[:j-i]*g
def fades(x,fi=.02,fo=.05):
    x=x.copy(); a=int(fi*SR); b=int(fo*SR)
    if a: x[:a]*=np.linspace(0,1,a)[:,None]
    if b: x[-b:]*=np.linspace(1,0,b)[:,None]
    return x
voice=np.zeros((N,2))
for k,t in [('L1',.3),('L2',4.4),('L3',13.6),('L4',19.8),('L5',26.0),('L6',34.0),('L7',44.4),('L8',59.4),('L9',65.0),('L10',74.4)]: put(voice,load(D+k+'.mp3'),t)
env=np.sqrt(np.convolve(voice.mean(1)**2,np.ones(960)/960,'same'))+1e-5; g=np.convolve(np.minimum(1,(0.12/env)**0.35),np.ones(480)/480,'same'); voice*=g[:,None]; voice/=np.abs(voice).max(); voice*=.9
sing=np.zeros((N,2))
for i,t in enumerate([50.6,53.0,54.7,56.0,56.9]): put(sing,fades(load(D+f'sing{i+1}.wav'),.015,.06),t)
sing/=np.abs(sing).max()+1e-9; sing*=.85
# the keynote score: 0-50.6 as written, then out for the musicals, then back from 50.6 at 58.9
mu=load(D+'music_keynote.mp3'); music=np.zeros((N,2))
a=mu[:int(50.7*SR)].copy(); a[-int(.25*SR):]*=np.linspace(1,0,int(.25*SR))[:,None]; put(music,a,0)
b=mu[int(50.6*SR):].copy(); b[:int(.4*SR)]*=np.linspace(0,1,int(.4*SR))[:,None]; put(music,b,58.9)
e=np.convolve(np.abs(voice).max(1),np.ones(1440)/1440,'same'); on=np.clip(np.convolve((e>.03).astype(float),np.ones(14400)/14400,'same')*2.5,0,1)
sm=np.zeros_like(on); gg=0; att,rel=np.exp(-48/(.05*SR)),np.exp(-48/(.45*SR))
for n in range(0,N,48):
    tg=on[n]; gg=tg+(gg-tg)*(att if tg>gg else rel); sm[n:n+48]=gg
fade=np.ones(N); fade[int(84.0*SR):]=np.linspace(1,0,N-int(84.0*SR))
music*=((1-.78*sm)*fade)[:,None]*.6
# sound from the generated shots, and design hits
fx=np.zeros((N,2))
for name,t,s0,s1,gn in [('tired',4.3,0,3.55,.5),('landlord',7.85,0,3.65,.6),('barber',58.9,0,6.0,.35),('glassv',11.5,1.83,4.7,.7)]:
    p=G+name+'.mp4'
    if os.path.exists(p):
        x=load(p)[int(s0*SR):int(s1*SR)]
        if len(x): put(fx,fades(x,.05,.2),t,gn)
imp=load(D+'sfx_implode.mp3'); pk=np.argmax(np.abs(imp).max(1))/SR; put(fx,imp,13.1-pk,.9)
mix=voice+music+sing+fx
mix/=max(1.0,np.abs(mix).max()); wf.write('/home/claude/nv/out/master3.wav',SR,(mix*32767*.97).astype(np.int16)); print('ok')
