# Soundtrack for master v2: the new narration on top, music well under it, a few hits.
import numpy as np, subprocess
from scipy.signal import butter, sosfilt
import scipy.io.wavfile as wf
SR=48000; DUR=91.0; N=int(SR*DUR)
M='/home/claude/deedmade-media/wip/master-ad/'
def load(p):
    a=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(a,np.float32).reshape(-1,2).copy()
def put(buf,x,t,g=1.0):
    i=int(t*SR); j=min(N,i+len(x)); buf[i:j]+=x[:j-i]*g
voice=np.zeros((N,2))
for k,t in [('V1',.8),('V2',18.6),('V3',30.4),('V4',39.2),('V5',45.4),('V6',53.0),('V7',61.0),('V8',69.4),('V9',79.0)]: put(voice,load(M+f'voice2/{k}.mp3'),t)
# gentle compression on the voice so every word sits at the same level
v=voice.mean(1); env=np.sqrt(np.convolve(v**2,np.ones(960)/960,'same'))+1e-5
g=np.minimum(1,(0.12/env)**0.35); g=np.convolve(g,np.ones(480)/480,'same'); voice*=g[:,None]
voice/=np.abs(voice).max()+1e-9; voice*=0.9
# music: src[0:28] -> t 0-28; src[32.5:66] -> t 28-61.5; src[50.5:] -> t 61.5-
mu=load(M+'music/el_music_v1.mp3'); music=np.zeros((N,2)); X=int(.6*SR)
def seg(s0,s1,t0,fin=True,fout=True):
    a=mu[int(s0*SR):int(s1*SR)+X].copy(); n=len(a); w=np.ones(n)
    if fin: w[:X]=np.linspace(0,1,X)
    if fout: w[-X:]=np.linspace(1,0,X)
    put(music,a*w[:,None],t0 if not fin else t0-.0)
seg(0,28,0,fin=False); seg(32.5,66,28); seg(50.5,84,61.5,fout=False)
# duck hard under the voice (about -17 dB), breathe up in the gaps
e=np.abs(voice).max(1); e=np.convolve(e,np.ones(int(.03*SR))/int(.03*SR),'same')
on=(e>.03).astype(float); on=np.convolve(on,np.ones(int(.3*SR))/int(.3*SR),'same'); on=np.clip(on*2.5,0,1)
sm=np.zeros_like(on); gg=0; att,rel=np.exp(-48/(.05*SR)),np.exp(-48/(.45*SR))
for n in range(0,len(on),48):
    tg=on[n]; gg=tg+(gg-tg)*(att if tg>gg else rel); sm[n:n+48]=gg
gain=(1-0.80*sm)
fade=np.ones(N); fade[int(89.0*SR):]=np.linspace(1,0,N-int(89.0*SR))
# a short drop to near silence for "switch you off" and before "Own it"
for a,b in [(28.85,30.5),(82.3,82.92)]:
    i,j=int(a*SR),int(b*SR); fade[i:j]*=0.08
    k=int(.12*SR); fade[i-k:i]*=np.linspace(1,.08,k); fade[j:j+k]*=np.linspace(.08,1,k)
music*=(gain*fade)[:,None]*0.55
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
def thud():
    n=int(.35*SR); t=np.arange(n)/SR; f=60+90*np.exp(-t*30); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*12)
def zap():
    n=int(.5*SR); t=np.arange(n)/SR; f=900*np.exp(-t*9)+40; return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t*7)*.35
def strike():
    n=int(.12*SR); t=np.arange(n)/SR; return bp(rng.standard_normal(n),1500,6000)*np.exp(-t*40)
sfx=np.zeros(N)
def p1(x,t,g):
    i=int(t*SR); j=min(N,i+len(x)); sfx[i:j]+=x[:j-i]*g
for t,g in [(0.02,.8),(37.0,1.0),(82.92,.9),(84.2,.45)]: p1(impact(),t,g)
for t in [6.0,8.8,10.72,12.64,14.64,16.96]: p1(thud(),t,.55)
p1(zap(),28.85,.6)
for t in [4.3,30.5,38.9,45.2,53.0,55.7,60.8,66.55,69.3]: p1(whoosh(.5),t-.25,.35)
for a,ns,gap in [(39.5,4,.42),(45.5,3,.3),(47.3,3,.3),(49.1,3,.5),(53.05,3,.25),(54.3,2,.3),(61.1,4,.3)]:
    for i in range(ns): p1(strike(),a+.55+i*gap,.35)
p1(whoosh(1.0),32.9,.4)
mix=voice+music+np.stack([sfx,sfx],1)*.5
mix/=max(1.0,np.abs(mix).max()); 
wf.write('/dev/shm/nv/audio/master2.mix.wav',SR,(mix*32767*.97).astype(np.int16))
# report: voice vs music loudness while the voice speaks
vm=np.abs(voice).max(1)>.05
print('voice rms', 20*np.log10(np.sqrt((voice[vm]**2).mean())), 'music under voice rms', 20*np.log10(np.sqrt((music[vm]**2).mean())+1e-9))
