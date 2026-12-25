import * as THREE from 'three';
import { frameState, textState } from './state.js';
const { T, P, fonts } = await (await fetch('/job.json')).json(); const { W, H } = T, [W0, H0] = P.size, U = Math.min(W / W0, H / H0) * H0, tall = H / W > 1.3; // U: text scales with the format it was measured in
for (const f of fonts) { const ff = new FontFace(f.family, `url(${f.url})`, { style: f.style, weight: String(f.weight) }); await ff.load(); document.fonts.add(ff); }
THREE.ColorManagement.enabled = false;
const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: false }); gl.setSize(W, H, false); gl.autoClear = false; gl.outputColorSpace = THREE.LinearSRGBColorSpace;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
const rt = (w, h, t = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, type: t, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const tA = rt(W, H), tB = rt(W, H), tC = rt(W, H), tD = rt(W, H), gw = W >> 2, gh = H >> 2, g1 = rt(gw, gh), g2 = rt(gw, gh), out = rt(W, H, THREE.UnsignedByteType);
const VS = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const NOISE = `float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const mat = (fs, u, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: NOISE + fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, ...extra });
const V = (...a) => a.length === 2 ? new THREE.Vector2(...a) : a.length === 3 ? new THREE.Vector3(...a) : new THREE.Vector4(...a);
// ---- 1. one shot: true motion blur along the camera path + warp, then grade / invert
const mShot = mat(`varying vec2 v;uniform sampler2D src;uniform vec4 crop,pa,pb;uniform vec2 fit,dir,tone,wr,ctr,piv,ts;uniform float asp,seed,ex,gain,inv,band,grey,sat,toneAmt,black,white,invT,soft,raw;uniform vec3 t0,t1,t2,t3;uniform int N;
vec3 lut(float l){vec3 a=mix(t0,t1,smoothstep(.04,.27,l));a=mix(a,t2,smoothstep(.27,.55,l));a=mix(a,t3,smoothstep(.55,.85,l));a/=max(dot(a,vec3(.2126,.7152,.0722)),1e-3);return mix(a,vec3(1.),smoothstep(.88,1.,l));}
float sg(float x){float a=1./(1.+exp(tone.x*tone.y)),b=1./(1.+exp(-tone.x*(1.-tone.y)));return clamp((1./(1.+exp(-tone.x*(x-tone.y)))-a)/(b-a),0.,1.);}
vec3 tx(vec2 q){q=abs(q);q=1.-abs(1.-mod(q,2.));return texture2D(src,q).rgb;}
vec3 cub(vec2 q){vec2 p=q*ts,t1=floor(p-.5)+.5,f=p-t1,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),c=f*(.5+f*(2.-1.5*f)),d=f*f*(-.5+.5*f),m=b+c,p0=(t1-1.)/ts,p3=(t1+2.)/ts,p1=(t1+c/m)/ts;
 return max(vec3(0.),tx(vec2(p1.x,p0.y))*m.x*a.y+tx(vec2(p0.x,p1.y))*a.x*m.y+tx(p1)*m.x*m.y+tx(vec2(p3.x,p1.y))*d.x*m.y+tx(vec2(p1.x,p3.y))*m.x*d.y)/(m.x*a.y+a.x*m.y+m.x*m.y+d.x*m.y+m.x*d.y);}
