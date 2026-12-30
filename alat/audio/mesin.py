import numpy as np, re, glob, os, functools
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfiltfilt, sosfilt
SR=48000
AKAR=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
rng=np.random.default_rng(7)
NADA={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(n):
    r=re.match(r'([A-G])(#|b)?(-?\d)',n); return NADA[r[1]]+{'#':1,'b':-1,None:0}[r[2]]+12*(int(r[3])+1)
def hz(x): return 440*2**((x-69)/12)
@functools.lru_cache(None)
def baca(p):
    sr,d=wavfile.read(p)
    d=d.astype(np.float64)
    if d.ndim==1: d=np.stack([d,d],1)
    d=d[:,:2]
    a=np.abs(d).max(1); pk=a.max() or 1
    i=np.argmax(a>pk*0.02); d=d[max(0,i-int(.004*sr)):]/pk
    return sr,d.astype(np.float32)
def rmsmaks(d,sr):
    e=(d**2).mean(1); w=int(.12*sr); c=np.cumsum(np.r_[0,e]); return np.sqrt(((c[w:]-c[:-w])/w).max() if len(e)>w else e.mean())
def f0(d,sr,f):
    x=d.mean(1); s=x[int(.12*sr):int(.12*sr)+int(.7*sr)]
    if len(s)<.1*sr: s=x
    s=s*np.hanning(len(s)); n=1<<int(np.ceil(np.log2(len(s)*4)))
    S=np.abs(np.fft.rfft(s,n)); return S,sr/n
def skor(S,df,f):
    t=0
    for h in range(1,7):
        k=int(f*h/df); w=max(1,int(k*.02)); 
        if k+w>=len(S): break
        t+=np.log(1e-9+S[k-w:k+w+1].max()/S.max())*(1/h)
        kk=int(f*(h-.5)/df); ww=max(1,int(kk*.02)); t-=np.log(1e-9+S[kk-ww:kk+ww+1].max()/S.max())*(.7/h)
    return t
class Alat:
    def __init__(s,pola,rx=r'_([A-G]#?)(\d)',lapis=r'_v[l]?(\d)',buang=None,geser=None,nadaTetap=False):
        s.peta={}; fs=[f for f in sorted(glob.glob(os.path.join(AKAR,pola),recursive=True)) if not(buang and re.search(buang,f))]
        ks=[]; dat=[]
        for f in fs:
            r=re.search(rx,os.path.basename(f))
            if not r: continue
            n=m(r[1]+r[2]); sr,d=baca(f); S,df=f0(d,sr,n)
            ks.append(max((-1,0,1,2),key=lambda k:skor(S,df,hz(n+12*k)))); dat.append((f,n,S,df))
        k=int(np.median(ks)) if geser is None else geser; s.oktaf=k
        for f,n,S,df in dat:
            n+=12*k; b=hz(n); g=None
            best=(0,-1)
            for h in (1,2,3):
                a,z=int(b*h*2**(-.7/12)/df),int(b*h*2**(.7/12)/df)+2
                if z<len(S):
                    i=a+int(np.argmax(S[a:z])); 
                    if S[i]>best[1]: best=(i*df/h,S[i])
            c=12*np.log2(best[0]/b) if best[0] else 0
            l=re.search(lapis,os.path.basename(f)); l=int(l[1]) if l else 1
            sr,d=baca(f); s.peta.setdefault(n,{}).setdefault(l,[]).append((f,n+np.clip(c,-.6,.6),.1/rmsmaks(d,sr)))
        s.rr=0
    def ambil(s,nada,vel):
        n=min(s.peta,key=lambda x:abs(x-nada)); L=sorted(s.peta[n]); l=L[min(len(L)-1,int(vel*len(L)))]
        s.rr+=1; v=s.peta[n][l]; return v[s.rr%len(v)]
def geserNada(d,rasio,n=None):
    N=int((len(d)-4)/rasio); N=min(N,n) if n else N
    if N<=8: return np.zeros((8,2))
    p=np.arange(N)*rasio+1; i=p.astype(int); f=(p-i)[:,None]
    a,b,c,e=d[i-1],d[i],d[i+1],d[i+2]
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-e+f*(3*(b-c)+e-a)))
def suara(alat,nada,dur,vel=.7,lepas=.25,masuk=0,mulai=0):
    f,asli,g=alat.ambil(nada,vel); sr,d=baca(f); r=2**((nada-asli)/12)*sr/SR
    if mulai: d=d[int(mulai*sr):]
    n=int((dur+lepas)*SR); x=geserNada(d,r,n)*g*10*vel**1.4
    e=np.ones(len(x)); a=min(len(x),int(dur*SR))
    if len(x)>a: e[a:]=np.cos(np.linspace(0,np.pi/2,len(x)-a))**2
    q=int(.03*SR)
    if len(x)<n: e[-q:]*=np.linspace(1,0,q) if len(e)>q else 1
    if masuk: k=min(len(x),int(masuk*SR)); e[:k]*=np.sin(np.linspace(0,np.pi/2,k))**2
    return x*e[:,None]
