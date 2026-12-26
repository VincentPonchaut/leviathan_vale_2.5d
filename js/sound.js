// The sound of the first Leviathan Vale (audio.js, all of it generated but for one recorded blade), and a few voices more.
import { Sound as Base } from './audio.js';
import { clamp } from './core.js';
export class Sound extends Base {
  giantSplash(d) { if (!this.ok) return; const t = this.c.currentTime + Math.min(.3, d / 340), g = clamp(1.1 - d / 80, .05, 1); this.noise(t, 1.9, .9 * g, 1700, 120, 'lowpass', .6); this.noise(t + .05, 1.1, .4 * g, 5200, 1200, 'bandpass', .5); this.tone(64, t, 1.2, .5 * g, 'sine', this.lp, .5, 26); }
  jet(d) { if (!this.ok || d > 34) return; const t = this.c.currentTime, g = clamp(1 - d / 34, 0, 1); this.sweep(t, 1.1, .28 * g, 700, 3400, 1500, .8, 'bandpass', .5); this.noise(t, .5, .20 * g, 600, 90, 'lowpass', .3); }
  found(f) { this.on?.(t => { [1, 1.5, 2, 3].forEach((k, i) => this.tone(f * k, t + i * .16, 3.4, .12 / (1 + i * .4), 'triangle', this.out, 1.6)); this.tone(f / 2, t, 3.2, .16, 'sine', this.out, 1); this.noise(t, 1.8, .10, 400, 5200, 'bandpass', 1.1); }); }
  part(...a) { return super.part ? super.part(...a) : 0; } }