vec3 tap(vec2 q){return N==1?cub(q):tx(q);}
void main(){vec3 c=vec3(0.);float j=h21(gl_FragCoord.xy+seed);vec2 w0=vec2(0.);
 for(int i=0;i<N;i++){float t=N==1?.5:(float(i)+j)/float(N);float s=exp(mix(log(pa.x),log(pb.x),t)),r=mix(pa.y,pb.y,t),wa=mix(wr.x,wr.y,t);vec2 d=mix(pa.zw,pb.zw,t);
  vec2 p=(v-piv-d-dir*(t-.5))*vec2(asp,1.);float cs=cos(r),sn=sin(r);p=mat2(cs,-sn,sn,cs)*p/s;
  if(wa>.0005){vec2 n=vec2(vn(p*4.+seed*.37),vn(p*4.+9.+seed*.37))-.5;p+=n*wa*2.4;p*=1.-wa*1.2*dot(p,p);}
  c+=tap((p/vec2(asp,1.)+piv-.5)*fit+ctr);}
 c/=float(N);float l0=dot(c,vec3(.2126,.7152,.0722));vec3 o;
 if(raw>.5){o=c*ex;}else{float l=sg(clamp(l0*ex,0.,1.));vec3 ch=(c-l0)*min(l/max(l0*ex,.02),2.6)*ex*sat*(1.-smoothstep(.72,1.,l));o=mix(l+ch,l*lut(l),toneAmt);}
 o=mix(o,vec3(dot(o,vec3(.2126,.7152,.0722))),grey);o=clamp(o,0.,1.);
 float b=step(1./3.,v.y)*step(v.y,2./3.+.03),iv=band>1.5?1.-b:band>.5?b:inv;
 if(iv>.5){float l=dot(o,vec3(.2126,.7152,.0722));vec3 n=1.-o;if(invT>1.5){float q=1.-l,k=smoothstep(.02,.11,o.r-o.b);vec3 u=q<.14?mix(vec3(.0,.0,.12),vec3(.09,.11,.43),q/.14):q<.29?mix(vec3(.09,.11,.43),vec3(.22,.26,.56),(q-.14)/.15):q<.47?mix(vec3(.22,.26,.56),vec3(.4,.46,.7),(q-.29)/.18):q<.68?mix(vec3(.4,.46,.7),vec3(.635,.68,.81),(q-.47)/.21):mix(vec3(.635,.68,.81),vec3(.98),(q-.68)/.32);n=mix(n,u,.9*k);}else if(invT>.5){n.g-=.62*smoothstep(.0,.02,l0)*smoothstep(1.,.0,l)*(1.-l*.4);n.r-=.12*smoothstep(.35,.0,1.-l);n+=vec3(.07,0.,.26)*smoothstep(.45,.8,l)*(1.-smoothstep(.86,1.,l));}o=clamp(n,0.,1.);}
 gl_FragColor=vec4((black+o*(white-black))*gain,1.);}`,
  { src: null, crop: V(0, 0, 1, 1), pa: V(1, 0, 0, 0), pb: V(1, 0, 0, 0), fit: V(1, 1), ctr: V(.5, .5), piv: V(.5, .5), ts: V(1, 1), dir: V(0, 0), tone: V(8, .5), wr: V(0, 0), asp: W / H, seed: 0, ex: 1, gain: 1, inv: 0, band: 0, grey: 0, sat: 1, toneAmt: 0, black: 0, white: 1, invT: 0, soft: 0, raw: 0, t0: V(1, 1, 1), t1: V(1, 1, 1), t2: V(1, 1, 1), t3: V(1, 1, 1), N: 1 });
// ---- 2. two-shot composites
const mComp = mat(`varying vec2 v;uniform sampler2D a,b;uniform int mode;uniform vec4 q;uniform float asp;
void main(){vec3 A=texture2D(a,v).rgb,B=texture2D(b,v).rgb,o=A;
 if(mode==1)o=mix(A,B,q.x);
 if(mode==2){float e=.012+.05*(1.-q.x),d=abs(v.x-.5)*2.;vec2 u=vec2(v.x<.5?v.x+q.x*.5:v.x-q.x*.5,v.y);u=1.-abs(1.-mod(abs(u),2.));vec3 I=texture2D(b,u).rgb;o=mix(A,I,smoothstep(q.x-e,q.x+e,d));}
 if(mode==3){vec2 c=vec2(q.x,1.-q.y),u=(v-c)/(2.*q.z)+.5,h=vec2(q.z),d=abs(v-c)-h;float e=.0012+q.w*.35;float m=(1.-smoothstep(-e,e,d.x))*(1.-smoothstep(-.0012,.0012,d.y));o=mix(A,texture2D(b,clamp(u,0.,1.)).rgb,m);}
 gl_FragColor=vec4(o,1.);}`, { a: null, b: null, mode: 0, q: V(0, 0, 0, 0), asp: W / H });
// ---- 3. text: canvas glyphs, warped in the shader. Channels: white / difference / shadow / box
const mText = mat(`varying vec2 v;uniform sampler2D t;uniform vec4 ch;uniform vec2 c,st,off;uniform float hs,wave,slice,blur,op,seed,asp,dirb;
float g(vec2 p){return texture2D(t,p).a;}
void main(){vec2 p=v-off;float n=0.;p.x+=wave*.034*(vn(vec2(p.y*7.,seed+floor(p.x*9.)*.0+p.x*3.))+.5*vn(vec2(p.y*15.,seed+5.))-.75);p.y+=wave*.03*(vn(vec2(p.x*22.,seed+3.))-.5);
 if(slice>0.){float b=floor((p.y-c.y)*170.*hs);float h=h21(vec2(b,seed));p.x+=slice*(h-.5)*.05*step(.35,h);p.y+=slice*(h21(vec2(b,seed+1.))-.5)*.012;n=slice>.9?step(.72,h21(vec2(b,seed+7.))):0.;}
 vec2 q=c+(p-c)/st;float a=0.;
 if(blur>0.||dirb>0.){for(int i=0;i<13;i++){float k=(float(i)-6.)/6.;vec2 o=vec2(k*(.007*blur+.028*dirb),blur*.05*k*(vn(vec2(p.x*18.,seed+8.))-.3))/st;a+=g(q+o);}a/=13.;}else a=g(q);
 gl_FragColor=ch*a*op*(1.-n);}`, { t: null, ch: V(1, 0, 0, 0), c: V(.5, .5), st: V(1, 1), off: V(0, 0), hs: H / U, wave: 0, slice: 0, blur: 0, op: 1, seed: 0, asp: W / H, dirb: 0 }, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendEquationAlpha: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
const mMix = mat(`varying vec2 v;uniform sampler2D a,t;uniform float boxA,shA,al;void main(){vec3 c=texture2D(a,v).rgb;vec4 k=texture2D(t,v);c=mix(c,vec3(.045),k.a*boxA);c=mix(c,vec3(0.),k.b*shA);vec3 df=abs(vec3(.965)-c);float dl=dot(df,vec3(.2126,.7152,.0722));df=clamp(mix(vec3(dl),df,1.8),0.,1.);c=mix(c,df,k.g);c=mix(c,vec3(.965),k.r*al);gl_FragColor=vec4(c,1.);}`, { a: null, t: null, boxA: 1, shA: .85, al: 1 });
// ---- 4. glow
const mBright = mat(`varying vec2 v;uniform sampler2D a;void main(){vec3 c=texture2D(a,v).rgb;float l=dot(c,vec3(.2126,.7152,.0722));gl_FragColor=vec4(c*smoothstep(.45,.95,l),1.);}`, { a: null });
const mBlur = mat(`varying vec2 v;uniform sampler2D a;uniform vec2 d;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-10;i<=10;i++){float x=float(i),w=exp(-x*x/40.);c+=texture2D(a,v+d*x).rgb*w;s+=w;}gl_FragColor=vec4(c/s,1.);}`, { a: null, d: V(0, 0) });
// ---- 5. finish: softness/sharpen, glow, flash, vignette, grain, tone cap
const mFin = mat(`varying vec2 v;uniform sampler2D a,g;uniform vec2 px;uniform float glow,soft,sharp,flash,blackv,vig,grain,seed,cap,floorv,satJ;
void main(){vec3 c=texture2D(a,v).rgb,b=(texture2D(a,v+px*vec2(1.6,0.)).rgb+texture2D(a,v-px*vec2(1.6,0.)).rgb+texture2D(a,v+px*vec2(0.,1.6)).rgb+texture2D(a,v-px*vec2(0.,1.6)).rgb)*.25;
 c=mix(c,b,soft);c+=(c-b)*sharp;c=clamp(c,0.,1.);vec3 G=texture2D(g,v).rgb;c=1.-(1.-c)*(1.-G*glow);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,satJ);
 c=mix(c,vec3(.985),flash);vec2 d=(v-.5)*2.;c*=1.-vig*(d.x*d.x+d.y*d.y*px.x*px.x/(px.y*px.y));
 if(grain>.02){vec2 q=gl_FragCoord.xy*.62;float n=vn(q+seed*17.)*.6+h21(floor(gl_FragCoord.xy*.8)+seed*3.)*.4-.5;vec3 cn=vec3(vn(q+31.+seed*7.),vn(q+57.+seed*5.),vn(q+91.+seed*3.))-.5;float m=smoothstep(.02,.28,l)*(1.-smoothstep(.72,.99,l));c+=(n*1.6+cn*.7)*grain*(m*2.1+.16);}else c+=(h21(gl_FragCoord.xy+seed)-.5)*grain;
 c=clamp(c,0.,1.)*(1.-blackv);gl_FragColor=vec4(c,1.);}`, { a: null, g: null, px: V(1 / W, 1 / H), glow: 0, soft: 0, sharp: 0, flash: 0, blackv: 0, vig: 0, grain: 0, seed: 0, cap: 1, floorv: 0, satJ: 1 });
const mCopyTextOver = mat(`varying vec2 v;uniform sampler2D a,g,b;uniform float k;void main(){vec3 c=texture2D(a,v).rgb;c+=texture2D(g,v).rgb*k;c=mix(c,vec3(.97),texture2D(b,v).r*texture2D(b,v).a);gl_FragColor=vec4(c,1.);}`, { a: null, g: null, b: null, k: 1 });
const pass = (m, u, target, clear = true) => { for (const k in u) m.uniforms[k].value = u[k]; quad.material = m; gl.setRenderTarget(target); if (clear) gl.clear(); gl.render(scene, cam); };
gl.setClearColor(0, 0);
// ---- source frames
const cache = new Map(); const MAXC = 40;
async function tex(k, t) { const s = T.shots[k], idx = Math.min(s.frames - 1, Math.max(0, Math.round(t * T.fps))), key = k + ':' + idx; if (cache.has(key)) { const x = cache.get(key); cache.delete(key); cache.set(key, x); return x; }
  const bm = await createImageBitmap(await (await fetch(`/src/${k}/${idx + 1}.jpg`)).blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none' }); const x = new THREE.Texture(bm); x.colorSpace = THREE.NoColorSpace; x.flipY = false; x.generateMipmaps = false; x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; x.userData = { w: bm.width, h: bm.height }; cache.set(key, x);
  if (cache.size > MAXC) { const [ok, ox] = cache.entries().next().value; ox.dispose(); ox.image.close?.(); cache.delete(ok); } return x; }
const n3 = a => V(a[0] / 255, a[1] / 255, a[2] / 255);
const focus = (s, t) => { const K = s.foc || [[0, .5, .5]]; let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; if (!b || t <= a[0]) return [a[1], a[2]]; const u = (t - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; };
async function shot(L, target, f) {
  const s = T.shots[L.k], x = await tex(L.k, L.src), cold = s.cold || 0, tn = i => n3(cold && P.tintCold ? g.tint[i].map((v, c) => v + (P.tintCold[i][c] - v) * cold) : g.tint[i]), g = { ...P.grade, ...(s.kind === 'intro' ? P.introGrade : {}) }, A = W / H, a = x.userData.w / x.userData.h * (P.squeeze || 1), fit = a > A ? V(A / a, 1) : V(1, a / A);
  const [fx, fy] = focus(s, L.src), cx = Math.min(1 - fit.x / 2, Math.max(fit.x / 2, fx)), cy = Math.min(1 - fit.y / 2, Math.max(fit.y / 2, 1 - fy)), cl = q => Math.min(.72, Math.max(.28, q)), piv = V(cl((fx - cx) / fit.x + .5), cl((1 - fy - cy) / fit.y + .5));
  const mv = Math.abs(Math.log(L.b.z / L.a.z)) * .6 + Math.hypot(L.a.dx - L.b.dx, L.a.dy - L.b.dy) + Math.abs(L.a.r - L.b.r) * .5 + Math.hypot(...L.dir), N = Math.max(1, Math.min(56, Math.ceil(mv * 330)));
  pass(mShot, { src: x, pa: V(L.a.z, L.a.r, L.a.dx, L.a.dy), pb: V(L.b.z, L.b.r, L.b.dx, L.b.dy), wr: V(L.a.w, L.b.w), fit, ctr: V(cx, cy), piv, ts: V(x.userData.w, x.userData.h), dir: V(...L.dir), tone: s.tone ? V(s.tone.k, s.tone.m) : V(8, .5), raw: s.tone ? 0 : 1, seed: f % 997, ex: L.exp, gain: L.gain, inv: L.inv, band: L.band, grey: L.grey, sat: g.sat, toneAmt: g.tone * (1 - .45 * cold), black: s.tone ? g.black : 0, white: s.tone ? g.white : 1, invT: P.invTint || 0, t0: tn(0), t1: tn(1), t2: tn(2), t3: tn(3), N }, target);
}
// ---- text sprites
const sprites = new Map();
function sprite(o) {
  const st = o.st, isNum = /^[\d.,]+$/.test(o.text) && st.numFont, key = o.kind + '|' + o.text; if (sprites.has(key)) return sprites.get(key);
  const mk = draw => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d'); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.premultiplyAlpha = false; return t; };
  const fam = isNum ? st.numFont : st.font, cap = isNum ? st.numCap : st.cap, F = px => `${st.style} ${st.weight} ${px}px "${fam}"`; const m = new OffscreenCanvas(8, 8).getContext('2d'); let px = (st.size || .1) * U, sx = st.sx || 1, sy = 1; m.font = F(200); const cm = m.measureText('H'), capR = cm.actualBoundingBoxAscent / 200;
  let ls = (st.ls || 0); const width = p => { m.font = F(p); m.letterSpacing = ls * p + 'px'; return m.measureText(o.text).width - ls * p; };
  if (cap) { px = (st.fill && !isNum ? Math.min(cap * H, 1.25 * W) : cap * U) / capR; if (st.stretch && !isNum) sx = st.stretch; if (st.narrow && !isNum) { const per = st.narrow * W * o.text.length, w0 = width(px); sx = per / w0; } if (st.fill && !isNum) { ls = 0; const w0 = width(px); sx = 1; const n = o.text.length; const target = st.fill * W; if (w0 * 1 > target) sx = target / w0; else { sx = Math.min(1, target / w0); ls = n > 1 ? (target - w0) / (n - 1) / px : 0; } } const w1 = width(px) * sx; if (w1 > (st.maxW || .95) * W) sx *= (st.maxW || .95) * W / w1; } else { const w1 = width(px) * sx; if (w1 > .92 * W) px *= .92 * W / w1; }
  const w = width(px) * sx; const oy = tall && st.yTall ? st.yTall : o.st.y ?? .5, mt = tall ? .085 : .035; let cx = (o.st.x ?? .5) * W, cy = oy * H; if (st.where === 'topleft') { cx = w / 2 + (tall ? .06 : .035) * W; cy = mt * H + capR * px / 2; } if (st.where === 'topright') { cx = W - w / 2 - .05 * W; cy = (tall ? mt : .055) * H + capR * px / 2; } if (st.where === 'outro') { cx = W / 2; cy = H / 2; }
  const ch = capR * px, base = cy + ch / 2; const draw = x => { x.save(); x.translate(cx, base); x.scale(sx, sy); x.font = F(px); x.letterSpacing = ls * px + 'px'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(o.text, -width(px) / 2, 0); x.restore(); };
  const s = { tex: mk(draw), cx: cx / W, cy: 1 - cy / H, w, ch }; if (st.box) { const pad = px * .16; s.box = mk(x => { x.fillStyle = '#fff'; x.fillRect(cx - w / 2 - pad * 1.1, base - px * .93, w + pad * 2.2, px * 1.24); }); } sprites.set(key, s); return s;
}
function drawText(items, f) {
  gl.setRenderTarget(tD); gl.clear(); let any = false, box = 1, sh = .85, al = 1, glowTxt = null;
  for (const o of items) { if (o.st.where === 'outro') { glowTxt = o; continue; } any = true; const s = sprite(o), u = { t: s.tex, c: V(s.cx, s.cy), st: V(o.sx, o.sy), off: V((o.x - (o.st.x ?? .5)), -(o.y - o.st.y) || 0), wave: o.wave, slice: o.slice, blur: o.blur, op: o.op, seed: o.seed % 613, dirb: 0 }; const diff = o.st.blend === 'difference';
    if (s.box) { pass(mText, { ...u, t: s.box, ch: V(0, 0, 0, 1), slice: 0, wave: 0 }, tD, false); box = o.st.box; }
    if (o.st.shadow) { pass(mText, { ...u, off: V(u.off.x + o.st.shadow[0] * U * W0 / H0 / W, u.off.y - o.st.shadow[1] * U / H), ch: V(0, 0, 1, 0) }, tD, false); sh = o.st.shadow[2]; }
    pass(mText, { ...u, ch: diff ? V(0, 1, 0, 0) : V(1, 0, 0, 0) }, tD, false); if (o.st.alpha) al = o.st.alpha; }
  return { any, box, sh, al, glowTxt };
}
const buf = new Uint8Array(W * H * 4);
window.renderFrame = async f => {
  const S = frameState(f, T, P), tx = textState(f, T, P); let cur = tA, oth = tC; await shot(S.A, tA, f);
  const items = drawText(tx, f), putText = () => { if (items.any) { pass(mMix, { a: cur.texture, t: tD.texture, boxA: items.box, shA: items.sh, al: items.al }, oth); [cur, oth] = [oth, cur]; } }, under = S.comp?.mode === 'doors';
  if (under) { putText(); if (cur !== tA) { pass(mComp, { a: tC.texture, b: tC.texture, mode: 0 }, tA); cur = tA; oth = tC; } }
  if (S.B) { await shot(S.B, tB, f); const m = { xfade: 1, doors: 2, pip: 3 }[S.comp.mode], c = S.comp; pass(mComp, { a: tA.texture, b: tB.texture, mode: m, q: m === 1 ? V(c.t, 0, 0, 0) : m === 2 ? V(c.w, 0, 0, 0) : V(c.x, c.y, c.s, c.soft) }, tC); cur = tC; oth = tA; }
  const t = items; if (!under) putText();
  pass(mBright, { a: cur.texture }, g1); for (const r of [1, 2.2]) { pass(mBlur, { a: g1.texture, d: V(r / gw, 0) }, g2); pass(mBlur, { a: g2.texture, d: V(0, r / gh) }, g1); }
  const raw = !T.shots[S.i].tone, last = t.glowTxt ? oth : out;
  pass(mFin, { a: cur.texture, g: g1.texture, glow: raw ? 0 : P.glow, soft: raw ? 0 : P.soft, sharp: raw ? 0 : P.sharp, flash: S.flash, blackv: S.black, vig: raw && !S.flash ? 0 : P.vignette * (1 + (H0 / W0) ** 2) / (1 + (H / W) ** 2), grain: raw ? 0 : P.grain, seed: f % 991, satJ: S.A.satJ || 1 }, last);
  if (t.glowTxt) { const o = t.glowTxt, s = sprite(o); gl.setRenderTarget(tD); gl.clear(); pass(mText, { t: s.tex, c: V(s.cx, s.cy), st: V(1, 1), off: V(0, 0), wave: 0, slice: 0, blur: 0, op: o.op, seed: 1, dirb: o.dirblur ? 1.2 : 0, ch: V(1, 1, 1, 1) }, tD, false); pass(mBlur, { a: tD.texture, d: V(.9 / gw, 0) }, g1); pass(mBlur, { a: g1.texture, d: V(0, .9 / gh) }, g2); pass(mCopyTextOver, { a: last.texture, g: g2.texture, b: tD.texture, k: .75 }, out); }
  gl.readRenderTargetPixels(out, 0, 0, W, H, buf); await fetch('/frame/' + f, { method: 'POST', body: buf }); return true;
};
window.ready = true;
