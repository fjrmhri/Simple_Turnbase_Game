from mesin import *; from alat import alatnya; from tema import *
A=alatnya(); BPM=138; q=60/BPM; BIR=48; L=Lagu(BIR*4*q,putar=True); ir=ruang(2.3); r=np.random.default_rng(11)
def h(s=.006): return r.normal()*s
J=L.buat
# dasar
J('calem',.92,0,.30,250); J('petik',.62,-.1,.30,300); J('sitar',.52,.35,.18,120); J('bas',.9,0,.08,35,2600); J('katepak',.95,0,.16,60); J('goyang',.30,.3,.12,3500)
J('gong',.42,0,.45,45,3500); J('melodi',.78,.12,.42,250); J('solo',.62,-.18,.42,220); J('alas',.34,0,.45,140,6000)
# tegang
J('osti',.62,-.25,.26,150); J('ostiR',.5,.3,.26,180); J('tepuk',.42,.1,.35,500); J('horn',.62,-.15,.42,90,5200); J('vokal',1.0,0,.5,200); J('bingkai',.6,-.1,.22,55)
# puncak
J('besar',.95,0,.32,32); J('logam',.62,.15,.36,60,7500); J('tuba',.55,.1,.25,40,3000); J('vokalT',.85,.0,.55,350); J('tinggi',.5,-.2,.45,400); J('simbal',.34,.1,.4,300); J('selo',.6,.2,.3,60)
DAS=['calem','petik','sitar','bas','katepak','goyang','gong','melodi','solo','alas']; TEG=['osti','ostiR','tepuk','horn','vokal','bingkai']; PUN=['besar','logam','tuba','vokalT','tinggi','simbal','selo']
bag=[('A',0,AK_SULUH),('B',8,AK_SULUH),('C',16,AK_EMPAT),('A2',24,['Dm','Dm','Bb','C','Dm','F','Gm','A']),('D',32,['Gm','Dm','Eb','Bb','Gm','F','Eb','A']),('C2',40,AK_EMPAT)]
CIRI=([0,None,-2,0,None,1,0,None,2,None,1,0,None,-1,0,-2],[0,None,-2,0,None,1,2,None,3,None,2,1,0,None,-1,None])
def derajat(ch,k):
    sk=[2,4,5,7,9,10,0]
    if ch=='A': sk=[2,4,5,7,9,10,1]
    if ch=='Eb': sk=[2,3,5,7,9,10,0]
    T=[n for n in range(48,100) if n%12 in sk]; r0=next(n for n in range(67,79) if n%12==AK[ch][0]%12); i=T.index(r0)
    return T[i+{-2:-3,-1:-1,0:0,1:2,2:3,3:4,4:6,5:7}[k]]
def kunci(a):
    s=[derajat(a,k) for k in(-2,-1,0,1,2,3)]; return s,[derajat(a,k) for k in(0,1,3,5)]
def ciri(b0,ch,kuat,lebat=True):
    pola=CIRI[b0%2]; isi=0
    for i in range(16):
        t=(b0*4+i/4)*q+h(.004); aks=1.0 if i in(0,3,6,8,11,14) else .74; k=pola[i]
        if k is not None:
            n=derajat(ch,k); L.taruh('calem',t,calempong(n,min(1,.82*aks*kuat+h(.03)),1.3,-.28))
            L.taruh('petik',t,suara(A['petik'],n if n>=69 else n+12,.32,min(1,.75*aks*kuat),.35))
        else:
            n=derajat(ch,3 if isi%2 else 0)-(12 if isi%2 else 0); isi+=1
            L.taruh('calem',t,calempong(n,min(1,.55*kuat+h(.03)),.9,.34))
def katepak(b0,kuat,isi=False):
    pola={0:('low',.95),1.5:('low',.8),2.5:('low',.85),1:('tak',.7),3:('tak',.8),.5:('ti',.45),.75:('ti',.5),2:('ti',.55),2.25:('ti',.4),3.5:('ti',.6),3.75:('tak',.55),1.75:('ti',.4),2.75:('ti',.4)}
    if isi: pola.update({3:('low',.8),3.25:('tak',.7),3.5:('low',.9),3.75:('tak',.85)})
    for k,(j,v) in pola.items():
        t=(b0*4+k)*q+h(.004); v=min(1,v*kuat*(1+h(.06)))
        if j=='low': L.taruh('katepak',t,pukul('vcsl/**/Frame Drum/HDrumL_Hit_v3*',v,-3.3,.7)); 
        elif j=='tak': L.taruh('katepak',t,pukul('vcsl/**/Darbuka/Darbuka_%d_hit_vl2*'%r.integers(1,3),v*.8,-2,.35)*[1.15,.85])
        else: L.taruh('katepak',t,pukul('vcsl/**/Darbuka/Darbuka_%d_hit_vl1*'%r.integers(3,6),v*.62,1,.25)*[.8,1.2])
