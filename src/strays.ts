import * as THREE from 'three';
import { low } from './device';
import { cow, type Cow } from './cow';
import { MAJOR, type MapIndex } from './mapdata';
import { type Edge, type Graph, wrap } from './graph';
import { type Critter, dog } from './props';
import type { Car, Cat, Focus } from './life';
/** Everyone on the road who never bought a ticket: dogs in gangs, cows with opinions, and cats that mind their own business. */
type Free = (x: number, z: number, r: number) => boolean; export interface Solid { push(x: number, z: number, r: number): { ox: number; oz: number; hit: boolean } }
const rnd = (a: number, b: number) => a + Math.random() * (b - a), pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
interface Dog { c: Critter; x: number; z: number; yaw: number; v: number; /** Own place in the gang. */ ox: number; oz: number; do: 'go' | 'sit' | 'lie' | 'shy' | 'chase'; t: number; sx: number; sz: number }
interface Pack { e: Edge; s: number; dir: number; off: number; dogs: Dog[]; rest: boolean; t: number; chase: number; bark: number }
interface Herd { c: Cow; e: Edge; s: number; dir: number; off: number; to: number; x: number; z: number; yaw: number; v: number; do: 'walk' | 'stand' | 'graze' | 'cross'; t: number; bell: number }
export interface Calls { bark(d: number): void; moo(d: number): void; bell(d: number): void; chase(): void }
/** What a cat is up to between two naps. */
export interface Roam { do: 'sit' | 'walk' | 'run'; t: number; x: number; z: number; hx: number; hz: number; v: number; shy: number; startled: boolean }
export class Strays {
  packs: Pack[] = []; cows: Herd[] = []; private n = Math.floor(Math.random() * 9);
  constructor(readonly ix: MapIndex, readonly g: Graph, readonly group: THREE.Group, readonly solid: () => Solid, readonly call: Calls, readonly N = { packs: low ? 1 : 2, cows: low ? 1 : 2 }) { }
  private free: Free = (x, z, r) => !this.solid().push(x, z, r).hit;
  private at(e: Edge, s: number, off: number): [number, number] { return [e.a.x + e.dx * s + e.dz * off, e.a.z + e.dz * s - e.dx * off]; }
  private next(e: Edge, dir: number): [Edge, number] { const o = dir > 0 ? e.b.out : e.a.out, q = o.filter(x => !(Math.cos(wrap(x.yaw - e.yaw - (dir > 0 ? 0 : Math.PI))) < -.5)); return q.length ? [pick(q), 1] : o.length ? [pick(o), 1] : [e, -dir]; }
  fill(f: Focus, spot: (lo: number, hi: number) => { e: Edge; s: number } | null, near: number) {
    for (let i = 0; i < 6 && this.packs.length < this.N.packs; i++) { const q = spot(Math.max(28, near), 120); if (!q || this.packs.some(p => Math.hypot(...this.gapTo(p, q)) < 60)) continue; const w = q.e.r.w / 2, n = 3 + Math.floor(Math.random() * 2), side = Math.random() < .5 ? -1 : 1, p: Pack = { ...q, dir: Math.random() < .5 ? 1 : -1, off: side * (MAJOR.test(q.e.r.k) ? w + .7 : w - .55), dogs: [], rest: Math.random() < .55, t: rnd(4, 14), chase: 0, bark: rnd(2, 9) };
      for (let k = 0; k < n; k++) { const c = dog(this.n++), [x, z] = this.at(q.e, q.s, p.off), ox = (k % 2 ? .55 : -.55) * (.6 + Math.random() * .6), oz = -k * .85 + rnd(-.2, .2); c.root.scale.multiplyScalar(rnd(.88, 1.04)); this.group.add(c.root); p.dogs.push({ c, x: x + ox, z: z + oz, yaw: q.e.yaw + rnd(-2, 2), v: 0, ox, oz, do: 'go', t: 0, sx: 0, sz: 0 }); } this.packs.push(p); }
    for (let i = 0; i < 6 && this.cows.length < this.N.cows; i++) { const q = spot(Math.max(32, near), 125); if (!q || q.e.len < 14) continue; const off = (Math.random() < .5 ? -1 : 1) * (q.e.r.w / 2 + .55), [x, z] = this.at(q.e, q.s, off); if (this.ix.building(x, z) || !this.free(x, z, .7)) continue; const c = cow(this.n++); this.group.add(c.root); this.cows.push({ c, ...q, dir: Math.random() < .5 ? 1 : -1, off, to: off, x, z, yaw: q.e.yaw + (Math.random() < .5 ? 0 : Math.PI), v: 0, do: pick(['walk', 'stand', 'graze'] as const), t: rnd(3, 9), bell: 2 }); }
  }
  private gapTo(p: Pack, q: { e: Edge; s: number }): [number, number] { const a = this.at(p.e, p.s, 0), b = this.at(q.e, q.s, 0); return [a[0] - b[0], a[1] - b[1]]; }
  update(dt: number, t: number, f: Focus, cars: Car[], show: (x: number, z: number, r: number) => boolean, quiet: boolean) {
    const away = (x: number, z: number) => Math.hypot(x - f.x, z - f.z) > 150, fs = Math.sin(f.yaw), fc = Math.cos(f.yaw), free = this.free;
    this.packs = this.packs.filter(p => { if (!away(p.dogs[0].x, p.dogs[0].z)) return true; for (const d of p.dogs) d.c.root.removeFromParent(); return false; }); this.cows = this.cows.filter(h => { if (!away(h.x, h.z)) return true; h.c.root.removeFromParent(); return false; });
    for (const p of this.packs) {
      p.t -= dt; p.chase -= dt; p.bark -= dt; if (p.t < 0) { p.rest = !p.rest; p.t = p.rest ? rnd(9, 20) : rnd(10, 22); for (const d of p.dogs) { d.do = p.rest ? 'go' : 'go'; d.t = rnd(0, 2.2); } }
      if (!p.rest) { p.s += .75 * dt * p.dir; if (p.s > p.e.len || p.s < 0) { const sd = Math.sign(p.off) * p.dir, [e, dir] = this.next(p.e, p.dir); p.e = e; p.dir = dir; p.s = dir > 0 ? .2 : e.len - .2; p.off = sd * dir * (MAJOR.test(e.r.k) ? e.r.w / 2 + .7 : e.r.w / 2 - .55); } }
      const [cx, cz] = this.at(p.e, p.s, p.off), hx = p.e.dx * p.dir, hz = p.e.dz * p.dir, D = Math.hypot(cx - f.x, cz - f.z); if (p.bark < 0) { p.bark = rnd(7, 22); if (D < 40 && !quiet) this.call.bark(D); }
      // a bike going past at the wrong speed is an invitation
      if (f.bike && !quiet && p.chase < -22 && f.v > 4 && f.v < 13 && D < 9 && Math.random() < dt * 1.1) { p.chase = 3.6; this.call.bark(3); this.call.chase(); p.dogs.slice(0, 2 + (Math.random() < .5 ? 1 : 0)).forEach((d, i) => { d.do = 'chase'; d.t = i * .18; }); }
      for (const d of p.dogs) {
        d.t -= dt; const gx = cx + hx * d.oz + hz * d.ox, gz = cz + hz * d.oz - hx * d.ox; let tx = gx, tz = gz, want = 0;
        if (d.do !== 'chase') { const mv: [number, number, number, number, number][] = f.bike && f.v > 1.5 ? [[f.x, f.z, fs, fc, f.v]] : []; for (const c of cars) if (c.v > 1 && Math.abs(c.x - d.x) < 12 && Math.abs(c.z - d.z) < 12) mv.push([c.x, c.z, Math.sin(c.yaw), Math.cos(c.yaw), c.v]); for (const [x, z, s, k, v] of mv) { const ex = d.x - x, ez = d.z - z, fw = ex * s + ez * k, la = ex * k - ez * s; if (fw > -.6 && fw < 3.2 + v * .8 && Math.abs(la) < 1.6) { const q = Math.sign(la) || 1; d.do = 'shy'; d.t = .75; d.sx = k * q; d.sz = -s * q; break; } } }
        if (d.do === 'chase') { if (p.chase < 0 || !f.bike) { d.do = 'go'; } else if (d.t < 0) { const sd = d.ox > 0 ? 1 : -1; tx = f.x - fs * 1.5 + fc * sd * 1.15; tz = f.z - fc * 1.5 - fs * sd * 1.15; want = Math.min(8.2, Math.hypot(tx - d.x, tz - d.z) * 3 + f.v * .9); d.c.jaw = .4 + Math.max(0, Math.sin(t * 15 + d.oz)) * .6; } }
        else if (d.do === 'shy') { tx = d.x + d.sx * 2; tz = d.z + d.sz * 2; want = 4.6; if (d.t < 0) { d.do = 'go'; d.t = 1.2; } }
        else if (d.do === 'go' && d.t < 0) { const q = Math.hypot(gx - d.x, gz - d.z); want = p.rest ? q > .5 ? Math.min(1.1, q) : 0 : q > 3 ? 2.6 : q > .25 ? Math.min(1.5, .55 + q * .5) : .5; if (p.rest && want === 0) { d.do = Math.random() < .45 ? 'lie' : 'sit'; d.do === 'lie' ? d.c.lie() : d.c.sit(true); d.sx = d.yaw + rnd(-1.4, 1.4); } }
        else if ((d.do === 'sit' || d.do === 'lie') && !p.rest && d.t < 0) d.do = 'go';
        if (want > .05 || d.do === 'go') d.c.sit(false); if (d.do !== 'chase') d.c.jaw = 0; d.v += (want - d.v) * Math.min(1, dt * (want > d.v ? 5 : 8)); if (d.v > .08) { const a = Math.atan2(tx - d.x, tz - d.z); d.yaw += wrap(a - d.yaw) * Math.min(1, dt * (d.v > 2 ? 9 : 4)); let x = d.x + Math.sin(d.yaw) * d.v * dt, z = d.z + Math.cos(d.yaw) * d.v * dt; { const q = this.solid().push(x, z, .22); x += q.ox; z += q.oz; } if (!this.ix.building(x, z)) { d.x = x; d.z = z; } } else if (d.do === 'sit' || d.do === 'lie') d.yaw += wrap(d.sx - d.yaw) * Math.min(1, dt * 2);
        const near = Math.hypot(d.x - f.x, d.z - f.z); d.c.root.visible = near < 95 && show(d.x, d.z, 1); d.c.root.position.set(d.x, 0, d.z); d.c.root.rotation.y = d.yaw; if (d.c.root.visible) d.c.tick(t + d.ox * 7, d.v, dt); const la = near < 11 && d.do !== 'lie' ? wrap(Math.atan2(f.x - d.x, f.z - d.z) - d.yaw) : 0; d.c.head.rotation.y += ((Math.abs(la) < 1.7 ? Math.max(-.9, Math.min(.9, la)) : 0) - d.c.head.rotation.y) * Math.min(1, dt * 4);
      }
    }
    for (const h of this.cows) {
      h.t -= dt; const D = Math.hypot(h.x - f.x, h.z - f.z), wide = MAJOR.test(h.e.r.k), edge = h.e.r.w / 2 + .55; if (h.t < 0) { const r = Math.random(); h.do = h.do === 'walk' || h.do === 'cross' ? r < .5 ? 'graze' : 'stand' : !wide && r < .28 && D > 16 ? 'cross' : 'walk'; h.t = h.do === 'walk' ? rnd(7, 16) : h.do === 'cross' ? 40 : rnd(5, 12); if (h.do === 'cross') h.to = -Math.sign(h.off) * edge; h.c.look = h.do === 'stand' ? rnd(-.9, .9) : 0; }
      if (D < 9 && f.v > 2 && h.do !== 'cross') { const a = wrap(Math.atan2(f.x - h.x, f.z - h.z) - h.yaw); h.c.look = Math.max(-1.1, Math.min(1.1, a * .6)); } h.c.graze = h.do === 'graze' ? 1 : 0; let want = 0, tx = h.x, tz = h.z;
      if (h.do === 'walk') { want = .62; h.s += h.v * dt * h.dir; if (h.s > h.e.len - .5 || h.s < .5) { h.dir *= -1; h.s = Math.max(.5, Math.min(h.e.len - .5, h.s)); } [tx, tz] = this.at(h.e, h.s + h.dir * 1.6, h.off); }
      else if (h.do === 'cross') { want = .72; h.off += Math.sign(h.to - h.off) * h.v * dt; [tx, tz] = this.at(h.e, h.s, h.off + Math.sign(h.to - h.off) * 1.4); if (Math.abs(h.to - h.off) < .1) { h.off = h.to; h.do = 'stand'; h.t = rnd(3, 7); } }
      if (want && !free(tx, tz, .5)) { h.dir *= h.do === 'walk' ? -1 : 1; if (h.do === 'walk') { h.do = 'graze'; h.t = rnd(4, 9); want = 0; } } h.v += (want - h.v) * Math.min(1, dt * 1.6); if (want) { const a = wrap(Math.atan2(tx - h.x, tz - h.z) - h.yaw); h.yaw += Math.max(-.9 * dt, Math.min(.9 * dt, a)); const k = Math.max(.15, Math.cos(a)); h.x += Math.sin(h.yaw) * h.v * k * dt; h.z += Math.cos(h.yaw) * h.v * k * dt; if (Math.hypot(tx - h.x, tz - h.z) > 4) { [h.x, h.z] = this.at(h.e, h.s, h.off); } }
      h.bell -= dt; if (h.bell < 0) { h.bell = h.v > .2 ? rnd(.9, 1.6) : rnd(3, 7); if (D < 22 && !quiet) this.call.bell(D); } h.c.root.visible = D < 120 && show(h.x, h.z, 1.5); h.c.root.position.set(h.x, 0, h.z); h.c.root.rotation.y = h.yaw; if (h.c.root.visible) h.c.tick(t, h.v, dt);
    }
  }
  /** Standing in the way of a vehicle: anything on the tarmac that won't move for it. */
  cowIn(x: number, z: number, s: number, c: number, wid: number, reach: number) { let g = reach; for (const h of this.cows) { const dx = h.x - x, dz = h.z - z, fw = dx * s + dz * c, la = Math.abs(dx * c - dz * s); if (fw > 0 && la < wid / 2 + 1.05 && fw - 1.1 < g) g = fw - 1.1; } return g; }
  /** Nobody passes through a cow. */
  bump(x: number, z: number, r: number): { x: number; z: number; nx: number; nz: number; cow: Herd } | null { for (const h of this.cows) { const s = Math.sin(h.yaw), c = Math.cos(h.yaw); for (const o of [.5, 0, -.5]) { const dx = x - h.x - s * o, dz = z - h.z - c * o, d = Math.hypot(dx, dz), R = r + .34; if (d < R) { const nx = d > .01 ? dx / d : c, nz = d > .01 ? dz / d : -s; return { x: x + nx * (R - d), z: z + nz * (R - d), nx, nz, cow: h }; } } } return null; }
  /** Offended, but only a little. */
  moo(h: Herd, x: number, z: number) { this.call.moo(Math.hypot(h.x - x, h.z - z)); h.c.look = Math.max(-1.1, Math.min(1.1, wrap(Math.atan2(x - h.x, z - h.z) - h.yaw))); h.c.graze = 0; h.do = 'stand'; h.t = 3.5; }
  reset() { for (const p of this.packs) for (const d of p.dogs) d.c.root.removeFromParent(); for (const h of this.cows) h.c.root.removeFromParent(); this.packs = []; this.cows = []; }
}
// ---- cats ----
export const roam = (x: number, z: number): Roam => ({ do: 'sit', t: rnd(2, 9), x, z, hx: x, hz: z, v: 0, shy: Math.random(), startled: false });
/** A cat's day: sit, wander a few steps, sit again. Loud bikes send the shy ones further in. */
export function prowl(q: Cat, dt: number, t: number, f: Focus, ix: MapIndex, free: Free) {
  const r = q.r, D = Math.hypot(q.x - f.x, q.z - f.z), root = q.c.root; if (r.do !== 'run') r.t -= dt;
  if (!q.hold && !r.startled && r.shy < .4 && f.bike && f.v > 3 && D < 11) { r.startled = true; const a = Math.atan2(q.x - f.x, q.z - f.z); for (const o of [0, .6, -.6, 1.1, -1.1]) { const x = q.x + Math.sin(a + o) * 3, z = q.z + Math.cos(a + o) * 3; if (ix.road(x, z).edge > 2 && !ix.building(x, z) && free(x, z, .25)) { r.do = 'run'; r.x = x; r.z = z; q.c.sit(false); break; } } }
  if (r.do === 'sit' && r.t < 0 && !q.hold) { r.t = 2; for (let i = 0; i < 5; i++) { const a = Math.random() * 6.3, d = rnd(1, 3.2), x = r.hx + Math.sin(a) * d, z = r.hz + Math.cos(a) * d; if (Math.hypot(x - q.x, z - q.z) < .8 || ix.road(x, z).edge < 1.9 || ix.building(x, z) || !free(x, z, .25) || !free((x + q.x) / 2, (z + q.z) / 2, .25)) continue; r.do = 'walk'; r.x = x; r.z = z; r.t = 9; q.c.sit(false); break; } }
  let want = 0; if (r.do !== 'sit') { const d = Math.hypot(r.x - q.x, r.z - q.z); want = r.do === 'run' ? 4.4 : .55; if (d < .12 || (r.do === 'walk' && (r.t < 0 || q.hold))) { r.do = 'sit'; r.t = rnd(5, 14); q.c.sit(true); want = 0; } else root.rotation.y += wrap(Math.atan2(r.x - q.x, r.z - q.z) - root.rotation.y) * Math.min(1, dt * (r.do === 'run' ? 14 : 5)); }
  r.v += (want - r.v) * Math.min(1, dt * 9); if (r.v > .03 && r.do !== 'sit') { const m = Math.min(r.v * dt, Math.hypot(r.x - q.x, r.z - q.z)), a = Math.atan2(r.x - q.x, r.z - q.z); q.x += Math.sin(a) * m; q.z += Math.cos(a) * m; root.position.x = q.x; root.position.z = q.z; } q.c.tick(t, r.do === 'sit' ? 0 : r.v, dt);
  const a = wrap(Math.atan2(f.x - q.x, f.z - q.z) - root.rotation.y), lick = r.do === 'sit' && D > 14 && Math.sin(t * .23 + r.shy * 9) > .55; q.c.head.rotation.y += ((D < 14 && Math.abs(a) < 1.8 ? Math.max(-1.1, Math.min(1.1, a)) : 0) - q.c.head.rotation.y) * Math.min(1, dt * 4); q.c.head.rotation.x += ((lick ? .5 + Math.sin(t * 7) * .12 : 0) - q.c.head.rotation.x) * Math.min(1, dt * 5);
}
