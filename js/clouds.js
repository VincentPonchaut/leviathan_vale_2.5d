// The great clouds. Eight of them, each built of some thirty thousand puffs, traced from sixteen sides and lit from six (tools:
// see the repository), after the far clouds of the first Leviathan Vale. Here they are pictures with hard pixels: which side is
// shown depends on where one stands, and the light of the hour goes round them.
import * as THREE from 'three';
import { G, V, rng, TAU } from './core.js';
import { mat } from './render.js';
import { SEAZ, SEAH } from './land.js';
const BASE = new URL('../art/', import.meta.url).href;
const pic = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture missing: ' + n)); i.src = BASE + n; });
const U = { tCa: { value: null }, tCb: { value: null }, uHaze: { value: .000085 } }; let got = null;
export const loadClouds = () => got ||= Promise.all(['cloud_a.webp', 'cloud_b.webp'].map(pic)).then(L => { L.forEach((i, k) => { const t = new THREE.Texture(i); t.flipY = false; t.premultiplyAlpha = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; U[k ? 'tCb' : 'tCa'].value = t; }); });
// what the air does to something very far away: it goes over into the colour of the horizon, first where the haze lies low
export const FAR = `uniform float uHaze; vec3 deep(vec3 c,vec3 P,float k){ vec3 d=P-uCam; float L=length(d); vec3 v=d/L; float low=exp(-max(0.,P.y-1000.)/300.); float f=1.-exp(-max(0.,L-500.)*uHaze*k*(1.+.9*low)); f*=.94; vec3 h=mix(uSkyA,uSkyB,sat(v.y*.9)*.6); float m=max(dot(v,uSun),0.); h=h*(.92+.16*m)+uSunC*(.05*pow(m,5.)+.10*pow(m,40.)); return mix(c,h,f); }\n`;
const VS = `in vec2 position; in vec4 iA,iB; uniform vec4 uWrap; out vec2 vU; out vec3 vP; flat out vec4 vI; flat out vec3 vS; flat out float vW,vF;
void main(){ vec3 C=iA.xyz; float W=iA.w; vF=1.; if(iB.z>.5){ vec2 q=C.xz-uCam.xz+vec2(uT*2.2,uT*.8); q=mod(q+uWrap.x*.5,uWrap.x)-uWrap.x*.5; C.xz=uCam.xz+q; vF=smoothstep(uWrap.x*.5,uWrap.x*.43,max(abs(q.x),abs(q.y))); }
 #ifdef SKY
 C.xz+=uCam.xz; float dr=uT*(.6+iB.w*.8); float a0=atan(C.x-uCam.x,C.z-uCam.z)+dr*.0006,r0=distance(C.xz,uCam.xz); C.xz=uCam.xz+vec2(sin(a0),cos(a0))*r0;
 #endif
 vec3 to=uCam-(C+vec3(0.,W*.25,0.)); float h=length(to.xz),A=atan(to.x,to.z),el=atan(to.y,h),set=step(.34+.08*(iB.w-.5),el); float e=clamp(el,-.35,1.25),ce=cos(e),se=sin(e),ca=cos(A),sa=sin(A); vec3 R=vec3(ca,0.,-sa),Up=vec3(-sa*se,ce,-ca*se); float u=position.x*.58,w=mix(-.020,.850,position.y*.5+.5)-.40*set;
 vec3 p=C+(R*u+Up*w+vec3(0.,.17*set,0.))*W; vP=p; vU=position*.5+.5; vW=W; float az=mod((A-iB.y)/6.2831853*8.,8.); vI=vec4(floor(az),smoothstep(.44,.56,fract(az)),iB.x,set); float c=cos(iB.y),s=sin(iB.y); vS=vec3(uSun.x*c-uSun.z*s,uSun.y,uSun.z*c+uSun.x*s); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #ifdef SKY
 gl_Position.z=gl_Position.w*(1.-2.e-5*(1.-r0/9000.));
 #endif
}`;
const FS = FAR + `in vec2 vU; in vec3 vP; flat in vec4 vI; flat in vec3 vS; flat in float vW,vF; uniform sampler2D tCa,tCb; void main(){ float L=distance(vP,uCam); float by=bayer(gl_FragCoord.xy);
 #ifndef SKY
 if(smoothstep(vW*.12,vW*.27,L)*vF<by)discard;
 #else
 { vec3 d=vP-uCam; if(d.z<0.){ float t=(SEAZ-uCam.z)/d.z; if(uCam.y+d.y*t<SEAH)discard; } if(uWet>.5)discard; }
 #endif
 float v=mod(vI.x+step(by,vI.y),8.); vec2 sz=vec2(4096.,1536.),q=vec2(v+8.*vI.w+vU.x,vI.z+1.-vU.y)/vec2(16.,8.); vec2 g=vec2(vI.w*8.+vU.x,1.-vU.y)/vec2(16.,8.),dx=dFdx(g),dy=dFdy(g); vec2 p=q*sz,w=max(max(abs(dx),abs(dy))*sz,vec2(1e-4)),s0=floor(p+.5),c0=s0+clamp((p-s0)/w,-.5,.5); vec2 uv=mix(c0,p,smoothstep(.7,1.,w))/sz; vec4 a=textureGrad(tCa,uv,dx,dy); if(a.a<.5)discard; vec4 b=textureGrad(tCb,uv,dx,dy); vec3 A=pow(a.rgb/max(a.a,.6),vec3(1.43)),B=pow(b.rgb/max(a.a,.6),vec3(1.43));
 vec3 s=vS,n=max(-s,0.),m=max(s,0.); m*=m; n*=n; float li=A.x*m.x+A.y*n.x+A.z*m.y+B.z*n.y+B.x*m.z+B.y*n.z; float sky=A.z*.62+(A.x+A.y+B.x+B.y)*.12; li=floor(sat((li-.10)*1.16)*7.+.42)/7.; sky=floor(sky*6.+.5)/6.; vec3 d=normalize(vP-uCam); float back=max(dot(d,uSun),0.);
 vec3 dark=mix(uCldA*vec3(.40,.46,.58)+uSkyB*.09,uCldA*vec3(.86,.94,1.08)+uSkyA*.13,sky),mid=mix(uCldA*1.05,uCldB,.52),lit=uCldB*1.06+uSunC*vec3(.15,.13,.10); vec3 c=li<.5?mix(dark,mid,li*2.):mix(mid,lit,li*2.-1.); c+=lit*.16*step(.80,li); float th=sat((b.a*255.-40.)/215.); c+=uSunC*.55*pow(back,6.)*th+uSunC*.10*pow(back,2.)*th;
 #ifdef SKY
 c=mix(c,fogC(d),smoothstep(.16,-.01,d.y)*.55+.10); o0=vec4(c,1.);
 #else
 o0=vec4(deep(c,vP,1.),1.);
 #endif
}`;
function field(scene, list, o = {}) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4); list.forEach((c, i) => { a.set([c.x, c.y, c.z, c.w], i * 4); b.set([c.k, c.a, c.wrap ? 1 : 0, c.s], i * 4); }); const A = new THREE.InstancedBufferAttribute(a, 4), B = new THREE.InstancedBufferAttribute(b, 4); g.setAttribute('iA', A); g.setAttribute('iB', B); g.instanceCount = list.length; g.boundingSphere = new THREE.Sphere(V(), 1e6); const m = new THREE.Mesh(g, mat({ vert: VS, frag: FS, uniforms: { ...U, uWrap: { value: new THREE.Vector4(o.wrap || 1, 0, 0, 0) } }, defines: o.sky ? { SKY: 1 } : {}, side: THREE.DoubleSide, shadow: false })); m.frustumCulled = false; m.renderOrder = o.sky ? 49 : 30; m.visible = false; scene.add(m); return { m, A, B, list }; }
const Q = (r, x, y, z, w, k) => ({ x, y, z, w, k, a: r() * TAU, s: r() });
// round the vale, very far away, behind everything
export class Sky { constructor(scene) { const r = rng(909), L = []; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + r() * .3, d = 5200 + 2600 * r(); L.push(Q(r, Math.sin(a) * d, -260 + 300 * r(), Math.cos(a) * d, 2300 + 1500 * r(), [0, 5, 2, 0, 3, 5, 1][i % 7])); } for (let i = 0; i < 22; i++) { const a = r() * TAU, d = 3400 + 2200 * r(); L.push(Q(r, Math.sin(a) * d, 240 + 900 * r(), Math.cos(a) * d, 620 + 760 * r(), [4, 1, 4, 3, 1, 4][i % 6])); } L.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)); this.f = field(scene, L, { sky: 1 }); }
  show(v) { this.f.m.visible = v && !!U.tCa.value; } }
