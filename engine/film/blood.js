// Blood moment: a drop falls, hits the word on the beat, spreads through the letters and runs down. Everything is a smooth field, shaded like liquid.
export const NB = 26, NC = 30;
export const BLOOD_FS = `uniform sampler2D a,w;uniform vec4 dr[${NB}],ci[${NC}];uniform float asp,al,spread,uu,has;uniform vec2 hit;
float cap(vec2 p,vec4 d){float wv=.0022*sin(p.y*31.+d.x*90.)+.0012*sin(p.y*77.+d.x*40.);vec2 q=vec2(p.x-d.x-wv,p.y);float y=clamp(q.y,d.y-d.z,d.y),k=(d.y-y)/max(d.z,1e-4),r=d.w*mix(1.,.62,smoothstep(0.,.75,k));float body=length(q-vec2(0.,y))-r;vec2 b=q-vec2(0.,d.y-d.z);b.y*=b.y>0.?.55:1.;return min(body,length(b)-d.w*1.18*smoothstep(0.,.03,d.z));}
float smin(float x,float y,float k){float h=clamp(.5+.5*(y-x)/k,0.,1.);return mix(y,x,h)-k*h*(1.-h);}
float field(vec2 p){float d=1.;for(int i=0;i<${NB};i++)if(dr[i].z>.001)d=smin(d,cap(p,dr[i]),.007);for(int i=0;i<${NC};i++)if(ci[i].z>.0004){vec2 q=p-ci[i].xy;q.y/=1.+ci[i].w*(q.y>0.?1.6:.5);float an=atan(q.y,q.x),n=0.;if(ci[i].w<.01){vec2 cs=vec2(cos(an),sin(an));n=(vn(cs*1.5+float(i)*7.3)-.5)*.55+pow(vn(cs*3.6+float(i)*3.1),3.)*.75;}d=smin(d,length(q)-ci[i].z*(1.+n),.006);}return d;}
float word(vec2 q){return has<.5?0.:texture2D(w,q).a;}
float hgt(vec2 q){vec2 p=vec2(q.x,q.y*asp);float d=field(p),h=sqrt(clamp(-d/.011,0.,1.));float s=0.;for(int i=0;i<8;i++){float an=float(i)*.785;s+=word(q+vec2(cos(an),sin(an)/asp)*.0042);}float t=(s/8.*.6+word(q)*.4);return max(h,t*t);}
void main(){vec3 c=texture2D(a,v).rgb;vec2 p=vec2(v.x,v.y*asp);float d=field(p),px=1./1080.,bl=1.-smoothstep(-px,px,d),wd=word(v);
 float r=length((p-hit)*vec2(1.,1.25))+(fbm(p*9.)-.5)*.13,sp=1.-smoothstep(spread-.012,spread+.012,r);
 float sh=1.-smoothstep(0.,.012,field(p+vec2(-.004,.007)));c*=1.-.38*max(sh,word(v+vec2(-.004,.004)))*al*(1.-bl);
 c=mix(c,vec3(.955),wd*(1.-sp)*al);float m=max(bl,wd*sp);
 if(m>.001){vec2 e=vec2(.0016,0.);float h=hgt(v),hx=hgt(v+e.xy)-hgt(v-e.xy),hy=hgt(v+vec2(0.,e.x/asp))-hgt(v-vec2(0.,e.x/asp));vec3 n=normalize(vec3(-hx,-hy,.95));vec3 L=normalize(vec3(-.45,.75,.62));float df=clamp(dot(n,L),0.,1.),sc=pow(clamp(dot(reflect(-L,n),vec3(0.,0.,1.)),0.,1.),38.);
  vec3 b=mix(vec3(.33,.0,.008),vec3(.80,.022,.028),smoothstep(.12,.95,df)*(.45+.55*h));b+=vec3(1.,.93,.9)*sc*.62+vec3(.34,.02,.02)*pow(1.-n.z,2.2)*.55;b=mix(b,b*b*1.1+.05*vec3(1.,.02,.02),.25);c=mix(c,b,m*al);}
 gl_FragColor=vec4(c,1.);}`;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), P = (u, a, b) => cl((u - a) / (b - a)), eo = x => 1 - (1 - x) ** 3, S = x => x * x * x * (x * (6 * x - 15) + 10), h = n => { const x = Math.sin(n * 91.7) * 47453.5; return x - Math.floor(x); };
// stems = x positions (0..1) where letters touch the baseline; base = baseline height in width units from the bottom
export function bloodState(u, B, stems, base, H) {
  const dr = [], ci = [], hit = [.5, B.y]; const top = H + .02;
  if (u < 0) { const s = (u + B.fall) / B.fall; if (s > 0) { const y = top + (hit[1] - top) * s * s, v = 2 * s; ci.push([hit[0], y, .0165, .25 + .75 * v]); ci.push([hit[0] + .004, Math.min(top, y + .055 * v + .02), .0065 * s, .5 + v]); ci.push([hit[0] - .003, Math.min(top + .1, y + .10 * v + .03), .0038 * s, .4 + v]); } return { dr, ci, hit, spread: -1 }; }
  // splash ring from the point of impact
  for (let i = 0; i < 15; i++) { const an = i / 15 * 6.283 + h(i) * .5, D = (.16 + .30 * h(i + 20)) * eo(P(u, 0, .3)), g = .9 * u * u * h(i + 5), k = 1 - P(u, .32, .7) * .7; ci.push([hit[0] + Math.cos(an) * D, hit[1] + Math.sin(an) * D * .9 - g, (.0045 + .017 * h(i + 40) ** 2.4) * k * P(u, 0, .03), .02 + .5 * (1 - P(u, 0, .2))]); }
  // splats on the glass near the edges
  const sp = [[.085, H - .25, .044, .04], [.93, H - .47, .034, .08], [.095, .37, .037, .11], [.905, .22, .047, .06], [.955, 1.02, .015, .13], [.045, .98, .018, .10]];
  sp.forEach(([x, y, r, de], i) => { const g = eo(P(u, de, de + .13)); ci.push([x, y, r * g, 0]); ci.push([x + r * 1.5 * (h(i + 60) - .3), y + r * 1.6, r * .27 * g, 0]); dr.push([x + r * .12, y - r * .3, (.05 + .16 * h(i + 70)) * S(P(u, de + .06, de + .85)), r * .23]); });
  // drips out of the letters
  const LEN = [.30, .07, .17, .045, .40, .11, .055, .25, .08, .34, .05, .15, .21], WD = [.0085, .006, .0075, .005, .0115, .0065, .005, .009, .0055, .0095, .005, .0075, .007];
  stems.forEach((x, i) => { const de = .05 + .30 * Math.abs(x - .5) + .07 * h(i + 3), L = LEN[i % 13] * S(P(u, de - .05, de + .60)), w = WD[i % 13] * P(u, de, de + .10); if (u < de) return; dr.push([x, base + .014, L + .012, w]); if (L > .13) { const td = de + .36 + .05 * h(i), q = u - td; if (q > 0) ci.push([x, base - L - 2.4 * q * q - .01, w * 1.05, cl(q * 5, .02, 1.1)]); } });
  // slow streams from the top edge
  [.035, .17, .285, .72, .845, .975].forEach((x, i) => dr.push([x, top, (.10 + .42 * h(i + 50)) * S(P(u, .02 + .1 * h(i + 90), .95)) + .02, [.008, .0125, .006, .007, .013, .009][i]]));
  return { dr: dr.slice(0, NB), ci: ci.filter(c => c[2] > .0032).slice(0, NC), hit, spread: .02 + .62 * eo(P(u, 0, .36)) };
}
