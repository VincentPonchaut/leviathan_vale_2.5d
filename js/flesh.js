// Bodies that are only there for a moment: a hammer as large as a house, a bird, a herd, roots that go looking for somebody. Each is drawn anew
// in every picture as tubes and slabs, into one list of corners, and it is as solid as the rest of the land: the sun falls on it, and it
// throws a shadow.
import * as THREE from 'three';
import { V, clamp } from './core.js';
import { mat } from './render.js';
const NV = 30000, NI = 150000, a1 = V(), a2 = V(), T = V(), U = V(), W = V(), Q = V(), UP = V(0, 1, 0);
// 0 plain, 1 bark, 2 iron, 3 feathers, 4 bone, 5 stone, 6 light, 7 earth, 8 the dark
export const K = { plain: 0, bark: 1, iron: 2, feather: 3, bone: 4, stone: 5, light: 6, earth: 7, dark: 8, wood: 9, cloth: 10 };
export class Flesh { constructor(scene) { const g = this.g = new THREE.BufferGeometry(), A = (n, a, s, norm) => { const q = new THREE.BufferAttribute(a, s, norm); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; }; this.P = new Float32Array(NV * 3); this.N = new Int8Array(NV * 4); this.C = new Float32Array(NV * 4); this.D = new Float32Array(NV * 4); this.I = new Uint16Array(NI); this.A = [A('position', this.P, 3), A('aN', this.N, 4, true), A('aC', this.C, 4), A('aD', this.D, 4)]; g.setIndex(new THREE.BufferAttribute(this.I, 1)); g.index.setUsage(THREE.DynamicDrawUsage); g.boundingSphere = new THREE.Sphere(V(), 1e5); this.v = this.i = 0;
    const m = this.m = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, vert: `in vec3 position; in vec4 aN,aC,aD; out vec3 vP,vN; out vec4 vC,vD; void main(){ vP=position; vN=aN.xyz; vC=aC; vD=aD; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      // C: colour and how much of it is there. D: across, along (in metres), which kind, how much it glows
      frag: `in vec3 vP,vN; in vec4 vC,vD; float n1(vec2 p){ return texture(tNoise,p).r; } float n2(vec2 p){ return texture(tNoise,p).g; } void main(){ if(vC.a<bayer(gl_FragCoord.xy))discard;
#ifdef DEPTH
 o0=vec4(1.);
#else
 int K=int(vD.z+.5); vec3 N=normalize(vN),E=normalize(uCam-vP); if(dot(N,E)<0.)N=-N; vec2 q=floor(vD.xy*10.)/10.; vec3 c=vC.rgb; float sp=.05,em=vD.w,bk=.12; float rm=1.-sat(dot(N,E));
 if(K==1||K==9){ float n=n1(vec2(vD.x*.22+sin(q.y*.7)*.02,q.y*.035)),g=n2(vec2(floor(vD.x*18.)/18.*.5,q.y*.06)); c*=mix(.35,1.25,smoothstep(.34,.68,n)); c*=.75+.5*g; if(K==1){ float v=smoothstep(.030,.006,abs(n1(vec2(vD.x*.31+q.y*.021,q.y*.045+uR*.02))-.5)); em+=v*vD.w*3.; c=mix(c,vC.rgb*1.8,v*sat(vD.w*4.)); } }
 else if(K==2){ float n=n1(q*.09)*.6+n2(q*.31)*.4; c*=.65+.65*n; c=mix(c,vec3(.45,.16,.06),.35*smoothstep(.60,.75,n2(q*.13))); sp=.85; bk=.02; c+=vC.rgb*pow(rm,3.)*.35; }
 else if(K==3){ float r=abs(fract(vD.x*2.)-.5)*2.; float b=step(.5,fract(q.y*2.6+r*1.4)); c*=.62+.34*b+.35*smoothstep(.86,1.,1.-r); bk=.35; }
 else if(K==4){ float n=n1(q*.12); c*=.72+.5*n; c*=1.-.45*smoothstep(.62,.72,n2(q*.21)); bk=.25; }
 else if(K==5){ float n=n1(q*.07)*.55+n2(q*.24)*.45; c*=.55+.95*n; float j=min(abs(fract(q.y*.5)-.5),abs(fract(vD.x*3.)-.5)); c*=mix(.8,1.,smoothstep(.0,.05,j)); }
 else if(K==7){ float n=n1(q*.11)*.6+n2(q*.37)*.4; c*=.5+1.05*n; }
 else if(K==10){ c*=.7+.5*sat(sin(vD.x*25.)*.5+.5); bk=.4; }
 if(K==6){ float n=n1(vec2(vD.x*.6,q.y*.06-uR*.12)); vec3 r=c*(.30+.55*smoothstep(.40,.70,n))+c*pow(rm,1.6)*1.5+vec3(.9)*pow(rm,5.)*em; r+=c*em; o0=vec4(air(r,vP),1.); return; }
 if(K==8){ float n=n1(vec2(vD.x*.5+uR*.05,q.y*.07-uR*.21)),m=smoothstep(.035,.0,abs(n-.52)); vec3 r=vec3(.010,.006,.014)+c*(pow(rm,2.6)*.95+m*.7)*(1.+em); o0=vec4(air(r,vP),1.); return; }
 vec3 r=shade(c,N,vP,1.,sp,em*.14,bk); r+=(uSunC*.05+uSkyC*.20)*c*pow(rm,2.5); r=air(r,vP); o0=vec4(r,1.);
#endif
}` })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); }
  begin() { this.v = this.i = 0; }
  end() { const m = this.m; m.visible = this.i > 0; if (!this.i) return; this.g.setDrawRange(0, this.i); this.A.forEach(q => { q.clearUpdateRanges(); q.addUpdateRange(0, this.v * q.itemSize); q.needsUpdate = true; }); const I = this.g.index; I.clearUpdateRanges(); I.addUpdateRange(0, this.i); I.needsUpdate = true; }
  // a tube along the places L, as thick as R says (a number for each, or one for all). o: s sides, flat how thin it is the other way, up which way
  // that is, k what it is made of, e how much it glows, a how much of it is there, cap closed ends, tw how far it is wound
  tube(L, R, c, o = {}) { const n = L.length, s = o.s || 7, k = o.k || 0, e = o.e || 0, a = o.a ?? 1, fl = o.flat || 1, nv = n * (s + 1) + (o.cap ? 2 : 0), ni = (n - 1) * s * 6 + (o.cap ? s * 6 : 0); if (n < 2 || a < .02 || this.v + nv > NV || this.i + ni > NI) return; const P = this.P, N = this.N, C = this.C, D = this.D, I = this.I, v0 = this.v; let v = v0, y = 0; U.copy(o.up || UP);
    for (let j = 0; j < n; j++) { const p = L[j], r = typeof R === 'number' ? R : R[j]; if (j) y += p.distanceTo(L[j - 1]); T.subVectors(L[Math.min(n - 1, j + 1)], L[Math.max(0, j - 1)]); if (T.lengthSq() < 1e-9) T.set(0, 1, 0); T.normalize(); /* the same side stays up all the way along */ U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-4) { U.set(1, 0, 0).addScaledVector(T, -T.x); if (U.lengthSq() < 1e-4) U.set(0, 0, 1).addScaledVector(T, -T.z); } U.normalize(); W.crossVectors(T, U); const r2 = Math.max(.001, r), dr = j < n - 1 && j ? 0 : 0; for (let i = 0; i <= s; i++, v++) { const w = i / s * 6.28319 + (o.tw || 0) * y + (s < 5 ? .7854 : 0), x = Math.cos(w), z = Math.sin(w) * fl, q = v * 3, h = v * 4; P[q] = p.x + (W.x * x + U.x * z) * r2; P[q + 1] = p.y + (W.y * x + U.y * z) * r2; P[q + 2] = p.z + (W.z * x + U.z * z) * r2; const nx = x * fl, nz = Math.sin(w), l = 127 / (Math.hypot(nx, nz) || 1); N[h] = (W.x * nx + U.x * nz) * l; N[h + 1] = (W.y * nx + U.y * nz) * l; N[h + 2] = (W.z * nx + U.z * nz) * l; C[h] = c[0]; C[h + 1] = c[1]; C[h + 2] = c[2]; C[h + 3] = a; D[h] = i / s * (k === 3 ? 1 : 2 * r2 + .2) + dr; D[h + 1] = y; D[h + 2] = k; D[h + 3] = e; } }
    let i = this.i; const w = s + 1; for (let j = 0; j < n - 1; j++) for (let q = 0; q < s; q++) { const b = v0 + j * w + q; I[i++] = b; I[i++] = b + w; I[i++] = b + 1; I[i++] = b + 1; I[i++] = b + w; I[i++] = b + w + 1; }
    if (o.cap) for (const j of [0, n - 1]) { const p = L[j], q = v * 3, h = v * 4, b = v0 + j * w; T.subVectors(L[j ? n - 1 : 0], L[j ? n - 2 : 1]).normalize(); P[q] = p.x; P[q + 1] = p.y; P[q + 2] = p.z; N[h] = T.x * 127; N[h + 1] = T.y * 127; N[h + 2] = T.z * 127; C[h] = c[0]; C[h + 1] = c[1]; C[h + 2] = c[2]; C[h + 3] = a; D[h] = 0; D[h + 1] = 0; D[h + 2] = k; D[h + 3] = e; for (let z = 0; z < s; z++) { I[i++] = v; I[i++] = b + z; I[i++] = b + z + 1; } v++; } this.v = v; this.i = i; }
  // a slab: its middle and the three ways from there to its sides. ct: another colour on the side that Y points to
  box(m, X, Y, Z, c, o = {}) { if (this.v + 24 > NV || this.i + 36 > NI || (o.a ?? 1) < .02) return; const P = this.P, N = this.N, C = this.C, D = this.D, I = this.I, k = o.k || 0, e = o.e || 0, al = o.a ?? 1; for (let f = 0; f < 6; f++) { const s = f & 1 ? -1 : 1, F = f < 2 ? X : f < 4 ? Y : Z, A = f < 2 ? Y : f < 4 ? Z : X, B = f < 2 ? Z : f < 4 ? X : Y, l = s * 127 / (F.length() || 1), la = A.length(), lb = B.length(), v = this.v, cc = f === 2 && o.ct ? o.ct : c, kk = f === 2 && o.kt !== undefined ? o.kt : k; for (let j = 0; j < 4; j++) { const a = j === 1 || j === 2 ? 1 : -1, b = j > 1 ? 1 : -1, q = (v + j) * 3, h = (v + j) * 4; P[q] = m.x + F.x * s + A.x * a + B.x * b; P[q + 1] = m.y + F.y * s + A.y * a + B.y * b; P[q + 2] = m.z + F.z * s + A.z * a + B.z * b; N[h] = F.x * l; N[h + 1] = F.y * l; N[h + 2] = F.z * l; C[h] = cc[0]; C[h + 1] = cc[1]; C[h + 2] = cc[2]; C[h + 3] = al; D[h] = (a + 1) * la; D[h + 1] = (b + 1) * lb; D[h + 2] = kk; D[h + 3] = e; } const i = this.i; I[i] = v; I[i + 1] = v + 1; I[i + 2] = v + 2; I[i + 3] = v; I[i + 4] = v + 2; I[i + 5] = v + 3; this.v += 4; this.i += 6; } }
  // a thin blade, a feather, a leaf, a petal: from a to b, w wide in the middle, up: the way it is flat
  leaf(a, b, w, c, up, o = {}) { const m = o.m ?? .35, L = [a, a1.lerpVectors(a, b, m).clone(), a2.lerpVectors(a, b, .75).clone(), b]; if (o.bend) { L[1].addScaledVector(up, o.bend * .8); L[2].addScaledVector(up, o.bend); } this.tube(L, [w * (o.w0 ?? .45), w, w * .72, w * .06], c, { s: 4, flat: o.flat || .10, up, k: 3, ...o }); }
  // something round: stretched along f
  ball(p, r, c, o = {}) { const f = o.f || UP, n = o.n || 6, L = [], R = []; const l = o.l || 1; for (let i = 0; i <= n; i++) { const a = -1 + 2 * i / n; L.push(Q.copy(p).addScaledVector(f, a * r * l).clone()); R.push(r * Math.sqrt(Math.max(0, 1 - a * a)) + .001); } this.tube(L, R, c, { s: 8, ...o }); } }
export const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t));
