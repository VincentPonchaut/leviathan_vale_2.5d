// Leaves, grass and flowers: small upright pictures, thousands of them, lit like the solid things they stand for.
import * as THREE from 'three';
import { G, V, clamp, lerp, ss, rng, TAU, fbm, vn, h2, PPU } from './core.js';
import { X0, Z0, NX, NZ, F, H, at, flat, wayAt, regions, riverD, POOLS, WATER, SEAZ, LANDS, waterAt, Y } from './land.js';
import { mat } from './render.js';
import { tint, LAYER as L } from './terrain.js';
import { turn, move, M4 } from './solids.js';
import { Flock, pulled, fillPull, sendRows } from './flock.js';
export const CELL = { leaf: [0, 1, 2, 3, 4, 5], leaflong: [6, 7, 8], bough: [9, 10], grass: [11, 12, 13, 14, 15, 16], tall: [17, 18, 19], daisy: [20, 21, 22], bell: [23, 24], spike: [25, 26], fern: [27, 28, 29], shroom: [30, 31], reed: [32, 33], bush: [34, 35], lily: [36], vine: [37, 38], thorn: [39, 40, 41], stag: [42, 43], fan: [44, 45], tube: [46, 47], anem: [48, 49], kelp: [50, 51, 52], sgrass: [53, 54], whip: [55], table: [56], brain: [57], glowp: [58, 59] };
// shade, middle, light, and the colour of the flower
const PALS = { green: [[.006, .060, .060], [.060, .270, .060], [.480, .700, .110], [1, .9, .7]], teal: [[.004, .030, .055], [.018, .150, .130], [.180, .480, .260], [.75, .55, 1]], crimson: [[.060, .004, .028], [.420, .030, .050], [1.0, .260, .130], [1, .8, .6]], pink: [[.110, .020, .080], [.620, .130, .260], [1.0, .560, .560], [1, .95, .9]], gold: [[.130, .028, .012], [.700, .220, .020], [1.0, .660, .120], [1, .9, .5]], orange: [[.100, .012, .014], [.640, .100, .020], [1.0, .400, .070], [1, .8, .3]], olive: [[.020, .050, .034], [.130, .220, .070], [.560, .600, .220], [1, .85, .45]], cypress: [[.004, .036, .036], [.030, .130, .080], [.200, .360, .130], [1, 1, 1]], isle: [[.006, .060, .090], [.040, .300, .190], [.420, .860, .440], [.8, .9, 1]], ash: [[.020, .012, .020], [.110, .060, .070], [.330, .200, .170], [1, .3, .05]], thorn: [[.006, .003, .010], [.040, .016, .050], [.150, .060, .130], [1.6, .10, .06]], mother: [[.004, .050, .050], [.050, .250, .075], [.420, .740, .140], [1, 1, .8]],
  coral: [[.100, .008, .024], [.640, .085, .090], [1.0, .420, .260], [1.1, .95, .80]], coralp: [[.110, .008, .070], [.660, .090, .310], [1.0, .480, .640], [1.1, 1.0, .9]], coralv: [[.035, .008, .110], [.240, .080, .560], [.600, .360, 1.0], [.95, .85, 1.2]], coraly: [[.120, .040, .008], [.700, .320, .030], [1.0, .740, .160], [1.1, 1.1, .8]], coralb: [[.008, .025, .110], [.050, .220, .580], [.260, .640, 1.0], [.8, 1.1, 1.2]], weed: [[.012, .034, .010], [.130, .190, .024], [.640, .560, .090], [1.0, .75, .22]], sgrass: [[.004, .050, .040], [.030, .250, .130], [.260, .640, .280], [.7, .9, .6]], glow: [[.002, .008, .026], [.010, .050, .110], [.040, .200, .330], [.35, 1.5, 2.0]], glowv: [[.008, .004, .026], [.050, .018, .120], [.180, .080, .380], [1.6, .55, 2.2]],
  g0: null, violet: [[.008, .070, .060], [.080, .300, .080], [.420, .620, .120], [.62, .30, 1.0]], blue: [[.008, .070, .060], [.080, .300, .080], [.420, .620, .120], [.25, .62, 1.1]], red: [[.008, .070, .060], [.090, .300, .070], [.460, .620, .110], [1.1, .14, .12]], white: [[.010, .070, .060], [.090, .310, .080], [.460, .650, .130], [1.1, 1.05, .95]], amber: [[.010, .060, .050], [.110, .300, .060], [.500, .600, .110], [1.2, .62, .10]], reed: [[.020, .070, .050], [.150, .320, .090], [.620, .700, .250], [.42, .20, .08]], straw: [[.020, .070, .050], [.150, .320, .090], [.620, .700, .250], [.95, .74, .30]] };
