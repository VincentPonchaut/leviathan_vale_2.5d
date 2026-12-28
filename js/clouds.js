// The great clouds. Eight of them, each made of some hundred thousand round heads on heads on heads, seen from eight sides and lit
// from six (the tool is in tools/cumulus.c). What is kept is not a picture but the light in it: here a hard brush lays it on in six
// tones, from cream where the sun is to a deep blue in the folds, so that edges and tones stay sharp however near one comes.
import * as THREE from 'three';
import { G, V, rng, TAU } from './core.js';
import { mat } from './render.js';
import { SEAZ, SEAH } from './land.js';
const BASE = new URL('../art/', import.meta.url).href;
const pic = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture missing: ' + n)); i.src = BASE + n; });
const U = { tCa: { value: null }, tCb: { value: null }, uHaze: { value: .000085 }, uWy: { value: 985 }, uPl: { value: V() }, uTw: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 1, 0, 1)) }, uTk: { value: Array.from({ length: 7 }, () => new THREE.Vector2()) }, uTn: { value: 0 } }; let got = null;
// phones and the lowest picture quality get them at half the size
export const loadClouds = lean => got ||= Promise.all(['cloud_a', 'cloud_b'].map(n => pic(n + (lean ? 's' : '') + '.webp'))).then(L => { L.forEach((i, k) => { const t = new THREE.Texture(i); t.flipY = false; t.premultiplyAlpha = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; U[k ? 'tCb' : 'tCa'].value = t; }); });
// morning and evening go from gold to blue by way of rose, not of grey
export const BLUSH = 'vec3 blush(float s){ return vec3(.30,-.02,.13)*4.*s*(1.-s)*sat((uSkyA.r-uSkyA.b*.6)*1.6); } ';
// what the air does to something very far away: it goes over into the colour of the horizon, first where the haze lies low
export const FAR = `uniform float uHaze; float red(){ return sat((uSkyA.r-uSkyA.b*.6)*1.6); } vec3 still(){ return mix(vec3(.02,.15,.52),uSkyB*1.1,red())*uDay; } ${BLUSH}vec3 deep(vec3 c,vec3 P,float k){ vec3 d=P-uCam; float L=length(d); vec3 v=d/L; float low=exp(-max(0.,P.y-1000.)/300.); float f=1.-exp(-max(0.,L-500.)*uHaze*k*(1.+.9*low)); f*=.94; vec3 h=mix(uSkyA,uSkyB,sat(v.y*.9)*.6); float m=max(dot(v,uSun),0.); h=h*(.92+.16*m)+uSunC*(.05*pow(m,5.)+.10*pow(m,40.)); return mix(c,h,f); }\n`;
const VS = `in vec2 position; in vec4 iA,iB; uniform float uWy; uniform vec3 uPl; out vec2 vU; out vec3 vP; flat out vec4 vI; flat out vec3 vS; flat out float vW;
void main(){ vec3 C=iA.xyz; float W=iA.w,r0=0.;
 #ifdef SKY
 if(uUpk>.5)C.y+=uCam.y; float dr=uT*(.6+iB.w*.8); float a0=atan(C.x,C.z)+dr*.0006; r0=length(C.xz); C.xz=uCam.xz+vec2(sin(a0),cos(a0))*r0;
 #endif
 vec3 eye=uCam;
 #ifdef MIR
 float my=uWy;
 #ifdef SKY
 my=eye.y;
 #endif
 eye.y=2.*my-eye.y;
 #endif
 vec3 to=eye-(C+vec3(0.,W*.25,0.)); float h=length(to.xz),A=atan(to.x,to.z),el=atan(to.y,h),low=step(3.5,iB.x),set=low*step(.33+.10*(iB.w-.5),el); float e=clamp(el,-.30,1.25),ce=cos(e),se=sin(e),ca=cos(A),sa=sin(A); vec3 R=vec3(ca,0.,-sa),Up=vec3(-sa*se,ce,-ca*se); float y=position.y*.5+.5,w=set>.5?mix(-.45,.71,y):mix(-.02,low>.5?.56:1.14,y);
 vec3 p=C+(R*position.x*.58+Up*w)*W; vU=position*.5+.5; vW=W; float az=mod((A-iB.y)/6.2831853*8.,8.),yw=iB.y;
 #ifdef SKY
 az=floor(iB.w*7.99)+.2; yw=A-az*.78539816;
 #endif
 vI=vec4(floor(az),smoothstep(.36,.64,fract(az)),iB.x,set);
 // the light, turned the way the cloud is turned, and a little towards whoever looks: nobody paints the dark side only
 vec3 sn=normalize(uSun+normalize(vec3(to.x,.2*h,to.z))*.38); float c=cos(yw),s=sin(yw); vS=vec3(sn.x*c-sn.z*s,sn.y,sn.z*c+sn.x*s);
 #ifdef MIR
 p.y=2.*my-p.y;
 #endif
 vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #ifdef MIR
 // the image in the water lies on the water: as near as the water is there
 gl_Position.z=(uPl.x*gl_Position.x+uPl.y*gl_Position.y+uPl.z*gl_Position.w)-gl_Position.w*1.5e-6;
 #elif defined(SKY)
 // how deep each lies goes by its place in the row, from near to far. By their distance alone two of them could come to lie in the same depth, and then the chip
 // cannot decide which of them is in front, and decides anew in every picture
 gl_Position.z=gl_Position.w*(1.-3.0e-5*(1.-iB.z));
 #endif
}`;
// six tones, for noon; other hours tint them
const TONES = `vec3 paint(float v,float w,vec3 A,vec3 B){ vec3 D=uCldA*vec3(1.92,1.61,1.16),L=uCldB*vec3(.89,.96,1.04)*mix(1.,.50,uNight); vec3 M=mix(D,L,.5); vec3 c=vec3(.095,.235,.60)*D;
 c=mix(c,vec3(.155,.40,.98)*D,smoothstep(.17-w,.17+w,v)); c=mix(c,vec3(.32,.72,1.55)*mix(D,L,.25),smoothstep(.33-w,.33+w,v)); c=mix(c,vec3(.70,1.26,2.15)*M,smoothstep(.49-w,.49+w,v)); c=mix(c,vec3(1.25,1.68,2.15)*mix(D,L,.8),smoothstep(.65-w,.65+w,v)); return mix(c,vec3(2.35,2.22,2.0)*L,smoothstep(.83-w,.83+w,v)); }\n`;
