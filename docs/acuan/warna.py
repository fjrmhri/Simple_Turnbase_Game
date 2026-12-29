import sys,numpy as np,cv2
def ukur(p):
    im=cv2.imread(p);h,w=im.shape[:2]
    if 'adegan-' in p:im=im[int(h*.09):int(h*.85)]
    im=cv2.resize(im,(640,int(640*im.shape[0]/im.shape[1])),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2Lab);L,a,b=cv2.split(lab);C=np.hypot(a,b);H=(np.degrees(np.arctan2(b,a))+360)%360
    hs,_=np.histogram(H,24,(0,360),weights=C);q=hs/hs.sum();ent=np.exp(-(q[q>0]*np.log(q[q>0])).sum())
    det=np.abs(L-cv2.GaussianBlur(L,(0,0),4)).mean();dc=np.hypot(a-cv2.GaussianBlur(a,(0,0),4),b-cv2.GaussianBlur(b,(0,0),4)).mean()
    s=np.argsort(-q)[:4]
    return f'kroma {C.mean():5.1f}  kroma>45 {100*(C>45).mean():4.0f}%  ragam-rona {ent:4.1f}  terang {L.mean():4.0f}  sebaranL {L.std():4.0f}  detailL {det:4.1f} detailC {dc:4.1f}  rona '+' '.join(f'{int(i*15)}:{100*q[i]:.0f}%' for i in s)
for p in sys.argv[1:]:print(p.split('/')[-1][:26].ljust(27),ukur(p))
