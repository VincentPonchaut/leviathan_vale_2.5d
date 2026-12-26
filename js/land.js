// The lie of the land. One field, in steps of two units; where it crosses a step there is a cliff. The eye (terrain.js) and
// his feet read the same grid.
import { G, clamp, lerp, ss, vn, fbm, rng, h2 } from './core.js';
export const STEP = 2, WATER = -.55, SEAZ = -125, SEAH = 56;
// the land that lies under him now: the vale, or one of the lands on the great ones (realm.js). Everybody who asks for the ground
// asks this one
export let X0 = -160, Z0 = -404, NX = 321, NZ = 549, BASE = 0, F = new Float32Array(NX * NZ), Gd = new Float32Array(NX * NZ), SM = new Uint8Array(NX * NZ), PA = new Float32Array(NX * NZ);
export const VALE = { X0, Z0, NX, NZ, BASE, F, Gd, SM, PA }; export let LAND = VALE;
export function setLand(l) { LAND = l; ({ X0, Z0, NX, NZ, BASE, F, Gd, SM, PA } = l); }
// an empty one. r: beyond this there is nothing to stand on
export const newLand = (x, z, r, base) => { const n = r * 2 + 1; return { X0: Math.round(x) - r, Z0: Math.round(z) - r, NX: n, NZ: n, BASE: base, F: new Float32Array(n * n), Gd: new Float32Array(n * n), SM: new Uint8Array(n * n), PA: new Float32Array(n * n), cx: Math.round(x), cz: Math.round(z), r }; };
const id = (i, j) => j * NX + i;
// the lands: middle, reach
export const LANDS = {
  hollow: { x: 8, z: 108, r: 34 }, tree: { x: 0, z: 2, r: 30 }, bell: { x: -106, z: -10, r: 36 }, rose: { x: 100, z: -14, r: 40 }, isles: { x: -80, z: -82, r: 33 },
  white: { x: 92, z: 78, r: 42 }, october: { x: -84, z: 78, r: 44 }, ember: { x: 104, z: -88, r: 27 }, gate: { x: 0, z: -106, r: 16 }, valley: { x: 0, z: 45, r: 40 } };
// and under the standing water: a reef, a wood of kelp, half a city, and past the edge the deep
export const SLANDS = { reef: { x: 6, z: -176, r: 34 }, kelp: { x: -96, z: -180, r: 42 }, under: { x: 92, z: -184, r: 36 } };
export const edgeZ = x => -248 + 9 * Math.sin(x / 31 + 1) + 4 * Math.sin(x / 12);
const D = (x, z, l, k = 1) => Math.hypot(x - l.x, (z - l.z) * k);
// ways: [x, z, level] points. Where the level changes the way is a slope, elsewhere it only wears the ground
export const WAYS = [
  [[8, 116, 6.5], [6, 104, 6.5], [0, 97, 6.5], [-6, 88, 5.5], [-3, 80, 4.5], [6, 73, 3.5], [8, 64, 2.5], [3, 52, 2.5], [0, 40, 2.5], [0, 33, 2.5], [0, 27, 3.5], [0, 19, 3.5]],
  [[3, 52, 2.5], [-16, 50, 2.5], [-36, 56, 2.5], [-54, 66, 2.5], [-72, 82, 2.5], [-84, 92, 2.5]],
  [[6, 60, 2.5], [26, 62, 2.5], [48, 66, 2.5], [66, 74, 2.5], [84, 78, 2.5]],
  [[-22, 8, 3.5], [-30, 8, 2.5], [-44, 4, 2.5], [-52, 0, 3.5], [-60, -3, 4.5], [-68, -4, 4.5], [-80, -6, 4.5], [-104, -8, 4.5]],
  [[22, 4, 3.5], [31, 4, 2.5], [46, 10, 2.5], [60, 12, 2.5], [72, 12, 2.5], [82, 10, 2.5]],
  [[0, -22, 3.5], [0, -31, 2.5], [-2, -40, 1.5], [-4, -52, 1.5], [-6, -66, 1.5], [-2, -80, 1.5], [0, -92, 1.5], [0, -100, 2.5], [0, -112, 2.5]],
  [[-4, -52, 1.5], [-20, -58, 1.5], [-34, -64, 2.5], [-46, -70, 2.5]],
  [[36, -44, 1.5], [54, -56, 1.5], [70, -68, 2.5], [84, -78, 2.5], [96, -84, 2.5]], [[-4, -52, 1.5], [14, -50, 1.5], [36, -44, 1.5]]];
