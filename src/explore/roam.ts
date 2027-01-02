import type { Ctx, Goal } from '../ctx'; import type { Rules } from '../rules'; import type { Rain } from '../rain'; import type { Input } from '../ride';
import { inPoly } from '../mapdata'; import { wrap } from '../graph'; import { Bag } from '../lines';
import type { Land } from './land'; import type { Place } from './types';
const km = (m: number) => m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
/** The times of day you can choose from, in order. */
export const TIMES = [['day', 'Afternoon'], ['dusk', 'Golden hour'], ['evening', 'Evening'], ['night', 'Night']] as const;
const BACK = { her: new Bag(['That way there is nothing, Motkesh. Turn around.', 'Our Kolkata is the other way.', 'The road is closed there. Back we go.']), him: new Bag(['Okay, okay. Turning around.', 'Road closed. Classic Kolkata.', 'Nothing that way. Back we go.']) };
/** Roaming one of the real areas: places, arrivals, time and weather, and a gentle way back at the edge of the map. */
export class Roam {
  time = 2; wet = false; private from: string; private at = 1; private here: Place | null = null; private spoke = 0; private was: string | null = null; private way: [number, number] | null = null;
  constructor(readonly c: Ctx, readonly L: Land, readonly rules: Rules, readonly rain: Rain, readonly plan: (t: string, g: Goal | null) => void, start: string) { this.was = start; this.here = L.place(start); this.time = Math.max(0, TIMES.findIndex(t => t[0] === L.book.mood)); this.from = TIMES[this.time][0]; c.S.mood(this.from); }
  // ---- time and weather ----
  get clock() { return TIMES[this.time][1]; }
  /** Later in the day, or back to the afternoon. The light slides over in a second and a half. */
  later(n = 1, now = false) { this.from = TIMES[this.time][0]; this.time = (this.time + n + TIMES.length) % TIMES.length; this.at = now ? 1 : 0; if (now) this.c.S.mood(TIMES[this.time][0]); }
  /** Rain when you feel like it, and sun when you don't. */
  shower(on = !this.wet) { this.wet = on; this.rules.dry(); this.rules.own = on; this.rain.want = this.rain.wantSky = on ? 1 : 0; if (on) this.c.snd.thunder(.5); }
  // ---- places ----
  /** Little signs for the map. */
  get dots() { return this.L.index.places.map(p => ({ x: p.x, z: p.z, k: 'place' as const, t: p.n })); }
  /** Metres from here, as the crow flies. */
  far(p: Place) { const f = this.pos; return Math.hypot(p.stop.x - f.x, p.stop.z - f.z); }
  private get pos() { return this.c.mode === 'foot' ? this.c.foot : this.c.rd; }
  /** One after another: each place, then nowhere in particular. */
  next() { const P = this.L.index.places, i = this.to ? P.indexOf(this.to) + 1 : 0; this.go(P[i] ?? null); }
  go(p: Place | null) { this.to = p; const q = this.goTo(p); this.plan(q.t, q.g); if (this.c.mode === 'bike') this.rules.retarget(); this.c.ui.toast(p ? `${p.n}, ${km(this.far(p))}` : 'Nowhere in particular'); this.c.snd.click(); }
  private to: Place | null = null;
  /** What the pause menu offers here. */
  menu(redraw: () => void) { return { places: [...this.L.index.places.map(p => ({ t: p.n, s: km(this.far(p)), on: p === this.to, go: () => this.go(p) })), { t: 'Just ride around', s: '', on: !this.to, go: () => this.go(null) }], more: [{ t: () => 'Time: ' + this.clock, go: () => { this.later(1, true); redraw(); } }, { t: () => this.wet ? 'Rain: on' : 'Rain: off', go: () => { this.shower(); } }] }; }
  /** Draw a line to a place, on whichever side of the road is the shorter ride. */
  goTo(p: Place | null): { t: string; g: Goal | null } {
    if (!p) return { t: this.idle, g: null }; const { g } = this.L, { rd } = this.c; let s = p.stop; if (p.over) { const n = g.nearest(rd.x, rd.z, rd.yaw); if (n) { const len = (q: { x: number; z: number }) => { const d = g.drive(n.e, n.t * n.e.len, q.x, q.z); return d ? d.e.reduce((a, e) => a + e.len, 0) - n.t * n.e.len - d.e.at(-1)!.len + d.end : 1e9; }; if (len(p.over) + 30 < len(p.stop)) s = p.over; } }
    return { t: p.n, g: { p: [s.x, s.z], r: 11, y: 4, go: () => { this.to = null; this.plan(this.idle, null); } } };
  }
  get idle() { return this.L.book.n; }
  tick(dt: number) {
    const { c, L } = this; if (this.at < 1) { this.at = Math.min(1, this.at + dt / 1.6); const k = this.at * this.at * (3 - 2 * this.at); k < 1 ? c.S.mood(this.from, TIMES[this.time][0], k) : c.S.mood(TIMES[this.time][0]); }
    if (c.mode !== 'bike' && c.mode !== 'foot') return; this.spoke -= dt; const f = this.pos; let best: Place | null = null, bd = 1e9; for (const p of L.index.places) { const d = Math.min(Math.hypot(p.x - f.x, p.z - f.z) - (p.site ? 60 : 0), Math.hypot(p.stop.x - f.x, p.stop.z - f.z), p.over ? Math.hypot(p.over.x - f.x, p.over.z - f.z) : 1e9); if (d < bd) { bd = d; best = p; } }
    if (best && bd < 42) { if (this.here !== best) { this.here = best; if (this.was !== best.id) { this.was = best.id; c.ui.arrive(best.n, L.book.n); } } } else if (bd > 75) this.here = null;
  }
  // ---- the edge of the map ----
  /** How far outside the roaming area a point lies, and the way back in. */
  private beyond(x: number, z: number) { const r = this.L.index.region; if (inPoly(r, x, z)) return null; let b = 1e9, px = 0, pz = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, vx = r[j] - r[i], vz = r[j + 1] - r[i + 1], t = Math.max(0, Math.min(1, ((x - r[i]) * vx + (z - r[i + 1]) * vz) / (vx * vx + vz * vz || 1))), qx = r[i] + vx * t, qz = r[i + 1] + vz * t, d = Math.hypot(qx - x, qz - z); if (d < b) { b = d; px = qx; pz = qz; } } return { d: b, x: px, z: pz }; }
  private tell() { if (this.spoke > 0) return; this.spoke = 9; const { c, rules } = this; if (c.mode === 'bike' && !rules.both) rules.say(c.he, BACK.him.next(), 2400); else rules.say(c.she, BACK.her.next(), 2600); }
  /** Past the edge the bike slows down and comes round by itself, the way a rider would turn in front of a barrier. */
  ride(i: Input): Input {
    const { rd } = this.c, b = this.beyond(rd.x, rd.z); if (!b && !this.way) return i; if (b && !this.way) { const n = this.L.g.nearest(b.x, b.z); this.way = n ? [n.e.a.x + n.e.dx * n.e.len * n.t, n.e.a.z + n.e.dz * n.e.len * n.t] : [b.x, b.z]; this.tell(); }
    const w = this.way!, e = wrap(Math.atan2(w[0] + (w[0] - rd.x) * .4 - rd.x, w[1] + (w[1] - rd.z) * .4 - rd.z) - rd.yaw); if (!b && (Math.abs(e) < .5 || Math.hypot(w[0] - rd.x, w[1] - rd.z) < 4)) { this.way = null; return i; } const lim = Math.abs(e) > .6 ? 3.6 : 7; return { throttle: rd.v < lim ? .8 : 0, brake: rd.v > lim + 1 ? 1 : 0, steer: Math.max(-1, Math.min(1, -e * 2)), run: false };
  }
  /** The same on foot: a few steps past the edge, no further. */
  walk(x: number, z: number): [number, number] { const b = this.beyond(x, z); if (!b || b.d < 5) return [x, z]; this.tell(); const k = (b.d - 5) / b.d; return [x + (b.x - x) * k, z + (b.z - z) * k]; }
}
