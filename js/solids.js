// Everything made of stone, wood or gold is a handful of convex pieces. That is what lets one plane cut it: each piece
// comes apart in two, closed again where the blade went through.
import * as THREE from 'three';
import { G, V, clamp, lerp, ss, rng, TAU, vn, NOW } from './core.js';
import { X0, Z0, H } from './land.js';
import { mat } from './render.js';
import { LAYER as L } from './terrain.js';
import { GRASSC } from './terrain.js';
import { Flock, weld } from './flock.js';

// ---- pieces. A corner is [x, y, z, u, v, nx, ny, nz]; a face is { p: corners, m: tile }; a piece is { F: faces }
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const T = 6.4;
export const faceN = f => { const a = f.p[0]; let n = [0, 0, 0]; for (let i = 1; i < f.p.length - 1; i++) { const b = f.p[i], c = f.p[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n[0] += u[1] * v[2] - u[2] * v[1]; n[1] += u[2] * v[0] - u[0] * v[2]; n[2] += u[0] * v[1] - u[1] * v[0]; } return nrm(n); };
const flatUV = (f, o = 0) => { const n = faceN(f), up = Math.abs(n[1]) > .8 ? [0, 0, -1] : [0, 1, 0]; const t = nrm([up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]]), b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; for (const c of f.p) { c[3] = (c[0] * t[0] + c[1] * t[1] + c[2] * t[2]) / T + o; c[4] = (c[0] * b[0] + c[1] * b[1] + c[2] * b[2]) / T + o * .7; c[5] = n[0]; c[6] = n[1]; c[7] = n[2]; } return f; };
// a turned piece: n sides, radius r0 below and r1 above
export function turn(n, r0, r1, y0, y1, m, { cap = m, sq = 1, smooth = true, x = 0, z = 0, x1 = x, z1 = z, a0 = 0, uo = 0, top = 1, bottom = 1 } = {}) { const F = [], P = (i, r, y, cx, cz) => { const a = a0 + i / n * TAU; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * sq]; }, sl = (r0 - r1) / Math.max(.01, y1 - y0), rm = Math.max(1, Math.round((r0 + r1) / 2 * TAU / T)); for (let i = 0; i < n; i++) { const c = [[i, r0, y0, x, z, 0], [i, r1, y1, x1, z1, 1], [i + 1, r1, y1, x1, z1, 1], [i + 1, r0, y0, x, z, 0]].map(([k, r, y, cx, cz]) => { const q = P(k, r, y, cx, cz), a = smooth ? a0 + k / n * TAU : a0 + (i + .5) / n * TAU, e = nrm([Math.cos(a), sl, Math.sin(a) / sq]); return [q[0], q[1], q[2], k / n * rm + uo, y / T + uo * .37, e[0], e[1], e[2]]; }); F.push({ p: c, m }); } const ring = (r, y, cx, cz, up) => { const p = []; for (let i = 0; i < n; i++) { const q = P(up ? n - i : i, r, y, cx, cz); p.push([...q, 0, 0, 0, 0, 0]); } return flatUV({ p, m: cap }, uo); }; if (r1 > .02 && top) F.push(ring(r1, y1, x1, z1, true)); if (r0 > .02 && bottom) F.push(ring(r0, y0, x, z, false)); return { F }; }
export function box(w, h, d, m, { x = 0, y = 0, z = 0, uo = 0, cap = m, tx = 0 } = {}) { const a = w / 2, b = d / 2, q = tx; const p = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-a + q, h, -b + q], [a - q, h, -b + q], [a - q, h, b - q], [-a + q, h, b - q]].map(c => [c[0] + x, c[1] + y, c[2] + z]); const F = [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4], [0, 1, 2, 3]].map((i, k) => flatUV({ p: i.map(j => [...p[j], 0, 0, 0, 0, 0]), m: k > 3 ? cap : m }, uo)); return { F }; }
// one plane: what lies on the far side of n·p = d stays, the rest goes; with the open side closed
export function half(part, n, d, m, side = 1) { const F = [], E = [], e = 1e-4; for (const f of part.F) { const o = []; const s = f.p.map(c => (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] - d) * side); for (let i = 0; i < f.p.length; i++) { const j = (i + 1) % f.p.length, a = s[i], b = s[j]; if (a >= -e) o.push(f.p[i]); if (a > e && b < -e || a < -e && b > e) { const t = a / (a - b), c = f.p[i].map((v, k) => v + (f.p[j][k] - v) * t); o.push(c); } } if (o.length > 2) { F.push({ p: o, m: f.m, g: f.g }); for (const c of o) if (Math.abs(c[0] * n[0] + c[1] * n[1] + c[2] * n[2] - d) < 2e-4) E.push(c); } }
  if (!F.length) return null; if (E.length > 2) { const c = [0, 0, 0]; for (const p of E) for (let k = 0; k < 3; k++) c[k] += p[k] / E.length; const nn = n.map(v => -v * side), u = nrm(Math.abs(nn[1]) < .9 ? [nn[2], 0, -nn[0]] : [1, 0, 0]), v = [nn[1] * u[2] - nn[2] * u[1], nn[2] * u[0] - nn[0] * u[2], nn[0] * u[1] - nn[1] * u[0]]; const A = E.map(p => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; return [Math.atan2(x * v[0] + y * v[1] + z * v[2], x * u[0] + y * u[1] + z * u[2]), p]; }).sort((a, b) => a[0] - b[0]); const o = []; for (const [a, p] of A) if (!o.length || Math.hypot(p[0] - o[o.length - 1][0], p[1] - o[o.length - 1][1], p[2] - o[o.length - 1][2]) > 1e-3) o.push([p[0], p[1], p[2], 0, 0, 0, 0, 0]); if (o.length > 2) F.push(flatUV({ p: o, m, g: 1 })); } return { F }; }
