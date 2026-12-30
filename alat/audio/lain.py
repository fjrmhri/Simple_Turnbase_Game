# Musik judul (putar terus), menang, kalah
from mesin import *; from alat import alatnya; from tema import *; import pickle
from imbang import *
A=alatnya(); r=np.random.default_rng(41)
J0=(('harpa',-.2,.4,90,None),('calem',0,.45,250,None),('flut',.1,.5,250,None),('rek',-.1,.45,250,None),('solo',-.1,.5,200,None),('alas',0,.5,110,7000),('vokal',0,.6,200,None),('horn',-.15,.5,90,5500),('besar',0,.42,30,None),('gong',0,.6,40,4000),('simbal',.1,.5,300,None),('bawah',0,.35,38,3000))
TG=dict(harpa=-22,calem=-23,flut=-21,rek=-22,solo=-20,alas=-25,vokal=-20,horn=-22,besar=-22,gong=-26,simbal=-28,bawah=-25)
def baru(T,putar):
    L=Lagu(T,putar); [L.buat(n,1,p,g,lo,hi) for n,p,g,lo,hi in J0]; return L
def nada(L,j,al,t,n,d,v,lepas=.4,awal=.05,masuk=.03): L.taruh(j,t-awal+r.normal()*.005,suara(A[al],n,d,min(1,v),lepas,masuk))
def garis(L,j,al,t0,q,tema,tr=0,v=.7):
    for b,d,n in tema: nada(L,j,al,t0+b*q,m(n)+tr,d*q*.99+.05,v*(1.1 if b%4==0 else 1))
def alas(L,t,d,c,v=.5,hi=74):
    for n in akor(c,57,hi)[:4]: L.taruh('alas',t-.1,suara(A['viola'],n,d+.1,v,.8,.4)*[1.15 if n%2 else .85,.85 if n%2 else 1.15])
    L.taruh('alas',t-.1,suara(A['selo'],AK[c][0]+12,d+.1,v,.8,.4))
def harpa(L,t,q,c,v=.55):
    s=akor(c,45,81); a=[AK[c][0]+12]+[n for n in s if n>AK[c][0]+14][1:7]
    for k in range(8): nada(L,'harpa','harpa',t+k*q/2+r.normal()*.008,a[[0,1,2,3,4,3,2,1][k]%len(a)],1.8,v,.8,0,0)
def simpan(L,nm,ir,putar,lufs,akhir=None):
    T={n:(b.astype(np.float32),p,g_,lo,hi) for n,(b,g,p,g_,lo,hi) in L.jalur.items() if np.abs(b).max()>1e-6}; pickle.dump(T,open('/tmp/x.pkl','wb'),4)
    x=warna(sum(campuran('/tmp/x.pkl',TG,ir,L.N,putar).values()),putar); x*=10**((lufs-loud(x))/20); x=lunak(x,.95)
    if akhir: w=int(akhir*SR); x[-w:]*=np.linspace(1,0,w)[:,None]**1.5
    print(nm,len(x)/SR,np.abs(x).max()); np.save('/tmp/%s.npy'%nm,x.astype(np.float32)); tulis('/tmp/%s.wav'%nm,x)
ir=ruang(3.2,benih=6)
q=60/84; L=baru(20*4*q,True); ch=AK_SULUH+AK_SULUH+['Bb','C','Dm','A4']
for i,c in enumerate(ch):
    t=i*4*q; harpa(L,t,q,c,.55 if i<8 else .65); alas(L,t,4*q,c,.35 if i<8 else .5); nada(L,'bawah','bas',t,AK[c][0] if AK[c][0]>=30 else AK[c][0]+12,4*q,.5,.5,.05,.3)
    a=akor(c,69,83)
    for k,z in ((0,0),(1.5,1),(3,2)) if i%2==0 else ((.5,1),(2,0)): L.taruh('calem',t+k*q,calempong(a[z%len(a)],.42,2.2,(-1)**z*.35))
