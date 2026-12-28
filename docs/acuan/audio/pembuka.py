# Musik cutscene pembuka: 75 detik, mengikuti waktu mulai adegan 0,9,17,27,36,47,56,65
from mesin import *; from alat import alatnya; from tema import *; import pickle
A=alatnya(); T=80; L=Lagu(T); r=np.random.default_rng(21); J=L.buat
def h(s=.008): return r.normal()*s
for n,p,g,lo,hi in (('harpa',-.2,.35,90,None),('petik',.25,.35,300,None),('calem',0,.38,250,None),('flut',.1,.5,250,None),('rek',-.1,.45,250,None),('okar',.15,.55,300,None),('solo',-.1,.5,200,None),('alas',0,.5,110,7000),('bawah',0,.35,38,3500),('sitar',.3,.25,120,None),('gendang',0,.25,50,None),('tepuk',.1,.35,500,None),('vokal',0,.6,200,None),('horn',-.15,.5,90,5500),('kuningan',.15,.4,45,7000),('osti',-.1,.3,70,None),('trem',-.1,.45,200,None),('besar',0,.42,30,None),('gong',0,.6,40,4000),('simbal',.1,.5,300,None),('dengung',0,.4,30,1800)): J(n,1,p,g,lo,hi)
def nada(j,al,t,n,d,v,lepas=.3,awal=.05,masuk=.03): L.taruh(j,t-awal+h(.005),suara(A[al],n,d,min(1,v),lepas,masuk))
def garis(j,al,t0,q,tema,tr=0,v=.7,awal=.05,lepas=.35):
    for b,d,n in tema: nada(j,al,t0+b*q,m(n)+tr,d*q*.99+.05,v*(1.1 if b%4==0 else 1),lepas,awal)
def potong(t,a,b): return [(x-a,min(d,b-x),n) for x,d,n in t if a<=x<b]
def alas(t,d,c,v=.5,al=('viola','selo'),hi=74,masuk=.5,lepas=.8):
    cs=akor(c,57,hi)[:4]
    for n in cs: L.taruh('alas',t-.1,suara(A[al[0]],n,d+.1,v,lepas,masuk)*[1.15 if n%2 else .85,.85 if n%2 else 1.15])
    L.taruh('alas',t-.1,suara(A[al[1]],AK[c][0]+12,d+.1,v,lepas,masuk))
P=lambda p,*a:pukul(p,*a)
BESAR='vsco/VSCO 1*/drums/other/ethnic/giant/mallet/*_%s_*'; GONG='vsco/VSCO 1*/varMetal/Gong/gong_hit_%s.wav'; SIM='vcsl/**/Suspended Cymbal 1/susCymb1_%s.wav'; BIN='vcsl/**/Frame Drum/HDrumL_Hit_v%d*'; DAR='vcsl/**/Darbuka/Darbuka_%d_hit_vl%d*'
def besar(t,v=1,dlm=True):
    L.taruh('besar',t,P(BESAR%'ff',v,-3,1.8)); 
    if dlm: L.taruh('besar',t,P(BESAR%'f',v*.9,-9.4,2.2))
def naik(t1,d,v=.8):
    k={2:'cresc_2s',4:'cresc_4s',7.5:'cresc_7.5s',1.5:'cresc_1.5s'}[d]; sr,x=baca(glob.glob(os.path.join(AKAR,SIM%k),recursive=True)[0]); y=geserNada(x,sr/SR); pk=np.argmax(np.convolve(np.abs(y[:,0]),np.ones(2400),'same'))/SR; L.taruh('simbal',t1-pk,y*.5*v)
# 1. Koto siang: harpa, seruling, tema dua frasa pertama
q=9/16; ch=['Dm','Am','Bb','C']
for i,c in enumerate(ch):
    t=i*4*q; s=akor(c,45,77); a=[AK[c][0]+12]+[n for n in s if n>AK[c][0]+14][1:6]
    for k in range(8): nada('harpa','harpa',t+k*q/2+.0,a[[0,1,2,3,4,3,2,1][k]%len(a)],1.6,.55+.12*(k==0),.8,0,0)
    alas(t,4*q,c,.38)
