// The ones behind the five doors. Their bodies come in pieces (tools/bodies.c), each hanging from its own joint, and are put together
// here: giants who reach over a rim, a skeleton that gets up again, something that always follows, somebody who sits in judgement.
import * as THREE from 'three';
import { G, V, clamp, damp } from './core.js';
import { mat } from './render.js';
let D = null, got = null; const GEO = {};
export const loadBodies = () => got ||= import('./bodybin.js').then(m => { const s = atob(m.BIN), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); D = { b: u.buffer, T: m.T }; });
const geo = n => GEO[n] ||= (() => { const h = D.T[n], b = D.b, P = new THREE.BufferAttribute(new Int16Array(b, h.p, h.v * 4), 4, true), N = new THREE.BufferAttribute(new Int8Array(b, h.n, h.v * 4), 4, true); let r = 0; for (let i = 0; i < h.v * 4; i += 4) r = Math.max(r, P.array[i] ** 2 + P.array[i + 1] ** 2 + P.array[i + 2] ** 2); const B = new THREE.Sphere(V(), Math.sqrt(r) / 32767 * 1.1); return { s: h.s, L: h.i.map(([o, k]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('aN', N); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, k), 1)); g.boundingSphere = B; return g; }) }; })();
const VT = `in vec4 position,aN; uniform vec4 uKb; out vec3 vP,vN,vL,vM; out vec2 vA;
#ifdef INST
in mat4 instanceMatrix;
#endif
void main(){ mat4 M=modelMatrix;
#ifdef INST
 M=M*instanceMatrix;
#endif
 float s=length(M[1].xyz); vec3 n=normalize(aN.xyz); vL=position.xyz*s; vM=n; vA=vec2(aN.w,position.w); vec4 W=M*vec4(position.xyz,1.); vP=W.xyz; vN=mat3(M)*n;
 if(uKb.w>0.){ float k=uKb.w*s*.02*smoothstep(.2,-.9,position.y); W.xyz+=vec3(sin(uT*2.1+vL.y*2.4/s*6.),0.,cos(uT*1.7+vL.y*2.4/s*5.))*k; vP=W.xyz; }
 gl_Position=projectionMatrix*viewMatrix*W; }`;