export const RIVER = [[86, 4], [68, -4], [52, -16], [40, -27], [26, -36], [12, -41], [-6, -45.5], [-20, -50], [-26, -62], [-22, -76], [-16, -92], [-14, -104]];
const CREEK = [[-40, 30], [-34, 22], [-36, 12], [-33, -4], [-30, -20], [-26, -34], [-20, -50]];
export const segD = (x, z, P) => { let best = 1e9, bt = 0, bi = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = Math.sqrt(ex * ex + ez * ez); if (d < best) { best = d; bt = t; bi = i; } } return [best, bi, bt]; };
const BOX = WAYS.map(P => [Math.min(...P.map(q => q[0])), Math.max(...P.map(q => q[0])), Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[1]))]);
export const wayAt = (x, z) => { if (LAND.way) return LAND.way(x, z); let d = 1e9, l = 0, s = 0; for (let n = 0; n < WAYS.length; n++) { const P = WAYS[n], b = BOX[n], bx = x < b[0] ? b[0] - x : x > b[1] ? x - b[1] : 0, bz = z < b[2] ? b[2] - z : z > b[3] ? z - b[3] : 0; if (bx * bx + bz * bz > d * d) continue; const [q, i, t] = segD(x, z, P); if (q < d) { d = q; l = lerp(P[i][2], P[i + 1][2], t); s = P[i][2] !== P[i + 1][2] ? 1 : 0; } } return [d, l, s]; };
export const riverD = (x, z) => Math.min(segD(x, z, RIVER)[0], segD(x, z, CREEK)[0] + 1.6);
// round pools on the Rosewater Steps: x, z, radius, level of the step they lie on
export const POOLS = [[72, 21, 6.2, 2], [88, 19, 7.2, 2], [79, 6.5, 5.6, 3], [96, 5, 7.4, 3], [112, 9, 5.6, 3], [86, -8, 6.4, 4], [104, -10, 7.6, 4], [120, -7, 5.6, 4], [94, -23.5, 6.2, 5], [111, -26, 7.0, 5], [101, -39, 8.6, 6]];
export function regions(x, z) { if (LAND.regions) return LAND.regions(x, z); // how much of each land there is here
  const n = (fbm(x / 17 + 5, z / 17 + 9, 3) - .5) * 15, w = {}; for (const k in LANDS) { const l = LANDS[k]; w[k] = ss(l.r + 7, l.r - 7, D(x, z, l) + n); } w.sea = ss(SEAZ + 1, SEAZ - 1, z); for (const k in SLANDS) { const l = SLANDS[k]; w[k] = w.sea ? w.sea * ss(l.r + 8, l.r - 8, D(x, z, l) + n) * ss(-4, 10, z - edgeZ(x)) : 0; } w.deep = w.sea ? ss(4, 34, edgeZ(x) - z + n) : 0; return w; }
// heaps of coral, a channel of sand from the gate to the edge, a level place for the city; then the floor goes down in steps
function seabed(x, z, n1, n2) { const c = Math.abs(x); let f = 1.35 + n1 * 2.2 + n2 * .9, g = (fbm(x / 12, z / 12, 3) - .5) * 1.4; const put = (t, k, gk = .4) => { f = lerp(f, t, k); g = lerp(g, g * gk, k); };
  { const l = SLANDS.reef, k = ss(42, 26, D(x, z, l) + n1 * 20), h = fbm(x / 14 + 3, z / 14 + 60, 3); f += k * ss(.47, .74, h) * 5.6; }
  { const l = SLANDS.kelp, k = ss(48, 34, D(x, z, l)); f += k * (ss(.48, .70, fbm(x / 11 + 9, z / 11, 2)) * 2.3 - .5); }
  { const l = SLANDS.under, k = ss(38, 31, D(x, z, l) + n2 * 6); put(2.5, k, .12); }
  { const m = 5 * Math.sin(z / 23) * ss(-140, -175, z), k = ss(8.6, 5.2, Math.abs(x - m) + n2 * 4); put(.7, k, .2); g += k * .16 * Math.sin(z * 1.1 + 2 * n1); } // sand
  g += ss(-214, -224, z) * 2.2 * ss(13, 9, Math.hypot(x, z + 232)); f += ss(124, 150, c + n1 * 18) * 14;
  const e = edgeZ(x) + n1 * 14 - z; if (e > -8) { const k = ss(-4, 46, e); f = lerp(f, -17.4 + n1 * 3.2 + n2 * 1.1 + ss(.52, .74, fbm(x / 17 + 31, z / 17, 3)) * 4.2, k); g = lerp(g, g * .8, k); put(-17.5, k * ss(27, 20, Math.hypot(x, z + 344) + n2 * 5), .15); put(-17.5, k * ss(12, 8, Math.hypot(x, z + 384)), .1); f += k * ss(112, 146, c + n1 * 24) * 12; }
  return [clamp(f, -19.6, 13.4), g]; }
