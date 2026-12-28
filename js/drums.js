// The drums. With the other instruments the long line is what counts, and a quick cut is only a quick cut. With these every quick cut on a beat,
// or on the half of one, is a stroke of the drum: it sounds exactly when the music says so, eight of them in a row are a phrase, and on the snare (the
// second and the fourth) it brings with it what otherwise only the long line does.
import { V, TUNE, TUNEB, clamp } from './core.js';
import { SONGS } from './songs.js';
// what is struck on the one, on the snare, and between them
const WHICH = { snare: [3, 0, 1], stomp: [0, 2, 1], taiko: [0, 3, 1], darb: [0, 1, 2], heart: [0, 1, 1], chip: [0, 1, 2], vinyl: [3, 0, 1] };
export const isDrum = S => !!SONGS[S.rhythm.id]?.tap;
// the grid he plays on. Where it is quiet it begins with his first stroke
export class Drum { constructor(S) { this.S = S; this.n = 0; this.last = -9; this.t = -9; this.k = 0; this.v0 = null; }
  grid(rt = this.S.mt) { const S = this.S, B = S.band, b = B?.beat(rt); if (b) { const T = S.rhythm.tune, x = (rt - B.t0) / b.u, per = T ? T.B * T.u / b.u : (S.rhythm.music.pat.reduce((a, q) => a + q, 0) * S.rhythm.music.u) / b.u; return this.at(x, b.u, Math.max(1, Math.round(per))); } const D = SONGS[S.rhythm.id]; let u = D.u * 2; while (u < .30) u *= 2; if (this.v0 === null || S.mt - this.t > 2.4) this.v0 = S.mt; return this.at((rt - this.v0) / u, u, 8); }
  // h: the nearest half beat. Two beats are one count of the drummer where they go by quickly
  at(x, u, per) { const h = Math.round(x * 2) / 2, q = u < .52 ? 2 : 1, c = (((h / q) % 4) + 4) % 4, tri = per % 3 === 0 && per % 4 !== 0, back = tri ? h % 3 === 0 ? 0 : h % 3 === 2 || h % 3 === -1 : c === 1 || c === 3; return { n: Math.round(h * 2), h, u, err: Math.abs(x - h) * u, early: (h - x) * u, half: h % 1 !== 0, back: !!back && h % 1 === 0, x }; }
  // he has struck. Was it on it?
  hit() { const S = this.S, g = this.grid(S.mt - .008), ok = S.cheat.tune || g.err < clamp(S.opt.timing * .5, .045, Math.min(.085, g.u * .19)); return ok ? g : null; }
  // b: what hit() has said, or nothing. The drum sounds in the moment he presses, and on the beat itself if he was a little early
  sound(b) { const S = this.S, W = WHICH[S.rhythm.id] || [0, 1, 2], i = b ? b.back ? W[1] : b.half ? W[2] : W[0] : W[2], v = b ? b.back ? 1.15 : b.half ? .62 : .95 : .42; S.hand.cut(i, v, 0, 0, b ? clamp(b.early - (S.band.sh || 0) - (S.band.wob || 0), 0, .09) : 0); this.k = 1; }
  // and then it strikes
  play(b) { const S = this.S, id = S.rhythm.id; this.k = 1; if (!b) { this.n = 0; this.t = S.mt; return 0; } this.n = b.n > this.last && b.n - this.last <= 5 ? this.n + 1 : 1; this.last = b.n; this.t = S.mt; S.chaos.soothe(.012); const h = S.hero.p; if (!b.half) S.lines.ring(V(h.x, h.y + .12, h.z), .6, b.back ? 5.4 : 3.0, b.back ? .42 : .3, b.back ? TUNE : TUNEB, { w: b.back ? .13 : .08 });
    if (b.back) { S.shake(.10); const P = S.blade.plane(); S.powers.small({ O: P.O, D: P.D, X: P.X, N: P.N, L: 24, w0: 1, w1: .4 }); }
    if (this.n >= 8 && S.rt - (this.pw ?? -9) > 2.4) { this.pw = S.rt; this.n = 0; this.all = S.rt; S.rhythm.full = (S.rhythm.full || 0) + 1; S.chaos.after.push([Math.max(.02, b.early), () => S.powers.finish(id, 'tap')]); } return this.n; }
  // a ring that closes round his feet, and is there when the snare is. Only while he plays
  step(rdt) { const S = this.S, h = S.hero; this.k = Math.max(0, this.k - rdt / 5); if (this.k <= 0 || !isDrum(S) || S.lock || S.hold.on || h.mode === 'climb' || h.mode === 'swim') return; const g = this.grid(), al = Math.min(1, this.k * 3) * .8, q = g.u < .52 ? 2 : 1, c = (((g.x / q) % 2) + 2) % 2, z = c < 1 ? 1 - c : 2 - c + (c > 1.12 ? 0 : -1); const y = h.p.y + .10, r = .85 + 2.6 * Math.max(0, z); S.lines.hoop(V(h.p.x, y, h.p.z), .85, .05, TUNEB, al * .55, 0); if (z > 0 && z < 1.0) S.lines.hoop(V(h.p.x, y, h.p.z), r, .055, TUNE, al * (1 - z) * 1.1, 0); /* and how many he has already */ const n = S.rt - (this.all ?? -9) < .45 ? 8 : Math.min(8, this.n); if (S.mt - this.t < 1.6) for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * .30, rt = S.R.cam.matrixWorld.elements, x = Math.cos(a) * 1.35, w = -Math.sin(a) * .9; S.bits.light(h.p.x + rt[0] * x, h.p.y + 1.55 + w * .55, h.p.z + rt[2] * x, i < n ? .26 : .14, i < n ? TUNE : TUNEB, al * (i < n ? 1 : .5), 3); } } }