// uKi: which stone, how rough, how much it shines, how far gone; uKb: rime on what looks up, cracks of light, -, how much it blows about
const FT = `in vec3 vP,vN,vL,vM; in vec2 vA; uniform vec4 uKi,uKb,uFl; uniform vec3 uTa,uTb,uTg; float nz(vec3 p,vec3 n){ vec3 a=abs(n); return a.y>a.x&&a.y>a.z?texture(tNoise,p.xz).r:a.x>a.z?texture(tNoise,p.zy).g:texture(tNoise,p.xy).b; }
void main(){ if(uKi.w>0.){ float d=nz(floor(vL*8.)/8.*.09,vM)*.7+.3*h21(floor(vL.xy*8.)+floor(vL.z*8.)); if(d<uKi.w*1.05)discard; } see(vP,uSee.w*.96);
#ifdef DEPTH
 o0=vec4(1.);
#else
 vec3 n=normalize(vN),k,m=normalize(vM); float L=distance(vP,uCam),lv=max(0.,log2(L/46.)),l0=floor(lv),f=smoothstep(.3,.7,fract(lv)),s0=6.4*exp2(l0); vec4 t=duo(uKi.x,vL,m,s0,f,k); float q=exp2(floor(max(0.,log2(L/90.)))); vec3 sp=floor(vL/q*4.)*q*.25; float a=nz(sp*.011,m),b=nz(sp*.043+.3,m),c1=nz(sp*.13+.1,m);
 float g=dot(lin(t.rgb),vec3(.4,.45,.15))*3.; vec3 al=mix(uTa,uTb,sat(.05+g*.75*uKi.y+.6*(a-.4)+.35*(b-.5)))*(.82+.36*c1); float ck=smoothstep(.05,0.,abs(b-.5)+.05*(c1-.5)); al*=1.-.45*ck*uKi.y; n=normalize(n+mat3(modelMatrix)*k*(.5*uKi.y/length(modelMatrix[1].xyz)));
 float ri=uKb.x*smoothstep(.45,.62,normalize(vN).y*.9+(b-.5)*.8+(c1-.5)*.4); al=mix(al,vec3(.50,.58,.70)*(.8+.4*c1),ri);
 vec3 c=shade(al,n,vP,mix(.25,1.,vA.x),uKi.z,0.,.0); c+=uTg*uKb.y*ck*smoothstep(.62,.45,a)*(1.2+.8*sin(uT*2.+a*30.)); c=mix(c,uTg*(1.5+.3*sin(uT*3.)),smoothstep(.15,.6,vA.y)*step(.001,dot(uTg,uTg))*uKb.z); c=mix(c,uFl.rgb,uFl.a); if(uKi.w>0.){ float d=nz(floor(vL*8.)/8.*.09,vM)*.7+.3*h21(floor(vL.xy*8.)+floor(vL.z*8.)); c+=uTg*3.*smoothstep(uKi.w*1.05+.06,uKi.w*1.05,d); }
 c=aimLine(vP,c); c=air(c,vP); o0=vec4(c,1.);
#endif
}`;
// o: a, b: dark and light; g: what glows; layer; rough; shine; rime; crack; blow
export const skin = (o = {}) => { const u = { uTa: { value: V(...(o.a || [.10, .10, .12])) }, uTb: { value: V(...(o.b || [.42, .42, .46])) }, uTg: { value: V(...(o.g || [0, 0, 0])) }, uKi: { value: new THREE.Vector4(o.layer ?? 3, o.rough ?? 1, o.shine ?? .04, 0) }, uKb: { value: new THREE.Vector4(o.rime || 0, o.crack || 0, o.mark ?? 1, o.blow || 0) }, uFl: { value: new THREE.Vector4() } }; const m = mat({ vert: VT, frag: FT, uniforms: u, defines: o.inst ? { INST: 1 } : {}, side: o.two ? THREE.DoubleSide : THREE.FrontSide }); m.u = u; return m; };
const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4(), t1 = V(), t2 = V(), q1 = new THREE.Quaternion();
// turned so that the piece hangs along d and its front looks towards f as well as it can
export const hang = (o, d, f) => { Y.copy(d).normalize().negate(); Z.copy(f).addScaledVector(Y, -Y.dot(f)); if (Z.lengthSq() < 1e-5) Z.set(1, 0, 0).addScaledVector(Y, -Y.x); Z.normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); o.quaternion.setFromRotationMatrix(M); };
// a puppet: pieces under joints, all of it k metres to the unit
export class Puppet { constructor(R, m, k = 1) { this.R = R; this.m = m; this.k = k; this.o = new THREE.Object3D(); this.o.scale.setScalar(k); this.L = []; this.fl = 0; this.fc = [2.6, 2.2, 1.6]; R.g.add(this.o); }
  joint(x = 0, y = 0, z = 0, p = this.o) { const j = new THREE.Object3D(); j.position.set(x, y, z); p.add(j); return j; }
  add(n, j = this.o, { s = 1, x = 0, y = 0, z = 0, mir = 0, m = this.m } = {}) { const g = geo(n), e = new THREE.Mesh(g.L[0], m); e.scale.set((mir ? -1 : 1) * g.s * s, g.s * s, g.s * s); e.position.set(x, y, z); j.add(e); this.L.push({ e, g, s: g.s * s * this.k }); return e; }
  // many of one kind, each placed by itself with set(i, matrix)
  many(n, c, m = this.m) { const g = geo(n), e = new THREE.InstancedMesh(g.L[0], m, c); e.frustumCulled = false; e.userData.s = g.s; this.o.add(e); const q = { e, g, s: g.s * this.k, c: null, r: 0 }; this.L.push(q); e.userData.q = q; return e; }
  // a crowd that stays where it is: M are their places. It comes in blocks, so that nobody is drawn whom one cannot see
  crowd(n, M, m = this.m, k = 16) { const g = geo(n), s = Math.ceil(M.length / k); for (let i = 0; i < M.length; i += s) { const L = M.slice(i, i + s), e = new THREE.InstancedMesh(g.L[1], m, L.length); L.forEach((x, j) => e.setMatrixAt(j, x)); e.computeBoundingSphere(); e.userData.still = 1; this.o.add(e); this.L.push({ e, g, s: g.s * this.k, c: e.boundingSphere.center, r: e.boundingSphere.radius, lim: 420 }); } return g.s; }
  show(v) { this.o.visible = v; }
  // where a joint is in the world
  at(j, x = 0, y = 0, z = 0) { j.updateWorldMatrix(true, false); return V(x, y, z).applyMatrix4(j.matrixWorld); }
  flash(k = 1, c) { this.fl = k; if (c) this.fc = c; }
  update(rdt, H) { const c = this.R.S.R.cam; this.fl = Math.max(0, this.fl - rdt * 5); for (const m of this.ms || [this.m]) m.u.uFl.value.set(this.fc[0] * .6, this.fc[1] * .6, this.fc[2] * .6, Math.min(.42, this.fl)); const px = (H || 720) / (2 * Math.tan(c.fov * Math.PI / 360)); for (const q of this.L) { if (q.c) t1.copy(q.c); else t1.setFromMatrixPosition(q.e.matrixWorld); const d = Math.max(4, t1.distanceTo(c.position) - q.s * 1.4 - (q.r || 0)), g = q.s / d * px < (q.lim || 130) ? q.g.L[1] : q.g.L[0]; if (q.e.geometry !== g) q.e.geometry = g; } } }
