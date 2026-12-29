from mesin import *; from alat import Alat
from imbang import loud
r=np.random.default_rng(77)
def T(d): return np.arange(int(d*SR))/SR
def ns(d): return r.normal(size=int(d*SR))
def st(x,l=.0): 
    k=int(.0004*SR*(1+l*10)); return np.stack([x,np.r_[np.zeros(k),x[:-k]]],1) if x.ndim==1 else x
def env(t,titik): return np.interp(t,[a for a,_ in titik],[b for _,b in titik])
def sapu(x,fc,q=1.2):
    """penyaring state-variable dengan frekuensi berubah"""
    n=len(x); fc=np.broadcast_to(fc,(n,)); y=np.zeros(n); lo=bp=0.; g=np.tan(np.pi*np.clip(fc,20,20000)/SR); k=1/q
    a1=1/(1+g*(g+k)); ic1=ic2=0.; o=np.empty(n); gl=g.tolist(); al=a1.tolist(); xl=x.tolist()
    for i in range(n):
        gi=gl[i]; v3=xl[i]-ic2; v1=al[i]*ic1+gi*al[i]*v3; v2=ic2+gi*v1; ic1=2*v1-ic1; ic2=2*v2-ic2; o[i]=v1
    return o*k
IR=ruang(1.1,6000,8,.01); IRB=ruang(2.4,4500,9,.03)
def gema(x,w=.2,ir=None,ekor=.8):
    ir=IR if ir is None else ir; x=np.concatenate([x,np.zeros((int(ekor*SR),2))]); return x+w*np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],1)
def tumpuk(d,*b):
    o=np.zeros((int(d*SR),2))
    for t,x,g in b: x=st(x); i=int(t*SR); n=min(len(x),len(o)-i); o[i:i+n]+=x[:n]*g
    return o
def desir(d,f0,f1,f2,q=1.0,p=.45):
    t=T(d); u=t/d; fc=np.where(u<p,f0*(f1/f0)**(u/p),f1*(f2/f1)**((u-p)/(1-p))); e=np.where(u<p,(u/p)**2.2,((1-u)/(1-p))**1.6); x=sapu(ns(d),fc,q); return x/np.abs(x).max()*e
def debam(f,d,turun=2.2,klik=.3):
    t=T(d); ph=2*np.pi*np.cumsum(f*(1+turun*np.exp(-t/.022)))/SR; x=np.sin(ph)*np.exp(-t/(d*.28)); x=x*np.clip((d-t)/(.35*d),0,1)**1.5; return np.tanh(1.6*x)+klik*ns(d)*np.exp(-t/.006)
def retak(d,n,lo=400,hi=5000,mulai=0,pel=.02,miring=1.8):
    o=np.zeros(int(d*SR))
    for _ in range(n):
        i=int((mulai+(d-mulai-.08)*r.random()**miring)*SR); L=int((.004+pel*r.random())*SR); b=r.normal(size=L)*np.exp(-np.arange(L)/L*5); f=lo*(hi/lo)**r.random(); b=sosfilt(butter(1,[f*.7,min(f*1.5,20000)],'bp',fs=SR,output='sos'),b); o[i:i+L]+=b[:len(o)-i]*(.3+r.random())
    return o/np.abs(o).max()
def lamb(t,l,a=0,b=1,gauss=False):
    x=np.arange(0,t[-1]+2*l,l); return np.interp(t,x,r.normal(size=len(x)) if gauss else a+b*r.random(len(x)))
def apiDasar(d,ker=26):
    t=T(d); lam=lamb(t,.07,.65,.35); x=saring(ns(d),60,420)*2.6*lam+saring(ns(d),420,2600)*.5*lam**2; return x/np.abs(x).max()*.75+retak(d,int(ker*d),900,7000,0,.008,1)*.55