garis('flut','flut',0,q,potong(SULUH,0,16),12-12,.62); 
for b,n in ((0,74),(4,72),(8,74),(12,76),(14,79)): L.taruh('calem',b*q,calempong(n,.42,2.2,.3))
# 2. Suluh: frasa kedua, vokal masuk saat Khade menengadah (12,8)
t0=9; q=8/16; ch=['Dm','C','Gm','A4']
for i,c in enumerate(ch):
    t=t0+i*4*q; s=akor(c,45,81); a=[AK[c][0]+12]+[n for n in s if n>AK[c][0]+14][1:7]
    for k in range(8): nada('harpa','harpa',t+k*q/2,a[k%len(a)],1.8,.55,.8,0,0)
    alas(t,4*q,c,.48)
    for k in (0,1.5,2.5): L.taruh('calem',t+k*q,calempong(akor(c,69,82)[int(k)%3],.45,2.0,-.3+.3*k))
garis('rek','rekorder',t0,q,potong(SULUH,16,32),0,.62); garis('solo','solo',t0,q,potong(SULUH,24,32),0,.55)
L.taruh('gong',t0,P(GONG%'mp',.5,-1,7))
for k,n in enumerate(akor('Dm9',62,98)): nada('harpa','harpa',12.55+k*.032,n,2.2,.5,.8,0,0)
L.taruh('vokal',12.6,vokal([(.2,1.9,69,.55),(2.2,2.1,74,.75)],4.8,7,'u','a',benih=31)); L.taruh('vokal',12.6,vokal([(.2,1.9,62,.45),(2.2,2.1,65,.6)],4.8,5,'u','o',benih=32))
# 3. Berempat: tarian ringan, 5 birama 120 ketuk/menit
t0=17; q=.5; ch=['Dm','C','Bb','C','D']
HOOK=([0,None,-2,0,None,1,0,None,2,None,1,0,None,-1,0,-2],[0,None,-2,0,None,1,2,None,3,None,2,1,0,None,-1,None])
def derajat(c,k):
    sk=[2,4,5,7,9,10,0]; 
    if c in('D',): sk=[2,4,6,7,9,11,1]
    if c=='A': sk=[2,4,5,7,9,10,1]
    TT=[n for n in range(48,100) if n%12 in sk]; r0=next(n for n in range(67,79) if n%12==AK[c][0]%12); i=TT.index(r0); return TT[i+{-2:-3,-1:-1,0:0,1:2,2:3,3:4}[k]]
def tari(t,c,q,i,v=.75,akhir=False):
    for k in range(16):
        if akhir and k>6: break
        d=HOOK[i%2][k]; ax=1 if k in(0,3,6,8,11,14) else .72; tt=t+k*q/4+h(.004)
        if d is not None:
            n=derajat(c,d); L.taruh('calem',tt,calempong(n,v*ax,1.4,-.25)); nada('petik','petik',tt,n if n>=69 else n+12,.35,v*ax*.8,.4,0,0)
        else: L.taruh('calem',tt,calempong(derajat(c,0),v*.55,.9,.35))
    for k in ((0,1.5,2.5,3) if not akhir else (0,)): nada('sitar','sitar',t+k*q,AK[c][0]+(12 if AK[c][0]>=38 else 24),.5,v*.8,.3,0,0); 
    for k,j,vv in ((0,'b',.9),(1,'d',.6),(1.5,'b',.7),(2,'t',.5),(2.5,'b',.8),(3,'d',.65),(3.5,'t',.5),(3.75,'t',.45)):
        if akhir and k>1.5: break
        L.taruh('gendang',t+k*q+h(.004),P(BIN%3,vv*v,-3.3,.6) if j=='b' else P(DAR%(2,2),vv*v*.8,-2,.35) if j=='d' else P(DAR%(4,1),vv*v*.7,1,.25))
