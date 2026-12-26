# Edit decision list. Beat k is at .0604 + .6096*k seconds (fitted on the song's 27 hits). in = source time shown exactly on the cut.
import json
F={'H':'eren_human','T':'eren_titan','M':'mikasa1','N':'mikasa2'}
S=[ # k, len, src, in, speed, focus x, y, x2, y2, squeeze, note
(0,1,'N',67.6,1.0,.47,.56,.47,.56,.76,'Mikasa alone at the tree - "i"'),
(1,1,'N',55.75,1.1,.50,.36,.53,.36,.80,'Mikasa looks up - "i fell"'),
(2,1,'N',234.65,1.05,.47,.38,.47,.38,.60,'Eren wraps the scarf around her - "in"'),
(3,1,'M',33.95,1.0,.52,.44,.53,.44,.80,'Mikasa blushes - "love"'),
(4,1,'N',126.45,1.0,.45,.34,.45,.34,.76,'the hug'),
(5,1,'M',147.85,1.0,.51,.42,.51,.42,.59,'face to face, the town burning behind them'),
(6,1,'H',71.75,1.0,.36,.36,.36,.36,.80,'he turns around - "WITH A"'),
(7,1,'H',84.08,1.0,.455,.45,.455,.45,.72,'blood on his hand - "KIL-"'),
(8,1,'T',10.05,1.0,.53,.45,.53,.45,.80,'red Eren - "KILLER"'),
(9,1,'N',98.42,.9,.54,.50,.54,.50,.78,'her eye, she understands'),
(10,1,'H',77.2,1.0,.57,.45,.59,.45,.76,'he starts to transform'),
(11,1,'T',48.35,1.0,.505,.52,.51,.50,.76,'DROP: burning titan'),
(12,1,'H',45.97,1.0,.46,.45,.56,.40,.78,'human: scream'),
(13,1,'T',84.25,1.1,.50,.50,.50,.52,.70,'titan: steam from the jaw'),
(14,1,'H',39.6,1.0,.53,.42,.53,.42,.62,'human: rage'),
(15,1,'T',11.85,1.0,.54,.48,.54,.50,.78,'titan: grin'),
(16,1,'H',94.25,1.0,.52,.46,.53,.46,.78,'human: teeth'),
(17,1,'T',1.92,1.15,.57,.45,.59,.45,.74,'titan: roar with the green eye'),
(18,1,'H',108.72,1.0,.51,.42,.51,.42,.78,'human: reaches out'),
(19,1,'T',75.45,1.0,.535,.42,.55,.42,.78,'titan: glowing eyes'),
(20,1,'H',86.05,1.3,.41,.42,.42,.44,.80,'human: light over his face (signature)'),
(21,2,'T',80.85,1.0,.61,.13,.57,.15,.74,'titan: roar, two beats'),
(23,1,'H',111.0,1.0,.33,.42,.33,.42,.80,'human: tear'),
(24,1,'H',113.3,1.0,.505,.46,.505,.46,.76,'the founding titan'),
(25,1,'N',136.25,1.0,.535,.38,.54,.38,.80,'human: the end'),
(26,1,'N',138.55,1.0,.52,.54,.53,.54,.74,'Mikasa inside his eye')]
# transition INTO each shot (shot order), with how long before / after the beat the other picture is still visible
M=[None,'zoom','bloom','pan','melt','lightburn','dive','slash','redsmear','iris','leak','impact','rise','panel','spin','fire','inset','punch','smoke','doors','blinds','rays','glitch','pullback','silhouette','eyezoom']
VIS=dict(zoom=(.05,.03),bloom=(.04,.02),pan=(.03,.03),melt=(.12,.12),lightburn=(.18,.16),dive=(0,0),slash=(0,.28),redsmear=(.02,.02),iris=(.06,.31),leak=(.17,.23),impact=(0,0),rise=(.03,.03),panel=(.28,.07),spin=(.03,.02),fire=(.21,.2),inset=(.27,.07),punch=(0,0),smoke=(.23,.23),doors=(.25,.03),blinds=(.16,.2),rays=(0,0),glitch=(.11,.13),pullback=(.04,.03),silhouette=(.24,.12),eyezoom=(.06,.04),smear=(0,.02))
E=[]
for i,(a,b,c,d,e,f,g,h,k,j,o) in enumerate(S):
    nx=M[i+1] if i+1<len(S) else 'smear';E.append(dict(k=a,n=b,src=F[c],key=c,tin=d,sp=e,f0=[f,g],f1=[h,k],sq=j,note=o,move=M[i],pre=(VIS[M[i]][0] if i else .07)+.02,post=VIS[nx][1]+.03))
G={8:dict(mid=.30,con=.75,maxGain=1.15),10:dict(mid=.36),5:dict(mid=.36,sat=[1.15,.5,.75,.7]),25:dict(mid=.36),26:dict(mid=.36),23:dict(mid=.36)}
EYE={25:[.585,.36]}
for e in E:
    if e['k'] in G:e['grade']=G[e['k']]
    if e['k'] in EYE:e['eye']=EYE[e['k']]
for e in E:
    if e['k']==12:e['hi']=47.5  # one continuous take that the scene detector split
json.dump(E,open('/home/user/edit1/edl.json','w'),indent=1);print(len(E),'shots',sum(e['n'] for e in E),'beats',len(set(M))-1,'pictures entered by different transitions')
