// Numbers, noise and the values every shader shares.
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const TAU = Math.PI * 2;
export const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export const rng = s => { let a = (s * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fbm = (x, y, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * vn(x + i * 17.3, y - i * 9.1); t += a; a *= .5; x *= 2.03; y *= 2.03; } return s / t; };
export const PPU = 20;                       // picture pixels per unit of the world, for ground, plants and figures alike
// the light of whatever is in tune, and a paler one beside it. The numbers inside change with what he plays (songs.js)
export const TUNE = [2.7, 1.65, .5], TUNEB = [2.4, 2.1, 1.5];
export const tick = () => new Promise(r => setTimeout(r, 0));
const u = v => ({ value: v });
export const NL = 14;                        // lamps that can shine at once
// shared by all materials. uT is the world's clock (it stops when time is held), uR is his own
// flags for the next picture
export const NOW = { stale: 0 };
export const G = {
  uT: u(0), uR: u(0), uCam: u(V()), uSun: u(V(-.66, .64, .27).normalize()), uSunC: u(V(2.75, 2.35, 1.75)), uSkyC: u(V(.40, .56, .86)), uGndC: u(V(.30, .27, .22)),
  uFog: u(new THREE.Vector4(.42, .66, .92, .0030)), uFogH: u(new THREE.Vector4(.0, 7, .0, 0)), uSM: u(new THREE.Matrix4()), tSh: u(null), uShP: u(new THREE.Vector4(1 / 2048, 1, 80, 0)),
  uLP: u(Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 1))), uLC: u(Array.from({ length: NL }, () => V())), uLN: u(0), uLB: u(new THREE.Vector4()),
  tTile: u(null), tTileN: u(null), tTileH: u(null), tNoise: u(null), tMow: u(null), uUpk: u(0), uTwo: u(new THREE.Vector4()), uMowR: u(new THREE.Vector4(-160, -404, 321, 549)), uHero: u(V()), uSee: u(new THREE.Vector4(0, 0, 0, 0)), uHid: u(0), uSnow: u(0), uMw: u(0), uClf: u(new THREE.Vector4(1, 1, 1, 0)), uGrd: u(new THREE.Vector4(1, 1, 1, 0)), uOld: u(0), uHalf: u(new THREE.Vector4()), uHigh: u(0), uSkyA: u(V(.60, .80, .98)), uSkyB: u(V(.10, .30, .80)), uCldA: u(V(.52, .62, .86)), uCldB: u(V(1.12, 1.04, .96)), uDay: u(V(1, 1, 1)), uCutA: u(new THREE.Vector4()), uCutB: u(new THREE.Vector4()), uCutK: u(new THREE.Vector4()), uRt: u(V(1, 0, 0)), uUp: u(V(0, 1, 0)), uVS: u(1),
  uHold: u(new THREE.Vector4(0, 0, 0, 0)), uHoldR: u(0), // where time was stopped, and how far the stillness has spread
  uAimO: u(new THREE.Vector4(0, 0, 0, 0)), uAimN: u(V(0, 1, 0)), uAimD: u(V(0, 0, 1)), uAimK: u(new THREE.Vector4(0, 0, 0, 0)), // the line of the blade over the land
  uSea: u(new THREE.Vector4(-125, 56, 0, 0)), uSeaC: u(V(.016, .205, .47)), uTune: u(V(2.4, 1.7, .7)), uWind: u(new THREE.Vector4(1, .3, 1, 0)), uNight: u(0), tCau: u(null), uWet: u(0), uHi: u(0), uRes: u(new THREE.Vector4(1, 1, 1, 1)),
};