export const slice = (parts, n, d, m) => { const A = [], B = []; for (const p of parts) { let lo = 1e9, hi = -1e9; for (const f of p.F) for (const c of f.p) { const s = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] - d; lo = Math.min(lo, s); hi = Math.max(hi, s); } if (lo >= -.01) A.push(p); else if (hi <= .01) B.push(p); else { const q = m ?? (p.F[0].m === L.barkred || p.F[0].m === L.barkpale || p.F[0].m === L.planks ? L.heart : L.agate); const a = half(p, n, d, q, 1), b = half(p, n, d, q, -1); if (a) A.push(a); if (b) B.push(b); } } return [A, B]; };
// a rock: a block struck a dozen times
export function rock(r, w, h, d, m, k = 11) { let p = box(w, h, d, m, { uo: r() }); for (let i = 0; i < k; i++) { const a = r() * TAU, y = i < k * .7 ? -.1 + r() * .9 : .7 + r() * .5, n = nrm([Math.cos(a), y, Math.sin(a)]); const s = Math.abs(n[0]) * w / 2 + Math.abs(n[2]) * d / 2 + Math.max(0, n[1]) * h; p = half(p, n, s * (.60 + .24 * r()), m, -1) || p; } for (const f of p.F) { f.g = 0; } p.F.forEach(f => flatUV(f, r())); return p; }
export const move = (parts, M) => { const v = V(), N = new THREE.Matrix3().getNormalMatrix(M); return parts.map(p => ({ F: p.F.map(f => ({ m: f.m, g: f.g, p: f.p.map(c => { v.set(c[0], c[1], c[2]).applyMatrix4(M); const a = [v.x, v.y, v.z, c[3], c[4]]; v.set(c[5], c[6], c[7]).applyMatrix3(N).normalize(); return [...a, v.x, v.y, v.z]; }) })) })); };
export const M4 = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : s);
export const planesOf = p => p.F.map(f => { const n = faceN(f), c = f.p[0]; return [n[0], n[1], n[2], n[0] * c[0] + n[1] * c[1] + n[2] * c[2]]; });
export const boundsOf = parts => { const b = new THREE.Box3(), v = V(); for (const p of parts) for (const f of p.F) for (const c of f.p) b.expandByPoint(v.set(c[0], c[1], c[2])); return b; };

