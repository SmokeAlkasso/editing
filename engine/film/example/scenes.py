import numpy as np,subprocess,json,sys
from concurrent.futures import ThreadPoolExecutor
D='/home/user/edit1/src/'
def go(n):
    w,h=80,45;b=subprocess.run(['ffmpeg','-v','error','-threads','1','-i',D+n+'.mp4','-an','-vf',f'fps=30,scale={w}:{h}:flags=area','-pix_fmt','rgb24','-f','rawvideo','-'],capture_output=True).stdout
    a=np.frombuffer(b,np.uint8).reshape(-1,h,w,3).astype(np.float32)/255;g=a.mean(3);z=(g-g.mean((1,2),keepdims=True))/(g.std((1,2),keepdims=True)+.02)
    nc=np.r_[1,(z[1:]*z[:-1]).mean((1,2))];d=np.r_[0,np.abs(a[1:]-a[:-1]).mean((1,2,3))];cut=[0]
    for i in range(1,len(a)):
        loc=np.median(d[max(1,i-8):i+9])
        if ((nc[i]<.6 and d[i]>.045) or d[i]>.16) and d[i]>3*loc and i-cut[-1]>=5: cut.append(i)
    cut.append(len(a));S=[]
    for s,e in zip(cut[:-1],cut[1:]):
        m=a[s:e];lum=float(m.mean());
        if e-s<6 or (m.std()<.03): continue
        S.append(dict(f=n,i=len(S),t0=round(s/30,3),t1=round(e/30,3),lum=round(lum,2),mot=round(float(d[s+1:e].mean()),4),warm=round(float((m[...,0]-m[...,2]).mean()),3),uniq=round(float((d[s+1:e]>.0025).mean()),2)))
    return n,S,len(a)
with ThreadPoolExecutor(4) as ex: R=list(ex.map(go,['eren_human','eren_titan','mikasa1','mikasa2']))
json.dump({n:s for n,s,_ in R},open('/home/user/edit1/an/scenes.json','w'))
for n,s,l in R: print(n,len(s),'scenes, median length',round(float(np.median([x['t1']-x['t0'] for x in s])),2),'s, unique-frame share',round(float(np.median([x['uniq'] for x in s])),2))
