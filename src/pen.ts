import * as THREE from 'three';
import { FLEX } from './express'; import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
/**
 * Ink lines for the two leads. Every vertex of the outline carries a pen weight and an ink colour, and each part is drawn as two hulls in one go:
 * a fine line, thinner the more a spot is tucked in (collars, creases, under the chin), and a bold one set back a little, so it only
 * shows where nothing of the body lies right behind it. That is the outer silhouette, whatever the pose.
 */
const BACK = .034, CELL = .008, DARK = '#1a1026';
let mat: THREE.Material | null = null; type Flex = { jaw: { value: number }; cheek: { value: number } };
/** `pen.x` is the width in metres, `pen.y` how far the line is set back. */
export const penMat = (flex?: Flex) => { if (mat && !flex) return mat; const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); m.onBeforeCompile = s => { if (flex) { s.uniforms.jaw = flex.jaw; s.uniforms.cheek = flex.cheek; } s.vertexShader = 'attribute vec2 pen;\n' + (flex ? FLEX : '') + (flex ? s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed=flex(transformed);') : s.vertexShader).replace('#include <project_vertex>', `#include <project_vertex>
#ifdef USE_SKINNING
 vec3 pn=objectNormal;
#else
 vec3 pn=normal;
#endif
 mvPosition.xyz+=normalize(normalMatrix*pn)*pen.x*clamp(-mvPosition.z*.22,.55,3.2); mvPosition.xyz*=1.+pen.y/max(.2,length(mvPosition.xyz)); gl_Position=projectionMatrix*mvPosition;`); }; m.customProgramCacheKey = () => flex ? 'penF' : 'pen'; return flex ? m : mat = m; };

export interface Stroke { /** Width of the fine line and of the bold one. */ fine: number; bold: number; color: THREE.Color }
/** Two hulls in one geometry: `at(i)` gives the pen for each vertex. */
export function strokes(g: THREE.BufferGeometry, at: (i: number) => Stroke, bold = true) {
  const n = g.attributes.position.count, k = bold ? 2 : 1, pen = new Float32Array(n * k * 2), col = new Float32Array(n * k * 3), src = g.index!.array, idx = new Uint32Array(src.length * k), o = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'skinIndex', 'skinWeight']) { const a = g.attributes[name] as THREE.BufferAttribute | undefined; if (!a) continue; const A = a.array.constructor as Float32ArrayConstructor, q = new A(a.array.length * k); q.set(a.array as Float32Array); if (bold) q.set(a.array as Float32Array, a.array.length); o.setAttribute(name, new THREE.BufferAttribute(q, a.itemSize)); }
  for (let i = 0; i < n; i++) { const s = at(i); for (let j = 0; j < k; j++) { const v = i + j * n; pen[v * 2] = j ? s.bold : s.fine; pen[v * 2 + 1] = j ? BACK : 0; s.color.toArray(col, v * 3); } } idx.set(src); if (bold) for (let i = 0; i < src.length; i++) idx[src.length + i] = src[i] + n;
  o.setAttribute('pen', new THREE.BufferAttribute(pen, 2)); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setIndex(new THREE.BufferAttribute(idx, 1)); return o;
}

/** Which small cubes of space the body fills, so a vertex can tell how much room it has around it. */
class Room {
  private lo = new THREE.Vector3(); private n = [0, 0, 0]; private d: Uint8Array;
  constructor(parts: THREE.BufferGeometry[]) { const b = new THREE.Box3(); for (const g of parts) { g.computeBoundingBox(); b.union(g.boundingBox!); } b.expandByScalar(.02); this.lo.copy(b.min); const s = b.getSize(new THREE.Vector3()); this.n = [s.x, s.y, s.z].map(v => Math.ceil(v / CELL) + 1); this.d = new Uint8Array(this.n[0] * this.n[1] * this.n[2]);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); for (const g of parts) { const p = g.attributes.position, ix = g.index!; for (let i = 0; i < ix.count; i += 3) { A.fromBufferAttribute(p, ix.getX(i)); B.fromBufferAttribute(p, ix.getX(i + 1)).sub(A); C.fromBufferAttribute(p, ix.getX(i + 2)).sub(A); const k = Math.ceil(Math.max(B.length(), C.length()) / (CELL * .7)); for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const j = this.cell(A.x + (B.x * u + C.x * v) / k, A.y + (B.y * u + C.y * v) / k, A.z + (B.z * u + C.z * v) / k); if (j >= 0) this.d[j] = 1; } } } }
  private cell(x: number, y: number, z: number) { const [a, b, c] = this.n, i = Math.floor((x - this.lo.x) / CELL), j = Math.floor((y - this.lo.y) / CELL), k = Math.floor((z - this.lo.z) / CELL); return i < 0 || j < 0 || k < 0 || i >= a || j >= b || k >= c ? -1 : (k * b + j) * a + i; }
  /** 0 when tucked against something, 1 when nothing is within a hand's width. */
  open(p: THREE.Vector3, n: THREE.Vector3) { const t = Math.abs(n.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), s = t.clone().cross(n).normalize(), u = n.clone().cross(s); let sum = 0; for (const [a, b, w] of [[0, 0, 2], [.75, 0, 1], [-.75, 0, 1], [0, .75, 1], [0, -.75, 1]]) { const dx = n.x + s.x * a + u.x * b, dy = n.y + s.y * a + u.y * b, dz = n.z + s.z * a + u.z * b; let k = 0; const N = 10; for (; k < N; k++) { const r = .017 + k * .0085, j = this.cell(p.x + dx * r, p.y + dy * r, p.z + dz * r); if (j >= 0 && this.d[j]) break; } sum += w * k / N; } return sum / 6; }
}

/** Replace the plain outline of one lead. `joints` are the parts that move on their own; everything else is joined to the nearest one. */
export function penInk(root: THREE.Object3D, joints: THREE.Object3D[], o: { skin: THREE.Material; face: THREE.Material; loose: THREE.Object3D[]; hair?: THREE.BufferGeometry; /** The face bends, so its line has to bend with it. */ flex?: Flex }) {
  root.updateMatrixWorld(true); const own = new Set(joints), by = new Map<THREE.Object3D, { g: THREE.BufferGeometry; w: number; m: THREE.Material; world: THREE.BufferGeometry }[]>(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  root.traverse(q => { if (!(q instanceof THREE.Mesh) || q instanceof THREE.SkinnedMesh || q.userData.noInk) return; let j: THREE.Object3D | null = q; while (j && !own.has(j)) j = j.parent; j ??= root; const c = new THREE.BufferGeometry(); c.setAttribute('position', q.geometry.attributes.position.clone()); if (q.geometry.index) c.setIndex(q.geometry.index.clone()); const g = mergeVertices(c, 1e-4); g.applyMatrix4(q.matrixWorld); g.computeVertexNormals(); const world = g.clone(); g.applyMatrix4(j.matrixWorld.clone().invert()); (by.get(j) ?? by.set(j, []).get(j)!).push({ g, world, w: q.userData.ink ?? .0042, m: q.material as THREE.Material }); });
  const solid = [...by].filter(([j]) => !o.loose.includes(j)).flatMap(([, l]) => l.map(q => q.world)); if (o.hair) solid.push(o.hair); const room = new Room(solid); let tris = 0;
  for (const [j, l] of by) for (const kind of [0, 1, 2]) { // the bold line only goes round the big shapes, never round a button
    const trim = kind === 1, set = l.filter(q => (q.m === o.face ? 2 : q.w < .004 ? 1 : 0) === kind); if (!set.length) continue; const P: number[] = [], N: number[] = [], I: number[] = [], S: Stroke[] = [];
    for (const q of set) { const base = P.length / 3, p = q.world.attributes.position, n = q.world.attributes.normal, gp = q.g.attributes.position, gn = q.g.attributes.normal, face = q.m === o.face, skin = face || q.m === o.skin, color = new THREE.Color((q.m.userData.line as string | undefined) ?? (skin ? '#5a2430' : DARK));
      for (let i = 0; i < p.count; i++) { P.push(gp.getX(i), gp.getY(i), gp.getZ(i)); N.push(gn.getX(i), gn.getY(i), gn.getZ(i)); v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); const k = o.loose.includes(j) ? .85 : room.open(v, nn), under = 1 + .30 * Math.max(0, -nn.y), s = THREE.MathUtils.smoothstep(k, .15, .85), part = face ? .42 : skin ? .55 : 1; S.push({ fine: q.w * (.30 + .50 * s) * (skin ? .7 : 1) * under, bold: .0082 * part * (.45 + .55 * s) * under, color }); }
      const ix = q.g.index!; for (let i = 0; i < ix.count; i++) I.push(base + ix.getX(i)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const h = new THREE.Mesh(strokes(g, i => S[i], !trim), penMat(kind === 2 ? o.flex : undefined)); h.userData.noInk = h.userData.pen = true; j.add(h); tris += h.geometry.index!.count / 3; }
  root.userData.penTris = tris;
}