const FS = FAR + TONES + `in vec2 vU; in vec3 vP; flat in vec4 vI; flat in vec3 vS; flat in float vW; uniform sampler2D tCa,tCb; uniform float uWy; vec4 cell(float v,float k,float lo){ if(vI.w>.5){ float i=(k-4.)*8.+v; return vec4(mod(i,16.)*256.,3072.+floor(i/16.)*256.,256.,256.); } return vec4(v*512.,lo>.5?2048.+(k-4.)*256.:k*512.,512.,512.-256.*lo); } void main(){ float L=distance(vP,uCam); vec2 fu=vU; vec3 d=normalize(vP-uCam);
 #ifdef MIR
 vec3 X=uCam+d*((uWy-uCam.y)/min(d.y,-1e-4)); float xl=distance(X,uCam); { float r1=texture(tNoise,X.xz*vec2(.0021,.0052)+vec2(uT*.004,uT*.009)).r-.5,r2=texture(tNoise,X.xz*vec2(.011,.026)-vec2(uT*.012,uT*.02)).g-.5; fu.x+=(r1*.030+r2*.016)*min(1.,900./vW)*smoothstep(9000.,1500.,xl)*1.6; }
 #elif defined(SKY)
 if(uUpk<.5){ if(d.z<0.){ float t=(SEAZ-uCam.z)/d.z; if(uCam.y+d.y*t<SEAH)discard; } if(uWet>.5)discard; }
 #endif
 vec2 nu=vec2(vU.x,vU.y*(vI.z>3.5&&vI.w<.5?.5:1.))*vW*.0032+vI.z*.37; float n1=texture(tNoise,nu).r-.5,n2=texture(tNoise,nu*2.7+.4).g-.5; float k=vI.z,lo=step(3.5,k); vec4 rc=cell(vI.x,k,lo); const vec2 sz=vec2(4096.,3584.); vec2 g=vec2(fu.x,1.-fu.y)*rc.zw/sz,dx=dFdx(g),dy=dFdy(g);
 // how many dots of the screen one of the picture covers; where it is many, the brush puts in what is missing
 float mg=1./max(length(vec2(length(dx*sz),length(dy*sz))*.707),1e-3),fn=smoothstep(.9,3.5,mg); 
 float lm=abs(n1)*2.2+abs(n2)*1.1-.42; vec2 pq=clamp(vec2(fu.x,1.-fu.y)*rc.zw+vec2(n2,n1)*fn*3.2,vec2(1.5),rc.zw-1.5); vec4 a=textureGrad(tCa,(rc.xy+pq)/sz,dx,dy); vec4 r2=rc; if(vI.y>0.){ r2=cell(mod(vI.x+1.,8.),k,lo); a=mix(a,textureGrad(tCa,(r2.xy+pq)/sz,dx,dy),vI.y); } float hy=vI.w>.5?1.:(vU.y*(lo>.5?.58:1.16)-.02),wx=vU.x*2.-1.; if(hy<.040*wx*wx+n1*.055+.006)discard; float al=a.a+lm*.42*fn; if(al<.5)discard;
 #if !defined(SKY)&&!defined(MIR)
 { float nr=smoothstep(vW*.36,vW*.13,L); if(nr>0.&&nr*1.3>.65+n1*1.7+n2*.6)discard; }
 #endif
 vec4 b=textureGrad(tCb,(rc.xy+pq)/sz,dx,dy); if(vI.y>0.)b=mix(b,textureGrad(tCb,(r2.xy+pq)/sz,dx,dy),vI.y); vec3 A=pow(a.rgb,vec3(1.333)),B=pow(b.rgb,vec3(1.333));
 vec3 s=vS,n=max(-s,0.),m=max(s,0.); m*=m; n*=n; float li=A.x*m.x+A.y*n.x+A.z*(m.y+n.y*.3)+B.x*m.z+B.y*n.z; float t=li*.94+A.z*.12*B.z+(B.z-.86)*.80+n1*.08+lm*.20*fn-max(0.,.17-hy)*(.72-lm*1.5); float w=clamp(fwidth(t)*.55,.006,.09);
 vec3 c=paint(t,w,A,B); float back=max(dot(d,uSun),0.),th=1.-sat((b.a*255.-40.)/215.); c+=uSunC*(.55*pow(back,8.)*smoothstep(.10,.42,th)+.05*pow(back,3.));
 #ifdef SKY
 c=mix(c,uUpk>.5?mix(uSkyA,uSkyB,.08):fogC(d),smoothstep(.20,-.03,abs(d.y))*(uUpk>.5?.62:.50)+.05);
 #else
 c=deep(c,vP+vec3(0.,260.,0.),.40);
 #endif
 #ifdef MIR
 float gz=sat(-d.y); c=mix(c*mix(vec3(.40,.58,.74),vec3(.70,.60,.72),red()),still(),.10+.42*smoothstep(.05,.75,gz));
 #endif
 o0=vec4(c,1.); }`;