export const PAL = Object.keys(PALS); const PI = n => PAL.indexOf(n);
const VERT = /* glsl */`
#ifdef PULL
uniform highp sampler2D tIP; uniform highp usampler2D tIQ; vec2 position; vec4 iP,iC,iN; vec3 iA,iB; float slot;
vec4 u4(uint v){ return vec4(float(v&255u),float((v>>8)&255u),float((v>>16)&255u),float(v>>24)); }
void pull(){ int id=gl_VertexID/6,c=gl_VertexID%6; position=vec2(c==1||c==2||c==4?1.:-1.,c==2||c==4||c==5?1.:-1.); ivec2 at=ivec2(id&1023,id>>10); iP=texelFetch(tIP,at,0); uvec4 u=texelFetch(tIQ,at,0); iC=u4(u.x)/255.; vec4 n=u4(u.y); iN=max((n-256.*step(128.,n))/127.,-1.); iA=u4(u.z).xyz/255.; vec4 b=u4(u.w); iB=b.xyz/255.; slot=b.w; }
#else
in vec2 position; in vec4 iP; in vec4 iC; in vec4 iN; in vec3 iA,iB;
#endif
uniform sampler2D tMow; uniform vec4 uPush; uniform vec4 uBox[60]; out vec3 vP; out vec3 vN; out vec2 vU,vQ; flat out float vK,vF; out float vAo; out vec3 vCa,vCb;
#ifdef PIECE
out float vCut;
#ifdef RUB
uniform highp sampler2D tPc; flat out vec2 vGo;
#else
uniform mat4 uPM; uniform vec4 uClip;
#endif
#endif
void main(){
 #ifdef PULL
 pull();
 #endif
 float cell=floor(iC.x*255.+.5),fl=floor(iC.w*255.+.5),ph=iC.z*6.283; vK=floor(iC.y*255.+.5); vF=fl; vec3 c=iP.xyz; float s=iP.w*3.2; vec2 q=position; vec3 p; vAo=iN.w; vCa=iA; vCb=iB; vec3 R=uRt,U=vec3(0.,uVS,0.);
 #ifdef PIECE
 #ifdef RUB
 int sl=int(slot+.5); vec4 q0=texelFetch(tPc,ivec2(0,sl),0),uClip=texelFetch(tPc,ivec2(2,sl),0); vGo=texelFetch(tPc,ivec2(3,sl),0).xy; c+=2.*cross(q0.xyz,cross(q0.xyz,c)+q0.w*c); c+=texelFetch(tPc,ivec2(1,sl),0).xyz;
 #else
 vec4 cw=uPM*vec4(c,1.); c=cw.xyz;
 #endif
 #endif
 // most of each picture is empty: only the part with something on it is drawn, and a little more the further away it is
 { vec4 bx=uBox[int(cell)];
 #ifdef DEPTH
 float w=1.2;
 #else
 float w=distance(c,uCam)*128./(projectionMatrix[1][1]*uRes.y*max(s,.01));
 #endif
 q=mix(max(bx.xy-(1.6+1.3*w)/32.,-1.),min(bx.zw+(1.6+1.3*w)/32.,1.),position*.5+.5); }
 float gust=sin(uT*1.6+c.x*.23+c.z*.17)*.6+sin(uT*2.9+ph+c.x*.7)*.4;
 if(fl<.5){ // a ball of leaves
   #ifndef DEPTH
   U=uUp; 
   #endif
   c.xy+=vec2(gust*.05,sin(uT*1.1+ph)*.03)*uWind.z; p=c+(R*q.x+U*q.y)*s*.5; vN=normalize(iN.xyz); }
 else if(fl<1.5||fl>3.5){ float cut=0.; if(fl>3.5){ vec4 mm=texture(tMow,(c.xz-uMowR.xy+.5)/uMowR.zw); cut=mm.r; if(mm.b>.01){ float hq=fract(sin(dot(floor(c.xz*5.),vec2(12.99,78.23)))*43758.5),hc=fract(hq*17.31); if(hq<.42*mm.b)vCb=sqrt(hc<.3?vec3(1.,.70,.14):hc<.6?vec3(.98,.36,.50):hc<.8?vec3(.95,.90,.78):vec3(.45,.55,1.)); } } float sc=mix(1.,.14,cut); if(cut>0.)q=position; float hh=q.y*.5+.5; p=c+R*q.x*s*.5+U*hh*s*sc; float b=hh*sc; p.x+=gust*.16*b*uWind.z; p.z+=gust*.05*b*uWind.z; vec2 d=p.xz-uPush.xy; float r=length(d); float pu=smoothstep(uPush.z,0.,r)*b*step(abs(c.y-uHero.y),1.6); p.xz+=d/(r+.05)*pu*.8; p.y-=pu*.35; vN=normalize(iN.xyz); }
 else if(fl<2.5){ p=c+vec3(q.x,0.,-q.y)*s*.5; p.y+=sin(uT*1.2+ph)*.015; vN=vec3(0.,1.,0.); }
 else { p=c+R*q.x*s*.5+vec3(0.,(q.y*.5-.5)*s,0.); p.x+=gust*.12*(.5-q.y*.5); vN=normalize(iN.xyz); }
 #ifdef PIECE
 vCut=dot(p,uClip.xyz)-uClip.w;
 #endif
 vP=p; vQ=q; float cx=mod(cell,10.),cy=floor(cell/10.); vU=(vec2(cx,cy)+vec2(q.x*.5+.5,.5-q.y*.5))/vec2(10.,6.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = /* glsl */`in vec3 vP; in vec3 vN; in vec2 vU,vQ; flat in float vK,vF; in float vAo; in vec3 vCa,vCb; uniform sampler2D tFl; uniform vec3 uPal[NPAL];