function field(x, z) {
  const n1 = fbm(x / 38 + 3.1, z / 38 - 2.2, 4) - .5, n2 = fbm(x / 9.5, z / 9.5 + 40, 3) - .5, w = regions(x, z); let f = 2.55 + n1 * 2.6 + n2 * .75, g = (fbm(x / 13 + 70, z / 13, 2) - .5) * .7;
  const put = (t, k, gk = .6) => { f = lerp(f, t, k); g = lerp(g, g * gk, k); };
  // rims to either side
  const side = Math.abs(x) + n1 * 22 + n2 * 5; f += ss(128, 158, side) * 9; f = lerp(f, Math.min(f, 6.5), ss(118, 130, z)); 
  // the high ledge in the south, coming down in broad steps towards the middle
  { const s = z + n1 * 18 + n2 * 6 - Math.abs(x - 6) * .16, k = ss(70, 40, Math.abs(x - 8) + n2 * 8); put(2.5 + ss(62, 70, s) + ss(72, 80, s) + ss(82, 90, s) + ss(91, 99, s), k * ss(56, 64, z), .7); }
  { const d = D(x, z, LANDS.tree) + n2 * 9; put(3.5, ss(31, 25, d), .3); }
  put(2.5 + n2 * 1.1, w.october * .92); { const d = Math.hypot(x + 86, (z - 92) * 1.35); put(2.5, ss(21, 15, d), .3); }
  // dunes
  { const k = w.white, u = x * .82 + z * .57 + 9 * fbm(x / 26, z / 26, 2); put(2.5, k); g = lerp(g, 1.35 * (Math.abs((u / 15 - Math.floor(u / 15)) * 2 - 1) ** 1.4 - .45) * (.6 + .8 * fbm(x / 30 + 8, z / 30, 2)), k * ss(18, 24, D(x, z, LANDS.white) + 4)); }
  // Bellhollow on its table, a gorge before it
  { const d = D(x, z, LANDS.bell) + n2 * 7; put(4.5, ss(37, 32, d), .12); const c = Math.abs(x + 63.5 + n1 * 7 + Math.sin(z * .11) * 2); const gz = ss(48, 40, Math.abs(z + 8)); put(4.5, ss(12, 7, Math.hypot(x + 55, (z + 2) * .8) + n2 * 4), .3); put(.5, ss(5.6, 3.4, c) * gz, .4); }
  // the steps rise to the north
  { const t = clamp(((x - 62) * .10 + (26 - z)) / 66), k = w.rose * ss(56, 64, x + n2 * 6); put(2.5 + 4.0 * t + n2 * .55 + .25 * Math.sin(x * .16 + z * .05), k, .25); }
  put(2.4 + n2 * 2.6 + 1.2 * ss(98, 122, x), w.ember, .4);
  // the hole under the Loose Isles
  { const d = D(x, z, LANDS.isles) + n1 * 16 + n2 * 9; put(.5, ss(32, 27.5, d), .4); }
  // water
  { const d = riverD(x, z) + n2 * 3.2; put(1.5, ss(9.5, 7, d) * (1 - w.rose * .9), .4); put(.5, ss(5.0, 3.4, d) * (1 - .9 * w.rose * ss(66, 70, x)), .4); }
  { const s = z + n1 * 26 + n2 * 7; put(1.5, ss(-78, -90, s), .3); put(.5, ss(-92, -99, s), .3); }
  { const d = Math.max(Math.abs(x) - 6.6 - n2 * 2, z + 91, -127 - z); put(z < -98 && z > -120.5 ? 2.5 : 1.5, ss(1.6, .4, d), .1); }
  // ways: they flatten a little, and slope where the level changes
  let sm = 0; const [wd, wl, wsl] = wayAt(x, z); { const k = ss(4.4, 2.6, wd) * (1 - ss(8.2, 6.4, riverD(x, z)) * ss(66, 60, x)); if (k > 0 && w.sea < .1) { f = lerp(f, wl, k); g *= 1 - .7 * k; } if (wd < 3.0 && wsl) sm = 1; }
  // behind the standing water: the bed of the sea
  if (w.sea > 0) { const k = w.sea, q = seabed(x, z, n1, n2); f = lerp(f, q[0], k); g = lerp(g, q[1], k); sm = 0; }
  // basins are pressed into their step
  for (const [px, pz, r, l] of POOLS) { const d = Math.hypot(x - px, z - pz) + n2 * .8; if (d < r + 3.5) { const y = l + .5; f = lerp(f, y, ss(r + 3.5, r + 1.2, d)); g = lerp(g, d < r ? -1.05 * ss(r, r - 1.6, d) : .16 * ss(r + 1.1, r + .2, d), ss(r + 2.4, r + 1.0, d)); } }
  return [w.sea > .5 ? clamp(f, -19.6, 13.4) : clamp(f, .5, 13.4), g, sm, ss(3.1, 1.5, wd + n2 * 2.4 + (fbm(x / 3, z / 3, 2) - .5) * 1.6)]; }
