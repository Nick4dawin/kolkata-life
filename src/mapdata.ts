export interface Road { id: number; k: string; p: number[]; w: number; o?: 1; b?: number; u?: number; n?: string; /** Explore: a deck overhead, never ridden. */ up?: 1; /** Explore: metres from the start of the whole road, where a tile holds only a piece. */ s?: number }
export interface Bld { id: number; p: number[]; l: number; s: number; e?: 1; n?: string; /** Real height, style and colour, where an area says so. */ h?: number; st?: number; c?: string }
export interface Area { id: number; k: 'water' | 'park' | 'grass'; p: number[]; n?: string }
export interface WorldData { radius: number; roads: Road[]; buildings: Bld[]; areas: Area[]; rails: { id: number; k: string; p: number[]; b?: 1 }[]; places: Record<string, [number, number]> }
type Seg = { r: Road; ax: number; az: number; bx: number; bz: number };
const CELL = 40, key = (i: number, j: number) => i * 4096 + j;
export const MAJOR = /^(primary|secondary|tertiary)(_link)?$/;

export function inPoly(p: number[], x: number, z: number) {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
}
/** Spatial lookups over the map: nearest road, building hits, wall push-out. */
export class MapIndex {
  private segs = new Map<number, Seg[]>(); private blds = new Map<number, Bld[]>();
  constructor(readonly d: WorldData) { this.add(d.buildings, d.roads); }
  private each(p: number[], h: number, f: (k: number) => void) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } for (let i = Math.floor((x0 - h) / CELL); i <= Math.floor((x1 + h) / CELL); i++) for (let j = Math.floor((z0 - h) / CELL); j <= Math.floor((z1 + h) / CELL); j++) f(key(i, j)); }
  /** Explore adds a tile's houses and lanes as they arrive, and takes them out again behind you. */
  add(bs: Bld[], rs: Road[]) {
    for (const r of rs) if (!r.u && !r.up) for (let i = 0; i < r.p.length - 2; i += 2) { const q = r.p.slice(i, i + 4), [ax, az, bx, bz] = q, s: Seg = { r, ax, az, bx, bz }; this.each(q, r.w / 2 + 4, k => { (this.segs.get(k) ?? this.segs.set(k, []).get(k)!).push(s); }); }
    for (const b of bs) this.each(b.p, 2, k => { (this.blds.get(k) ?? this.blds.set(k, []).get(k)!).push(b); });
  }
  drop(bs: Bld[], rs: Road[]) { const B = new Set(bs), R = new Set(rs); for (const r of rs) for (let i = 0; i < r.p.length - 2; i += 2) this.each(r.p.slice(i, i + 4), r.w / 2 + 4, k => { const l = this.segs.get(k); if (l) this.segs.set(k, l.filter(s => !R.has(s.r))); }); for (const b of bs) this.each(b.p, 2, k => { const l = this.blds.get(k); if (l) this.blds.set(k, l.filter(q => !B.has(q))); }); }
  /** Distance outside the edge of the nearest road (negative = on it). */
  road(x: number, z: number, skip = 0, filter?: (r: Road) => boolean) {
    let best = { edge: 1e9, road: null as Road | null, x: 0, z: 0, dx: 0, dz: 1 };
    for (const s of this.segs.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      if (s.r.id === skip || (filter && !filter(s.r))) continue;
      const vx = s.bx - s.ax, vz = s.bz - s.az, L = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * vx + (z - s.az) * vz) / L));
      const px = s.ax + t * vx, pz = s.az + t * vz, e = Math.hypot(px - x, pz - z) - s.r.w / 2;
      if (e < best.edge) { const l = Math.sqrt(L); best = { edge: e, road: s.r, x: px, z: pz, dx: vx / l, dz: vz / l }; }
    }
    return best;
  }
  building(x: number, z: number) { return (this.blds.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []).find(b => inPoly(b.p, x, z)) ?? null; }
  /** Push a circle out of building walls; returns the correction and wall normal. */
  collide(x: number, z: number, rad: number) {
    let ox = 0, oz = 0, hit = false;
    for (const b of this.blds.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const p = b.p, px = x + ox, pz = z + oz; let bd = 1e9, nx = 0, nz = 0;
      for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, vx = p[j] - p[i], vz = p[j + 1] - p[i + 1], L = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((px - p[i]) * vx + (pz - p[i + 1]) * vz) / L)); const qx = px - p[i] - t * vx, qz = pz - p[i + 1] - t * vz, q = Math.hypot(qx, qz); if (q < bd) { bd = q; nx = qx / (q || 1); nz = qz / (q || 1); } }
      const inside = inPoly(p, px, pz);
      if (inside) { ox -= nx * (bd + rad); oz -= nz * (bd + rad); hit = true; } else if (bd < rad) { ox += nx * (rad - bd); oz += nz * (rad - bd); hit = true; }
    }
    return { ox, oz, hit };
  }
  /** The wall of a building that faces the given road (or nearest road). */
  frontage(id: number, toward?: [number, number]) {
    const b = this.d.buildings.find(b => b.id === id); if (!b) return null;
    let cx = 0, cz = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { cx += b.p[i] / n; cz += b.p[i + 1] / n; }
    if (!toward) { let bd = 1e9; for (let a = 0; a < 64; a++) for (let r = 6; r < 60; r += 3) { const x = cx + Math.cos(a / 64 * 6.283) * r, z = cz + Math.sin(a / 64 * 6.283) * r, e = this.road(x, z, 0, q => q.k !== 'service'); if (e.edge < 0 && r < bd) { bd = r; toward = [x, z]; } } }
    const tx = (toward?.[0] ?? cx) - cx, tz = (toward?.[1] ?? cz + 1) - cz, tl = Math.hypot(tx, tz) || 1; let best = null as null | { x: number; z: number; nx: number; nz: number; len: number; b: Bld }, bs = -1e9;
    for (let i = 0; i < b.p.length; i += 2) { const j = (i + 2) % b.p.length, vx = b.p[j] - b.p[i], vz = b.p[j + 1] - b.p[i + 1], len = Math.hypot(vx, vz); let nx = vz / (len || 1), nz = -vx / (len || 1); const mx = (b.p[i] + b.p[j]) / 2, mz = (b.p[i + 1] + b.p[j + 1]) / 2; if (inPoly(b.p, mx + nx * .2, mz + nz * .2)) { nx = -nx; nz = -nz; } const s = (nx * tx + nz * tz) / tl * 12 + Math.min(len, 14) + ((mx - cx) * tx + (mz - cz) * tz) / tl; if (len > 2.5 && s > bs) { bs = s; best = { x: mx, z: mz, nx, nz, len, b }; } }
    return best;
  }
}
export const hash = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; };