// and up there: a floor of them without an end, towers between, and the ones that hang about the great ones
export class CloudSea { constructor(scene, y, places) { const r = rng(4711), S = 9600, n = 23, L = []; this.y = y; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = Q(r, (i + r() * .9) / n * S, y - 95 + 70 * r(), (j + r() * .9) / n * S, 640 + 420 * r(), r() < .62 ? 7 : r() < .5 ? 3 : 1); q.wrap = 1; L.push(q); } for (let i = 0; i < 46; i++) { const q = Q(r, r() * S, y - 60 + 40 * r(), r() * S, 900 + 1500 * r() * r(), [0, 5, 6, 2, 0, 1][i % 6]); q.wrap = 1; L.push(q); } for (let i = 0; i < 44; i++) { const q = Q(r, r() * S, y + 320 + 1500 * r(), r() * S, 260 + 520 * r(), [4, 1, 4, 3][i % 4]); q.wrap = 1; L.push(q); }
    for (const [x, py, z, R0] of places) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r(), d = R0 * (.8 + .7 * r()), h = i < 5 ? y - 40 : py - 260 + 200 * r(); L.push(Q(r, x + Math.sin(a) * d, h, z + Math.cos(a) * d, i < 5 ? 620 + 420 * r() : 180 + 240 * r(), i < 5 ? [0, 1, 5][i % 3] : 4)); } this.f = field(scene, L, { wrap: S }); this.n = 0;
    // under all of it a last floor, so that nobody can look through
    const g = new THREE.PlaneGeometry(26000, 26000, 1, 1).rotateX(-Math.PI / 2); this.b = new THREE.Mesh(g, mat({ uniforms: U, shadow: false, vert: `in vec3 position; out vec3 vP; void main(){ vP=position+vec3(uCam.x,${(y - 40).toFixed(1)},uCam.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`, frag: FAR + `in vec3 vP; float f(vec2 p){ return texture(tNoise,p).r*.6+texture(tNoise,p*2.7+.3).r*.4; } void main(){ float L=distance(vP,uCam),px=exp2(floor(log2(max(L*.004,2.)))); vec2 q=(floor((vP.xz+uT*vec2(2.2,.8))/px)+.5)*px; float a=f(q*.00031),b=f(q*.00031+uSun.xz*.004); float li=floor(sat(.42+(a-b)*7.)*5.)/4.; vec3 c=mix(uCldA*.8,uCldB*.94,li); o0=vec4(deep(c,vP,1.25),1.); }` })); this.b.frustumCulled = false; this.b.renderOrder = 31; this.b.visible = false; scene.add(this.b); }
  show(v) { v = v && !!U.tCa.value; this.f.m.visible = this.b.visible = v; }
  // near ones first, so that what they hide is not painted
  sort(c) { if (this.n++ % 20) return; const S = 9600, t = G.uT.value, L = this.f.list; for (const q of L) { let x = q.x - c.x, z = q.z - c.z; if (q.wrap) { x = ((x + t * 2.2 + S / 2) % S + S) % S - S / 2; z = ((z + t * .8 + S / 2) % S + S) % S - S / 2; } q.d = x * x + z * z; } L.sort((a, b) => a.d - b.d); const a = this.f.A.array, b = this.f.B.array; for (let i = 0; i < L.length; i++) { const q = L[i], o = i * 4; a[o] = q.x; a[o + 1] = q.y; a[o + 2] = q.z; a[o + 3] = q.w; b[o] = q.k; b[o + 1] = q.a; b[o + 2] = q.wrap ? 1 : 0; b[o + 3] = q.s; } this.f.A.needsUpdate = this.f.B.needsUpdate = true; }
  // is this place inside of one? how deep, 0 to 1
  inside(p) { let k = 0; for (const q of this.f.list) { if (q.d > q.w * q.w) continue; const d = Math.sqrt(q.d) / (q.w * .30), h = Math.abs(p.y - q.y - q.w * .14) / (q.w * .16); k = Math.max(k, 1 - Math.max(d, h)); } return Math.max(k, Math.min(1, (this.y - 5 - p.y) / 40)); } }
export { U as CU };