def garis(j,al,b0,tema,trans=0,v=.75,lepas=.22,awal=.03,sela=.98):
    for b,d,n in tema: L.taruh(j,(b0*4+b)*q-awal+h(.005),suara(al,m(n)+trans,d*q*sela+.05,min(1,v*(1.1 if b%4==0 else 1)),lepas,.02))
def bas(b0,ch,kuat,pola=((0,0),(1.5,0),(2.5,0),(3,7),(3.5,0))):
    rt=AK[ch][0]; rt=rt if rt>=33 else rt+12
    for k,iv in pola:
        n=rt+iv if rt+iv<47 else rt+iv-12
        t=(b0*4+k)*q; L.taruh('bas',t-.008,suara(A['basSpic'],n,.34,min(1,.85*kuat),.18)); L.taruh('sitar',t+.004,suara(A['sitar'],n+12 if n+12>=50 else n+24,.4,.7*kuat,.2))
for nm,b,ch in bag:
    for i,c in enumerate(ch):
        x=b+i; ku={'A':.85,'B':.78,'C':.98,'A2':.95,'D':.6,'C2':1.05}[nm]
        if nm!='D': ciri(x,c,ku,True); bas(x,c,ku); katepak(x,ku,i==7)
        else:
            s,ak=kunci(c)
            for k in range(8): L.taruh('calem',(x*4+k/2)*q+h(),calempong(ak[[0,1,2,1,3%len(ak),2,1,2][k]%len(ak)],.5 if k%2 else .65,1.7,-.3 if k%2 else .3))
            bas(x,c,.8,((0,0),(2,0),(3,7)))
            for k,v in ((0,.9),(1.5,.6),(3,.7),(3.5,.5)): L.taruh('katepak',(x*4+k)*q+h(),pukul('vcsl/**/Frame Drum/HDrumL_Hit_v3*',v,-3.3,.9))
            if i>=6: katepak(x,.6+.35*(i==7),i==7)
        for k in np.arange(0,4,.5 if nm=='D' else .25): L.taruh('goyang',(x*4+k)*q+h(.004),pukul('vcsl/**/Shaker, Small/*HighFaster_%s*'%('Down' if (k*4)%2==0 else 'Up'),(.75 if k%1==0 else .5)*ku,0,.14))
        # alas gesek
        cs=akor(c,57,74)[:4]
        for n in cs: L.taruh('alas',(x*4)*q-.08,suara(A['viola'],n,4*q+.05,.55,.4,.12)*[1.1 if n%2 else .9,.9 if n%2 else 1.1])
        L.taruh('alas',(x*4)*q-.08,suara(A['selo'],AK[c][0]+12,4*q+.05,.5,.4,.12))
        # tegang: ostinato
        a=akor(c,55,72); po=[0,2,1,2,0,2,1,2] 
        for k in range(16):
            if nm=='D' and k%2: continue
            ax=1 if k in(0,3,6,8,11,14) else .62; n=a[po[k%8]%len(a)]; t=(x*4+k/4)*q+h(.004)
            L.taruh('osti',t-.012,suara(A['violaSpic'],n,.13,.8*ax,.1)); L.taruh('ostiR',t-.012,suara(A['biolaSpic'],a[(po[k%8]+1)%len(a)]+12,.13,.75*ax,.1))
        if nm!='D':
            for k in (1,3)+((2.5,) if i%2 else ()): L.taruh('tepuk',(x*4+k)*q+h(.003),pukul('vcsl/**/Claps/Clap_rr*',.85 if k!=2.5 else .55,0,.4))
        for k,v in ((0,1),(1.5,.75),(2.5,.85)): L.taruh('bingkai',(x*4+k)*q+h(.004),pukul('vsco/VSCO 1*/drums/other/ethnic/giant/hand/*_hit_f_[12]*',v*.8,-.6,.9))
        hs=[n for n in akor(c,50,65)][:3]
        if nm in('C','C2','D','A2'):
            for n in hs: L.taruh('horn',(x*4)*q-.05,suara(A['horn'],n,3.7*q,.55 if nm!='C2' else .72,.35,.06))
        # puncak
        for k,v in ((0,1),(.75,.6),(1.5,.85),(2.5,.9),(3.25,.6),(3.5,.75)) if nm!='D' else ((0,1),(2,.7),(3.5,.6)):
            L.taruh('besar',(x*4+k)*q+h(.004),pukul('vsco/VSCO 1*/drums/other/ethnic/giant/mallet/*_%s_*'%('ff' if v>.8 else 'f'),v*.95,-3,1.4))
            if k in(0,2.5): L.taruh('besar',(x*4+k)*q,pukul('vsco/VSCO 1*/drums/other/ethnic/giant/mallet/*_f_*',.8,-9.4,1.6))
        if i==7:
            for k in np.arange(2,4,.25): L.taruh('besar',(x*4+k)*q,pukul('vsco/VSCO 1*/drums/other/ethnic/giant/sticks/*_hit_f_*',.55+.2*(k-2),0,.8))
        rt=AK[c][0]+12
        for k in (0,1.5,2.5):
            for n in (rt if rt>=46 else rt+12, rt+7): 
                L.taruh('logam',(x*4+k)*q-.01,suara(A['trombonStac'],n if n<=62 else n-12,.28,(.95 if k==0 else .8)*(1 if nm!='D' else .6),.15))
        L.taruh('tuba',(x*4)*q-.03,suara(A['tuba'],AK[c][0] if AK[c][0]>=29 else AK[c][0]+12,3.6*q,.8,.25))
        sl=akor(c,43,58)
        for k in range(8): L.taruh('selo',(x*4+k/2)*q-.012,suara(A['seloSpic'],sl[0] if k%3 else sl[min(2,len(sl)-1)],.2,.95 if k%3==0 else .7,.12))
    L.taruh('gong',b*4*q,pukul('vsco/VSCO 1*/varMetal/Gong/gong_hit_mf.wav',.8,-2,6)); L.taruh('gong',(b+4)*4*q,pukul('vsco/VSCO 1*/varMetal/Gong/gong_hit_mp.wav',.6,1,5))
    L.taruh('simbal',b*4*q,pukul('vcsl/**/Suspended Cymbal 1/susCymb1_hit_f1.wav',.9,0,4)); L.taruh('simbal',b*4*q-2.0,pukul('vcsl/**/Suspended Cymbal 1/susCymb1_cresc_2s.wav',.8,0,None))