// two bones from a to b. Says where the knee is
export const bend = (a, b, l1, l2, pole, out) => { t1.subVectors(b, a); let d = t1.length(); const L = l1 + l2 - .001; if (d > L) { t1.multiplyScalar(L / d); d = L; } if (d < .001) t1.set(0, -(d = .001), 0); const x = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); t1.multiplyScalar(1 / d); t2.copy(pole).addScaledVector(t1, -t1.dot(pole)).normalize(); return out.copy(a).addScaledVector(t1, x).addScaledVector(t2, h); };
// a giant from the hips up: head, trunk, two arms with a hand each. Everything is told in its own units: hips at nought, eyes at 3.9
export class Giant extends Puppet { constructor(R, m, k, { head = 'bare', hand = 'fist', robe = 0, m2 = m } = {}) { super(R, m, k); this.ms = [m, m2]; this.trunk = this.joint(); this.add('trunk', this.trunk); this.neck = this.joint(0, 3.02, .05, this.trunk); this.head = this.add(head, this.neck, { m: m2 }); this.arms = [1, -1].map(s => { const a = this.joint(), f = this.joint(), h = this.joint(); this.add('arm', a, { mir: s < 0 }); this.add('fore', f, { mir: s < 0 }); this.add(hand, h, { mir: s < 0 }); return { s, a, f, h, t: V(s * 2.1, -1.2, .8), w: V(s * 2.1, -1.2, .8), e: V(), n: V(0, 0, 1) }; }); if (robe) this.robe = this.add('robe', this.joint(0, .2, 0), { m: robe === 1 ? m : robe }); this.lean = 0; this.tw = 0; this.nod = 0; this.look = 0; this.br = 0; }
  // the hand of one side goes to t (own units). n: which way its front looks
  put(i, t, n) { const A = this.arms[i]; A.t.copy(t); if (n) A.n.copy(n); }
  // from the world into its own units
  own(p, out = V()) { this.o.updateWorldMatrix(true, false); return out.copy(p).applyMatrix4(M.copy(this.o.matrixWorld).invert()); }
  pose(dt, sp = 9) { this.br += dt; const b = Math.sin(this.br * .9) * .012; this.trunk.rotation.set(this.lean + b, this.tw, 0); this.neck.rotation.set(this.nod - this.lean * .7 + b, this.look, 0); this.trunk.updateMatrix(); for (const A of this.arms) { A.w.lerp(A.t, 1 - Math.exp(-sp * dt)); const s = t2.set(A.s * 1.3, 2.55, 0).applyMatrix4(this.trunk.matrix).clone(), w = A.w.clone(), P = V(A.s * .9, -.25, -.7); bend(s, w, 2, 2, P, A.e); const l = w.distanceTo(A.e); if (l > 2.001) w.sub(A.e).multiplyScalar(2 / l).add(A.e); A.a.position.copy(s); hang(A.a, V().subVectors(A.e, s), V(0, 0, 1)); A.f.position.copy(A.e); const fd = V().subVectors(w, A.e); hang(A.f, fd, V(0, .2, 1)); A.h.position.copy(w); hang(A.h, A.down || fd, A.n); A.p = w; } }
  fist(i) { return this.at(this.arms[i].h, 0, -.7, 0); } eye() { return this.at(this.neck, 0, .62, .5); } }