// ---- one look for all of it
const VERT = /* glsl */`in vec3 position; in vec4 aN; in vec2 aU; in vec4 aM; out vec3 vP; out vec3 vN; out vec2 vU; flat out float vL; out vec3 vM; 
#ifdef PIECE
out vec3 vR;
#endif
#ifdef RUB
in float aI; uniform highp sampler2D tPc; flat out vec3 vHG; vec3 rq(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
#endif
void main(){
#ifdef RUB
int sl=int(aI+.5); vec4 q0=texelFetch(tPc,ivec2(0,sl),0),q1=texelFetch(tPc,ivec2(1,sl),0); vec4 w=vec4(rq(q0,position)+q1.xyz,1.); vHG=vec3(q1.w,texelFetch(tPc,ivec2(3,sl),0).xy); vN=rq(q0,aN.xyz); vP=w.xyz;
#else
vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*aN.xyz;
#endif
 vU=aU; vL=floor(aM.x*255.+.5); vM=aM.yzw; 
#ifdef PIECE
vR=position;
#endif
gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = GRASSC + /* glsl */`in vec3 vP; in vec3 vN; in vec2 vU; flat in float vL; in vec3 vM; // shade, moss, glow
#ifdef PIECE
in vec3 vR; // heat of the cut; x: how far it has gone
#ifdef RUB
flat in vec3 vHG;
#define uHot vHG
#define GONE vHG.y
#else
uniform vec4 uHot,uGo;
#define GONE uGo.x
#endif
#endif
void main(){ see(vP,1.);
#ifdef PIECE
 if(GONE>0.&&h21(floor(vR.xy*9.)+floor(vR.z*9.)*7.)<GONE)discard;
#endif
#ifdef DEPTH
 o0=vec4(1.);
#else
 vec3 n0=normalize(vN),n=n0; vec4 t=tile(vL,vU),k=tileN(vL,vU); vec3 al=lin(t.rgb); if(uClf.w>0.&&vL>2.5&&vL<3.5)al=mix(al,uClf.rgb*(.30+dot(al,vec3(.9,.9,.6))),uClf.w); vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 ux=dFdx(vU),uy=dFdy(vU); vec3 a=cross(dy,n0),b=cross(n0,dx); vec3 tx=a*ux.x+b*uy.x,ty=a*ux.y+b*uy.y; float iv=inversesqrt(max(max(dot(tx,tx),dot(ty,ty)),1e-12)); n=normalize(n0+(tx*k.x+ty*k.y)*iv*.85); 
 float ao=vM.x; al*=mix(.80,1.12,texture(tNoise,vP.xz*.03+vP.y*.05).r); float em=k.w;
 float mo=smoothstep(.50,.62,texture(tNoise,(floor(vP.xz*PPU)+floor(vP.y*PPU)*vec2(.83,1.27)+.5)/210.).r*.95+n0.y*.31-.19)*mix(.8,1.,vM.y)*step(.01,vM.y); if(mo>.01){ float v=t.r*.4+.25*texture(tNoise,floor(vP.xz*PPU)/90.).r+.2; al=mix(al,grassC(v,vec3(.012,.085,.060),vec3(.30,.50,.08)),step(.5,mo)); em*=1.-step(.5,mo); }
 #ifdef PIECE
 float cap=step(.5,vM.z); vec3 hot=vec3(1.7,.42,.09)*uHot.x*cap*(.5+1.2*t.g);
 #else
 vec3 hot=vec3(0.);
 #endif
 vec3 c=shade(al,n,vP,ao,k.z*(1.-mo),em,.0)+hot; c=aimLine(vP,c); if(uHi>0.&&uAimK.x>0.){ } c=air(c,vP); o0=vec4(c,1.);
#endif
}`;
export const solidMat = mat({ vert: VERT, frag: FRAG });
export const rubMat = tPc => mat({ vert: VERT, frag: FRAG, defines: { PIECE: 1, RUB: 1 }, uniforms: { tPc } });
const wallMat = mat({ vert: VERT, frag: FRAG });
export const pieceMat = u => mat({ vert: VERT, frag: FRAG, defines: { PIECE: 1 }, uniforms: u });
export function meshOf(parts, { ao = null, moss = 0, off = [0, 0, 0] } = {}) { let nv = 0, ni = 0; for (const p of parts) for (const f of p.F) { nv += f.p.length; ni += (f.p.length - 2) * 3; } const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Float32Array(nv * 2), M = new Uint8Array(nv * 4), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); let v = 0, q = 0; for (const p of parts) for (const f of p.F) { const o = v; for (const c of f.p) { P[v * 3] = c[0] - off[0]; P[v * 3 + 1] = c[1] - off[1]; P[v * 3 + 2] = c[2] - off[2]; for (let k = 0; k < 3; k++) N[v * 4 + k] = c[5 + k] * 127; U[v * 2] = c[3]; U[v * 2 + 1] = c[4]; M[v * 4] = f.m; M[v * 4 + 1] = clamp(ao ? ao(c, f) : 1) * 255; M[v * 4 + 2] = (f.g ? 0 : (p.moss ?? moss)) * 255; M[v * 4 + 3] = f.g ? 255 : 0; v++; } for (let i = 1; i < f.p.length - 1; i++) { I[q++] = o; I[q++] = o + i; I[q++] = o + i + 1; } } return { P, N, U, M, I, nv, ni }; }
export const geoOf = d => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(d.N, 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(d.U, 2)); g.setAttribute('aM', new THREE.BufferAttribute(d.M, 4, true)); g.setIndex(new THREE.BufferAttribute(d.I, 1)); return g; };

// ---- what can be stood on, bumped into and climbed
const CS = 8, hash = new Map(), key = (i, j) => i * 4096 + j;
export const bodies = new Set(); // things that move: { top(x, z, y), push(p, r, y0, y1, out), box }
function reg(s) { const b = s.b, a0 = Math.floor(b.min.x / CS), a1 = Math.floor(b.max.x / CS), c0 = Math.floor(b.min.z / CS), c1 = Math.floor(b.max.z / CS); for (let i = a0; i <= a1; i++) for (let j = c0; j <= c1; j++) { const k = key(i + 512, j + 512); let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(s); } }
export const nearSolids = (x, z) => hash.get(key(Math.floor(x / CS) + 512, Math.floor(z / CS) + 512)) || [];
export class Convex { constructor(pl, b, own) { this.pl = pl; this.b = b; this.own = own; this.off = false; }
  span(x, z) { const m = this.b; if (x < m.min.x || x > m.max.x || z < m.min.z || z > m.max.z) return null; let lo = -1e9, hi = 1e9; for (const [a, b, c, d] of this.pl) { const e = d - a * x - c * z; if (b > 1e-4) hi = Math.min(hi, e / b); else if (b < -1e-4) lo = Math.max(lo, e / b); else if (e < 0) return null; } return hi > lo ? [lo, hi] : null; }
  dist(x, y, z) { let s = -1e9, k = null; for (const p of this.pl) { const e = p[0] * x + p[1] * y + p[2] * z - p[3]; if (e > s) { s = e; k = p; } } return [s, k]; } }
export class Cyl { constructor(x, z, r, y0, y1, own) { this.x = x; this.z = z; this.r = r; this.y0 = y0; this.y1 = y1; this.own = own; this.off = false; this.b = new THREE.Box3(V(x - r, y0, z - r), V(x + r, y1, z + r)); }
  span(x, z) { return Math.hypot(x - this.x, z - this.z) < this.r ? [this.y0, this.y1] : null; }
  dist(x, y, z) { const dx = x - this.x, dz = z - this.z, q = Math.hypot(dx, dz) || 1e-3; if (y > this.y1) return [y - this.y1, [0, 1, 0]]; return [q - this.r, [dx / q, 0, dz / q]]; } }
export const addShape = s => { reg(s); return s; };
export const dropShape = s => { const b = s.b, a0 = Math.floor(b.min.x / CS), a1 = Math.floor(b.max.x / CS), c0 = Math.floor(b.min.z / CS), c1 = Math.floor(b.max.z / CS); for (let i = a0; i <= a1; i++) for (let j = c0; j <= c1; j++) { const k = key(i + 512, j + 512), l = hash.get(k), n = l ? l.indexOf(s) : -1; if (n >= 0) l.splice(n, 1); } };

// ---- props: grouped by country square, each remembers where its triangles are, so that it can be taken out and put back
export class Props {
  constructor(scene) { this.scene = scene; this.all = []; this.cells = new Map(); }
  // gen: () => parts, in world coordinates. o: { kind, cut, note, moss, hit: 'cyl' | 'hull' | 'none', r }
  add(gen, o = {}) { const parts = gen(), b = boundsOf(parts), c = b.getCenter(V()), p = { gen, ...o, b, c, size: b.getSize(V()).length(), id: this.all.length, up: true }; this.all.push(p); if (o.hit !== 'none') { p.shapes = o.hit === 'cyl' ? [addShape(new Cyl(o.x, o.z, o.r, b.min.y, o.top ?? b.max.y, p))] : parts.map(q => addShape(new Convex(planesOf(q), boundsOf([q]), p))); } const k = Math.floor((c.x - X0) / 32) * 64 + Math.floor((c.z - Z0) / 32); let l = this.cells.get(k); if (!l) this.cells.set(k, l = []); l.push([p, parts]); return p; }
  build() { const parts = []; for (const [k, l] of this.cells) { let nv = 0, ni = 0; const D = l.map(([p, parts]) => { const d = meshOf(parts, { moss: p.moss || 0, ao: (c, f) => { const g = c[1] - H(c[0], c[2]); return lerp(p.shade ?? .55, 1, ss(-.1, 1.5, g)) * (p.aoK ? p.aoK(c) : 1); } }); nv += d.nv; ni += d.ni; return d; }); const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Float32Array(nv * 2), M = new Uint8Array(nv * 4), I = new Uint32Array(ni); let v = 0, i = 0; D.forEach((d, n) => { P.set(d.P, v * 3); N.set(d.N, v * 4); U.set(d.U, v * 2); M.set(d.M, v * 4); for (let q = 0; q < d.ni; q++) I[i + q] = d.I[q] + v; const p = l[n][0]; p.i0 = i; p.in = d.ni; v += d.nv; i += d.ni; }); const b = new THREE.Box3(), c = V(); for (let q = 0; q < nv; q++) b.expandByPoint(c.set(P[q * 3], P[q * 3 + 1], P[q * 3 + 2])); const sp = b.getBoundingSphere(new THREE.Sphere()); parts.push({ a: { position: P, aN: N, aU: U, aM: M }, i: [I], c: sp.center, r: sp.radius, l }); } const { g, items } = weld(parts, [['position', 3], ['aN', 4, true], ['aU', 2], ['aM', 4, true]]); for (const t of items) for (const [p] of t.p.l) p.i0 += t.s[0]; this.I = g.index; this.I0 = g.index.array.slice(); this.flocks = [new Flock(this.scene, g, wallMat, items, { order: 0, rings: [26, 1e9], step: 8 })]; this.cells.clear(); }
  show(p, on) { if (p.up === on) return; p.up = on; NOW.stale = 2; const a = this.I, s = this.I0; if (on) a.array.set(s.subarray(p.i0, p.i0 + p.in), p.i0); else a.array.fill(0, p.i0, p.i0 + p.in); a.addUpdateRange(p.i0, p.in); a.needsUpdate = true; for (const q of p.shapes || []) q.off = !on; p.onShow?.(on); } }
