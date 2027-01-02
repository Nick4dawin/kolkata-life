import * as THREE from 'three';
import { low } from '../device'; import { crew, type Job, run } from '../crew';
import type { Area } from '../ctx'; import { Graph } from '../graph'; import { Life } from '../life'; import { MapIndex, type Road, type WorldData } from '../mapdata';
import { nameFaces } from '../names'; import { Solids } from '../ride'; import { type Crossing, Signals } from '../signals'; import { Turf } from '../street'; import { type AreaOpts, clock, detail, shell, type Site, soil, viaduct } from '../world';
import { edges } from './edges'; import { fonts } from './parts'; import type { AreaId, ExploreBld, ExploreIndex, Place, Tile as Data, TileRef } from './types';
/** How far out houses and roads stand, and how far out streets are complete, in metres. The air hides what lies beyond. */
export const FAR = low ? 620 : 980, NEAR = low ? 300 : 520;
/** Something built by hand. `r`: how far away it can still be seen. */
export interface Hero { o: THREE.Object3D; x: number; z: number; r: number; solids?: number[][]; tick?(t: number, dt: number, x: number, z: number): void }
/** What is special about one of the four areas. */
export interface Book {
  id: AreaId; n: string; line: string; A: AreaOpts; signals: Crossing[]; /** Time of day on arrival. */ mood: string;
  /** Style and colour of an ordinary house. */ dress?(b: ExploreBld): void; /** Houses the map only guessed, where something modelled by hand stands. */ drop?(b: ExploreBld): boolean; /** Put a road right where the map knows less than we do. */ road?(r: Road): void;
  /** Houses further out that the hand-made places lean on: their map has to be there first, on a phone too. */ needs?: number[][];
  /** The places you can visit, and whatever else was modelled by hand. Built behind the loading screen. */ heroes(L: Land): Generator<void, Hero[]>;
  /** Spots where nobody minds the bike on the grass: x, z, radius. */ free: number[][]; /** Where the bike waits at the start, if the kerb at the first place is too tight, and what you are looking at. */ start?: [number, number]; look?: [number, number];
}
interface Cell { k: string; i: number; j: number; ref: TileRef | null; data: Data | null; asked: boolean; d: number; far: THREE.Group | null; near: THREE.Group | null; site: Site | null; bits: ReturnType<typeof detail> extends Job<infer D> ? D | null : never; posts: number[][] }
const NONE = (i: number, j: number): Data => ({ i, j, roads: [], buildings: [], areas: [], rails: [] });
/** Free what a tile took on the graphics card. `all`: a whole area goes, its pictures too; whatever is still in use elsewhere is simply sent again. */
export const wipe = (g: THREE.Object3D, all = false) => { g.removeFromParent(); g.traverse(o => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh) m.dispose(); else (o as THREE.Mesh).geometry?.dispose(); if (!all) return; if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose(); for (const q of m.material ? Array.isArray(m.material) ? m.material : [m.material] : []) for (const t of Object.values(q)) if (t instanceof THREE.Texture) t.dispose(); }); };
/**
 * One of the four real areas, in tiles. Roads, traffic and the places you can visit are there from the start; houses and street life
 * are built ahead of you and taken away behind you. Everything follows from the map and fixed seeds, so it is the same city every time.
 */
