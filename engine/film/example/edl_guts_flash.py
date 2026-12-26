# Guts, flash version. Uses the frames already upscaled for version 1 (base = shot there). Beat k is at .1445 + .3733*k s.
import json
OLD={e['k']:e for e in json.load(open('/home/user/guts/edl.json'))};P=.3733;B0=.1445
S=[ # k, beats, base shot, seconds into it, transition
(0,1,0,0,None),(1,1,1,0,'strobe'),(2,1,2,0,'ink'),(3,.5,4,0,'white'),(3.5,.5,2,.9,'cut'),(4,1,4,.35,'slices'),
(5,1,5,0,'stutter'),(6,.5,7,0,'bands'),(6.5,.5,5,.9,'cut'),(7,1,7,.3,'white'),(8,.5,5,1.3,'cut'),(8.5,.5,7,.85,'cut'),
(9,1,9,0,'strobe'),(10,.5,10,0,'red'),(10.5,.25,9,.7,'cut'),(10.75,.25,10,.3,'cut'),
(11,1.5,11,0,'dark'),(12.5,2.5,12.5,0,'roar'),
(15,2,15,0,'drop'),(17,1,17,0,'white'),(18,.5,18,0,'cut'),(18.5,.5,18.5,0,'cut'),(19,1,19,0,'stutter'),
(20,.5,20,0,'ink'),(20.5,.5,19,.8,'cut'),(21,1,21,0,'slices'),(22,.5,22,0,'white'),(22.5,.25,21,1.0,'cut'),(22.75,.25,22,.45,'cut'),
(23,1,23,0,'strobe'),(24,.5,24,0,'bands'),(24.5,.25,23,.9,'cut'),(24.75,.25,24,.4,'cut'),
(25,2,25,0,'white'),(27,1,27,0,'slices'),(28,.75,28,0,'ink'),(28.75,.25,27,.7,'cut'),(29,1,29,0,'stutter'),
(30,.5,30,0,'white'),(30.5,.5,30.5,0,'cut'),(31,.5,31,0,'red'),(31.5,.5,29,.55,'cut'),(32,1,32,0,'strobe'),
(33,.5,33,0,'slices'),(33.5,.25,32,.7,'cut'),(33.75,.25,33,.35,'cut'),(34,1,34,0,'bands'),(35,1,35,0,'ink'),
(36,.25,12.5,.3,'cut'),(36.25,.25,15,.5,'cut'),(36.5,.25,5,.5,'cut'),(36.75,.25,7,.5,'cut'),(37,1,37,0,'white')]
EYE={12.5:[.50,.80]};E=[]
for i,(k,n,b,off,m) in enumerate(S):
    o=OLD[b];e={x:o[x] for x in('src','key','sp','f0','f1','sq','note')};e.update(k=k,base=b,n=n,tin=round(o['tin']+off,3),move=m,pre=0,post=0,vel=0,push=0 if b in(0,37) else .04)
    if 'grade' in o:e['grade']=o['grade']
    if o.get('paper'):e['paper']=True
    if b in EYE and k==12.5:e['eye']=EYE[b]
    if k==37:e['loop']=True
    E.append(e)
json.dump(E,open('edl.json','w'),indent=1)
# extra hits between the cuts, only where the music really has one
cut=[B0+P*e['k'] for e in E];on=json.load(open('onsets.json'));pul=[];kinds=['inv','split','white','band','dbl','ink'];q=0
for h in range(1,76):
    b=h/2;t=B0+P*b
    if min(abs(t-c) for c in cut)<.08 or b in(11.5,12,37.5) or 12.5<=b<15 or 25.4<b<26.6:continue
    if any(abs(t-x)<.036 for x,_ in on):pul.append(dict(beat=b,kind=kinds[q%6]));q+=1
pul+=[dict(beat=b,kind=k) for b,k in((0,'inv'),(13,'dbl'),(13.5,'split'),(14,'band'),(14.25,'inv'),(14.5,'dbl'),(14.75,'inv'),(16,'red'),(26,'dbl'))];pul.sort(key=lambda p:p['beat'])
pul=[p for i,p in enumerate(pul) if i==0 or p['beat']!=pul[i-1]['beat']]
j=json.load(open('/home/user/guts/film.json'));j.update(motion='flash',pulses=pul,rumble=[dict({'from':12.5,'to':15,'amp':.030})]);json.dump(j,open('film.json','w'),indent=1)
mv=[e['move'] for e in E[1:]];print(len(E),'shots,',len(pul),'extra hits,',{m:mv.count(m) for m in sorted(set(mv))});print([(p['beat'],p['kind']) for p in pul])