#ifdef PIECE
in float vCut;
#ifdef RUB
flat in vec2 vGo;
#define uGo vGo
#else
uniform vec4 uGo;
#endif
#endif
void main(){ vec2 p0=vU*vec2(640.,384.),d1=dFdx(p0),d2=dFdy(p0),w2=max(abs(d1)+abs(d2),vec2(1e-4)),s0=floor(p0+.5),q0=mix(s0+clamp((p0-s0)/w2,-.5,.5),p0,smoothstep(.7,1.,w2)); vec4 t=textureLod(tFl,q0/vec2(640.,384.),.5*log2(max(max(dot(d1,d1),dot(d2,d2)),1e-8))); float w=max(w2.x,.001); if(t.a<mix(.5,.30,smoothstep(1.,4.,w)))discard; see(vP,step(vF,.5)+step(2.5,vF)*step(vF,3.5)+step(.5,vF)*step(vF,1.5),1.7);
#ifdef PIECE
 if(vCut<0.)discard; if(uGo.x>0.&&h21(floor(gl_FragCoord.xy/3.))<uGo.x)discard;
#endif
#ifdef DEPTH
 o0=vec4(1.);
#else
 { float nd=distance(vP,uCam); if(nd<4.2&&smoothstep(1.5,4.2,nd)<bayer(gl_FragCoord.xy))discard; }
#ifdef PRE
 o0=vec4(1.);
#else
 t.rgb/=t.a; int k=int(vK)*4; float v=t.r; vec3 a,m,b; if(vF>3.5){ a=vCa*vCa; b=vCb*vCb; m=mix(a,b,.5); } else { a=uPal[k]; m=uPal[k+1]; b=uPal[k+2]; } vec3 al=v<.5?mix(a,m,v*2.):mix(m,b,v*2.-1.); if(t.g>.35){ vec3 f=uPal[k+3]; al=t.g<.8?vec3(1.,.72,.12):f*(.35+.75*v); }
 vec3 n=vN; if(vF<.5){ vec3 q=vec3(vQ,sqrt(max(0.,1.-dot(vQ,vQ)*.8))); n=normalize(vN*.9+uRt*q.x*.75+uUp*q.y*.75+normalize(uCam-vP)*q.z*.35); }
 float ao=vAo*(vF<.5?mix(.55,1.,v):mix(.40,1.,smoothstep(0.,.55,t.b))); float em=(vK==float(PTHORN)&&t.g>.8)?.12:(vK>=float(PGLOW)&&vK<float(PGLOW)+2.&&t.g>.35)?.40*(.8+.2*sin(uT*1.7+vP.x*.6+vP.z*.4)):0.;
 vec3 c=shade(al,n,vP,ao,0.,em,.35); if(vF<.5){ float bk=pow(sat(dot(normalize(vP-uCam),uSun)),3.); if(bk>.003)c+=al*uSunC*bk*.5*(gSh<0.?sunAt(vP,1.):gSh); } 
 #ifdef PIECE
 c+=vec3(1.8,.5,.1)*smoothstep(.10,.0,vCut)*(1.-uGo.y);
 #endif
 c=aimLine(vP,c); c=air(c,vP); o0=vec4(c,1.);
#endif
#endif
}`;
const pal = []; for (const n of PAL) for (const c of PALS[n] || [[0, 0, 0], [0, 0, 0], [0, 0, 0], [1, 1, 1]]) pal.push(V(...c));
export const FU = { tFl: { value: null }, uPal: { value: pal }, tMow: G.tMow, uPush: { value: new THREE.Vector4(0, 0, 1.1, 0) }, uBox: { value: Array.from({ length: 60 }, () => new THREE.Vector4(-1, -1, 1, 1)) } };
// where in its square each picture has something on it
export const boxes = ({ data: d, width: W }) => { for (let c = 0; c < 60; c++) { const X = c % 10 * 64, Yy = Math.floor(c / 10) * 64; let a = 64, b = -1, e = 64, f = -1; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (d[((Yy + y) * W + X + x) * 4 + 3] > 20) { a = Math.min(a, x); b = Math.max(b, x + 1); e = Math.min(e, y); f = Math.max(f, y + 1); } if (b > 0) FU.uBox.value[c].set(a / 32 - 1, 1 - f / 32, b / 32 - 1, 1 - e / 32); } };
const defs = { LEAF: 1, NPAL: pal.length, PTHORN: PI('thorn'), PGLOW: PI('glow') };
// thousands of small pictures lie over each other. Where they are is written down first, which costs little; then only what
// is really seen is coloured in
let leafMat; export const theMat = () => leafMat ||= mat({ vert: VERT, frag: FRAG, uniforms: FU, side: THREE.DoubleSide, defines: defs, pre: true });
// the same for the long lists (flock.js), and for what has fallen
export const pullMat = T => mat({ vert: VERT, frag: FRAG, uniforms: { ...FU, tIP: { value: T.tP }, tIQ: { value: T.tQ } }, side: THREE.DoubleSide, defines: { ...defs, PULL: 1 }, pre: true });
export const rubLeafMat = (T, tPc) => mat({ vert: VERT, frag: FRAG, uniforms: { ...FU, tIP: { value: T.tP }, tIQ: { value: T.tQ }, tPc }, side: THREE.DoubleSide, defines: { ...defs, PULL: 1, PIECE: 1, RUB: 1 }, pre: true });
export const leafPieceMat = u => mat({ vert: VERT, frag: FRAG, uniforms: { ...FU, ...u }, side: THREE.DoubleSide, defines: { ...defs, PIECE: 1 } });
// a growing list of cards
export class Cards { constructor() { this.p = []; this.c = []; this.n = []; this.a = []; this.b = []; this.k = 0; }
  add(x, y, z, s, cell, pal, kind, nx = 0, ny = 1, nz = 0, ao = 1, ca = null, cb = null, ph = Math.random()) { this.p.push(x, y, z, s); this.c.push(cell, pal, ph * 255, kind); this.n.push(nx * 127, ny * 127, nz * 127, ao * 127); const q = v => Math.sqrt(clamp(v)) * 255; if (ca) { this.a.push(q(ca[0]), q(ca[1]), q(ca[2])); this.b.push(q(cb[0]), q(cb[1]), q(cb[2])); } else { this.a.push(0, 0, 0); this.b.push(0, 0, 0); } return this.k++; }
  mesh(m = theMat()) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = (n, a, s, nn) => { const q = new THREE.InstancedBufferAttribute(a, s, nn); g.setAttribute(n, q); return q; }; A('iP', new Float32Array(this.p), 4, false); A('iC', new Uint8Array(this.c), 4, true); A('iN', new Int8Array(this.n), 4, true); A('iA', new Uint8Array(this.a), 3, true); A('iB', new Uint8Array(this.b), 3, true); g.instanceCount = this.k; const b = new THREE.Box3(), v = V(); for (let i = 0; i < this.k; i++) b.expandByPoint(v.set(this.p[i * 4], this.p[i * 4 + 1], this.p[i * 4 + 2])); b.expandByScalar(3.4); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(g, m); o.userData.n = this.k; o.matrixAutoUpdate = false; if (m === leafMat) { o.renderOrder = 10; o.layers.enable(3); } return o; } }

// ---- trees. Each kind: how its trunk is turned and where its leaves hang
const KIND = {
  red: { bark: L.barkred, r: [.62, .95], h: [17, 23], pal: ['teal', 'green'], crown: 0 }, round: { bark: L.barkpale, r: [.24, .36], h: [3.0, 4.2], pal: ['green'], crown: 1 }, small: { bark: L.barkpale, r: [.13, .18], h: [1.5, 2.1], pal: ['green'], crown: 1 }, maple: { bark: L.barkpale, r: [.24, .34], h: [2.8, 3.9], pal: ['crimson', 'pink'], crown: 1 }, autumn: { bark: L.barkpale, r: [.26, .40], h: [3.2, 4.8], pal: ['gold', 'orange', 'crimson'], crown: 1 }, cypress: { bark: L.barkpale, r: [.16, .22], h: [.8, 1.1], pal: ['cypress'], crown: 2 }, willow: { bark: L.barkpale, r: [.30, .42], h: [3.4, 4.2], pal: ['olive', 'green'], crown: 3 }, isle: { bark: L.barkpale, r: [.20, .30], h: [2.6, 3.8], pal: ['isle', 'pink'], crown: 1 }, dead: { bark: L.bone, r: [.22, .34], h: [3.4, 5.0], pal: ['ash'], crown: 4 }, ash: { bark: L.basalt, r: [.20, .30], h: [2.4, 3.6], pal: ['ash'], crown: 4 } };
// the wood of one tree, as pieces; made again whenever it is needed, always the same
export function wood(t) { const k = KIND[t.kind], r = rng(t.seed), R = lerp(...k.r, r()) * t.s, h = lerp(...k.h, r()) * t.s, bx = (r() - .5) * .5 * t.s, bz = (r() - .5) * .3 * t.s, n = t.kind === 'red' ? 9 : 6, P = [], uo = r(); const top = V(bx, h, bz), rt = R * (t.kind === 'red' ? .55 : .62), y0 = -.6; const mid = .5, mx = bx * .35, mz = bz * .35; const o = { a0: r() * 6 };
  P.push(turn(n, R * 1.55, R * 1.06, y0, h * .09 + .1, k.bark, { ...o, uo, x1: mx * .1, z1: mz * .1, bottom: 0 })); P.push(turn(n, R * 1.06, R * .84, h * .09 + .1, h * mid, k.bark, { ...o, uo, x: mx * .1, z: mz * .1, x1: mx, z1: mz })); P.push(turn(n, R * .84, rt, h * mid, h, k.bark, { ...o, uo, x: mx, z: mz, x1: bx, z1: bz }));
  const limb = (y, a, len, up, rr) => { const q = y / h, x = lerp(mx, bx, clamp(q * 2 - 1)), z = lerp(mz, bz, clamp(q * 2 - 1)); const M = M4(x, y, z, -a + Math.PI / 2, 1, up, 0); P.push(...move([turn(5, rr, rr * .45, 0, len, k.bark, { uo: r() })], M)); return V(0, len, 0).applyMatrix4(M); }; const ends = []; if (t.kind === 'red') { for (let i = 0; i < 4; i++) { const a = r() * TAU; const M = M4(0, -.35, 0, -a + Math.PI / 2, 1, 1.18, 0); P.push(...move([turn(5, R * .62, R * .16, 0, R * 2.5 + r(), k.bark, { uo: r() })], M)); } } else if (k.crown !== 2) { const m = k.crown === 4 ? 6 : 4; for (let i = 0; i < m; i++) ends.push(limb(h * (.55 + .42 * (i + .5) / m), i * 2.4 + r(), (k.crown === 4 ? 1.7 : 1.15) * t.s * (.8 + .5 * r()), .75 + r() * .35, R * .42)); }
  t.R = R; t.h = h; t.top = top; t.ends = ends; const M = M4(t.x, t.y, t.z, 0); return move(P, M); }
// and its leaves
export function leaves(t, put) { const k = KIND[t.kind], r = rng(t.seed + 77), pal = PI(k.pal[Math.floor(r() * r() * k.pal.length * .999)]), s = t.s, c = V(t.x + t.top.x, t.y + t.h, t.z + t.top.z); const ball = (x, y, z, sz, nx, ny, nz, ao, cell = CELL.leaf) => put(x, y, z, sz, cell[Math.floor(r() * cell.length)], pal, 0, nx, ny, nz, ao, r());
  if (k.crown === 0) { for (let i = 0; i < 16; i++) { const a = r() * TAU, y = r(), q = (1.2 + 3.6 * (1 - y)) * s; ball(c.x + Math.cos(a) * q, c.y - 5 + y * 8, c.z + Math.sin(a) * q, 1.15 + .5 * r(), Math.cos(a) * .7, .5, Math.sin(a) * .7, .5 + .5 * y); } }
  else if (k.crown === 1) { const n = s > .75 ? 13 : 7, rx = 1.75 * s, ry = 1.15 * s; for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = 1 - 1.55 * u, q = Math.sqrt(Math.max(.05, 1 - y * y * .8)), a = i * 2.39996 + r() * .5; const x = Math.cos(a) * q, z = Math.sin(a) * q; ball(c.x + x * rx * .72, c.y + .55 * s + y * ry, c.z + z * rx * .60, (.66 + .22 * r()) * Math.min(1.2, s) * 1.05, x * .75, y * .8 + .25, z * .75, lerp(.42, 1, ss(-.7, .7, y + r() * .3))); } }
  else if (k.crown === 2) { const n = 9; for (let i = 0; i < n; i++) { const u = i / (n - 1); ball(t.x + (r() - .5) * .22, t.y + .8 + u * 4.6 * s, t.z + (r() - .5) * .22, lerp(.58, .22, u ** 1.2) * s * 1.1, (r() - .5) * .8, .35, .5, lerp(.55, 1, u)); } }
  else if (k.crown === 3) { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = (.5 + .9 * r()) * s; ball(c.x + Math.cos(a) * q, c.y + (.4 + r() * .8) * s, c.z + Math.sin(a) * q * .8, .74 * s, Math.cos(a) * .6, .7, Math.sin(a) * .6, .8); } for (let i = 0; i < 13; i++) { const a = i * 2.4 + 1, q = (1.5 + .7 * r()) * s; put(c.x + Math.cos(a) * q, c.y + (.7 + .4 * r()) * s, c.z + Math.sin(a) * q * .85, (.85 + .35 * r()) * s, CELL.vine[i & 1], pal, 3, Math.cos(a) * .6, .5, .5, .85, r()); } }
  else if (r() < .5) for (const e of t.ends.slice(0, 3)) ball(t.x + e.x, t.y + e.y, t.z + e.z, .30, 0, .8, .4, .8, CELL.bough); }

export class Flora {
  constructor(scene, props, terrain) { this.scene = scene; this.props = props; this.terrain = terrain; this.trees = []; this.cells = new Map(); this.grid = new Map(); this.keep = []; this.kept = new Map(); }
  cell(x, z) { const k = Math.floor((x - X0) / 32) * 64 + Math.floor((z - Z0) / 32); let c = this.cells.get(k); if (!c) this.cells.set(k, c = { big: new Cards(), low: new Cards(), x: X0 + Math.floor((x - X0) / 32) * 32 + 16, z: Z0 + Math.floor((z - Z0) / 32) * 32 + 16 }); return c; }
  // places that stay free, filed by squares of eight
  clear(x, z, r) { const q = [x, z, r], R = r + 3; this.keep.push(q); for (let i = Math.floor((x - R) / 8); i <= Math.floor((x + R) / 8); i++) for (let j = Math.floor((z - R) / 8); j <= Math.floor((z + R) / 8); j++) { const k = i * 4096 + j; let l = this.kept.get(k); if (!l) this.kept.set(k, l = []); l.push(q); } }
  free(x, z, r = 0) { const L = r > 3 ? this.keep : this.kept.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); if (L) for (let i = 0; i < L.length; i++) { const q = L[i], a = x - q[0], b = z - q[1], c = q[2] + r; if (c > 0 && a * a + b * b < c * c) return false; } return true; }
  tree(kind, x, z, s = 1, seed = (Math.abs(x * 131 + z * 977) | 0) + 1, y = H(x, z)) { const t = { kind, x, z, y, s, seed }; wood(t); const c = this.cell(x, z); t.cell = c; t.a = c.big.k; leaves(t, (...a) => { const ph = a.pop(); c.big.add(...a, null, null, ph); }); t.n = c.big.k - t.a; t.p = this.props.add(() => wood(t), { kind: 'tree', cut: 1, tree: t, hit: 'cyl', x, z, r: Math.max(.2, t.R * .95), top: y + t.h, shade: .5, moss: kind === 'red' ? 0 : .4, note: clamp(1 - t.h / 22) }); t.p.onShow = on => this.showLeaves(t, on); this.trees.push(t); return t; }
  showLeaves(t, on) { const a = t.cell.at; if (a === undefined) return; const P = this.T.P; t.w ||= Array.from({ length: t.n }, (_, i) => P[(a + t.a + i) * 4 + 3]); for (let i = 0; i < t.n; i++) P[(a + t.a + i) * 4 + 3] = on ? t.w[i] : 0; this.dirty.push([a + t.a, a + t.a + t.n]); }
  // a plant that a stroke can take: bushes, ferns, thorns
  shrub(x, z, s, cells, pal, o = {}) { const y = o.y ?? H(x, z), c = this.cell(x, z), i = c.big.add(x, y - .04, z, s, cells[Math.floor(Math.random() * cells.length)], PI(pal), 1, 0, .9, .35, .95); const p = { x, y, z, s, c, i, pal, up: true, kind: o.kind || 'bush', o }; const k = Math.floor(x / 4) * 4096 + Math.floor(z / 4); let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(p); return p; }
  near(x, z, r, f) { for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++) for (const p of this.grid.get(i * 4096 + j) || []) if (p.up && Math.hypot(p.x - x, p.z - z) < r + .4 * p.s) f(p); }
  showShrub(p, on) { p.up = on; const a = p.c.at; if (a === undefined) return; this.T.P[(a + p.i) * 4 + 3] = on ? p.s : 0; this.dirty.push([a + p.i, a + p.i + 1]); if (p.shape) p.shape.off = !on; }
  sow() { const r = rng(4242), f = this; const open = (x, z, m = 1.6) => f.free(x, z, m * .5) && wayAt(x, z)[0] > m && flat(x, z, .9) < 1.2 && waterAt(x, z) < -90 && z > SEAZ + 6;
    // woods
    for (let z = -118; z < 142; z += 2.5) for (let x = -156; x < 156; x += 2.5) { const X = x + (r() - .5) * 2.3, Zz = z + (r() - .5) * 2.3, w = regions(X, Zz), n = fbm(X / 16 + 3, Zz / 16 + 8, 3), q = r(); const dT = Math.hypot(X, Zz - 2); let kind = null, s = .85 + r() * .4, m = 1.9;
      if (w.hollow > .4) { if (q < .17 + .2 * (n - .4) && Math.abs(X - 5) + Math.max(0, Zz - 112) * .0 > (Zz < 112 ? 9 : 5) && Math.hypot(X - 8, Zz - 112) > 6.5) { kind = 'red'; m = 3.0; } else if (q > .93) kind = 'small'; } else if (w.october > .35) { if (q < .24 * ss(.36, .56, n + .04) && Math.hypot(X + 86, (Zz - 94) * 1.3) > 15) kind = 'autumn'; } else if (w.rose > .5) { if (q < .11) { kind = 'maple'; s = .75 + r() * .4; } } else if (w.bell > .5) { if (q < .05 && Math.hypot(X + 106, Zz + 10) > 21) { kind = 'cypress'; s = .9 + r() * .5; } } else if (w.white > .35) { if (q < .010) kind = 'dead'; } else if (w.ember > .4) { if (q < .04) kind = 'ash'; } else if (w.isles > .4) { if (q < .12) kind = 'isle'; } else if (dT < 30) { if (q < .03 && dT > 15) kind = 'small'; } else { const rd = riverD(X, Zz); if (rd < 10 && rd > 6.2 && q < .10) kind = 'willow'; else if (q < .32 * ss(.50, .64, n)) kind = r() < .8 ? 'round' : 'small'; else if (q < .012) kind = 'round'; if (Math.abs(X) > 120 && q < .25) kind = 'round'; }
      if (!kind || !open(X, Zz, m)) continue; if (Zz > 126 && kind === 'red' && r() < .5) continue; f.tree(kind, X, Zz, s); f.clear(X, Zz, kind === 'red' ? 1.6 : .9); }
    // undergrowth
    for (let z = -116; z < 140; z += 1.7) for (let x = -154; x < 154; x += 1.7) { const X = x + (r() - .5) * 1.6, Zz = z + (r() - .5) * 1.6, q = r(); if (q > .17 || !open(X, Zz, 2.0)) continue; const w = regions(X, Zz), n = fbm(X / 9 + 60, Zz / 9, 2), u = r(); if (w.white > .4) { if (q < .01) f.shrub(X, Zz, .55, CELL.thorn, 'ash'); continue; } if (w.ember > .5) { if (q < .03) f.shrub(X, Zz, .5 + .3 * r(), CELL.thorn, 'thorn'); continue; } if (w.bell > .5) { if (q < .03) f.shrub(X, Zz, .5 + .2 * r(), CELL.bush, 'olive'); continue; }
      if (w.hollow > .4) { u < .55 ? f.shrub(X, Zz, .62 + .3 * r(), CELL.fern, 'teal') : u < .7 ? f.shrub(X, Zz, .5 + .3 * r(), CELL.shroom, 'crimson') : f.shrub(X, Zz, .5 + .25 * r(), CELL.bush, 'teal'); } else if (w.october > .4) { if (n > .42) u < .6 ? f.shrub(X, Zz, .5 + .3 * r(), CELL.bush, u < .3 ? 'gold' : 'orange') : u < .75 ? f.shrub(X, Zz, .5 + .2 * r(), CELL.shroom, 'crimson') : f.shrub(X, Zz, .6, CELL.fern, 'gold'); } else if (w.rose > .5) { if (q < .08) u < .5 ? f.shrub(X, Zz, .5 + .2 * r(), CELL.bush, 'pink') : f.shrub(X, Zz, .55, CELL.fern, 'olive'); } else if (n > .5) u < .7 ? f.shrub(X, Zz, .5 + .3 * r(), CELL.bush, w.isles > .4 ? 'isle' : 'green') : f.shrub(X, Zz, .6, CELL.fern, 'green'); }
    // grass and flowers
    const put = (x, z, s, cell, kind, pal = 0) => { const c = f.cell(x, z), t = tint(x, z), n = .92; c.low.add(x, H(x, z) - .05, z, s, cell, pal, kind, 0, n, .3, 1, t[0], t[1], r()); }; const FL = ['violet', 'blue', 'red', 'white', 'amber'];
    for (let z = -118; z < 141; z += .58) for (let x = -157; x < 157; x += .58) { const X = x + (r() - .5) * .6, Zz = z + (r() - .5) * .6, ff = at(X, Zz).f, w = tint(X, Zz)[2], q = r(); let d = .84 * (1 - w.white) * (1 - w.ember * .85) * (1 - w.hollow * .35) * (1 - w.october * .35); if (w.bell > .3) d *= ss(20, 30, Math.hypot(X + 106, Zz + 10)); if (ff < 1.5) d *= .25; if (w.gate > .5) d *= ss(7, 10, Math.abs(X)); if (q > d) continue; const wd = wayAt(X, Zz)[0]; if (wd < 1.5 + r() * 1.1) continue; const y = H(X, Zz); if (y < WATER + .1 || Math.abs(H(X + .35, Zz) - y) > .4 || Math.abs(H(X, Zz + .35) - y) > .4 || Math.abs(H(X - .35, Zz) - y) > .4) continue; let pool = 9; for (const [px, pz, pr] of POOLS) pool = Math.min(pool, Math.hypot(X - px, Zz - pz) - pr); if (pool < 1.1) continue; const n = fbm(X / 11 + 20, Zz / 11 + 5, 3), n2 = vn(X / 5 + 9, Zz / 5);
      const u = r(); if (u < .030 + .20 * ss(.58, .70, n2) && w.hollow < .5) { const p = PI(FL[Math.floor(vn(X / 14 + 50, Zz / 14 + 3) * 4.99)]); const c = u < .1 ? CELL.daisy : u < .17 ? CELL.spike : CELL.bell; put(X, Zz, .72 + .25 * r(), c[Math.floor(r() * c.length)], 1, p); } else if (n > .60 && u > .55) put(X, Zz, .46 + .22 * r() + .25 * ss(.60, .72, n), CELL.tall[Math.floor(r() * 3)], 4, PI(w.october > .3 ? 'amber' : 'straw')); else put(X, Zz, .50 + .36 * r(), CELL.grass[Math.floor(r() * 6)], 4); }
    // reeds by the water, lilies on it
    for (let i = 0; i < 5200; i++) { const X = -120 + r() * 240, Zz = -112 + r() * 150, h = H(X, Zz), w = waterAt(X, Zz); if (w > -90 && w - h < 1.1 && w - h > .15 && f.free(X, Zz) && r() < .5) { const c = f.cell(X, Zz); c.big.add(X, h, Zz, .62 + .3 * r(), CELL.reed[i & 1], PI('reed'), 1, 0, .9, .3, .9); } else if (w > -90 && w - h > .8 && fbm(X / 7, Zz / 7, 2) > .54 && Zz > -88 && r() < .4 && f.free(X, Zz)) { const c = f.cell(X, Zz); c.low.add(X, w + .03, Zz, .42 + .25 * r(), CELL.lily[0], PI(r() < .5 ? 'white' : 'pink'), 2, 0, 1, 0, 1); } }
    for (const [px, pz, pr, l] of POOLS) for (let i = 0; i < 7; i++) { const a = r() * TAU, q = pr * (.45 + .4 * r()), X = px + Math.cos(a) * q, Zz = pz + Math.sin(a) * q; f.cell(X, Zz).low.add(X, Y(l) - .09, Zz, .42 + .2 * r(), CELL.lily[0], PI('pink'), 2, 0, 1, 0, 1); } }
  // everything that grows goes into one long list, square by square; grass, which throws no shadow, behind the rest
  build() { const C = [...this.cells.values()], n = C.reduce((a, c) => a + c.big.k + c.low.k, 0), T = this.T = pulled(n), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); g.boundingSphere = new THREE.Sphere(V(), 1e5); let at = 0; const big = [], low = [], box = new THREE.Box3(), v = V(); const put = (c, L, to) => { if (!L.k) return; fillPull(T, at, L); box.makeEmpty(); for (let i = 0; i < L.k; i++) box.expandByPoint(v.set(L.p[i * 4], L.p[i * 4 + 1], L.p[i * 4 + 2])); box.expandByScalar(3.4); const m = box.getCenter(V()); to.push({ x: m.x, y: m.y, z: m.z, r: box.getSize(v).length() / 2, s: [at * 6], n: [L.k * 6], k0: L.k, cx: c.x, cz: c.z }); at += L.k; };
    for (const c of C) { c.at = at; put(c, c.big, big); } for (const c of C) { if (!c.low.k) continue; // a thinner meadow far away must still be even: shuffle
      const L0 = c.low, n = L0.k, o = Array.from({ length: n }, (_, i) => i), r = rng(n); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } for (const [k, s] of [['p', 4], ['c', 4], ['n', 4], ['a', 3], ['b', 3]]) { const src = L0[k], q = new Array(src.length); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) q[i * s + j] = src[o[i] * s + j]; L0[k] = q; } put(c, L0, low); }
    for (const c of C) c.big = c.low = null; this.dirty = []; const m = this.mat = pullMat(T); this.flocks = [new Flock(this.scene, g, m, big, { order: 10, pre: 1 }), new Flock(this.scene, g, m, low, { order: 10, pre: 1, noShadow: 1, // grass thins out with distance
      thin: (q, L) => { const d = Math.max(0, Math.sqrt((q.cx - L.x) ** 2 + (q.cz - L.z) ** 2) - 23), k = clamp(1.15 - d / 75, 0, 1) ** 1.3 * L.dens; return k > .03 ? Math.floor(q.k0 * Math.min(1, k)) * 6 : 0; } })]; }
  update(r) { for (const [a, b] of this.dirty) sendRows(r, this.T.tP, this.T.P, a, b); this.dirty.length = 0; } }
