# Campuran cutscene: musik + suasana + efek; dan contoh musik pertarungan
from imbang import *
E=lambda n: np.load('/tmp/efek/%s.npy'%n).astype(float)
N=75*SR; mus=np.load('/tmp/pembuka.npy')[:80*SR].astype(float); t=np.arange(80*SR)/SR
# turunkan musik saat dialog
duk=np.zeros(80*SR); 
for a,b in ((50.0,53.0),(57.6,60.2),(71.9,74.0)): duk=np.maximum(duk,np.clip((t-a+.25)/.25,0,1)*np.clip((b+.4-t)/.4,0,1))
mus*=(10**(-4.4*duk/20))[:,None]
fx=np.zeros((80*SR,2))
def pasang(n,at,g=0,pan=0,laju=1,pot=None):
    x=E(n); 
    if laju!=1: x=geserNada(x,laju)
    if pot: x=x[:int(pot*SR)]; k=int(.25*SR); x[-k:]*=np.linspace(1,0,k)[:,None]
    x=x*10**(g/20)*np.array([min(1,1-pan),min(1,1+pan)]); i=int(at*SR); m_=min(len(x),len(fx)-i); fx[i:i+m_]+=x[:m_]
def alun(n,a,b,g0,masuk=1,keluar=1):
    x=E(n); L=int((b-a)*SR); y=np.tile(x,(L//len(x)+1,1))[:L]; u=np.arange(L)/SR; y=y*(np.clip(u/masuk,0,1)*np.clip((b-a-u)/keluar,0,1)*10**((g0-6)/20))[:,None]; i=int(a*SR); fx[i:i+L]+=y
# daftar ini sama dengan tabel 11.4 di RENCANA.md
alun('suasana-sungai',0,9.6,6,.6,1.2); alun('suasana-angin',6.2,17.4,4,1.5,1); alun('suasana-api',9,17.3,-4,.8,.8); alun('suasana-sungai',16.7,27.3,1,.6,.6)
pasang('tokoh-api',9.1,-12); pasang('tempur-pulih',12.8,-3)
for k in range(5): pasang('tokoh-langkah',9.1+k*.45,3,.2)
pasang('tokoh-hantam',17.5,-9,-.3); pasang('tahan-tangkis',18.6,-15,-.3)
pasang('tokoh-tebas',19.45,-3); pasang('tokoh-tebas',20.3,-3,.1,1.08)
pasang('ui-pilih',22.1,0,.1); pasang('tokoh-api',24.3,-3,.3); pasang('tempur-tambahan',25.0,-7)
alun('suasana-angin',26.7,36,10,.6,.3)
for x,g,p in ((27.6,-10,-.5),(28.7,-8,-.4),(29.8,-6,-.3),(30.8,-4,-.1),(31.7,-2,.1),(32.6,0,.2),(33.5,2,.1),(34.35,4,0)): pasang('naga-sayap',x,g,p)
pasang('naga-auman',32.55,-5,.1,1.05,2.3); pasang('naga-ekor',34.3,1)
alun('suasana-api',36,47.6,5,.3,.6); pasang('naga-sayap',36.3,-1,.3); pasang('naga-sayap',37.4,0,.4)
pasang('naga-isyarat',38.7,-6,.4); pasang('naga-sembur',39.2,3,.35); pasang('naga-sembur',41.5,3,-.3,.94)
for x,p in ((40.1,.4),(41.4,.1),(42.7,-.2),(44.0,-.4)): pasang('tokoh-api',x,-2,p,.8)
for x in (45.2,46.1): pasang('naga-sayap',x,-3,-.5)
alun('suasana-api',47,56.4,1,.5,1.2)
for k in range(9): pasang('tokoh-langkah',48.0+k*.24,6,.5-.08*k)
for k in range(5): pasang('tokoh-langkah',52.0+k*.24,4,-.2-.1*k)
pasang('tahan-hindar',52.3,0); pasang('tempur-balok',53.1,2); pasang('naga-sayap',54.6,-9,.4); pasang('naga-sayap',55.4,-12,.5)
alun('suasana-angin',55.6,65.4,8,.8,.8)
for k in range(36):
    if 56+k*.235<64.6: pasang('tokoh-langkah',56.05+k*.235,8 if k<18 else 5,(-1)**k*.25,1+.05*((k*7)%5-2))
for x,g in ((57.6,-4),(58.5,-2),(59.4,0)): pasang('naga-sayap',x,g,.2)
pasang('naga-hinggap',60.4,2); pasang('naga-auman',62.0,2); pasang('naga-sembur',62.6,-3,0,.9,2.0)
alun('suasana-angin',65,75,6,.6,.3); pasang('naga-hisap',66.4,1); pasang('naga-isyarat',70.5,-3); pasang('naga-cakar',71.1,2); pasang('tempur-hancur',71.25,4); pasang('naga-hinggap',71.25,-3)
pasang('naga-auman',71.95,-9,0,.72,1.9); pasang('ui-sorot',74.4,4)
fx=saring(fx,42); x=mus*1.12+fx*10**(-6/20); x=x[:N]; k=int(.35*SR); y=x.copy(); 
# pembatas lembut dengan pandangan ke depan 4 ms
pk=np.abs(y).max(1); w=int(.004*SR); from scipy.ndimage import maximum_filter1d,uniform_filter1d
g=np.minimum(1,.89/np.maximum(maximum_filter1d(pk,2*w+1),1e-6)); g=uniform_filter1d(g,w*2+1); 
print('puncak',pk.max(),'redaman maks dB',round(20*np.log10(g.min()),1),'persen terbatasi',round(100*(g<.97).mean(),2)); y=np.clip(y*g[:,None],-.94,.94)
y[-k//4:]*=np.linspace(1,0,k//4)[:,None] if k//4 else 1
tulis('/tmp/cutscene.wav',y); tulis('/tmp/fx.wav',np.clip(fx,-1,1))
Z=np.load('/tmp/lapis.npz'); q=60/138; B=lambda b:int(round(b*4*q*SR)); D,Tg,Pc=Z['d'],Z['t'],Z['p']; M=B(72); two=lambda a: np.concatenate([a,a])[:M]; tt=np.arange(M)/SR/q/4
gT=np.clip((tt-24+.4)/.8,0,1); gP=np.clip((tt-48+.4)/.8,0,1); gD=1.25-.15*gT-.1*gP
c=two(D)*gD[:,None]+two(Tg)*gT[:,None]+two(Pc)*gP[:,None]; pk=np.abs(c).max(); c=lunak(c*.95/max(1,pk*.95/.95),.96); e=int(2.5*SR); c[-e:]*=np.linspace(1,0,e)[:,None]; tulis('/tmp/contoh-tarung.wav',c); print('tarung pk',pk)