def aum(d,f=((0,62),(.18,118),(.5,132),(.8,96),(1,58)),keras=1):
    t=T(d); u=t/d; f0=env(u,f)*(1+.05*lamb(t,.03,gauss=True)); ph=np.cumsum(f0)/SR
    s=2*(ph%1)-1; s2=2*((ph*.5)%1)-1; s3=2*((ph*1.51)%1)-1; am=.62+.38*np.sign(np.sin(2*np.pi*np.cumsum(f0*.25)/SR))*np.minimum(1,1)
    am=np.convolve(am,np.ones(200)/200,'same'); e=s*.8+s2*.7+s3*.25+ns(d)*.55; e=e*am
    y=sapu(e,env(u,((0,230),(.25,520),(.6,470),(1,240))),2.2)*1.3+sapu(e,env(u,((0,700),(.25,1250),(.6,1050),(1,600))),2.8)*.8+sapu(e,env(u,((0,1900),(.3,2900),(1,1700))),2.2)*.4+saring(e,45,170)*1.0
    y=np.tanh(2.4*y/np.abs(y).max()*1.4)*keras; return y*np.clip(u/.05,0,1)*np.clip((1-u)/.3,0,1)**1.3
P=lambda p,v=1,n=0,d=None: pukul(p,v,n,d)
K=lambda n,v,d,p=0: calempong(n,v,d,p)
BES='vsco/VSCO 1*/drums/other/ethnic/giant/mallet/*_ff_*'; GON='vsco/VSCO 1*/varMetal/Gong/%s.wav'
def buat():
    E={}
    E['ui-sorot']=K(86,.35,.22); E['ui-pilih']=tumpuk(.6,(0,K(74,.7,.5),1),(.055,K(81,.8,.5),1)); E['ui-batal']=tumpuk(.5,(0,K(74,.5,.35),1),(.06,K(67,.55,.42),1))
    E['naga-isyarat']=gema(tumpuk(.75,(0,K(93,.9,.7),.9),(0,desir(.7,180,900,2600,1.6,.9),.9),(0,aum(.6,((0,45),(1,95)),.8),.55)),.12,ekor=.3)
    E['naga-sayap']=gema(tumpuk(.8,(0,desir(.62,70,330,80,.8,.4),1),(.12,saring(ns(.4),1200,5000)*np.exp(-T(.4)/.1),.03),(.16,debam(46,.4,1,0),.5)),.1,ekor=.2)
    t=T(3.2); e=np.clip(t/.12,0,1)*np.clip((3.2-t)/.6,0,1); E['naga-sembur']=gema(tumpuk(3.2,(0,apiDasar(3.2,40)*e,1),(0,desir(.5,200,1500,500,.7,.3),.8),(0,saring(ns(3.2),500,3200)*e*.28*(1+.3*np.sin(2*np.pi*11*t)),.6)),.12,ekor=.3)
    E['naga-cakar']=gema(tumpuk(.6,(0,desir(.2,500,3800,1500,1.4,.55),1),(.03,desir(.2,700,4800,1800,1.6,.55),.7),(.1,debam(80,.3),.9),(.1,retak(.25,14,1500,7000),.5)),.1,ekor=.3)
    E['naga-ekor']=gema(tumpuk(1.4,(0,desir(.75,60,420,90,.8,.62),1.1),(.46,debam(42,.8,2.5),1),(.48,retak(.8,45,250,3500,0,.03),.55)),.15,ekor=.4)
    E['naga-auman']=gema(tumpuk(2.6,(0,aum(2.5),1),(.05,aum(2.3,((0,48),(.2,88),(.55,99),(1,44))),.6)),.28,IRB,1.4)
    E['naga-langkah']=gema(tumpuk(.7,(0,debam(38,.6,2.4),1),(.02,retak(.4,16,250,2500,0,.02),.35)),.12,ekor=.3)
    E['naga-hinggap']=gema(tumpuk(1.6,(0,debam(33,1.1,3),1.2),(0,P(BES,1,-10,1.4),.8),(.05,retak(1.3,60,200,3500,0,.04),.55)),.2,IRB,.8)
    E['naga-ambruk']=gema(tumpuk(3,(0,aum(1.7,((0,120),(.3,92),(1,38)),.8),.8),(1.35,debam(32,1.4,3),1.2),(1.35,P(BES,1,-12,1.6),.8),(1.4,retak(1.5,80,200,3500,0,.04),.6)),.22,IRB,1.2)
    t=T(3.8); hs=desir(3.8,250,1500,3200,1.6,.92)*.8+sum(np.sin(2*np.pi*np.cumsum(f*(1+.35*(t/3.8)**2))/SR+k)*(.05+.13*t/3.8) for k,f in enumerate((587,880,1174,1318)))*np.clip((3.8-t)/.08,0,1); E['naga-hisap']=gema(hs[:,None]*np.ones(2),.3,IRB,.6)
    E['tokoh-tebas']=gema(tumpuk(.55,(0,desir(.24,900,5200,1600,1.5,.5),1),(.1,K(96,.5,.4),.35),(.11,retak(.12,6,2500,9000),.35),(.11,debam(110,.15,1,.2),.4)),.1,ekor=.25)
    t=T(.9); E['tokoh-api']=gema(tumpuk(.9,(0,desir(.35,150,1900,350,.8,.35),1),(.08,debam(58,.45,1.5,0),.8),(.06,apiDasar(.8,50)*np.exp(-T(.8)/.25),.8)),.12,ekor=.3)
    E['tokoh-cahaya']=gema(tumpuk(1.3,*[(k*.05,K(n,.5,1.1,(-1)**k*.4),.8) for k,n in enumerate((74,81,86,90,93))],(0,desir(.9,2500,7000,4000,2,.35),.16)),.35,IRB,.8)
    E['tokoh-hantam']=gema(tumpuk(.9,(0,desir(.16,150,700,300,.8,.8),.4),(.1,debam(52,.6,3),1.1),(.1,P(BES,1,-4,.8),.6),(.11,retak(.5,26,300,4000,0,.02),.5)),.14,ekor=.35)
    E['tokoh-langkah']=tumpuk(.2,(0,debam(95,.12,1.2,.15),.5),(.004,saring(ns(.12),700,5000)*np.exp(-T(.12)/.022),.12))
    E['tahan-tangkis']=gema(tumpuk(1.2,(0,K(91,1,1.1,-.2),1),(0,K(98,1,.9,.2),.75),(0,saring(ns(.06),3000,None)*np.exp(-T(.06)/.008),.35),(0,debam(130,.12,1,.1),.5),(.045,K(103,.7,.8),.4)),.22,ekor=.5)
    E['tahan-hindar']=desir(.32,350,2600,700,1.0,.35)[:,None]*np.ones(2)
    E['tahan-kena']=gema(tumpuk(.5,(0,debam(72,.35,2.2),1),(0,saring(ns(.15),300,2500)*np.exp(-T(.15)/.03),.3)),.08,ekor=.2)
    E['tempur-hancur']=gema(tumpuk(1.5,(0,retak(1.3,90,350,6500,0,.03),.8),(0,debam(48,.8,3),1),(0,P(GON%'gong_smack_1',.8,2,.9),.4)),.18,ekor=.5)
    E['tempur-break']=gema(tumpuk(2.6,(0,P(GON%'gong_hit_ff',1,0,2.6),1),(0,debam(40,1,3),1),(0,retak(.7,40,900,8000),.5),(.02,K(86,.9,1.6),.45),(.02,K(79,.9,1.6),.45)),.25,IRB,1)
    E['tempur-pulih']=gema(tumpuk(1.5,*[(k*.085,K(n,.45,1.2,(-1)**k*.3),.8) for k,n in enumerate((69,74,78,81,86))]),.35,IRB,.7)
    E['tempur-tambahan']=gema(tumpuk(.7,(0,K(81,.8,.5),1),(.07,K(86,.8,.5),1),(.14,K(93,.9,.6),1)),.15,ekor=.3)
    E['tempur-balok']=gema(tumpuk(1.6,(0,debam(45,.9,3),1.1),(0,retak(1.2,70,250,4000,0,.05),.8),(.05,apiDasar(1.4,50)*np.exp(-T(1.4)/.5),.5)),.15,ekor=.5)
    E['naga-tanda']=tumpuk(.2,(0,K(100,1,.16),1),(0,K(88,.8,.1),.5),(0,saring(ns(.03),3500,None)*np.exp(-T(.03)/.005),.4))
    return E
