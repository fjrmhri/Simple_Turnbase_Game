import numpy as np, subprocess, os, sys
from mesin import SR
OUT=sys.argv[1]; M=int(.25*SR)
def tulis(n,x,kb):
    p=np.clip(x,-1,1).astype(np.float32).tobytes()
    for ext,a in (('webm',['-c:a','libopus','-b:a',f'{kb}k']),('mp3',['-c:a','libmp3lame','-b:a',f'{max(128,int(kb*1.25))//32*32}k'])):
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-map_metadata','-1','-fflags','+bitexact',*a,f'{OUT}/{n}.{ext}'],input=p,check=True)
L=lambda n:np.load(f'/tmp/{n}.npy'); W=lambda x:np.concatenate([x[-M:],x,x[:M]])
Z=np.load('/tmp/lapis.npz')
for n,k in (('dasar','d'),('tegang','t'),('puncak','p')): tulis('musik-tarung-'+n,W(Z[k]),128)
tulis('musik-judul',W(L('judul')),112); tulis('musik-pembuka',L('pembuka'),128); tulis('musik-menang',L('menang'),112); tulis('musik-kalah',L('kalah'),112)
for f in sorted(os.listdir('/tmp/efek')):
    if f.endswith('.npy'):
        n=f[:-4]; x=np.load('/tmp/efek/'+f); s=n.startswith('suasana'); tulis(n,W(x) if s else x,80 if s else 96)
