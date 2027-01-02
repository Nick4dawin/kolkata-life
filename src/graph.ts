import { MAJOR, type Road, type WorldData } from './mapdata';
export interface Node { i: number; x: number; z: number; out: Edge[]; back: Edge[] }
export interface Edge { a: Node; b: Node; r: Road; len: number; dx: number; dz: number; yaw: number }
export type Turn = 'left' | 'straight' | 'right';
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Positive difference means a left turn: headings grow anticlockwise seen from above. */
export const turnOf = (from: Edge, to: Edge): Turn => { const d = wrap(to.yaw - from.yaw); return Math.abs(d) < .6 ? 'straight' : d > 0 ? 'left' : 'right'; };
/** The drivable road network, one-way streets included. */
export class Graph {
  nodes: Node[] = []; edges: Edge[] = []; private grid = new Map<string, Edge[]>();
  constructor(d: WorldData, /** Every road of the list counts, lanes and back roads too. */ every = false) {
    const m = new Map<string, Node>(), at = (x: number, z: number) => { const k = x + ',' + z; let n = m.get(k); if (!n) { n = { i: this.nodes.length, x, z, out: [], back: [] }; m.set(k, n); this.nodes.push(n); } return n; };
    for (const r of d.roads) if (!r.u && !r.up && (every || MAJOR.test(r.k) || /residential|living/.test(r.k))) for (let i = 0; i < r.p.length - 2; i += 2) { const a = at(r.p[i], r.p[i + 1]), b = at(r.p[i + 2], r.p[i + 3]), len = Math.hypot(b.x - a.x, b.z - a.z); if (len < .05) continue; for (const [s, e] of r.o ? [[a, b]] : [[a, b], [b, a]]) { const dx = (e.x - s.x) / len, dz = (e.z - s.z) / len, q: Edge = { a: s, b: e, r, len, dx, dz, yaw: Math.atan2(dx, dz) }; s.out.push(q); this.edges.push(q); } }
    for (const e of this.edges) if (e.r.o) e.b.back.push({ a: e.b, b: e.a, r: e.r, len: e.len, dx: -e.dx, dz: -e.dz, yaw: Math.atan2(-e.dx, -e.dz) });
    // a one-way street cut off by the edge of the map would be a trap: let people turn back there
    for (const e of [...this.edges]) if (!e.b.out.length) { const q: Edge = { a: e.b, b: e.a, r: e.r, len: e.len, dx: -e.dx, dz: -e.dz, yaw: Math.atan2(-e.dx, -e.dz) }; e.b.out.push(q); this.edges.push(q); }
    for (const e of this.edges) { const n = Math.ceil(e.len / 40); const seen = new Set<string>(); for (let i = 0; i <= n; i++) { const k = Math.floor((e.a.x + e.dx * e.len * i / n) / 60) + ',' + Math.floor((e.a.z + e.dz * e.len * i / n) / 60); if (!seen.has(k)) { seen.add(k); (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(e); } } }
  }
  around(x: number, z: number, rad: number) { const o = new Set<Edge>(), n = Math.ceil(rad / 60), i = Math.floor(x / 60), j = Math.floor(z / 60); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const e of this.grid.get(`${i + a},${j + b}`) ?? []) o.add(e); return [...o]; }
  /** Closest edge, preferring one that points the given way. */
  nearest(x: number, z: number, yaw?: number) { let best: Edge | null = null, bt = 0, bs = 1e9; for (const e of this.around(x, z, 70)) { const t = Math.max(0, Math.min(1, ((x - e.a.x) * e.dx + (z - e.a.z) * e.dz) / e.len)), d = Math.hypot(e.a.x + e.dx * e.len * t - x, e.a.z + e.dz * e.len * t - z) + (yaw === undefined ? 0 : (1 - Math.cos(wrap(e.yaw - yaw))) * 9); if (d < bs) { bs = d; best = e; bt = t; } } return best ? { e: best, t: bt, d: bs } : null; }
  /** Onward roads from the end of an edge, without doubling back unless it is a dead end. */
  onward(e: Edge) { const o = e.b.out.filter(q => q.b !== e.a); return o.length ? o : e.b.out; }
  /** Shortest path from the end of `from` to `goal`: a legal one, or failing that one with U-turns and wrong-way stretches. */
  route(from: Edge, goal: Node): Edge[] | null { return this.search(from, goal, false) ?? this.search(from, goal, true); }
  private search(from: Edge, goal: Node, loose: boolean): Edge[] | null {
    const D = new Map<Edge, number>([[from, 0]]), F = new Map<Edge, Edge>(), H: [number, Edge][] = [[0, from]]; const push = (v: [number, Edge]) => { H.push(v); let i = H.length - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], l = H.pop()!; if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return t; };
    while (H.length) { const [c, e] = pop(); if (c > (D.get(e) ?? 1e9)) continue; if (e.b === goal) { const o: Edge[] = []; let q: Edge | undefined = e; while (q && q !== from) { o.unshift(q); q = F.get(q); } return o; } for (const n of loose ? [...e.b.out, ...e.b.back] : this.onward(e)) { const k = c + n.len * (loose && e.b.back.includes(n) ? 6 : 1) + (loose && n.b === e.a ? 25 : 0) + Math.abs(wrap(n.yaw - e.yaw)) * 6; if (k < (D.get(n) ?? 1e9)) { D.set(n, k); F.set(n, e); push([k, n]); } } } return null;
  }
  /** The drive from where you are (`s` metres along `from`) to a place beside the road, ending on the stretch that passes it. */
  drive(from: Edge, s: number, x: number, z: number): { e: Edge[]; end: number } | null {
    const q = this.nearest(x, z); if (!q) return null; const rev = q.e.b.out.find(o => o.b === q.e.a && o.r === q.e.r); let best: { e: Edge[]; end: number } | null = null, bl = Infinity; for (const c of rev ? [q.e, rev] : [q.e]) { const end = Math.max(0, Math.min(c.len, (x - c.a.x) * c.dx + (z - c.a.z) * c.dz)); let e: Edge[] | null, len: number; if (c === from && end > s - 6) { e = [c]; len = end - s; } else { const r = this.route(from, c.a); if (!r) continue; e = [from, ...r, c]; len = from.len - s + r.reduce((n, o) => n + o.len, 0) + end + (Math.abs(wrap(c.yaw - (r.at(-1) ?? from).yaw)) > 2.6 ? 80 : 0); } if (len < bl) { bl = len; best = { e, end }; } } return best;
  }
  goal(x: number, z: number) { const q = this.nearest(x, z); if (q) return q.t > .5 ? q.e.b : q.e.a; let n = this.nodes[0], d = Infinity; for (const o of this.nodes) { const k = Math.hypot(o.x - x, o.z - z); if (k < d) { d = k; n = o; } } return n; }
}
/** Where to drive on a road: the left-hand side. */
export const lane = (e: Edge, k = 0) => e.r.o ? (e.r.w > 5.5 ? (k & 1 ? -1 : 1) * e.r.w * .24 : 0) : e.r.w * .25;
export const onLane = (e: Edge, s: number, off: number): [number, number] => [e.a.x + e.dx * s + e.dz * off, e.a.z + e.dz * s - e.dx * off];
/** A rolling list of road edges with a point that slides along it, used by traffic and by Sagnik when he drives. */
export class Path {
  e: Edge[]; s = 0; constructor(first: Edge, s = 0, public k = 0) { this.e = [first]; this.s = s; }
  get cur() { return this.e[0]; }
  /** Move the marker to the closest spot at or ahead of where we are. */
  track(x: number, z: number) { for (let n = 0; n < 6; n++) { const c = this.e[0]; this.s = Math.max(this.s, (x - c.a.x) * c.dx + (z - c.a.z) * c.dz); const uturn = this.e.length > 1 && Math.abs(wrap(this.e[1].yaw - c.yaw)) > 2.2; const q = this.e[1]; if (q && !uturn && this.s > c.len - 16 && Math.abs(wrap(q.yaw - c.yaw)) > .45) { const sn = (x - q.a.x) * q.dx + (z - q.a.z) * q.dz, dn = Math.abs((x - q.a.x) * q.dz - (z - q.a.z) * q.dx); if (sn > 1.5 && dn < q.r.w / 2 + 1) { this.s = Math.min(sn, q.len); this.e.shift(); continue; } } if (this.s < c.len - (uturn ? Math.min(7, c.len * .6) : .01) || this.e.length < 2) { this.s = Math.min(this.s, c.len); return; } this.s = Math.max(0, this.s - c.len) * .5; this.e.shift(); } }
  /** The point `d` metres further on, in our lane. */
  ahead(d: number): [number, number] { let s = this.s + d; for (let i = 0; i < this.e.length; i++) { const c = this.e[i]; if (s <= c.len || i === this.e.length - 1) return onLane(c, Math.min(s, c.len), lane(c, this.k)); s -= c.len; } return [this.e[0].b.x, this.e[0].b.z]; }
  left() { return this.e.reduce((n, e) => n + e.len, 0) - this.s; }
  /** How sharply the road bends within d metres. */
  bend(d: number) { let s = -this.s, m = 0; for (let i = 0; i < this.e.length - 1; i++) { s += this.e[i].len; if (s > d) break; m = Math.max(m, Math.abs(wrap(this.e[i + 1].yaw - this.e[i].yaw))); } return m; }
}
