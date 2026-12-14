import numpy as np, subprocess, scipy.io.wavfile as wf
SR=48000; DUR=15.0; N=int(SR*DUR)
def load(p):
    a=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(a,np.float32).reshape(-1,2).copy()
def put(b,x,t,g=1.0):
    i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    j=min(N,i+len(x)); b[i:j]+=x[:j-i]*g
voice=np.zeros((N,2)); put(voice,load('vo_hook.mp3'),.25); put(voice,load('vo_intro.mp3'),4.5)
sfx=load('sfx_implode.mp3'); pk=np.argmax(np.abs(sfx).max(1))/SR; print('sfx peak',pk)
fx=np.zeros((N,2)); put(fx,sfx,3.42-pk,.9)
mu=load('music_keynote.mp3')[:N]; music=np.zeros((N,2)); music[:len(mu)]=mu
e=np.convolve(np.abs(voice).max(1),np.ones(1440)/1440,'same'); on=np.clip(np.convolve((e>.03).astype(float),np.ones(14400)/14400,'same')*2.5,0,1)
fade=np.ones(N); fade[int(13.8*SR):]=np.linspace(1,0,N-int(13.8*SR))
music*=((1-.75*on)*fade)[:,None]*.6
v=voice/ (np.abs(voice).max()+1e-9)*.9
mix=v+music+fx; mix/=max(1,np.abs(mix).max()); wf.write('/home/claude/nv/out/test.wav',SR,(mix*32767*.97).astype(np.int16))