# melodi
garis('melodi',A['rekorder'],8,SULUH,0,.75); garis('melodi',A['flut'],8,SULUH,12,.5)
garis('solo',A['solo'],8,[x for x in SULUH if x[0]>=16],0,.6,.3,.05)
garis('solo',A['solo'],16,EMPAT,0,.8,.3,.05); garis('melodi',A['rekorder'],16,EMPAT,0,.6)
garis('solo',A['solo'],40,EMPAT,0,.9,.3,.05); garis('melodi',A['flut'],40,EMPAT,12,.6); garis('melodi',A['rekorder'],40,EMPAT,0,.6)
D=[(0,3,'Bb4'),(3,1,'A4'),(4,3,'F4'),(7,1,'A4'),(8,3,'G4'),(11,1,'Bb4'),(12,4,'D5'),(16,3,'D5'),(19,1,'C5'),(20,3,'A4'),(23,1,'C5'),(24,2,'Bb4'),(26,2,'G5'),(28,2,'E5'),(30,2,'C#5')]
garis('solo',A['solo'],32,D,0,.7,.4,.06); garis('melodi',A['okarina'],32,D,12,.45)
garis('horn',A['horn'],24,[(b,d,n) for b,d,n in SULUH if b<28],-12,.7,.3,.05)
for i,b in enumerate((0,4,24,28,36)): garis('logam',A['trombon'],b,NAGA,12,.85,.3,.03)
def tv(t,v=.8,tr=0): return [(b*q+.0,d*q*.97,m(n)+tr,v*(1.05 if b%4==0 else 1)) for b,d,n in t]
P=32*q+2
v1=vokal(tv(EMPAT,.95),P,7,benih=4); v2=vokal(tv(EMPAT,.7,-12),P,4,'u','o',benih=5)
for b in (16,40): L.taruh('vokal',b*4*q-.04,v1+ .6*v2)
L.taruh('vokal',8*4*q-.04,vokal(tv(SULUH,.55),P,4,'u','o',benih=6),.8)
L.taruh('vokal',32*4*q-.05,vokal(tv(D,.8),P,6,'o','a',benih=8))
# harmoni tinggi puncak
def harm(t,ak):
    o=[]
    for b,d,n in t:
        c=akor(ak[int(b//4)],m(n)+2,m(n)+10); o.append((b,d,c[0] if c else m(n)+4))
    return o
H=harm(EMPAT,AK_EMPAT); vh=vokal([(b*q,d*q*.97,n,.8) for b,d,n in H],P,5,benih=9)
for b in (16,40): L.taruh('vokalT',b*4*q-.04,vh)
rend=vokal([(k*q,3.9*q,n,.7) for k,n in ((0,62),(4,60),(8,62),(12,64),(16,62),(20,65),(24,67),(28,69))],P,6,'u','o',benih=10); L.taruh('vokalT',24*4*q-.05,rend); L.taruh('vokalT',0,vokal([(k*q,3.9*q,n,.6) for k,n in zip(range(0,32,4),(62,64,65,67,69,67,70,69))],P,6,'u','o',benih=12))
for b,t in ((16,EMPAT),(40,EMPAT)): garis('tinggi',A['biola'],b,t,12 if b==40 else 0,.8,.3,.06)
for i,(n) in enumerate((74,74,75,74,74,77,79,81)): L.taruh('tinggi',(32+i)*4*q-.05,suara(A['biolaTrem'],n,4*q,.5+.05*i,.3,.05))
import pickle
pickle.dump({n:(b.astype(np.float32),p,g_,lo,hi) for n,(b,g,p,g_,lo,hi) in L.jalur.items()},open('/tmp/tarung.pkl','wb'),4)
