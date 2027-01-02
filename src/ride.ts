import * as THREE from 'three';
import { inPoly, MapIndex } from './mapdata';
import { BIKE } from './bike';
export interface Input { throttle: number; brake: number; steer: number; run: boolean }
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** Solid things: buildings, tree trunks, lamp posts. */
export class Solids {
  private g = new Map<string, number[][]>();
  constructor(readonly ix: MapIndex, posts: number[][]) { this.add(posts); }
  add(posts: number[][]) { for (const p of posts) { const k = `${Math.floor(p[0] / 12)},${Math.floor(p[1] / 12)}`; (this.g.get(k) ?? this.g.set(k, []).get(k)!).push(p); } }
  drop(posts: number[][]) { const P = new Set(posts); for (const k of new Set(posts.map(p => `${Math.floor(p[0] / 12)},${Math.floor(p[1] / 12)}`))) { const l = this.g.get(k)?.filter(p => !P.has(p)); l?.length ? this.g.set(k, l) : this.g.delete(k); } }
  push(x: number, z: number, r: number) { const c = this.ix.collide(x, z, r); let { ox, oz, hit } = c; const i = Math.floor(x / 12), j = Math.floor(z / 12); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const p of this.g.get(`${a},${b}`) ?? []) { const dx = x + ox - p[0], dz = z + oz - p[1], d = Math.hypot(dx, dz); if (d < r + p[2]) { const k = (r + p[2] - d) / (d || 1); ox += dx * k; oz += dz * k; hit = true; } } return { ox, oz, hit }; }
  water(x: number, z: number) { return this.ix.road(x, z).edge > .5 && this.ix.d.areas.some(a => a.k === 'water' && inPoly(a.p, x, z)); }
}
/** Arcade motorcycle: steers like a bicycle, leans with cornering force, loses speed off-road. */
export class Rider {
  x = 0; z = 0; yaw = 0; v = 0; steer = 0; lean = 0; roll = 0; bump = 0; impact = 0; off = false; dist = 0; private safe = [0, 0, 0];
  constructor(public s: Solids) { }
  place(x: number, z: number, yaw: number) { this.x = x; this.z = z; this.yaw = yaw; this.v = this.steer = this.lean = 0; this.safe = [x, z, yaw]; }
  step(dt: number, i: Input) {
    const e = this.s.ix.road(this.x, this.z).edge, off = e > .1; if (off !== this.off) { this.bump = Math.min(1, Math.abs(this.v) / 8); this.off = off; } const top = off ? 11 : 25;
    if (i.throttle) this.v += (this.v < 0 ? 9 : 6.2 * Math.max(0, 1 - this.v / top)) * i.throttle * dt; if (i.brake) this.v = this.v > .15 ? Math.max(0, this.v - 12 * i.brake * dt) : Math.max(-2.2, this.v - 3 * i.brake * dt); if (!i.throttle && !i.brake) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), (.9 + Math.abs(this.v) * .05) * dt); if (off && this.v > top) this.v = damp(this.v, top, 1.6, dt);
    const sp = Math.abs(this.v); this.steer = damp(this.steer, i.steer, i.steer ? 5.5 : 8, dt); const max = Math.min(.62, Math.atan(BIKE.base * 8.2 / Math.max(4, sp * sp))); const rate = -this.v * Math.tan(this.steer * max) / BIKE.base; this.yaw += rate * dt; this.lean = damp(this.lean, THREE.MathUtils.clamp(Math.atan(-this.v * rate / 9.8), -.72, .72), 7, dt);
    this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; this.roll += this.v * dt / BIKE.r; this.dist += sp * dt; this.impact = 0;
    for (const o of [BIKE.front, BIKE.rear]) { const px = this.x + Math.sin(this.yaw) * o, pz = this.z + Math.cos(this.yaw) * o, c = this.s.push(px, pz, .36); if (c.hit) { this.x += c.ox; this.z += c.oz; const l = Math.hypot(c.ox, c.oz) || 1, into = -(Math.sin(this.yaw) * c.ox + Math.cos(this.yaw) * c.oz) / l * this.v; if (into > 0) { this.impact = Math.max(this.impact, into); this.v *= 1 - Math.min(1, into / Math.max(sp, .1)) * .9; } const slide = Math.sin(this.yaw) * c.oz - Math.cos(this.yaw) * c.ox; this.yaw -= Math.sign(slide) * Math.min(1.2, sp * .25) * dt * (o > 0 ? 1 : 0); } }
    if (this.s.water(this.x, this.z) || Math.hypot(this.x, this.z) > this.s.ix.d.radius - 20) { this.recover(); return 'edge'; } if (!off && sp > 1) this.safe = [this.x, this.z, this.yaw]; this.bump = damp(this.bump, 0, 5, dt); return null;
  }
  recover() { const [x, z, y] = this.safe, r = this.s.ix.road(x, z); this.x = r.road ? r.x : x; this.z = r.road ? r.z : z; this.yaw = y + Math.PI * (Math.hypot(this.x, this.z) > this.s.ix.d.radius - 60 ? 1 : 0); this.v = 0; this.lean = 0; this.safe = [this.x, this.z, this.yaw]; }
}