garis(L,'flut','flut',0,q,SULUH,0,.6); garis(L,'solo','solo',32*q,q,SULUH,0,.65); garis(L,'rek','rekorder',32*q,q,SULUH,0,.5)
def V(L,j,t,q,tema,tr,v,s,a,b,benih,g=1): L.taruh(j,t-.04,vokal([(x*q,d*q*.97,m(n)+tr,v) for x,d,n in tema],max(x+d for x,d,n in tema)*q+1.5,s,a,b,benih=benih),g)
V(L,'vokal',48*q,q,[(x-16,d,n) for x,d,n in SULUH if x>=16],0,.6,6,'u','o',51); V(L,'vokal',64*q,q,[(0,3,'D5'),(3,1,'C5'),(4,3,'E5'),(7,1,'D5'),(8,4,'F5'),(12,3.8,'E5')],0,.7,7,'o','a',52)
L.taruh('gong',0,pukul('vsco/VSCO 1*/varMetal/Gong/gong_hit_mp.wav',.6,-1,7)); L.taruh('gong',32*q,pukul('vsco/VSCO 1*/varMetal/Gong/gong_hit_mp.wav',.6,-1,7))
simpan(L,'judul',ir,True,-19)
# menang: 0 naga ambruk, 3,5 Suluh menyala lagi, 6 fajar, lalu gema sampai 20
L=baru(21,False); q=.5
for t,d,c in ((0,1.8,'Gm'),(1.8,1.7,'A4'),(3.5,2.5,'D'),(6,2,'D'),(8,2,'G'),(10,1,'C'),(11,1,'A'),(12,5,'D')): alas(L,t,d,c,.5+.2*(t>3)); nada(L,'bawah','bas',t,AK[c][0] if AK[c][0]>=30 else AK[c][0]+12,d,.6,.5,.05,.2)
L.taruh('besar',0,pukul('vsco/VSCO 1*/drums/other/ethnic/giant/mallet/*_ff_*',.9,-3,2)); L.taruh('gong',0,pukul('vsco/VSCO 1*/varMetal/Gong/gong_hit_f.wav',.7,-3,6))
garis(L,'solo','solo',0,.5,[(0,1.5,'Bb4'),(1.5,.5,'A4'),(2,1.5,'G4'),(3.6,3,'A4')],0,.6)
for k,n in enumerate((50,57,62,66,69,74,78,81,86)): nada(L,'harpa','harpa',3.4+k*.05,n,3,.65,.8,0,0)
MN=[(0,1.5,'A4'),(1.5,.5,'D5'),(2,1,'E5'),(3,1,'F#5'),(4,1.5,'G5'),(5.5,.5,'F#5'),(6,1,'E5'),(7,1,'D5'),(8,1,'E5'),(9,1,'G5'),(10,2,'E5'),(12,8,'F#5')]
garis(L,'flut','flut',6,q,MN,0,.7); garis(L,'horn','horn',6,q,MN,-12,.65); V(L,'vokal',6,q,MN,0,.8,8,'o','a',53); V(L,'vokal',6,q,MN,-12,.6,5,'u','o',54,.7)
for i,c in enumerate(('D','G','C','D','D')): harpa(L,6+i*2,q,c,.6)
for i,n in enumerate((69,74,78,81,78,74,81,86)): L.taruh('calem',12+i*.25,calempong(min(n,84),.6-.03*i,2.2,(-1)**i*.35))
L.taruh('simbal',5.2,pukul('vcsl/**/Suspended Cymbal 1/susCymb1_cresc_1.5s.wav',.5)); L.taruh('besar',6,pukul('vsco/VSCO 1*/drums/other/ethnic/giant/mallet/*_f_*',.6,-3,2)); L.taruh('besar',12,pukul('vsco/VSCO 1*/drums/other/ethnic/giant/mallet/*_f_*',.7,-3,2))
simpan(L,'menang',ir,False,-17,3)
L=baru(8,False)
for t,d,c in ((0,1.6,'Gm'),(1.6,3.4,'Dm')): alas(L,t,d,c,.45,70); nada(L,'bawah','bas',t,AK[c][0] if AK[c][0]>=30 else 43,d,.6,.8,.05,.2)
garis(L,'solo','solo',0,.8,[(0,1,'Bb4'),(1,1,'A4'),(2,1,'F4'),(3,3,'D4')],0,.55); V(L,'vokal',1.6,.8,[(0,4,'D4')],0,.5,5,'u','o',55)
L.taruh('gong',1.6,pukul('vsco/VSCO 1*/varMetal/Gong/gong_hit_mf.wav',.7,-3,6)); [L.taruh('calem',1.6+k*.5,calempong(n,.45-.07*k,2,0)) for k,n in enumerate((74,69,65,62))]
simpan(L,'kalah',ir,False,-20,2)
