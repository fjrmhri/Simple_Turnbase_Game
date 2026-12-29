from mesin import *
import pickle
K=butter(2,60,'hp',fs=SR,output='sos'); K2=butter(1,1800,'hp',fs=SR,output='sos')
def aktif(x,q=70):
    y=sosfilt(K,x,axis=0); y=y+.58*sosfilt(K2,y,axis=0); e=(y**2).sum(1); w=int(.4*SR); n=len(e)//w; r=np.sqrt(e[:n*w].reshape(n,w).mean(1)); r=r[r>r.max()*.12]; return 20*np.log10(np.percentile(r,q)+1e-9)
def loud(x):
    y=sosfilt(K,x,axis=0); y=y+.58*sosfilt(K2,y,axis=0); e=(y**2).sum(1); w=int(.4*SR); n=len(e)//w; b=e[:n*w].reshape(n,w).mean(1); L=-.7+10*np.log10(b+1e-12); g=L[L>-60]; g2=g[g>g.mean()-10]; return -.0+10*np.log10((10**(g2/10)).mean())
def campuran(pk,target,ir,N,putar):
    T=pickle.load(open(pk,'rb')); o={}
    for n,(b,p,gm,lo,hi) in T.items():
        x=b.astype(np.float64)
        if lo or hi: x=saring(np.concatenate([x[-SR:],x]),lo,hi)[SR:] if putar else saring(x,lo,hi)
        a=aktif(x); g=10**((target[n]-a)/20); L=Lagu(1,putar); L.N=N; x=x*g*np.array([min(1,1-p),min(1,1+p)]); o[n]=x+L.konv(x*gm,ir)
    return o

def warna(x,putar,titik=((30,1.5),(70,2),(150,0),(350,-1.5),(700,-3),(1500,-1),(3000,3),(6000,6),(12000,7),(20000,0))):
    n=len(x) if putar else len(x)+SR; f=np.fft.rfftfreq(n,1/SR); g=np.interp(np.log(f+1),[np.log(a) for a,_ in titik],[b for _,b in titik]); g[f<28]=-30
    return np.stack([np.fft.irfft(np.fft.rfft(x[:,k],n)*10**(g/20),n)[:len(x)] for k in(0,1)],1)