// the great ones once more, as a lake sees them: along the way that the ray goes on from the water
export const TOWERS = TONES + `uniform sampler2D tCa,tCb; uniform vec4 uTw[7]; uniform vec2 uTk[7]; uniform float uTn; vec3 towers(vec3 d,vec3 c){ if(uTn<.5||d.y<.004)return c; float az=atan(d.x,d.z),ty=d.y/length(d.xz); for(int i=0;i<7;i++){ vec4 T=uTw[i]; float a0=T.x+uT*(.6+uTk[i].y*.8)*.0006,da=az-a0; da-=6.2831853*floor(da/6.2831853+.5); if(abs(da)>1.)continue; float x=tan(da)*T.y/T.w,y=(uCam.y+ty*T.y/cos(da)-T.z)/T.w; if(abs(x)>.57||y>1.12||y<0.)continue; float v=floor(uTk[i].y*7.99); vec2 uv=(vec2(v,uTk[i].x)*512.+vec2(.5-x/1.16,1.-(y+.02)/1.16)*512.)/vec2(4096.,3584.); vec4 a=textureLod(tCa,uv,1.); if(a.a<.5)continue; vec3 b=pow(textureLod(tCb,uv,1.).rgb,vec3(1.333)); a.rgb=pow(a.rgb,vec3(1.333));
 float A=a0+3.14159265,w=A-(v+.2)*.78539816,cw=cos(w),sw=sin(w); vec3 sn=normalize(uSun+normalize(vec3(sin(A),.2,cos(A)))*.38),s=vec3(sn.x*cw-sn.z*sw,sn.y,sn.z*cw+sn.x*sw),n=max(-s,0.),m=max(s,0.); m*=m; n*=n; float li=a.r*m.x+a.g*n.x+a.b*(m.y+n.y*.3)+b.r*m.z+b.g*n.z; return mix(paint(li*.94+a.b*.12*b.b+(b.b-.86)*.8,.03,vec3(0.),vec3(0.)),c,.10+.5*smoothstep(.10,.0,d.y)); } return c; }\n`;
