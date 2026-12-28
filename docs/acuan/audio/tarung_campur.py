from imbang import *; import sys
TG=dict(calem=-19,petik=-24,sitar=-27,bas=-22,katepak=-20,goyang=-35,gong=-27,melodi=-21,solo=-20,alas=-29,osti=-26,ostiR=-28,tepuk=-27,horn=-25,vokal=-18,bingkai=-23,besar=-20,logam=-24,tuba=-27,vokalT=-22,tinggi=-24,simbal=-29,selo=-25)
DAS=['calem','petik','sitar','bas','katepak','goyang','gong','melodi','solo','alas']; TEG=['osti','ostiR','tepuk','horn','vokal','bingkai']; PUN=['besar','logam','tuba','vokalT','tinggi','simbal','selo']
if __name__=='__main__':
    N=int(round(48*4*60/138*SR)); o=campuran('/tmp/tarung.pkl',TG,ruang(2.3),N,True)
    q=60/138; OT={0:{},8:dict(calem=-3,petik=-6,osti=-2,ostiR=-2,besar=-2,logam=-2,katepak=-2),16:dict(calem=1,vokal=1,besar=1.5,logam=1.5,horn=1.5,solo=1.5,tinggi=1.5),24:{},32:dict(calem=-2,petik=-4,besar=-3,logam=-4,osti=-4,ostiR=-4,vokal=1,goyang=-2),40:dict(calem=1.5,petik=1,vokal=2,vokalT=1.5,besar=2.5,logam=2.5,horn=2.5,solo=2,melodi=2,tinggi=2.5,katepak=1.5,tepuk=2)}
    tb=np.arange(N)/SR/q/4
    for n in o:
        g=np.zeros(N)
        for b,d in OT.items(): g[(tb>=b)&(tb<b+8)]=d.get(n,0)
        w=int(.12*SR); g=np.convolve(np.r_[g[-w:],g,g[:w]],np.ones(w)/w,'same')[w:-w]; o[n]=o[n]*(10**(g/20))[:,None]
    S=[warna(sum(o[n] for n in g),True) for g in (DAS,TEG,PUN)]
    tot=sum(S); print('puncak',[round(np.abs(x).max(),2) for x in S+[tot]],'loud',[round(loud(x),1) for x in (S[0],S[0]+S[1],tot)])
    g=10**((-16-loud(tot))/20); S=[x*g for x in S]; pk=np.abs(sum(S)).max(); print('g',g,'pk',pk)
    S=[lunak(x,1.0) for x in S]
    np.savez('/tmp/lapis.npz',d=S[0],t=S[1],p=S[2])
    for nm,x in zip(('dasar','tegang','puncak'),S): tulis('/tmp/l_%s.wav'%nm,x)
    tulis('/tmp/f1.wav',lunak(S[0]*1.35,.95)); tulis('/tmp/f2.wav',lunak((S[0]+S[1])*1.1,.95)); tulis('/tmp/f3.wav',lunak(sum(S),.95))