def pukul(p,vel=.8,nada=0,dur=None):
    fs=sorted(glob.glob(os.path.join(AKAR,p),recursive=True)); f=fs[rng.integers(len(fs))]; sr,d=baca(f)
    n=int(dur*SR) if dur else None
    x=geserNada(d,2**(nada/12)*sr/SR,n)*(vel**1.4)*.12/rmsmaks(d,sr)*3
    q=min(len(x),int((dur or .1)*SR*.5)); x[-q:]*=np.linspace(1,0,q)[:,None]; return x
def saring(x,lo=None,hi=None,orde=2):
    if lo: x=sosfilt(butter(orde,lo,'hp',fs=SR,output='sos'),x,axis=0)
    if hi: x=sosfilt(butter(orde,hi,'lp',fs=SR,output='sos'),x,axis=0)
    return x
RASIO=((1,1,1.0),(1.006,.5,.8),(1.52,.34,.55),(2.02,.16,.4),(2.74,.12,.3),(3.46,.2,.22),(3.92,.14,.18),(5.4,.06,.1))
@functools.lru_cache(None)
def _calempong(nada,panjang):
    t=np.arange(int(panjang*SR))/SR; f=hz(nada); x=0
    for r,a,d in RASIO: x=x+a*np.sin(2*np.pi*f*r*t+r)*np.exp(-t/(d*panjang*.42))
    kl=np.random.default_rng(int(nada)).normal(size=len(t))*np.exp(-t/.004)*.35
    x=x+saring(kl,900,6000); x*=np.minimum(1,t/.0008); x*=np.minimum(1,(panjang-t)/.05)
    return x/np.abs(x).max()
def calempong(nada,vel=.7,panjang=1.6,pan=0):
    x=_calempong(nada,panjang)*vel**1.3*.42
    x=x if vel>.75 else saring(x,None,2500+4500*vel,1)
    return np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.41
FORMAN={'a':((820,1,90),(1180,.55,110),(2850,.32,160),(3700,.2,220)),'o':((480,1,80),(850,.4,90),(2750,.13,150),(3600,.08,200)),'u':((360,1,70),(760,.18,80),(2600,.05,150),(3500,.03,200))}
def forman(f,v):
    g=.012
    for c,a,b in FORMAN[v]: g=g+a/(1+((f-c)/(b*1.4))**2)
    return g