function field(scene, list, o = {}) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4), F = { list, m: null }; const A = new THREE.InstancedBufferAttribute(a, 4), B = new THREE.InstancedBufferAttribute(b, 4); F.A = A; F.B = B; fill(F, list); g.setAttribute('iA', A); g.setAttribute('iB', B); g.boundingSphere = new THREE.Sphere(V(), 1e6); const defs = {}; if (o.sky) defs.SKY = 1; if (o.mir) defs.MIR = 1; const m = F.m = new THREE.Mesh(g, mat({ vert: VS, frag: FS, uniforms: U, defines: defs, side: THREE.DoubleSide, shadow: false })); m.frustumCulled = false; if (o.mir) m.material.depthWrite = false; m.renderOrder = o.mir ? (o.sky ? 31.5 : 32) : o.sky ? 49 : 30; m.visible = false; scene.add(m); return F; }
function fill(F, L) { const a = F.A.array, b = F.B.array; let n = 0; for (const q of L) { const o = n++ * 4; a[o] = q.x; a[o + 1] = q.y; a[o + 2] = q.z; a[o + 3] = q.w; b[o] = q.k; b[o + 1] = q.a; b[o + 2] = (n - .5) / L.length; b[o + 3] = q.s; } F.A.needsUpdate = F.B.needsUpdate = true; if (F.m) F.m.geometry.instanceCount = n; return n; }
const Q = (r, x, y, z, w, k) => ({ x, y, z, w, k, a: r() * TAU, s: r() });
const near = (a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z);
// round the vale, very far away, behind everything: a few that fill half the sky, others between them, and shreds above
export class Sky { constructor(scene) { const r = rng(909), L = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .35 + r() * .35, d = 6200 + 1800 * r(); L.push(Q(r, Math.sin(a) * d, -330, Math.cos(a) * d, 4300 + 1900 * r(), [0, 3, 1, 2, 0, 1, 3][i])); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r() * .4, d = 5000 + 1200 * r(); L.push(Q(r, Math.sin(a) * d, -200, Math.cos(a) * d, 1700 + 1100 * r(), [4, 1, 6, 4, 3, 4][i % 6])); } for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 3600 + 1200 * r(); L.push(Q(r, Math.sin(a) * d, 260 + 1500 * r(), Math.cos(a) * d, 380 + 620 * r(), i % 3 ? 7 : 6)); } const G = L.slice(0, 7).sort(near); G.forEach((q, i) => { U.uTw.value[i].set(Math.atan2(q.x, q.z), Math.hypot(q.x, q.z), q.y, q.w); U.uTk.value[i].set(q.k, q.s); }); L.sort(near); this.L = L; this.f = field(scene, L, { sky: 1 }); }
  // some nights only a few of them are there
  few(f) { fill(this.f, f ? this.L.filter(f) : this.L); }
  show(v) { U.uTn.value = (this.f.m.visible = v && !!U.tCa.value) ? 7 : 0; } }
