import * as THREE from 'three';
import { low } from './device'; import { MAJOR, MapIndex, hash, inPoly } from './mapdata'; import { toon } from './toon';
/** Plants that come in drifts: white kash phool on the empty plots, and wildflowers in the grass. */
const vn = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p: number, q: number) => hash(p * 7919 + q * 104729 + 11); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
const geo = (p: number[], c: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }, rgb = (c: string) => new THREE.Color(c).toArray() as number[];
/** A clump of kash: arching blades and feathery plumes that lean with the wind. */
function kash() {
  const p: number[] = [], c: number[] = [], lo = rgb('#6f9048'), hi = rgb('#bcd07a'), stem = rgb('#b8b87a'), w0 = rgb('#b9ab98'), w1 = rgb('#dcd5cc'); const tri = (a: number[], b: number[], d: number[], x: number[], y: number[], z: number[]) => { p.push(...a, ...b, ...d); c.push(...x, ...y, ...z); };
  for (let i = 0; i < 10; i++) { const a = i * 2.4, r = .06 + hash(i) * .2, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .75 + hash(i * 3) * .55, l = .38 * h, dx = -Math.sin(a + .6) * .028, dz = Math.cos(a + .6) * .028; tri([x - dx, 0, z - dz], [x + dx, 0, z + dz], [x + Math.cos(a) * l, h, z + Math.sin(a) * l], lo, lo, hi); }
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + .4, r = .05 + hash(i + 20) * .14, h = 1.35 + hash(i + 30) * .55, bx = Math.cos(a) * r, bz = Math.sin(a) * r, lx = Math.cos(a) * h * .10, lz = Math.sin(a) * h * .10, at = (t: number) => [bx + lx * t * t + Math.cos(a) * Math.max(0, t - .8) ** 2 * 1.6, h * (t - Math.max(0, t - .85) ** 2), bz + lz * t * t + Math.sin(a) * Math.max(0, t - .8) ** 2 * 1.6]; tri([bx - .007, 0, bz], [bx + .007, 0, bz], at(.7), stem, stem, w0); const N = low ? 5 : 7; for (let j = 0; j < N; j++) { const t = .60 + j / N * .40, q = at(t), e = at(t + .15), w = .055 * Math.sin((j + 1.2) / (N + 1.4) * Math.PI) + .012; for (const s of [-1, 1]) { const b = a + (j % 2 ? 1.57 : 0), ux = Math.cos(b) * w * s, uz = Math.sin(b) * w * s; tri(q, [q[0] + ux + (e[0] - q[0]) * .75, q[1] + (e[1] - q[1]) * .8, q[2] + uz + (e[2] - q[2]) * .75], e, w0, w1, w1); } } }
  return geo(p, c);
}
/** A handful of small flowers. The heads are white, so each clump can be dyed its own colour. */
function flowers() { const p: number[] = [], c: number[] = [], g0 = rgb('#2f4a1c'), w = [1, 1, 1], d = [.72, .72, .72]; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .06 + hash(i + 3) * .30, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .16 + hash(i + 8) * .20, s = .044 + hash(i + 5) * .026; p.push(x - .008, 0, z, x + .008, 0, z, x, h, z); c.push(...g0, ...g0, ...g0); for (let k = 0; k < 5; k++) { const b = k / 5 * 6.283 + i, e = b + .95; p.push(x, h + .012, z, x + Math.cos(e) * s, h + .028, z + Math.sin(e) * s, x + Math.cos(b) * s, h + .028, z + Math.sin(b) * s); c.push(...d, ...w, ...w); } } return geo(p, c); }
const sway = (far: number, bend: number, time: { value: number }) => { const m = toon({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 iw=instanceMatrix[3].xyz; float d=distance(iw.xz,cameraPosition.xz); transformed*=1.-smoothstep(${(far * .72).toFixed(1)},${far.toFixed(1)},d); float b=position.y*position.y; transformed.xz+=vec2(.35+sin(uTime*1.3+iw.x*.22+iw.z*.13)+.4*sin(uTime*3.1+iw.x),.6*cos(uTime*1.1+iw.z*.31))*b*${bend.toFixed(3)}; }`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=0.;'); }; m.customProgramCacheKey = () => 'sway' + far; return m; };
interface Sort { g: THREE.BufferGeometry; m: THREE.Material; tile: number; range: number; per: number; /** Room it needs beside a road, on top of the pavement. */ gap: number; want: (x: number, z: number, h: number) => boolean; dress: (h: number, c: THREE.Color) => number }
const DYE = ['#ffd23a', '#ff7ab0', '#fff6e8', '#b88aff', '#ff8a4a'].map(c => new THREE.Color(c));
let sorts: Sort[] | null = null;
class Drift {
  private live = new Map<string, THREE.InstancedMesh | null>(); private pool: THREE.InstancedMesh[] = [];
  constructor(private s: Sort, private group: THREE.Group, private ix: MapIndex, private wet: { q: number[]; p: number[] }[], private kept: (x: number, z: number) => boolean) { }
  tick(x: number, z: number, all: boolean) {
    const { tile: L, range: R } = this.s, n = Math.ceil(R / L), I = Math.floor(x / L), J = Math.floor(z / L), far = (i: number, j: number) => Math.hypot(Math.max(0, Math.abs((i + .5) * L - x) - L / 2), Math.max(0, Math.abs((j + .5) * L - z) - L / 2));
    for (const [k, o] of this.live) { const [i, j] = k.split(',').map(Number); if (far(i, j) > R * 1.12) { this.live.delete(k); if (o) { o.visible = false; this.pool.push(o); } } }
    let best = '', bd = R; for (let i = I - n; i <= I + n; i++) for (let j = J - n; j <= J + n; j++) { const k = i + ',' + j, d = far(i, j); if (d >= R || this.live.has(k)) continue; if (all) this.fill(k, i, j); else if (d < bd) { bd = d; best = k; } } if (best) { const [i, j] = best.split(',').map(Number); this.fill(best, i, j); }
  }
  private fill(k: string, I: number, J: number) {
    const { tile: L, per, gap, want, dress, g, m } = this.s, M = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(); let o: THREE.InstancedMesh | null = null, n = 0;
    for (let i = 0; i < per; i++) { const h = I * 15731 + J * 78959 + i * 37, x = (I + hash(h)) * L, z = (J + hash(h + 1)) * L; if (!want(x, z, hash(h + 6))) continue; const r = this.ix.road(x, z); if (r.road && r.edge < (MAJOR.test(r.road.k) ? 2.7 : /resid|living/.test(r.road.k) ? 1.5 : .4) + gap) continue; if (this.ix.building(x, z) || this.kept(x, z) || this.wet.some(({ q, p }) => x > q[0] && x < q[2] && z > q[1] && z < q[3] && inPoly(p, x, z))) continue;
      if (!o) { o = this.pool.pop() ?? null; if (!o) { o = new THREE.InstancedMesh(g, m, per); o.receiveShadow = true; o.matrixAutoUpdate = false; this.group.add(o); } } const f = hash(h + 2), e = dress(h, c); q.setFromAxisAngle(up, f * 40); M.compose(v.set(x, 0, z), q, s.set(e, e * (.88 + hash(h + 3) * .3), e)); o.setMatrixAt(n, M); o.setColorAt(n++, c); }
    this.live.set(k, o); if (!o) return; o.visible = true; o.count = n; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3((I + .5) * L, 1, (J + .5) * L), L * .8);
  }
}
export class Meadow {
  group = new THREE.Group(); private d: Drift[];
  constructor(ix: MapIndex, wet: { q: number[]; p: number[] }[], kept: (x: number, z: number) => boolean, time: { value: number }) {
    sorts ??= [{ g: kash(), m: sway(low ? 75 : 140, .085, time), tile: 46, range: low ? 75 : 140, per: low ? 70 : 150, gap: .5, want: (x, z, h) => vn(x * .021 + 40, z * .021) > .56 + h * .10, dress: (h, c) => { c.setHSL(.10, .25, .86 + hash(h + 4) * .14); return .78 + hash(h + 5) * .5; } },
      { g: flowers(), m: sway(low ? 30 : 52, .5, time), tile: 26, range: low ? 30 : 52, per: low ? 60 : 130, gap: .2, want: (x, z, h) => vn(x * .045, z * .045 + 90) > .52 + h * .16, dress: (h, c) => { c.copy(DYE[Math.floor(hash(h + 9) * 5)]); return .8 + hash(h + 5) * .7; } }];
    this.d = sorts.map(s => new Drift(s, this.group, ix, wet, kept));
  }
  tick(x: number, z: number, all: boolean) { for (const d of this.d) d.tick(x, z, all); }
}