def vokal(frase,panjang,suara_=6,v0='o',v1='a',napas=.02,benih=1,getar=.32):
    """frase: (mulai,durasi,nada,vel) legato, sekelompok penyanyi tanpa kata."""
    r=np.random.default_rng(benih); N=int(panjang*SR); keluar=np.zeros((N,2)); t=np.arange(N)/SR
    kr=200; tk=np.arange(0,panjang,1/kr)
    for s in range(suara_):
        geser=r.normal()*.02; det=r.normal()*.09; p=np.full(len(tk),float(frase[0][2])); a=np.zeros(len(tk)); vow=np.zeros(len(tk))
        for (b,d,n,v) in frase:
            b=max(0,b+geser+r.normal()*.008); i=(tk>=b); p[i]=n
            env=np.clip((tk-b)/.11,0,1)*np.clip((b+d-tk)/.16+.0,0,1); a=np.maximum(a,env*v); vow=np.where(i&(tk<b+d),np.clip((tk-b)/.35,0,1),vow)
        k=np.hanning(int(.09*kr)); k/=k.sum(); p=np.convolve(np.pad(p,(9,9),'edge'),k,'same')[9:-9]; a=np.convolve(a,np.hanning(12)/np.hanning(12).sum(),'same')
        lam=np.convolve(r.normal(size=len(tk)),np.ones(60)/60,'same')
        w=5.1+r.random()*.8; vib=getar*np.sin(2*np.pi*w*tk+r.random()*6.3)*np.clip(a*1.4,0,1)*np.clip(vow,0,1)
        pit=p+det+vib+lam*.6
        F=np.interp(t,tk,hz(pit)); A=np.interp(t,tk,a); V=np.interp(t,tk,vow); ph=2*np.pi*np.cumsum(F)/SR+r.random()*6.3
        x=np.zeros(N); fm=F.max()
        for h in range(1,int(min(34,9500/F[A>.01].min()))+1):
            fh=np.interp(tk,t[::SR//kr][:len(tk)],F[::SR//kr][:len(tk)])*h
            g=forman(fh,v0)*(1-vow)+forman(fh,v1)*vow; g*=np.where(fh>11000,0,1)*h**-.75
            x+=np.interp(t,tk,g)*np.sin(h*ph)
        ns=saring(r.normal(size=N),1500,7000)*napas; x=(x*.32+ns)*A
        pan=(s/(max(1,suara_-1))-.5)*1.3; keluar+=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)
    return keluar/np.sqrt(suara_)*.28
def ruang(panjang=2.6,gelap=5200,benih=3,awal=.018):
    r=np.random.default_rng(benih); N=int(panjang*SR); t=np.arange(N)/SR; o=np.zeros((N,2))
    for lo,hi,d in ((60,400,1.0),(400,1600,.95),(1600,gelap,.62),(gelap,11000,.3)):
        b=butter(2,[lo,hi],'bp',fs=SR,output='sos'); o+=sosfilt(b,r.normal(size=(N,2)),axis=0)*np.exp(-6.9*t/(panjang*d))[:,None]
    o*=np.clip((t-awal)/.02,0,1)[:,None]
    for k in range(9): i=int((.011+.06*r.random())*SR); o[i,r.integers(2)]+=.9*(1-k/12)
    return o/np.sqrt((o**2).sum(0)).mean()
class Lagu:
    def __init__(s,panjang,putar=False): s.N=int(round(panjang*SR)); s.putar=putar; s.jalur={}
    def buat(s,nama,gain=1,pan=0,gema=.25,lo=None,hi=None): s.jalur[nama]=[np.zeros((s.N,2)),gain,pan,gema,lo,hi]
    def taruh(s,nama,t,x,g=1):
        b=s.jalur[nama][0]; i=int(round(t*SR)); x=x*g
        if s.putar:
            i%=s.N; idx=0
            while idx<len(x): n=min(len(x)-idx,s.N-i); b[i:i+n]+=x[idx:idx+n]; idx+=n; i=0
        else:
            if i<0: x=x[-i:]; i=0
            n=min(len(x),s.N-i)
            if n>0: b[i:i+n]+=x[:n]
    def konv(s,x,ir):
        if s.putar:
            n=s.N; h=np.zeros((n,2)); L=min(n,len(ir)); h[:L]=ir[:L]
            return np.stack([np.fft.irfft(np.fft.rfft(x[:,c])*np.fft.rfft(h[:,c]),n) for c in (0,1)],1)
        return np.stack([fftconvolve(x[:,c],ir[:,c])[:s.N] for c in (0,1)],1)
    def campur(s,ir,pilih=None,gemaTotal=1):
        k=np.zeros((s.N,2)); w=np.zeros((s.N,2))
        for n,(b,g,p,r,lo,hi) in s.jalur.items():
            if pilih and n not in pilih: continue
            x=b
            if lo or hi:
                if s.putar: x=saring(np.concatenate([b[-SR:],b]),lo,hi)[SR:]
                else: x=saring(b,lo,hi)
            x=x*g*np.array([min(1,1-p),min(1,1+p)]); k+=x; w+=x*r
        return k+s.konv(w,ir)*gemaTotal
def tulis(p,x):
    wavfile.write(p,SR,(np.clip(x,-1,1)*32767).astype(np.int16))
def lunak(x,batas=.89): return batas*np.tanh(x/batas)
