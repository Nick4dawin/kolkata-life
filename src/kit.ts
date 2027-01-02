import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bake, toon } from './toon';
import type { MapIndex } from './mapdata';
/** Building parts shared by the places in the story. Everything is baked afterwards, so one place costs a handful of draw calls. */
type G2 = CanvasRenderingContext2D; type O3 = THREE.Object3D;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rand = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const mats = new Map<string, ReturnType<typeof toon>>();
/** Shared by colour. */
export const M = (color: string, o: Parameters<typeof toon>[0] = {}) => { const k = color + JSON.stringify(o); return mats.get(k) ?? mats.set(k, toon({ color, ...o })).get(k)!; };
export const glow = (color: string, k = 1.6) => M(color, { emissive: color, emissiveIntensity: k });
export const tex = (w: number, h: number, draw: (g: G2, w: number, h: number) => void, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
/** A box given by its edges. */
export const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material) => { const o = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return o; };
/** The same with soft edges that catch the light. */
export const soft = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material, r = .03) => { const o = mesh(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 2, Math.min(r, (x1 - x0) / 2.1, (y1 - y0) / 2.1, (z1 - z0) / 2.1)), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return o; };
export const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, n = 14) => { const o = mesh(new THREE.CylinderGeometry(r0, r1, h, n), m); o.position.set(x, y, z); return o; };
export const orb = (r: number, m: THREE.Material, x: number, y: number, z: number, sy = 1) => { const o = mesh(new THREE.SphereGeometry(r, 12, 9), m); o.scale.y = sy; o.position.set(x, y, z); return o; };
/** A rod between two points. */
export const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, n = 6) => { const d = b.clone().sub(a), o = mesh(new THREE.CylinderGeometry(r, r, d.length(), n), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
export const at = <T extends O3>(o: T, x: number, y: number, z: number, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
export const grp = (...o: O3[]) => { const g = new THREE.Group(); g.add(...o); return g; };
/** Small folded leaves round a middle point. They are lit like one round bush, so the shade stays calm. */
function leaves(n: number, rx: number, ry: number, rz: number, s: number, seed: number) {
  const r = rand(seed * 7919 + 13), P: number[] = [], N: number[] = [], c = V(), a = V(), b = V(), d = V(); for (let i = 0; i < n; i++) { const t = r() * 6.283, h = r() * 1.7 - .7, q = Math.sqrt(Math.max(0, 1 - Math.min(1, h * h))), k = .62 + r() * .38; d.set(Math.cos(t) * q, h, Math.sin(t) * q).normalize(); c.set(d.x * rx * k, d.y * ry * k, d.z * rz * k); a.set(r() - .5, r() - .3, r() - .5).normalize(); b.crossVectors(a, d).normalize(); const l = s * (.7 + r() * .7), w = l * .42; const p = [c.clone().addScaledVector(a, -l * .5), c.clone().addScaledVector(b, w * .5).addScaledVector(d, .2 * w), c.clone().addScaledVector(a, l * .6), c.clone().addScaledVector(b, -w * .5).addScaledVector(d, .2 * w)]; for (const j of [0, 1, 2, 0, 2, 3]) { P.push(p[j].x, p[j].y, p[j].z); N.push(d.x, d.y * .8 + .25, d.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
const LEAF = ['#2f6b3a', '#4c8f3c', '#79b346'];
/** A leafy clump, with flowers if a colour is given. */
export function bush(x: number, y: number, z: number, rx: number, ry: number, rz: number, o: { n?: number; s?: number; seed?: number; flower?: string; some?: number; cols?: string[] } = {}) {
  const g = new THREE.Group(), n = o.n ?? 60, seed = o.seed ?? Math.round((x + 31) * 17 + (z + 7) * 5), C = o.cols ?? LEAF; C.forEach((c, i) => { const m = new THREE.Mesh(leaves(Math.round(n * [.42, .36, .22][i]), rx * (.92 + i * .05), ry * (.92 + i * .05), rz * (.92 + i * .05), o.s ?? .11, seed + i), M(c, { side: THREE.DoubleSide })); m.castShadow = i === 0; g.add(m); });
  if (o.flower) g.add(new THREE.Mesh(leaves(Math.round(n * (o.some ?? .3)), rx * 1.08, ry * 1.08, rz * 1.08, (o.s ?? .11) * .72, seed + 9), M(o.flower, { side: THREE.DoubleSide, emissive: o.flower, emissiveIntensity: .12 }))); g.position.set(x, y, z); return g;
}
/** A potted plant. `pot` is the colour of the pot. */
export function pot(x: number, z: number, s = 1, o: { pot?: string; flower?: string; tall?: boolean; seed?: number; y?: number } = {}) {
  const p = M(o.pot ?? '#c4704a'), g = grp(cyl(.17, .115, .28, p, 0, .14, 0, 16), cyl(.19, .19, .05, p, 0, .28, 0, 16), cyl(.155, .155, .02, M('#4a342a'), 0, .30, 0, 12)), sd = o.seed ?? Math.round(x * 31 + z * 11 + 400); if (o.tall) { const r = rand(sd + 3); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = .42 + r() * .36, k = .10 + r() * .16, q = new THREE.Mesh(new THREE.PlaneGeometry(.075, l, 1, 4), M(LEAF[i % 3], { side: THREE.DoubleSide })), pa = q.geometry.attributes.position; for (let j = 0; j < pa.count; j++) { const t = pa.getY(j) / l + .5; pa.setXYZ(j, pa.getX(j) * (1 - t * .8) * (.5 + t * 1.6), t * l, k * t * t * 1.6); } q.geometry.computeVertexNormals(); q.position.y = .28; q.rotation.y = a; q.castShadow = true; g.add(q); } } else g.add(bush(0, .47, 0, .21, .20, .21, { n: 54, s: .10, seed: sd, flower: o.flower })); g.position.set(x, o.y ?? 0, z); g.scale.setScalar(s); return g;
}
/** A strip of cloth or tin along x with a wavy or scalloped lower edge. */
export const scallop = (x0: number, x1: number, y: number, z: number, h: number, n: number, m: THREE.Material) => { const s = new THREE.Shape(), w = (x1 - x0) / n; s.moveTo(x0, y); s.lineTo(x0, y - h * .45); for (let i = 0; i < n; i++) s.absarc(x0 + w * (i + .5), y - h * .45, w / 2, Math.PI, Math.PI * 2, false); s.lineTo(x1, y); const o = mesh(new THREE.ShapeGeometry(s, 5), m); o.position.z = z; return o; };
/** Terracotta tiles on a slope, from its top edge down. */
export function tiles(x0: number, x1: number, y0: number, z0: number, y1: number, z1: number, m: THREE.Material, rows = 4) {
  const g = new THREE.Group(), L = Math.hypot(y1 - y0, z1 - z0), a = Math.atan2(y0 - y1, z1 - z0), n = Math.round((x1 - x0) / .17), w = (x1 - x0) / n, l = L / rows * 1.16; for (let r = rows - 1; r >= 0; r--) for (let i = 0; i < n; i++) { const t = (r + .5) / rows, q = new THREE.CylinderGeometry(w * .54, w * .60, l, 7, 1, true, -Math.PI / 2, Math.PI); q.rotateX(Math.PI / 2); const o = mesh(q, m); o.position.set(x0 + w * (i + .5), y0 + (y1 - y0) * t + .012, z0 + (z1 - z0) * t); o.rotation.x = a + .05; g.add(o); } return g;
}
/** All painted boards of a place share one picture: `add` paints a board and hands back the mesh, `done` uploads. */
export class Board {
  private c = document.createElement('canvas'); private g: G2; private x = 0; private y = 0; private row = 0; readonly lit: THREE.MeshToonMaterial; readonly dull: THREE.MeshToonMaterial; private t: THREE.CanvasTexture;
  constructor(readonly size = 2048, k = .42) { this.c.width = this.c.height = size; this.g = this.c.getContext('2d')!; const t = this.t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.lit = toon({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: k }); this.dull = toon({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .07 }); }
  add(w: number, h: number, draw: (g: G2, W: number, H: number) => void, o: { px?: number; dull?: boolean } = {}) {
    const S = this.size, px = Math.min(o.px ?? 120, (S - 4) / w), W = Math.round(w * px), H = Math.round(h * px); if (this.x + W + 2 > S) { this.x = 0; this.y += this.row + 2; this.row = 0; } if (this.y + H > S) throw new Error('board is full'); const g = this.g, { x, y } = this; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, W, H); g.restore(); this.x += W + 2; this.row = Math.max(this.row, H);
    const q = new THREE.PlaneGeometry(w, h), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x + .5 + uv.getX(i) * (W - 1)) / S, 1 - (y + .5 + (1 - uv.getY(i)) * (H - 1)) / S); const m = new THREE.Mesh(q, o.dull ? this.dull : this.lit); m.receiveShadow = true; return m;
  }
  done() { this.t.needsUpdate = true; }
}
/** Bakes a place and hands it back. */
export const built = (st: THREE.Group, b: Board) => { b.done(); return bake(st); };
/** Letters that stand off a board: the same word painted a few times behind itself. */
export const raised = (g: G2, t: string, x: number, y: number, face: string, side: string, d = 3, w?: number) => { g.fillStyle = side; for (let i = d; i > 0; i--) g.fillText(t, x + i, y + i, w); g.fillStyle = face; g.fillText(t, x, y, w); };
export const bulbs = (pts: THREE.Vector3[], color = '#ffd28a', size = .05, k = 6) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 6, 5), toon({ color, emissive: color, emissiveIntensity: k }), pts.length); const M = new THREE.Matrix4(); pts.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z))); return m; };
export const swag = (x0: number, x1: number, y: number, z: number, n: number, dip: number, per = 9) => { const o: THREE.Vector3[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < per; j++) { const t = j / per; o.push(new THREE.Vector3(x0 + (x1 - x0) * (i + t) / n, y - Math.sin(t * Math.PI) * dip, z)); } return o; };
export function front(f: NonNullable<ReturnType<MapIndex['frontage']>>) { const g = new THREE.Group(); g.position.set(f.x, 0, f.z); g.rotation.y = Math.atan2(f.nx, f.nz); return g; }