for i,c in enumerate(ch):
    t=t0+i*2; tari(t,c,q,i,.8,i==4); alas(t,2 if i<4 else 2.6,c,.4,masuk=.15)
    if i in(1,2,3):
        for k in(1,3): L.taruh('tepuk',t+k*q,P('vcsl/**/Claps/Clap_rr*',.7,0,.4))
MEL=[(0,1,'D5'),(1,.5,'E5'),(1.5,.5,'F5'),(2,1,'A5'),(3,1,'F5'),(4,1.5,'G5'),(5.5,.5,'F5'),(6,1,'E5'),(7,1,'C5'),(8,1,'D5'),(9,.5,'F5'),(9.5,.5,'G5'),(10,1,'A5'),(11,1,'Bb5'),(12,1,'G5'),(13,1,'E5'),(14,1,'C5'),(15,1,'E5'),(16,3,'F#5')]
garis('rek','rekorder',t0,q,MEL,0,.75); garis('solo','solo',t0,q,[x for x in MEL if x[0]>=8],0,.6)
for k,n in enumerate((62,66,69,74,78,81)): nada('harpa','harpa',25+k*.045,n,2,.6,.8,0,0)
# 4. Naga datang (27): dengung, motif naga, getar menanjak; hening sesaat setelah 35,3
for n,v in ((38,.8),(33,.7)): nada('bawah','bas',27.0,n,7.9,v,.35,.05,1.2)
nada('bawah','selo',29,39,2.4,.5,.6,.05,.8)
for t in (27.2,28.6,30.0,31.2,32.2,33.0,33.7,34.2): besar(t,.45+.055*(t-27)); L.taruh('besar',t+.28,P(BESAR%'f',.35+.04*(t-27),-6,1.2))
garis('kuningan','trombon',28.4,.62,NAGA,0,.7,.03); garis('kuningan','tuba',28.4,.62,NAGA,0,.7,.03)
for t,d,n,v in ((31.2,1.4,63,.5),(32.6,1.2,66,.65),(33.8,1.05,69,.8)):
    nada('trem','viola',t,n,d,v*.6,.1,.05,.1); nada('trem','biolaTrem',t,n+6,d,v,.12,.05,.1); nada('trem','biolaTrem',t,n+12,d,v,.12,.05,.1)
L.taruh('vokal',30.6,vokal([(0,2,62,.4),(2,1.6,63,.6),(3.6,.7,68,.9)],4.6,7,'u','a',benih=33)); L.taruh('vokal',30.6,vokal([(0,2,57,.4),(2,1.6,60,.6),(3.6,.7,62,.9)],4.6,5,'u','a',benih=34))
naik(34.8,4,.9); besar(34.8,1); L.taruh('gong',34.8,P(GONG%'ff',.8,-3,5)*np.exp(-np.arange(int(5*SR))/SR/.6)[:,None][:len(P(GONG%'ff',.8,-3,5))])
# 5. Koto terbakar (36–47): 6 birama, 24 ketuk
t0=36; q=11/24; ch=['Dm','Bb','Gm','A','Bb','A']
def ostinato(t,c,q,v,n16=16):
    a=akor(c,55,72); b=akor(c,38,52)
    for k in range(n16):
        ax=1 if k in(0,3,6,8,11,14) else .62; tt=t+k*q/4
        nada('osti','violaSpic',tt,a[[0,2,1,2][k%4]%len(a)],.13,v*ax,.1,.012,0)
        nada('osti','biolaSpic',tt,a[[1,2,0,2][k%4]%len(a)]+12,.13,v*ax*.85,.1,.012,0)
        if k%2==0: nada('osti','seloSpic',tt,b[0] if k%6 else b[min(1,len(b)-1)],.2,v*ax,.12,.012,0)
