import numpy as np, subprocess, json
from scipy.signal import butter, sosfilt
SR=48000; DUR=87.0; N=int(SR*DUR)
M='/home/claude/deedmade-media/wip/master-ad/'
def load(p):
    a=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(a,np.float32).reshape(-1,2).copy()
voice=np.zeros((N,2))
def put(buf,x,t,g=1.0):
    i=int(t*SR); j=min(N,i+len(x)); buf[i:j]+=x[:j-i]*g
V={k:load(M+f'voice/{k}.mp3') for k in ['A','B','C','D','E1','E2','F']}
C=V['C']; c1=C[:int(1.55*SR)].copy(); c1[-int(.05*SR):]*=np.linspace(1,0,int(.05*SR))[:,None]
c2=C[int(4.9*SR):].copy(); c2[:int(.03*SR)]*=np.linspace(0,1,int(.03*SR))[:,None]
for k,t in [('A',.5),('B',16.0),('D',54.0),('E1',60.8),('E2',66.5),('F',71.4)]: put(voice,V[k],t)
put(voice,c1,20.6); put(voice,c2,24.3)
# music: src 0-64, then src 56 onward from t=64 with a 1 s crossfade
mu=load(M+'music/el_music_v1.mp3'); music=np.zeros((N,2))
a=mu[:int(65*SR)].copy(); fo=np.ones(len(a)); fo[int(64*SR):]=np.linspace(1,0,len(a)-int(64*SR)); music[:len(a)]+=a*fo[:,None]
b=mu[int(56*SR):].copy(); fi=np.ones(len(b)); fi[:SR]=np.linspace(0,1,SR); i=int(64*SR); j=min(N,i+len(b)); music[i:j]+=(b*fi[:,None])[:j-i]
# duck under the voice
env=np.abs(voice).max(1); w=int(.02*SR); env=np.convolve(env,np.ones(w)/w,'same')
on=(env>.02).astype(float); k=int(.25*SR); on=np.convolve(on,np.ones(k)/k,'same'); on=np.clip(on*3,0,1)
sm=np.zeros_like(on); g=0
att,rel=np.exp(-1/(.06*SR)),np.exp(-1/(.35*SR))
for n in range(0,len(on),48):
    tgt=on[n]; g = tgt+(g-tgt)*(att**48 if tgt>g else rel**48); sm[n:n+48]=g
gain=1-0.72*sm
fade=np.ones(N); fade[int(85.3*SR):]=np.linspace(1,0,N-int(85.3*SR))
music*= (gain*fade)[:,None]*0.62
# sfx
rng=np.random.default_rng(5)
def lp(x,f): return sosfilt(butter(2,f/(SR/2),'low',output='sos'),x)
def bp(x,a,b): return sosfilt(butter(2,[a/(SR/2),b/(SR/2)],'band',output='sos'),x)
def impact(big=1.0):
    n=int(2.4*SR); t=np.arange(n)/SR; f=32+70*np.exp(-t*9)
    sub=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*1.8); nz=lp(rng.standard_normal(n),2200)*np.exp(-t*6)*.6
    return np.tanh((sub*1.3+nz)*1.2)*big
def whoosh(d=.45):
    n=int(d*SR); t=np.arange(n)/SR; x=rng.standard_normal(n+600); out=np.zeros(n); seg=512
    for q in range(0,n,seg):
        r=q/n; fc=300+4500*r**2; out[q:q+seg]=bp(x[q:q+seg+64],fc,min(fc*2.2,SR/2-200))[:len(out[q:q+seg])]
    return out*np.sin(np.pi*t/d)**2
def tick():
    n=int(.06*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*2600*t)*np.exp(-t*160)*.7
sfx=np.zeros(N)
def p1(x,t,g):
    i=int(t*SR); j=min(N,i+len(x)); sfx[i:j]+=x[:j-i]*g
for t,g in [(0.02,.9),(15.2,.9),(18.62,1.0),(67.72,1.0),(70.38,.55),(80.4,.6)]: p1(impact(),t,g)
for t in [3.7,20.55,24.25,27.7,31.2,35.4,37.0,44.15,47.0,49.6,53.8,60.4,71.2]: p1(whoosh(.45),t-.2,.5)
for t in [3.86,4.62,5.24,5.78,6.46]: p1(whoosh(.25),t,.45)
for t in [37.07,39.31,40.83,42.21]: p1(whoosh(.3),t-.1,.55)
for t in [22.0,22.55,23.1,23.65,29.6,30.0,30.4,30.8]: p1(tick(),t,.6)
for t in [26.62]: p1(impact(.5),t,.5)
mix=voice*1.0+music+np.stack([sfx,sfx],1)*.55
pk=np.abs(mix).max(); mix=np.tanh(mix/max(pk,1e-6)*1.25)*.89
import scipy.io.wavfile as wf; wf.write('/dev/shm/nv/audio/master.mix.wav',SR,(mix*32767).astype(np.int16))
print('peak',pk)