def suasana():
    def lingkar(f,d,x=1.5):
        a=f(d+x); n=int(d*SR); k=int(x*SR); w=np.linspace(0,np.pi/2,k)[:,None]; b=a[:n].copy(); b[:k]=b[:k]*np.sin(w)+a[n:n+k]*np.cos(w); return b
    def sungai(d):
        t=T(d); o=[]
        for c in(0,1):
            x=saring(ns(d),180,900)*.35+saring(ns(d),900,3800)*.16*lamb(t,.25,.5,.5)
            for _ in range(int(d*9)):
                i=int(r.random()*(len(t)-6000)); L=int((.02+.05*r.random())*SR); u=np.arange(L)/SR; f=450+1300*r.random(); x[i:i+L]+=np.sin(2*np.pi*(f*u+f*4*u*u))*np.sin(np.pi*np.arange(L)/L)**2*.09*r.random()
            o.append(x)
        o=np.stack(o,1)
        for _ in range(int(d*.55)):
            i=r.random()*(d-1.2); f=2600+1700*r.random(); p=r.random(); n=r.integers(2,6); jarak=.09+.09*r.random()
            for k in range(n):
                L=.05+.05*r.random(); u=T(L); s=np.sin(2*np.pi*np.cumsum(f*(1+.14*np.sin(np.pi*u/L*(1+k%2))))/SR)*np.sin(np.pi*u/L)**2*.05; j=int((i+k*jarak)*SR); o[j:j+len(s)]+=s[:,None]*np.array([p,1-p])
        return o
    def api(d): return np.stack([apiDasar(d,22),apiDasar(d,22)],1)*.7+apiDasar(d,6)[:,None]*.4
    def angin(d):
        t=T(d); g=lambda:lamb(t,.8); o=[]
        for c in(0,1): a=np.convolve(g(),np.ones(9600)/9600,'same'); o.append(sapu(ns(d),220+500*a,1.6)*(.35+a))
        return np.stack(o,1)
    return {'suasana-sungai':lingkar(sungai,14),'suasana-api':lingkar(api,11),'suasana-angin':lingkar(angin,13)}