for i,c in enumerate(ch):
    t=t0+i*4*q; ostinato(t,c,q,.85); alas(t,4*q,c,.6,masuk=.08,lepas=.3)
    for k,v in ((0,1),(1.5,.7),(2.5,.85),(3.5,.6)): besar(t+k*q,v,k==0)
    nada('kuningan','tuba',t,AK[c][0] if AK[c][0]>=29 else AK[c][0]+12,3.7*q,.85)
    for n in akor(c,46,60)[:2]: nada('kuningan','trombonStac',t,n,.4,.95,.2,.01,0); nada('kuningan','trombonStac',t+2.5*q,n,.3,.8,.2,.01,0)
garis('kuningan','trombon',t0+4*q,q,NAGA,12,.9,.03); garis('kuningan','trombon',t0+16*q,q,NAGA,12,.95,.03)
RATAP=[(0,3,'D5'),(3,1,'E5'),(4,3,'F5'),(7,1,'D5'),(8,2,'Bb5'),(10,2,'G5'),(12,4,'E5'),(16,3,'F5'),(19,1,'D5'),(20,4,'C#5')]
L.taruh('vokal',t0-.04,vokal([(b*q,d*q*.97,m(n),.9) for b,d,n in RATAP],12,8,'o','a',benih=35)); L.taruh('vokal',t0-.04,vokal([(b*q,d*q*.97,m(n)-12,.7) for b,d,n in RATAP],12,5,'u','o',benih=36),.7)
garis('solo','biola',t0,q,RATAP,0,.8); L.taruh('gong',36,P(GONG%'f',.8,-3,7)); L.taruh('simbal',36,P(SIM%'hit_f1',.9,0,4)); naik(39.2,2,.7); L.taruh('simbal',39.2,P(SIM%'hit_f1',.7,0,3))
# 6. Menahan balok (47–56): biola tunggal, lalu tekad
for t,d,c in ((47,2.25,'Dm'),(49.25,2.25,'Bb'),(51.5,1.6,'Gm'),(53.1,1.6,'Bb'),(54.7,1.3,'A')): alas(t,d,c,.5 if t<53 else .62,masuk=.25,lepas=.5)
q=.5625; garis('solo','solo',47,q,[(0,1.5,'A4'),(1.5,.5,'D5'),(2,1,'E5'),(3,1,'F5'),(4,1.5,'D5'),(5.5,.5,'C5'),(6,2,'Bb4'),(8,1,'Bb4'),(9,1.8,'A4')],0,.75)
for t in (47,48.1,49.25,50.4,51.5,52.3): besar(t,.45,False)
besar(53.1,1); L.taruh('gong',53.1,P(GONG%'mf',.7,-2,5))
garis('horn','horn',53.7,.48,[(0,1,'D4'),(1,1,'F4'),(2,2.6,'A4')],0,.8)
nada('trem','biolaTrem',54.2,73,1.75,.7,.15,.05,.7); nada('trem','viola',54.2,69,1.75,.6,.15,.05,.7)
for k in range(8): L.taruh('besar',55.0+k*.125,P('vsco/VSCO 1*/drums/other/ethnic/giant/sticks/*_hit_f_*',.4+.07*k,0,.7))
naik(56,2,.8)
# 7. Menaiki tangga (56–65): 5 birama
t0=56; q=.45; ch=['Dm','C','Bb','C','Dm']
for i,c in enumerate(ch):
    t=t0+i*4*q; tari(t,c,q,i,.9); ostinato(t,c,q,.75); 
    for k,v in ((0,1),(1.5,.7),(2.5,.85)): besar(t+k*q,v*.9,k==0)
    for k in(1,3): L.taruh('tepuk',t+k*q,P('vcsl/**/Claps/Clap_rr*',.8,0,.4))
    nada('bawah','selo',t,AK[c][0]+12 if AK[c][0]<36 else AK[c][0],4*q,.7,.2)
