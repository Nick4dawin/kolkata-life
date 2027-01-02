import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ink, toon } from './toon';
export { CHAWALA, FOLK, GRANNY, UNCLES, type Walker } from './folk'; export { cat, type Critter, dog, kalu } from './beasts';
/** Street life. Every prop is one merged mesh with painted-on colours, so a busy road stays cheap to draw. */
const paint = toon({ vertexColors: true, rim: .22 }), glowM = toon({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: .9 });
type V3 = [number, number, number];
export class Kit {
  private g: THREE.BufferGeometry[] = []; private l: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, c: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], lamp = false) { let q = g.index ? g.toNonIndexed() : g.clone(); for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))); const k = new THREE.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); (lamp ? this.l : this.g).push(q); return this; }
  box(w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], round = .02) { return this.add(round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), c, p, r); }
  ball(rx: number, ry: number, rz: number, c: string, p: V3, r: V3 = [0, 0, 0]) { return this.add(new THREE.SphereGeometry(1, 14, 10), c, p, r, [rx, ry, rz]); }
  cyl(r0: number, r1: number, h: number, c: string, p: V3, r: V3 = [0, 0, 0], n = 14) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n), c, p, r); }
  cap(r: number, h: number, c: string, p: V3, q: V3 = [0, 0, 0]) { return this.add(new THREE.CapsuleGeometry(r, h, 4, 10), c, p, q); }
  lamp(w: number, h: number, d: number, c: string, p: V3) { return this.add(new THREE.BoxGeometry(w, h, d), c, p, [0, 0, 0], [1, 1, 1], true); }
  /** Side profile (z, y) pulled across the width. */
  side(pts: [number, number][], w: number, c: string, bev = .05) { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 6 }).rotateY(-Math.PI / 2).translate(w / 2 - bev, 0, 0); return this.add(g, c); }
  /** A shape that brings its own colours. */
  own(g: THREE.BufferGeometry, p: V3 = [0, 0, 0], ry = 0, k = 1) { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(k, k, k))); this.g.push(q); return this; }
  /** The bare shapes, for merging into something bigger. */
  parts() { return { solid: this.g.length ? mergeGeometries(this.g) : null, lamp: this.l.length ? mergeGeometries(this.l) : null }; }
  mesh(w = .012) { const m = new THREE.Mesh(mergeGeometries(this.g), paint); m.castShadow = m.receiveShadow = true; if (w) ink(m, w); if (this.l.length) { const q = new THREE.Mesh(mergeGeometries(this.l), glowM); q.userData.noInk = true; m.add(q); } return m; }
}

// ---------------- little things ----------------
export const bhar = () => { const k = new Kit(), wall = new THREE.LatheGeometry([[0, 0], [.024, 0], [.026, .004], [.031, .036], [.0355, .066], [.0375, .070], [.0365, .074], [.0335, .074], [.032, .060], [.031, .058]].map(p => new THREE.Vector2(...p as [number, number])), 20); return k.add(wall, '#c26a42').cyl(.0325, .0325, .003, '#d9a066', [0, .0625, 0], [0, 0, 0], 20).cyl(.0275, .0275, .003, '#e6b67c', [.002, .0632, .001], [0, 0, 0], 20).mesh(.0022); };
export const biscuit = () => new Kit().cyl(.032, .032, .009, '#e8b86a', [0, 0, 0], [Math.PI / 2, 0, 0]).mesh(.002);
export const bottle = () => { const o: V3 = [0, 0, 0], g = new THREE.LatheGeometry([[0, .002], [.029, 0], [.032, .004], [.032, .142], [.0305, .156], [.0240, .178], [.0155, .197], [.0125, .212], [.0120, .238], [.0140, .240], [.0140, .247], [0, .248]].map(q => new THREE.Vector2(...q as [number, number])), 26); return new Kit().add(g, '#7a4a22').cyl(.0330, .0330, .070, '#f3dfae', [0, .078, 0], o, 26).cyl(.0330, .0330, .006, '#b3382f', [0, .108, 0], o, 26).cyl(.0142, .0142, .006, '#d9a83c', [0, .244, 0], o, 18).mesh(.0022); };
/** A phone. Long along x with its top at +x, and the screen towards +z. */
export function phone() {
  const w = .152, h = .0735, r = .0105, sh = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; sh.absarc(a, b, r, 0, Math.PI / 2); sh.absarc(-a, b, r, Math.PI / 2, Math.PI); sh.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); sh.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const g = new THREE.Group(), body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .0062, bevelEnabled: true, bevelSize: .0009, bevelThickness: .0009, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -.0031), toon({ color: '#23212c', rim: .5, shine: .6 }));
  const t = document.createElement('canvas'); t.width = 256; t.height = 512; const c = t.getContext('2d')!, q = c.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#2b3f78'); q.addColorStop(1, '#7a3f78'); c.fillStyle = q; c.fillRect(0, 0, 256, 512); c.fillStyle = '#ffe3d4'; c.beginPath(); c.arc(128, 170, 54, 0, 7); c.fill(); c.fillStyle = '#e8788c'; c.font = '700 54px sans-serif'; c.textAlign = 'center'; c.fillText('♥', 128, 190); c.fillStyle = '#fff'; c.font = '600 30px sans-serif'; c.fillText('Calling…', 128, 276); c.fillStyle = '#e5484d'; c.beginPath(); c.arc(128, 420, 34, 0, 7); c.fill(); const m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; const glass = new THREE.Mesh(new THREE.PlaneGeometry(h - .006, w - .006).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: m })); glass.position.z = .0043; glass.userData.noInk = true;
  const cam = new THREE.Mesh(new THREE.BoxGeometry(.030, .030, .002), toon({ color: '#15131c', shine: .6 })); cam.position.set(.052, .016, -.0047); g.add(body, glass, cam); g.traverse(o => o.castShadow = true); return g;
}
