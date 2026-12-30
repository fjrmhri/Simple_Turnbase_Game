from imbang import *
TG=dict(harpa=-23,petik=-28,calem=-23,flut=-21,rek=-22,okar=-22,solo=-20,alas=-26,bawah=-25,sitar=-29,gendang=-25,tepuk=-29,vokal=-19,horn=-22,kuningan=-21,osti=-24,trem=-23,besar=-19,gong=-25,simbal=-25,dengung=-26)
if __name__=='__main__':
    N=80*SR; T=pickle.load(open('/tmp/pembuka.pkl','rb')); 
    for n in list(T):
        if np.abs(T[n][0]).max()<1e-6: del T[n]
    pickle.dump(T,open('/tmp/pembuka.pkl','wb'),4)
    o=campuran('/tmp/pembuka.pkl',TG,ruang(3.0,benih=5),N,False); x=warna(sum(o.values()),False)
    # dinamika per adegan: (detik, dB)
    d=((0,1),(9,1),(17,0),(27,0),(35.2,0),(35.35,-9),(35.95,-14),(36,1),(47,1),(47.3,2),(49.9,1),(50.1,-1.5),(53,-1),(53.1,1),(56,1),(57.4,1),(57.7,-2),(60.2,-2),(60.4,2),(65,1),(70.45,2),(70.6,-24),(71.2,-24),(71.24,3),(71.8,0),(72,-3),(73.6,-3),(73.9,1),(75,2),(75.05,0),(80,0))
    t=np.arange(N)/SR; x*=(10**(np.interp(t,[a for a,_ in d],[b for _,b in d])/20))[:,None]
    x*=10**((-17-loud(x[:75*SR]))/20); print('puncak',np.abs(x).max()); x=lunak(x,.95)
    np.save('/tmp/pembuka.npy',x.astype(np.float32)); tulis('/tmp/pembuka.wav',x)