KERAS=dict(zip(['ui-sorot','ui-pilih','ui-batal'],[-30,-24,-25])); KERAS.update({'naga-isyarat':-17,'naga-tanda':-26,'naga-sayap':-21,'naga-sembur':-18,'naga-cakar':-17,'naga-ekor':-17,'naga-auman':-14,'naga-langkah':-21,'naga-hinggap':-15,'naga-ambruk':-15,'naga-hisap':-20,'tokoh-tebas':-19,'tokoh-api':-18,'tokoh-cahaya':-20,'tokoh-hantam':-16,'tokoh-langkah':-31,'tahan-tangkis':-14,'tahan-hindar':-22,'tahan-kena':-17,'tempur-hancur':-15,'tempur-break':-13,'tempur-pulih':-21,'tempur-tambahan':-20,'tempur-balok':-16,'suasana-sungai':-30,'suasana-api':-26,'suasana-angin':-32})
if __name__=='__main__':
    B=buat(); B.update(suasana()); os.makedirs('/tmp/efek',exist_ok=True)
    for n,x in B.items():
        k=st(x) if x.ndim==1 else x; pad=np.concatenate([k,np.zeros((max(0,int(.45*SR)-len(k)),2))]); w=int(.1*SR); e=(sosfilt(butter(2,80,'hp',fs=SR,output='sos'),pad,axis=0)**2).mean(1); L=10*np.log10(max(e[i:i+w].mean() for i in range(0,len(e)-w,w//2))+1e-12); x=k*10**((KERAS[n]+4-L)/20)
        pk=np.abs(x).max(); x=lunak(x,.9) if pk>.8 else x
        if not n.startswith('suasana'): q=min(len(x)//4,int(.06*SR)); x[-q:]*=np.linspace(1,0,q)[:,None]
        np.save('/tmp/efek/%s.npy'%n,x.astype(np.float32)); tulis('/tmp/efek/%s.wav'%n,x); print(n,round(len(x)/SR,2),'pk',round(np.abs(x).max(),2),'pk0',round(pk,2))