export class Land implements Area {
  readonly name: AreaId; readonly d: WorldData; readonly ix: MapIndex; readonly g: Graph; readonly group = new THREE.Group(); readonly solids: Solids; readonly life: Life; readonly lights: Signals; hedges: number[][] = []; names: number[][] = []; heroes: Hero[] = [];
  private cells = new Map<string, Cell>(); private order: Cell[] = []; private job: { c: Cell; g: Job<unknown>; near: boolean } | null = null; private kin = new Map<number, Set<number>>(); private faces: ReturnType<typeof nameFaces>; private turf: Turf; private posts: number[][] = []; private n = 0; private px = 0; private pz = 0; private vx = 0; private vz = 0; private t = 0;
  /** A tile's houses have arrived: the small map wants to draw them. */ onHouses = (_: ExploreBld[]) => { };
  private constructor(readonly book: Book, readonly index: ExploreIndex, say: ConstructorParameters<typeof Life>[2], honk: ConstructorParameters<typeof Life>[3]) {
    const X = index; if (book.road) X.roads.forEach(r => book.road!(r as Road)); this.name = X.id; const d: WorldData = this.d = { radius: 1e6, roads: X.roads as Road[], buildings: [], areas: X.areas, rails: X.rails as WorldData['rails'], places: {} }; this.ix = new MapIndex(d); this.g = new Graph(d, true);
    // the map is cut at every junction: find the roads that are really one road, so that kerbs run through
    const at = new Map<number, { r: Road; a: number }[]>(); for (const r of X.roads) for (const [n, i, j] of [[r.a, 0, 2], [r.z, r.p.length - 2, r.p.length - 4]]) (at.get(n) ?? at.set(n, []).get(n)!).push({ r, a: Math.atan2(r.p[j] - r.p[i], r.p[j + 1] - r.p[i + 1]) }); for (const l of at.values()) for (const p of l) for (const q of l) if (p !== q && Math.cos(p.a - q.a) < -.8) (this.kin.get(p.r.id) ?? this.kin.set(p.r.id, new Set()).get(p.r.id)!).add(q.r.id);
    const refs = new Map(X.tiles.map(t => [t.i + ',' + t.j, t])), I = X.tiles.map(t => t.i), J = X.tiles.map(t => t.j), pad = Math.ceil(NEAR / X.tile); for (let i = Math.min(...I) - pad; i <= Math.max(...I) + pad; i++) for (let j = Math.min(...J) - pad; j <= Math.max(...J) + pad; j++) { const k = i + ',' + j, ref = refs.get(k) ?? null, c: Cell = { k, i, j, ref, data: ref ? null : NONE(i, j), asked: !ref, d: 1e9, far: null, near: null, site: null, bits: null, posts: [] }; this.cells.set(k, c); this.order.push(c); }
    soil(this.group); this.faces = nameFaces(X.roads); this.lights = new Signals(d, this.ix, book.signals, this.posts); this.group.add(this.lights.group); this.turf = new Turf(d, this.ix, (x, z, m = 0) => book.A.keep.some(p => Math.hypot(x - p[0], z - p[1]) < p[2] + m), book.A.gate); this.group.add(this.turf.group);
    this.solids = new Solids(this.ix, this.posts); this.life = new Life(this.ix, this.g, say, honk); this.life.lights = this.lights; this.life.solid = this.solids; this.group.add(this.life.group);
  }
  /** Fetch the map, build the places, and everything round the starting point. Runs behind the loading screen. */
  static async open(book: Book, say: ConstructorParameters<typeof Life>[2], honk: ConstructorParameters<typeof Life>[3], step: (k: number) => Promise<void>, houses: Land['onHouses']) {
    const r = await fetch(`./explore/${book.id}/index.json`); if (!r.ok) throw new Error('map ' + r.status); const L = new Land(book, await r.json() as ExploreIndex, say, honk), X = L.index; L.onHouses = houses; await step(.2);
    const ask = new Set<Cell>(); for (const p of [...X.places, X.spawn, ...(book.needs ?? []).map(([x, z]) => ({ x, z }))]) { const i = Math.floor(p.x / X.tile), j = Math.floor(p.z / X.tile); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = L.cells.get(i + a + ',' + (j + b)); if (c) ask.add(c); } } for (const c of L.order) { c.d = L.dist(c, X.spawn.x, X.spawn.z); if (c.d < FAR) ask.add(c); } await Promise.all([fonts(), ...[...ask].map(c => L.fetch(c, 4))]); await step(.35);
    const h = book.heroes(L); for (;;) { const q = h.next(); if (q.done) { L.heroes = q.value; break; } await step(.45); } { const e = edges(L); for (;;) { const q = e.next(); if (q.done) { L.heroes.push(...q.value.heroes); L.posts.push(...q.value.solids); L.solids.add(q.value.solids); break; } await step(.48); } } for (const o of L.heroes) { L.group.add(o.o); o.o.updateMatrixWorld(true); if (o.solids) { L.posts.push(...o.solids); L.solids.add(o.solids); } }
    const near = L.order.filter(c => c.d < NEAR * .8).sort((a, b) => a.d - b.d); let k = 0; for (const c of near) { run(L.raise(c)); run(L.finish(c)); await step(.5 + .25 * ++k / near.length); } k = 0; for (const c of L.order) if (!c.far && c.data && c.d < FAR) { run(L.raise(c)); if (++k % 6 === 0) await step(.75 + .002 * k); } return L;
  }
  private dist(c: Cell, x: number, z: number) { const S = this.index.tile; return Math.hypot(Math.max(0, Math.abs((c.i + .5) * S - x) - S / 2), Math.max(0, Math.abs((c.j + .5) * S - z) - S / 2)); }
  place(id: string): Place { return this.index.places.find(p => p.id === id)!; }
  /** `tries`: how often to ask again before giving up for now. A phone on the move loses a download easily. */
  private async fetch(c: Cell, tries = 1) { if (c.asked) return; c.asked = true; try { let r!: Response; for (let n = 1; ; n++) { try { r = await fetch(`./explore/${this.name}/${c.i}_${c.j}.json`); if (!r.ok) throw new Error('tile ' + r.status); break; } catch (e) { if (n >= tries) throw e; await new Promise(q => setTimeout(q, 350 * n * n)); } } const d = await r.json() as Data, F = this.index.floor; if (this.book.road) d.roads.forEach(r => this.book.road!(r as Road)); if (this.book.drop) d.buildings = d.buildings.filter(b => !this.book.drop!(b)); for (const b of d.buildings) { b.h ??= b.l * F + .9; this.book.dress?.(b); } const mine = this.net ??= new Set(this.index.roads.map(q => q.id)), lanes = d.roads.filter(q => !mine.has(q.id)); this.ix.add(d.buildings, lanes); this.d.buildings.push(...d.buildings); c.data = d; this.onHouses(d.buildings); } catch { c.asked = false; } }
  private net: Set<number> | null = null;
  /** Houses, roads and water of one tile. */
  private *raise(c: Cell): Job { const S = this.index.tile, x0 = c.i * S, z0 = c.j * S, q = c.data!, g = new THREE.Group(), edge = (v: number) => Math.abs(v - Math.round(v / S) * S) < .06; c.posts = this.posts.filter(p => p[0] > x0 - 20 && p[0] < x0 + S + 20 && p[1] > z0 - 20 && p[1] < z0 + S + 20); c.site = { d: { radius: 1e6, roads: q.roads as Road[], buildings: q.buildings, areas: q.areas, rails: q.rails as WorldData['rails'], places: {} }, ix: this.ix, A: this.book.A, group: g, posts: c.posts, cell: S, box: [x0, z0, x0 + S, z0 + S], cut: (x, z) => edge(x) || edge(z), kin: r => this.kin.get(r.id), faces: this.faces, bare: true }; c.far = g; this.group.add(g); yield* shell(c.site); viaduct(c.site); }
  /** Everything else in it. */
  private *finish(c: Cell): Job { const g = new THREE.Group(), had = c.posts.length; c.near = g; this.group.add(g); const b = yield* detail({ ...c.site!, group: g }); c.posts = c.posts.slice(had); this.solids.add(c.posts); c.bits = b; this.hedges.push(...b.streets.hedges); this.names.push(...b.names); }
  private strip(c: Cell) { if (!c.near) return; if (this.job?.c === c && this.job.near) this.job = null; c.bits?.streets.clear(); wipe(c.near); c.near = null; if (c.bits) { this.solids.drop(c.posts); const h = new Set(c.bits.streets.hedges), n = new Set(c.bits.names); this.hedges = this.hedges.filter(q => !h.has(q)); this.names = this.names.filter(q => !n.has(q)); } c.bits = null; c.posts = []; }
  private raze(c: Cell) { this.strip(c); if (!c.far) return; if (this.job?.c === c) this.job = null; wipe(c.far); c.far = null; c.site = null; }
  /** How many tiles still need work close by: for the tests. */
  get state() { let far = 0, near = 0, wait = 0; for (const c of this.order) { if (c.far) far++; if (c.bits) near++; if (!c.data && c.d < NEAR) wait++; } return { far, near, wait, job: this.job?.c.k ?? '' }; }
  tick(x: number, z: number, all = false) {
    if (Math.hypot(x - this.px, z - this.pz) < 30) { this.vx += ((x - this.px) * 60 - this.vx) * .03; this.vz += ((z - this.pz) * 60 - this.vz) * .03; } else this.vx = this.vz = 0; this.px = x; this.pz = z; const dt = Math.max(0, Math.min(.1, clock.value - this.t)); this.t = clock.value;
    if (all || this.n++ % 10 === 0) { const ax = x + this.vx * 5, az = z + this.vz * 5; for (const c of this.order) { const d = this.dist(c, x, z); c.d = Math.min(d, this.dist(c, ax, az)); if (d > NEAR + 190) this.strip(c); if (d > FAR + 190) this.raze(c); else if (c.d < FAR + 260 && !c.asked) void this.fetch(c); } this.order.sort((a, b) => a.d - b.d); for (const h of this.heroes) h.o.visible = Math.hypot(h.x - x, h.z - z) < h.r; }
    for (const h of this.heroes) if (h.o.visible) h.tick?.(this.t, dt, x, z);
    this.turf.tick(x, z, all); for (const c of this.order) { if (c.d > NEAR + 200) break; c.bits?.tick(x, z, all); }
    while (all || crew.left > 0) {
      if (!this.job) { const ready = (c: Cell) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = this.cells.get(c.i + a + ',' + (c.j + b)); if (q && !q.data) return false; } return true; }; const c = this.order.find(q => q.data && ((!q.far && q.d < (all ? NEAR : FAR)) || (q.far && !q.near && q.d < (all ? 260 : NEAR) && ready(q)))); if (!c) return; this.job = c.far ? { c, g: this.finish(c), near: true } : { c, g: this.raise(c), near: false }; }
      if (all) run(this.job.g); else if (!crew.work(this.job.g)) return; const was = this.job; this.job = null; if (was.near) was.c.bits?.tick(x, z, all); 
    }
  }
}
