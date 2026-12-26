# Guts: anime (N) against manga (M). Beat k is at .1445 + .3733*k seconds, the drop is k = 15.
import json
SRC={'N':'normal','M':'manga'}
S=[ # k, beats, source, in, speed, focus x, y -> x, y, squeeze, transition into it, note
(0,1,'N',14.6,2.0,.62,.50,.60,.50,.60,None,'back with the sword, fire (first picture, also the last one)'),
(1,1,'M',29.2,1.6,.46,.48,.47,.48,.60,'zoom','same pose in the manga'),
(2,2,'N',46.6,2.0,.45,.44,.46,.44,.72,'flick','eye under the hood'),
(4,1,'M',60.2,1.8,.60,.52,.61,.52,.72,'zoom','the same eye, manga'),
(5,2,'N',101.2,2.2,.47,.52,.48,.52,.64,'flick','bloody face'),
(7,2,'M',53.15,1.35,.52,.50,.51,.50,.72,'flash','the same face, manga'),
(9,1,'N',72.7,2.2,.42,.46,.43,.46,.68,'whipL','profile'),
(10,1,'M',17.3,1.7,.45,.45,.44,.45,.70,'flick','the same profile, red'),
(11,1.5,'N',121.3,1.5,.31,.46,.30,.46,.60,'dark','eyes, silence'),
(12.5,2.5,'N',118.25,1.6,.44,.52,.48,.54,.58,'zoom','the roar'),
(15,2,'M',22.25,1.7,.55,.46,.60,.46,.70,'drop','DROP: the beast in front of the red sun'),
(17,1,'N',86.4,2.2,.60,.40,.61,.40,.66,'whipR','sword thrust'),
(18,.5,'M',36.7,1.4,.56,.50,.56,.50,.70,'hard','cut out on white, manga'),
(18.5,.5,'N',109.0,1.8,.53,.50,.53,.50,.78,'hard','cut out on white, anime'),
(19,1,'N',55.1,2.6,.47,.42,.49,.42,.66,'zoom','attack from the hood'),
(20,1,'M',65.3,1.8,.54,.50,.56,.50,.66,'flash','raises the sword'),
(21,1,'N',105.9,3.0,.46,.34,.47,.42,.62,'whipL','charges'),
(22,1,'M',18.8,1.9,.44,.50,.45,.50,.60,'zoom','the same roar, manga'),
(23,1,'N',36.2,3.0,.46,.46,.47,.46,.58,'flash','grips the sword'),
(24,1,'M',51.3,1.7,.50,.48,.51,.48,.62,'zoom','the same pose, manga'),
(25,2,'M',31.4,1.3,.36,.50,.50,.50,.56,'flash','the great sword in the rain (signature)'),
(27,1,'N',51.5,2.0,.47,.50,.47,.50,.60,'whipR','stare'),
(28,1,'M',26.95,1.8,.50,.50,.50,.50,.68,'window','grin'),
(29,1,'N',112.7,1.8,.51,.50,.52,.50,.58,'flick','in the jaws'),
(30,.5,'M',38.1,1.5,.52,.50,.52,.50,.70,'hard','cut out on white, manga'),
(30.5,.5,'N',81.6,1.8,.48,.50,.48,.50,.66,'hard','cut out on white, anime'),
(31,1,'M',13.7,1.7,.44,.46,.45,.46,.62,'zoom','the beast crouches'),
(32,1,'N',59.7,2.6,.54,.45,.55,.45,.62,'flash','attack'),
(33,1,'M',68.75,1.6,.47,.50,.48,.50,.70,'whipL','burning face'),
(34,1,'N',7.5,2.0,.54,.50,.54,.50,.58,'flash','crouches, cape flying'),
(35,2,'M',24.2,1.4,.50,.50,.52,.50,.72,'zoom','he looks at you'),
(37,1,'N',14.6-.3733*2,2.0,.62,.50,.62,.50,.60,'flash','back to the first picture: loop')]
V=dict(zoom=(.09,.09),flick=(.03,.03),flash=(.02,.02),whipL=(.12,.12),whipR=(.12,.12),dark=(0,.02),drop=(0,0),hard=(0,0),window=(.27,.06),end=(0,0)) # how long the other picture is visible before / after the beat
P={18.5,30,30.5}; EYE={12.5:[.50,.80]}
G={1:dict(mid=.42),18:dict(mid=.55,con=.7),15:dict(mid=.28),17:dict(rT=[.50,.70]),31:dict(mid=.30),33:dict(mid=.28),20:dict(mid=.28),22:dict(mid=.36),34:dict(rT=[.84,.97]),30:dict(mid=.42),35:dict(mid=.42),2:dict(mid=.36,maxGain=3.2),9:dict(mid=.36),19:dict(mid=.36,maxGain=3.4),4:dict(mid=.24),28:dict(mid=.24),27:dict(mid=.36)}
E=[]
for i,(k,n,c,t,sp,a,b,x,y,q,m,o) in enumerate(S):
    nx=S[i+1][10] if i+1<len(S) else 'end';e=dict(k=k,n=n,src=SRC[c],key=c,tin=round(t,4),sp=sp,f0=[a,b],f1=[x,y],sq=q,note=o,move=m,pre=(V[m][0] if m else 0)+.02,post=V[nx][1]+.03+(.15 if i==0 else 0),vel=0 if k in(0,37) else .3,push=0 if k in(0,37) else .05)
    if k in P:e['paper']=True;e['push']=.02
    if k in EYE:e['eye']=EYE[k]
    if k in G:e['grade']=G[k]
    if k==37:e['loop']=True
    E.append(e)
json.dump(E,open('/home/user/guts/edl.json','w'),indent=1);c=[e['key'] for e in E];print(len(E),'shots,',c.count('N'),'anime,',c.count('M'),'manga,',sum(e['n'] for e in E),'beats, transitions:',{m:sum(e['move']==m for e in E) for m in V})
