// The companions who grew. Bodies of sixteen hundred metres that stand up out of the clouds; on each lies a land. They breathe,
// they turn their heads, and they have been doing nothing else for a very long time.
import * as THREE from 'three';
import { G, V, clamp, damp } from './core.js';
import { mat } from './render.js';
import { CU, FAR } from './clouds.js';
export const SC = 100, FLOOR = 1000; let D = null, got = null;
export const loadTitans = () => got ||= import('./titanbin.js').then(m => { const s = atob(m.BIN), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); D = { b: u.buffer, T: m.T }; return D; });
const TRI = `vec4 tri(float L,vec3 r,vec3 n,out vec3 k){ vec3 a=abs(n); vec2 uv; vec3 tx,ty; if(a.y>a.x&&a.y>a.z){ uv=r.xz; tx=vec3(1.,0.,0.); ty=vec3(0.,0.,1.); } else if(a.x>a.z){ uv=r.zy; tx=vec3(0.,0.,1.); ty=vec3(0.,1.,0.); } else { uv=r.xy; tx=vec3(1.,0.,0.); ty=vec3(0.,1.,0.); } vec4 m=tileN(L,uv); k=tx*m.x+ty*m.y; return tile(L,uv); }\n`;
const VT = `in vec4 position; in vec4 aN; uniform vec4 uHd,uAn,uTw; uniform vec3 uHp; out vec3 vP; out vec3 vN; out vec3 vL; out vec2 vA; void main(){ vec3 p=position.xyz*uTw.x; vec3 n=normalize(aN.xyz); float w=position.w; vL=p; float br=sin(uT*.42+uTw.z)*.045*uTw.y; float away=smoothstep(uAn.w*1.05,uAn.w*2.1,distance(p,uAn.xyz)); p+=n*br*away*smoothstep(.5,3.5,p.y);
 { float a=uHd.x*w,b=uHd.y*w; vec3 q=p-uHp; float c=cos(a),s=sin(a); q.xz=vec2(q.x*c+q.z*s,-q.x*s+q.z*c); n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c); c=cos(b); s=sin(b); q.yz=vec2(q.y*c-q.z*s,q.y*s+q.z*c); n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); p=uHp+q; }
 vec4 W=modelMatrix*vec4(p*100.,1.); vP=W.xyz; vN=mat3(modelMatrix)*n; vA=vec2(aN.w,w); gl_Position=projectionMatrix*viewMatrix*W; }`;
// skin: rock seen at every distance with pixels of the same size on the screen. uKi: moss, snow, fire in the cracks, gold
const FT = FAR + TRI + `in vec3 vP; in vec3 vN; in vec3 vL; in vec2 vA; uniform vec4 uKi; uniform vec3 uTa,uTb,uTm,uTg; float nz(vec3 p,vec3 n){ vec3 a=abs(n); return a.y>a.x&&a.y>a.z?texture(tNoise,p.xz).r:a.x>a.z?texture(tNoise,p.zy).g:texture(tNoise,p.xy).b; }
void main(){ vec3 n=normalize(vN),k,k2; float L=distance(vP,uCam); 
#ifdef DEPTH
 o0=vec4(1.);
#else
 float lv=max(0.,log2(L/70.)),l0=floor(lv),f=smoothstep(.3,.7,fract(lv)); float s0=6.4*exp2(l0); vec4 t=tri(3.,vP/s0,n,k),t2=tri(3.,vP/(s0*2.)+.37,n,k2); t=mix(t,t2,f); k=mix(k,k2,f); float q=exp2(floor(max(0.,log2(L/160.)))); vec3 sp=floor(vP/q*2.)*q*.5; float a=nz(sp*.0021,n),b=nz(sp*.0093+.3,n),c1=nz(sp*.034+.1,n);
 vec3 al=mix(uTa,uTb,sat(.15+.62*lin(t.rgb).g*3.2*.5+.55*(a-.35)+.25*(b-.5))); al*=.82+.36*texture(tNoise,vec2(sp.y*.0062+a*.10,.3)).r; float ck=smoothstep(.055,.0,abs(b-.50)+.05*(c1-.5)); al*=1.-.55*ck; vec3 n0=n; n=normalize(n+k*.75+(vec3(b,a,c1)-.5)*.35);
 float up=n0.y*.8+(a-.5)*.75+(b-.5)*.5; float mo=smoothstep(.44,.52,up)*uKi.x; vec3 mc=mix(uTm*.22,uTm,sat(.25+t.r*.9+(c1-.5)*.9)); al=mix(al,mc,mo); float sn=smoothstep(.12,.30,n0.y*.75+(a-.5)*.7+.10)*uKi.y; al=mix(al,vec3(.52,.60,.74)*(.8+.4*c1),sn);
 float go=uKi.w*smoothstep(.55,.62,.35*a+.45*vA.y+.25*b+.10); al=mix(al,vec3(.95,.58,.14)*(.5+.9*t.r),go); float ao=mix(.22,1.,vA.x); vec3 vw=normalize(uCam-vP); float d=max(dot(n,uSun),0.); d*=smoothstep(.12,.55,vA.x+.25); float up2=n.y*.5+.5; vec3 c=al*(mix(uGndC*1.3+uCldA*.25,uSkyC*1.15,up2)*ao+uSunC*d); c+=al*uSkyC*.35*pow(1.-sat(dot(vw,n0)),3.); if(go>.1){ vec3 h=normalize(uSun+vw); c+=uSunC*vec3(1.,.7,.3)*pow(sat(dot(n,h)),30.)*.8*go; }
 float fi=uKi.z*ck*smoothstep(.52,.40,a)*(1.-mo); c+=uTg*fi*(1.6+1.2*sin(uT*.8+a*30.)); { float ey=vA.y*uKi.z; }
 c=aimLine(vP,c); o0=vec4(deep(c,vP,.8),1.);
#endif
}`;
export const KIND = { // dark, light, moss, glow | moss, snow, fire, gold | how much it breathes
  pride: { a: [.16, .15, .20], b: [.62, .56, .50], m: [.42, .56, .14], g: [2.4, 1.6, .5], k: [.75, .0, 0, .55], br: .6 },
  envy: { a: [.05, .13, .14], b: [.30, .50, .44], m: [.30, .66, .30], g: [.4, 2, 1.2], k: [1, 0, .12, 0], br: 1.2 },
  wrath: { a: [.045, .03, .04], b: [.30, .17, .15], m: [.22, .10, .05], g: [3.4, .75, .10], k: [.35, 0, 1, 0], br: 1.6 },
  sloth: { a: [.17, .20, .28], b: [.46, .50, .58], m: [.4, .45, .4], g: [.5, .9, 2], k: [.2, 1, 0, 0], br: 2.4 },
  cling: { a: [.11, .08, .13], b: [.50, .38, .42], m: [.40, .52, .16], g: [2.4, .5, .9], k: [.9, 0, .10, 0], br: 1.0 },
  vanity: { a: [.24, .20, .24], b: [.84, .74, .68], m: [.72, .36, .46], g: [2.6, .9, 1.6], k: [.55, 0, 0, .8], br: .7 },
  greed: { a: [.02, .015, .03], b: [.17, .10, .16], m: [.10, .05, .10], g: [3.2, 1.7, .35], k: [.15, 0, .7, .6], br: 1.8 } };
