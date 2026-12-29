import subprocess,numpy as np,sys,glob,os
D=sys.argv[1]
def dek(p): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','f32le','-ac','2','-ar','48000','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
PUTAR={'musik-tarung-dasar':4006957,'musik-tarung-tegang':4006957,'musik-tarung-puncak':4006957,'musik-judul':None,'suasana-sungai':14*48000,'suasana-api':11*48000,'suasana-angin':13*48000}
for f in sorted(glob.glob(D+'/*')):
    x=dek(f); n,e=os.path.splitext(os.path.basename(f)); 
    if n in PUTAR:
        L=PUTAR[n] or round(80*60/84*48000); a=12000; w=4800; s=x[a-w//2:a+w//2]; z=x[a+L-w//2:a+L+w//2]; b=np.abs(np.diff(np.concatenate([x[a+L-200:a+L],x[a:a+200]]),axis=0)).max(); biasa=np.abs(np.diff(x[a:a+48000],axis=0)).max()
        print(n+e,round(len(x)/48000,3),'korelasi sambungan',round(float(np.corrcoef(s[:,0],z[:,0])[0,1]),4),'loncatan',round(float(b),4),'biasa',round(float(biasa),4))
    elif np.abs(x).max()>.999 or len(x)<4800: print('PERIKSA',n+e,np.abs(x).max())