export function buildLand() {
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const r = field(X0 + i, Z0 + j), k = id(i, j); F[k] = r[0]; Gd[k] = r[1]; SM[k] = r[2]; PA[k] = r[3]; } }
// height of a step
export const Y = l => l * STEP - 2 + BASE;
// the ground at a place, exactly as it is drawn: two triangles to a cell
const Q = { f: 0, g: 0, sm: 0 };
export function at(x, z) { if (LAND.r && (x - LAND.cx) ** 2 + (z - LAND.cz) ** 2 > LAND.r * LAND.r) { Q.f = -300; Q.g = 0; Q.sm = 0; return Q; } let u = clamp(x - X0, 0, NX - 1.001), v = clamp(z - Z0, 0, NZ - 1.001); const i = u | 0, j = v | 0; u -= i; v -= j; const a = id(i, j), b = a + 1, c = a + NX, d = c + 1; let p, q, r, wp, wq, wr; if ((i + j) & 1) { if (u + v < 1) { p = a; q = b; r = c; wq = u; wr = v; } else { p = d; q = c; r = b; wq = 1 - u; wr = 1 - v; } } else if (u > v) { p = b; q = a; r = d; wq = 1 - u; wr = v; } else { p = c; q = d; r = a; wq = u; wr = 1 - v; }
  wp = 1 - wq - wr; Q.f = F[p] * wp + F[q] * wq + F[r] * wr; Q.g = Gd[p] * wp + Gd[q] * wq + Gd[r] * wr; Q.sm = SM[p] & SM[q] & SM[r]; return Q; }
export function H(x, z) { const q = at(x, z); return q.sm ? Y(q.f - .5) + q.g : Y(Math.floor(q.f)) + q.g; }
export const smoothF = (x, z) => at(x, z).f;
// which way is down, for the faces of cliffs
export function gradF(x, z) { const e = .8; const gx = at(x + e, z).f - at(x - e, z).f, gz = at(x, z + e).f - at(x, z - e).f, l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; }
export const waterAt = (x, z) => { if (LAND !== VALE) return LAND.water ? LAND.water(x, z) : -99; for (let i = 0; i < POOLS.length; i++) { const p = POOLS[i], a = x - p[0], b = z - p[1], r = p[2] + .3; if (a * a + b * b < r * r) return Y(p[3]) - .12; } if (z < SEAZ) return -99; const h = H(x, z); return h < WATER ? WATER : -99; };
// how level the place is all round, for planting and building
export const flat = (x, z, r) => { const y = H(x, z); let m = 0; for (let k = 0; k < 8; k++) m = Math.max(m, Math.abs(H(x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r) - y)); return m; };
// is this place under the standing water?
export const wetAt = p => p.z < SEAZ - .15 && p.y < SEAH - .35 && !(G.uSea.value.z > .5 && Math.abs(p.x) < G.uSea.value.z);