export class Titan { constructor(scene, id, x, z, yaw) { const h = D.T[id], b = D.b, K = KIND[id]; this.id = id; this.p = V(x, FLOOR, z); this.yaw = yaw; this.e = h.e; const P = new THREE.BufferAttribute(new Int16Array(b, h.p, h.v * 4), 4, true), N = new THREE.BufferAttribute(new Int8Array(b, h.n, h.v * 4), 4, true); this.L = h.i.map(([o, n]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('aN', N); g.setIndex(new THREE.BufferAttribute(h.w === 2 ? new Uint16Array(b, o, n) : new Uint32Array(b, o, n), 1)); g.boundingSphere = new THREE.Sphere(V(), h.s * SC * 1.8); return g; });
    const u = this.u = { uHd: { value: new THREE.Vector4() }, uAn: { value: new THREE.Vector4(...h.at, h.r) }, uTw: { value: new THREE.Vector4(h.s, K.br, x * .01, 0) }, uHp: { value: V(...h.head) }, uKi: { value: new THREE.Vector4(...K.k) }, uTa: { value: V(...K.a) }, uTb: { value: V(...K.b) }, uTm: { value: V(...K.m) }, uTg: { value: V(...K.g) } }; const m = this.m = new THREE.Mesh(this.L[0], mat({ vert: VT, frag: FT, uniforms: { ...CU, ...u } })); m.position.copy(this.p); m.rotation.y = yaw; m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.userData.noShadow = true; m.renderOrder = 4; m.visible = false; scene.add(m); const w = q => V(...q).multiplyScalar(SC).applyAxisAngle(V(0, 1, 0), yaw).add(this.p); this.at = w(h.at); this.r = h.r * SC; this.head = w(h.head); this.hy = 0; this.hp = 0; }
  // turns its head slowly towards a place, and never far
  look(q, dt, k = 1) { const d = q ? V().subVectors(q, this.head) : null; let a = 0, b = 0; if (d) { a = Math.atan2(d.x, d.z) - this.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const base = this.id === 'envy' ? 1.05 : this.id === 'wrath' ? -2.25 : 0; a = Math.atan2(Math.sin(a - base), Math.cos(a - base)); b = -Math.atan2(d.y, Math.hypot(d.x, d.z)); a = clamp(a, -.42, .42) * k; b = clamp(b, -.16, .22) * k; } this.hy = damp(this.hy, a, .25, dt); this.hp = damp(this.hp, b, .25, dt); this.u.uHd.value.x = this.hy + .025 * Math.sin(G.uT.value * .11 + this.p.x); this.u.uHd.value.y = this.hp + .018 * Math.sin(G.uT.value * .17 + this.p.z); }
  show(v) { this.m.visible = v; }
  lod(cam, H) { const f = H / (2 * Math.tan(cam.fov * Math.PI / 360)) / 1.6, d = Math.max(60, cam.position.distanceTo(this.at) - 420), g = this.L[this.e[2] * SC * f < d ? 2 : this.e[1] * SC * f < d ? 1 : 0]; if (this.m.geometry !== g) this.m.geometry = g; this.m.userData.d = d | 0; } }