// up there: a sea so still that everything stands in it twice, a few great towers far apart, and much blue. The way of the rings stays free
export class CloudSea { constructor(scene, y, places, way) { const r = rng(4711), L = [], wy = this.wy = y - 15, cz = places.reduce((a, q) => a + q[2], 0) / places.length; U.uWy.value = wy; this.y = y; const P = way.getSpacedPoints(160), T = []; const free = (x, z, k) => { for (const p of P) if (Math.hypot(p.x - x, p.z - z) < k) return 0; for (const q of places) if (Math.hypot(q[0] - x, q[2] - z) < k + q[3] * .55) return 0; for (const q of T) if (Math.hypot(q[0] - x, q[1] - z) < k + q[2] * .5) return 0; return 1; }; const add = (x, h, z, w, k) => L.push(Q(r, x, h, z, w, k));
    // a tower never stands alone: its own small ones round its foot
    const tower = (x, z, w, k) => { T.push([x, z, w]); add(x, wy - w * .012, z, w, k); for (let j = 0; j < 5; j++) { const a = r() * TAU; add(x + Math.cos(a) * w * (.40 + .2 * r()), wy - 10, z + Math.sin(a) * w * (.40 + .2 * r()), w * (.22 + .22 * r()), [4, 6, 5][j % 3]); } };
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * .35, d = 5300 + 1500 * r(); tower(Math.sin(a) * d, cz + Math.cos(a) * d, 2300 + 1500 * r(), [0, 1, 3, 2][i % 4]); }
    for (let i = 0, n = 0; i < 900 && n < 4; i++) { const a = r() * TAU, d = 900 + 3300 * Math.sqrt(r()), w = 800 + 700 * r(), x = Math.sin(a) * d, z = cz + Math.cos(a) * d; if (free(x, z, w * .52 + 120)) { tower(x, z, w, [2, 0, 3, 1][n % 4]); n++; } }
    // low ones in loose rows, single ones, and shreds
    for (let i = 0, n = 0; i < 900 && n < 15; i++) { const a = r() * TAU, d = 500 + 5200 * Math.sqrt(r()), x = Math.sin(a) * d, z = cz + Math.cos(a) * d; if (!free(x, z, 330)) continue; n++; const u = r() * TAU, m = 2 + r() * 3 | 0; for (let j = 0; j < m; j++) add(x + Math.sin(u) * j * 330 + 90 * r(), wy - 10, z + Math.cos(u) * j * 330, 300 + 420 * r(), [5, 4, 5, 6][(i + j) % 4]); }
    for (let i = 0, n = 0; i < 400 && n < 9; i++) { const a = r() * TAU, d = 900 + 4200 * r(), x = Math.sin(a) * d, z = cz + Math.cos(a) * d; if (free(x, z, 260)) { add(x, y + 700 + 1100 * r(), z, 240 + 420 * r(), 6); n++; } } for (let i = 0; i < 24; i++) { const a = r() * TAU, d = 700 + 5200 * r(); add(Math.sin(a) * d, y + 800 + 1500 * r(), cz + Math.cos(a) * d, 260 + 520 * r(), 7); }
    for (const [x, py, z, R0, big] of places) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + r() * .5, d = R0 * (.80 + .5 * r()), up = i > 6; L.push(Q(r, x + Math.sin(a) * d, up ? py - 260 + 200 * r() : wy - 12, z + Math.cos(a) * d, up ? 180 + 240 * r() : (big ? 760 : 440) + 340 * r(), up ? 7 : [4, 5, 6][i % 3])); } this.L = L; this.f = field(scene, L); this.r = field(scene, L, { mir: 1 }); this.n = 0;
    // the horizon: some that never come nearer
    const H = []; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5 + r() * .9, d = 9200 + 1400 * r(); H.push(Q(r, Math.sin(a) * d, -30, Math.cos(a) * d, 3000 + 2400 * r(), [1, 0, 3, 2, 1][i])); } for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + r() * .3, d = 7600 + 900 * r(); H.push(Q(r, Math.sin(a) * d, -20, Math.cos(a) * d, 1300 + 1200 * r(), [4, 5, 6, 4][i % 4])); } H.sort(near); this.h = field(scene, H, { sky: 1 }); this.hr = field(scene, H.slice().reverse(), { sky: 1, mir: 1 });
    const g = new THREE.PlaneGeometry(5e5, 5e5, 1, 1).rotateX(-Math.PI / 2); this.b = new THREE.Mesh(g, mat({ uniforms: U, shadow: false, vert: `in vec3 position; out vec3 vP; void main(){ vP=position+vec3(uCam.x,${wy.toFixed(1)},uCam.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`, frag: FAR + `in vec3 vP; float nz(vec2 p){ return texture(tNoise,p).r; } void main(){ vec3 d=vP-uCam; float L=length(d); d/=L; float g=-d.y; vec2 q=vP.xz; float a=nz(q*.0016+uT*.0016)-nz(q*.00171-vec2(uT*.0019,0.)),b=nz(q*.0052+uT*.004)-nz(q*.0055-vec2(0.,uT*.0044)); float fw=smoothstep(5200.,300.,L);
 float ks=smoothstep(-.03,.44,g+.02*(a+b)); vec3 re=(mix(uSkyA,uSkyB,ks)+blush(ks))*mix(vec3(.62,.80,.95),vec3(.86,.80,.90),red()); vec3 c=mix(re*.92,still(),.06+.40*smoothstep(.05,.75,g)); c=mix(c,c*1.35+vec3(.02,.06,.09)*uDay,step(.10,a+b*.5)*fw*.6); float ln=smoothstep(.030,.0,abs(a+b*.35))*fw; c+=vec3(.30,.55,.75)*uDay*step(.45,ln)*.30; vec3 h=normalize(uSun-d); float gl=pow(sat(dot(normalize(vec3((a+b)*.35,1.,(a-b)*.35)),h)),260.); c+=uSunC*step(.35,gl)*1.2*fw; o0=vec4(deep(c,vP,.8),1.); }` })); this.d = new THREE.Mesh(g, mat({ uniforms: U, shadow: false, vert: `in vec3 position; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(uCam.x,${wy.toFixed(1)},uCam.z),1.); }`, frag: `void main(){ o0=vec4(0.); }` })); this.d.material.colorWrite = false; this.b.material.depthWrite = false; for (const [m, o] of [[this.b, 31], [this.d, 33]]) { m.frustumCulled = false; m.renderOrder = o; m.visible = false; scene.add(m); }
    // first the water is painted, then what stands in it, and only then it counts as being there: so the images never flicker with it
    const m = new THREE.Matrix4(), v = new THREE.Vector4(); this.b.onBeforeRender = (_, __, c) => { m.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse).transpose(); v.set(0, 1, 0, -wy).applyMatrix4(m); U.uPl.value.set(-v.x / v.z, -v.y / v.z, -v.w / v.z); }; }
  show(v) { v = v && !!U.tCa.value; for (const m of this.all) m.visible = v; }
  get all() { return [this.f.m, this.r.m, this.h.m, this.hr.m, this.b, this.d]; }
  // near ones first, so that what they hide is not painted. In the water only what is large or low shows
  sort(c) { if (this.n++ % 20) return; const L = this.L; for (const q of L) q.d = (q.x - c.x) ** 2 + (q.z - c.z) ** 2; L.sort((a, b) => a.d - b.d); fill(this.f, L); fill(this.r, L.filter(q => q.w > 260).reverse()); }
  // is this place inside of one? how deep, 0 to 1
  inside(p) { let k = 0; for (const q of this.L) { if (q.k === 7 || q.d > q.w * q.w) continue; const H = q.k === 5 ? .12 : q.k === 4 ? .2 : q.k === 6 ? .36 : .8, y = (p.y - q.y) / (q.w * H); if (y < 0 || y > 1) continue; const d = Math.sqrt(q.d) / (q.w * (.36 - (q.k < 4 ? .22 * y : .12 * y))); k = Math.max(k, Math.min(1, (1 - d) * 3)); } return Math.max(k, Math.min(1, (this.y - 5 - p.y) / 40)); } }
export { U as CU };