garis('horn','horn',t0,q,[(b,d,n) for b,d,n in SULUH if b<9]+[(8,1.6,'Bb4')],-12,.9); garis('horn','horn',t0,q,[(b,d,n) for b,d,n in SULUH if b<9],0,.7); garis('solo','biola',t0,q,[(b,d,n) for b,d,n in SULUH if b<9.4],0,.8)
besar(60.4,1); L.taruh('gong',60.4,P(GONG%'ff',.8,-3,6)); garis('kuningan','trombon',60.4,.45,NAGA,12,1,.02); garis('kuningan','tuba',60.4,.45,NAGA,0,1,.02)
for n in (62,63,68): nada('kuningan','trombon' if n<=65 else 'horn',62.0,n,2.4,.95,.3,.02); 
L.taruh('vokal',61.9,vokal([(0,2.5,74,.9)],3,7,'o','a',benih=37)); L.taruh('vokal',61.9,vokal([(0,2.5,75,.8)],3,5,'o','a',benih=38)); L.taruh('simbal',62,P(SIM%'hit_fff1',.9,0,4))
# 8. Suluh diambil (65–75)
nada('bawah','bas',65,38,5.4,.8,.3,.05,.4); nada('bawah','bas',65,33,5.4,.6,.3,.05,.4)
for i,(t,n) in enumerate(((66.4,62),(67.4,63),(68.4,66),(69.4,68))):
    nada('trem','biolaTrem',t,n+12,70.45-t,.5+.12*i,.06,.05,.3); nada('trem','viola',t,n,70.45-t,.45+.1*i,.06,.05,.3)
L.taruh('vokal',66.3,vokal([(0,1,69,.4),(1,1,70,.55),(2,1,73,.7),(3,1.15,75,.95)],4.4,8,'u','a',benih=39)); L.taruh('vokal',66.3,vokal([(0,1,62,.4),(1,1,63,.5),(2,1,66,.65),(3,1.15,68,.85)],4.4,5,'u','a',benih=40))
for k,n in enumerate((86,81,77,74,69,65,62,57)): nada('harpa','harpa',66.4+k*.5,n,1.5,.6-.03*k,.8,0,0); L.taruh('calem',66.4+k*.5,calempong(n if n<84 else 81,.5-.03*k,1.8,(-1)**k*.4))
for t in (66.4,67.4,68.4,69.4,69.9,70.2): besar(t,.4+.1*(t-66)/1,t<69.5)
naik(70.45,4,.8)
besar(71.25,1); L.taruh('gong',71.25,P(GONG%'fff',.9,-4,7)); 
for n in (38,45,50,51): nada('kuningan','trombon' if n>=45 else 'tuba',71.25,n,.7,1,.6,.02)
nada('dengung','tuba',71.95,33,2.1,.5,.4,.05,.5); nada('bawah','bas',71.95,38,2.1,.6,.4,.05,.4)
# sambungan ke pertarungan: isian gendang 138 ketuk/menit tepat menuju 75,0
q=60/138
for k in range(11):
    t=75-(11-k)*q/4; v=.45+.05*k
    L.taruh('besar',t,P('vsco/VSCO 1*/drums/other/ethnic/giant/sticks/*_hit_f_*',v,0,.6)); 
    if k%2==0 or k>6: L.taruh('gendang',t,P(DAR%(2,2),v,-2,.3))
    if k>=3: L.taruh('calem',t,calempong([69,72,74,77,79,81,84,86][k-3],.4+.05*k,1.0,-.3+.08*k))
naik(75,1.5,.9)
pickle.dump({n:(b.astype(np.float32),p,g_,lo,hi) for n,(b,g,p,g_,lo,hi) in L.jalur.items()},open('/tmp/pembuka.pkl','wb'),4)
