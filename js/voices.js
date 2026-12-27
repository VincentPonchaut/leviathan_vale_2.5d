// What the players in synth.js have practised, kept ready, and how one note of it is asked for. They practise on a thread of their own, so
// that the picture never waits for them; where a page may not have one, they do it here, a little at a time.
import { tick } from './core.js';
const made = {}, wait = {}; let W = null, no = 0, syn = null, dog = 0, size = 0; const ask = new Map();
export const mf = m => 440 * 2 ** ((m - 69) / 12), fm = f => 69 + 12 * Math.log2(f / 440);
const SR = 32000;
export const buf = (c, L) => { let b; try { b = new AudioBuffer({ length: L[0].length, numberOfChannels: L.length, sampleRate: SR }); } catch { b = c.createBuffer(L.length, L[0].length, SR); } L.forEach((x, i) => b.copyToChannel(x, i)); return b; };
const drop = () => { W?.terminate?.(); W = 0; for (const q of [...ask.values()]) q.no(); ask.clear(); }, wake = () => { clearTimeout(dog); dog = ask.size ? setTimeout(drop, 8000) : 0; }; // nothing heard from over there for a long time: then it is done here
const room = () => { if (W !== null) return W; try { W = new Worker(new URL('./synth.js', import.meta.url), { type: 'module' }); W.onmessage = e => { const q = ask.get(e.data.id); if (!q) return; if (e.data.no) { ask.delete(e.data.id); q.no(); } else if (e.data.end) { ask.delete(e.data.id); q.ok(q.L); } else q.L.push(e.data.q); wake(); }; W.onerror = e => { e.preventDefault?.(); drop(); }; } catch { W = 0; } return W; };
const there = n => new Promise((ok, no2) => { const id = ++no; ask.set(id, { L: [], ok, no: no2 }); wake(); W.postMessage({ id, n }); });
let line = Promise.resolve(); const here = n => { const r = line.then(() => slow(n)); line = r.catch(() => { }); return r; };
async function slow(n) { const s = await (syn ||= import('./synth.js')), L = []; let t = performance.now(); for (const m of s.notes(n)) { L.push(s.raw(n, m)); if (performance.now() - t > 9) { await tick(); t = performance.now(); } } return L; }
// have them ready
export async function tune(c, names, on) { let k = 0; const one = async n => { if (!made[n]) await (wait[n] ||= (async () => { try { let L; try { L = room() ? await there(n) : await here(n); } catch { L = await here(n); } made[n] = { M: L.map(q => ({ ...q, L: null, b: buf(c, q.L) })), size: L.reduce((a, q) => a + q.L.length * q.L[0].length * 4, 0) }; size += made[n].size; } catch (e) { console.warn(e); delete wait[n]; } })()); on?.(++k / names.length); }; await Promise.all([...new Set(names)].map(one)); on?.(1); }
export const has = n => !!made[n];
// they take a lot of room. Whoever is not needed any more goes home, and is fetched again when he is
export function trim(keep, max = 110e6) { if (size < max) return; const K = new Set(keep); for (const n in made) if (!K.has(n)) { size -= made[n].size; delete made[n]; delete wait[n]; } }
export const room2 = () => [Math.round(size / 1e6), Object.keys(made).length, W ? 1 : 0];
// one note. m: its number (69 is the a of a tuning fork), t: when it should be heard, d: how long, g: how loud, o.bend: comes from so many
// steps below, o.fall: and sinks by so many, o.vib. Everybody who needs a moment to get going starts that much sooner, and whoever is asked too late
// comes in where he would have been by then
export function play(c, out, n, m, t, d, g, o = {}) { const Q = made[n]; if (!Q) return null; const s = c.createBufferSource(), a = c.createGain(), now = c.currentTime + .003; let b = Q.M[0]; if (!b.dr) for (const q of Q.M) if (Math.abs(q.m - m) < Math.abs(b.m - m)) b = q; const r = b.dr ? 2 ** ((m || 0) / 12) : 2 ** ((m - b.m) / 12), at = o.att || 0, e = Math.min(.17, b.on / r + at * .4), end = t + d; let t0 = t - e, off = 0; if (t0 < now) { off = Math.min(now - t0, e); t0 = now; }
  s.buffer = b.b; s.playbackRate.setValueAtTime(o.bend ? r * 2 ** (-o.bend / 12) : r, t0); if (o.bend) s.playbackRate.exponentialRampToValueAtTime(r, t0 + (o.bt || .10)); if (o.fall) { s.playbackRate.setValueAtTime(r, t0 + d * .25); s.playbackRate.exponentialRampToValueAtTime(r * 2 ** (-o.fall / 12), t0 + d); }
  s.start(t0, off * r); if (o.vib && s.detune) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = o.vr || 5.4; k.gain.setValueAtTime(0, t + .12); k.gain.linearRampToValueAtTime(o.vib, t + Math.min(Math.max(d, .2), .55)); l.connect(k); k.connect(s.detune); l.start(t0); l.stop(end + .5); }
  const rel = o.rel ?? b.rel, fade = off > .004 ? .007 : 0, g0 = at ? Math.max(.0001, g * Math.min(1, off / at)) : fade ? .0001 : g; a.gain.setValueAtTime(g0, t0); if (at && off < at) a.gain.linearRampToValueAtTime(g, t0 + at - off); else if (fade) a.gain.linearRampToValueAtTime(g, t0 + fade);
  if (rel && !b.dr) { s.loop = true; s.loopStart = b.a; s.loopEnd = b.z; if (o.swell) a.gain.linearRampToValueAtTime(g * o.swell, Math.max(end, t0 + at + .02)); a.gain.setTargetAtTime(0, Math.max(end, t0 + .02), rel / 3); s.stop(Math.max(end, t0) + rel * 2 + .02); } else if (!b.dr && d < b.b.duration / r) { a.gain.setTargetAtTime(0, Math.max(end, t0 + .02), o.off || .06); s.stop(Math.max(end, t0) + .5); }
  s.connect(a); a.connect(out); return s; }
