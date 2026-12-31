import * as THREE from 'three';
import { selfShade, toon } from './toon'; import { penMat, strokes } from './pen';
/** Hair for the two leads: separate sculpted clumps, highlight rings that follow the strands (Kajiya-Kay), and spring bones that let it swing. */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, clamp = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep;
const HIS = new THREE.Color('#1a1026'), HERS = new THREE.Color('#1c0e24'), TIPS = new THREE.Color('#4a0c36'), TINT = new THREE.Color();
interface Clump { p: THREE.Vector3[]; w: number; flat?: number; n?: number; /** Higher keeps it full for longer before the tip. */ full?: number; twist?: number; /** Width at the scalp, as a share of the full width. */ root?: number }
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** A point on the skull. Azimuth 0 is the face, positive goes to the wearer's left; 90 degrees up is the crown. */
const on = (az: number, up: number, off = 0) => { const a = az * D, e = up * D, c = Math.cos(e), z = Math.cos(a) * c; return V(Math.sin(a) * c * (.108 + off), Math.sin(e) * (.128 + off), z * ((z > 0 ? .101 : .122) + off) - .008); };
const over = (x: number, z: number, off = 0) => { const q = z + .008, r = q > 0 ? .101 : .122; return V(x, .128 * Math.sqrt(Math.max(.02, 1 - (x / .108) ** 2 - (q / r) ** 2)) + off, z); };

function clumpsHim() {
  const r = rng(77), L: Clump[] = [], j = (k: number) => (r() - .5) * 2 * k;
  const up = (x: number, z: number, h: number) => over(clamp(x, -.096, .096), z, h);
  // front waves: up off the hairline and back, leaning to his left, each with its own height and curl
  [-.080, -.060, -.040, -.020, .001, .022, .043, .063, .081].forEach((x, i) => { const h = [.006, .018, .029, .038, .034, .041, .031, .022, .009][i], q = 1 - Math.abs(x) * 5, a = Math.asin(clamp(x / .108 / .72, -1, 1)) / D, tip = [.005, .013, .002, .017, .004, .015, .003, .012, .003][i], len = [-.050, -.074, -.056, -.082, -.060, -.078, -.054, -.070, -.044][i]; L.push({ p: [on(a + (i % 2 ? 1.5 : -1.5), 42.5 - Math.abs(a) * .16 - (i % 2) * 1.6, -.0125), on(a, 49 - Math.abs(a) * .16, .0005 + h * .16), up(x * 1.03 + .003, .072 - Math.abs(x) * .35, h * .80 + .008 + q * .003), up(x * 1.01 + .011, .040 - Math.abs(x) * .2, h + .003), up(x * .98 + .019 + j(.004), .002, h * .92), up(x * .95 + .025 + j(.005), len * .55, h * .62 + .002), up(x * .93 + .030 + j(.006), len, h * .5 + tip)], w: .0215 + q * .004, flat: .56, twist: .35 + j(.25), full: 3.6, n: 22, root: .46 }); });
  // the row behind them
  [-.078, -.050, -.024, .004, .032, .060, .082].forEach((x, i) => { const h = [.007, .016, .022, .026, .024, .016, .006][i]; L.push({ p: [up(x, .030, -.002), up(x * 1.02 + .006, .004, h), up(x * 1.0 + .012, -.034, h + .003), up(x * .96 + .016 + j(.005), -.068, h), up(x * .94 + .018 + j(.006), -.096, h * .9 + .003), on(180 - x * 700 + j(6), 34 - r() * 8, .012 + (i % 2) * .006)], w: .0235, flat: .52, twist: .25 + j(.3), full: 3.2, n: 16 }); });
  // crown to nape: shorter towards the ears, tapered into the neck
  for (let k = 0; k < 3; k++) for (let i = 0; i < 8 - k; i++) { const v = (i + k * .5) / (7 - k) * 2 - 1, a = 180 + v * 72 + j(4), top = 58 - k * 20, low = Math.max(-33 + v * v * 25, top - 56 - r() * 8); L.push({ p: [on(a, top, .002), on(a + j(4), top - 18, .010 - k * .002), on(a + j(4), (top - 18 + low) / 2, .008 - k * .0025), on(a + j(5), low, .001)], w: .0235 - k * .002, flat: .42, full: 2.6 }); }
  // short sides swept back above the ear, and the sideburn that meets the beard
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) { const a = 63 + i * 20, u = 45 - k * 10; L.push({ p: [on(s * a, u, -.001), on(s * (a + 11), u - 2, .005), on(s * (a + 25), u - 7, .005), on(s * (a + 38), u - 14 + j(3), .002)], w: .0165, flat: .32, full: 2.6, n: 9, root: .2 }); } L.push({ p: [on(s * 78, 16, -.001), on(s * 80, 7, .002), on(s * 81, -2, .001), on(s * 81, -9, -.002)], w: .0095, flat: .25, n: 8, full: 2.4 }); }
  // two strands that never stay up
  L.push({ p: [on(-14, 47, .004), on(-21, 51, .027), on(-29, 38, .028), on(-32, 24, .020), on(-26, 14, .013)], w: .0105, flat: .5, full: 3 }, { p: [on(2, 48, .004), on(-5, 52, .027), on(-14, 40, .028), on(-17, 28, .020), on(-11, 20, .014)], w: .0075, flat: .5, full: 3 });
  return L;
}
function clumpsHer() {
  const r = rng(412), L: Clump[] = [], j = (k: number) => (r() - .5) * 2 * k, P = .020; // the parting sits a little to her left
  for (const s of [-1, 1]) {
    const far = s < 0 ? 1 : 0; // the wide side of the parting
    // curtain: leaves the parting, wraps the temple, falls in front of the shoulder
    for (let i = 0; i < 6; i++) { const z = .062 - i * .021, wv = i % 2 ? 1 : -1, low = -.40 - [.02, .07, .0, .09, .04, .10][i]; L.push({ p: [over(P + s * .001, z, -.005), on(s * (34 + i * 10 - far * 4), 50 - i * 1.5, .014), on(s * (60 + i * 9), 16, .015), V(s * (.113 + i * .003), -.065, .062 - i * .020), V(s * (.106 + i * .005 + wv * .006), -.165, .088 - i * .017), V(s * (.112 + i * .004 - wv * .009), -.275, .128 - i * .013), V(s * (.096 + i * .006 + wv * .008), -.36, .144 - i * .011), V(s * (.088 + i * .007 - wv * .004), low, .142 - i * .012 + wv * .006)], w: .0275 - i * .0006, flat: .46, n: 26, full: 4.6, twist: j(.5) }); }
    for (let i = 0; i < 4; i++) { const a = s * (52 + i * 12), wv = i % 2 ? 1 : -1; L.push({ p: [on(a, 34, .008), on(a + s * 4, 6, .017), V(s * (.120 + i * .002), -.08, .056 - i * .022), V(s * (.112 + wv * .008), -.19, .090 - i * .018), V(s * (.120 - wv * .010), -.29, .124 - i * .014), V(s * (.102 + wv * .010), -.44 - r() * .06, .138 - i * .012)], w: .011, flat: .5, n: 22, full: 3.4 }); } // finer strands over them
    // soft pieces that frame the face and flick out at the cheekbone
    L.push({ p: [over(P + s * .002, .066, -.003), on(s * (18 + far * 4), 40, .015), on(s * (38 + far * 3), 20, .018), V(s * .0985, -.012, .081), V(s * .1065, -.045, .078), V(s * .122, -.080, .076)], w: .0165, flat: .44, n: 16, full: 3.4, twist: s * .3 });
    L.push({ p: [over(P + s * .003, .072, -.002), on(s * (14 + far * 6), 38, .013), on(s * (29 + far * 7), 19, .016), on(s * (46 + far * 4), 0, .013), V(s * .102, -.036, .075)], w: .0095, flat: .46, n: 14, full: 3 });
  }
  // the back: two staggered layers, longest in the middle
  for (let k = 0; k < 2; k++) for (let i = 0; i < 11; i++) { const a = (180 + (i / 10 - .5) * (212 - k * 26)) * D, x = Math.sin(a), z = Math.cos(a), R = .121 + k * .011, wv = j(.012), low = -.50 - (1 - Math.abs(i / 5 - 1)) * .05 - r() * .05 + k * .05; L.push({ p: [V(x * .03 + P * .6, .122 - k * .001, z * .045 - .012), V(x * (R - .013), .080, z * (R - .004) - .006), V(x * (R + .002), -.005, z * (R + .006) - .004), V(x * (R + .004) + wv, -.12, z * (R + .006)), V(x * (R + .008) - wv, -.24, z * (R + .032) - .010), V(x * (R + .006) + wv * 1.6, -.36, z * (R + .044) - .014), V(x * (R - .012) - wv, -.44, z * (R + .040) - .012), V(x * (R - .022) + wv, low, z * (R + .036) - .010 + j(.008))], w: .036 - k * .009, flat: .46, n: 26, full: 4.4, twist: j(.4) }); }
  return L;
}

/** Joints of each hanging section, from the scalp to the tip. The first stretch never moves. */
function chainsHim() { const L: THREE.Vector3[][] = []; for (const [a, h] of [[-42, .014], [-14, .024], [14, .025], [42, .014]]) L.push([on(a, 46, 0), over(a * .0017 + .004, .066, h), over(a * .0017 + .014, .020, h), over(a * .0016 + .028, -.062, h * .6)]); L.push([on(0, 72, .004), on(90, 86, .018), on(180, 66, .018), on(180, 44, .022)], [on(-10, 48, .004), on(-20, 50, .026), on(-31, 30, .024), on(-25, 11, .014)]); return L; }
function chainsHer() { const L: THREE.Vector3[][] = []; for (const s of [-1, 1]) { for (const i of [0, 3]) L.push([over(.02 + s * .003, .062 - i * .021, .004), on(s * (62 + i * 9), 10, .016), V(s * (.112 + i * .003), -.10, .066 - i * .020), V(s * (.110 + i * .004), -.21, .104 - i * .016), V(s * (.104 + i * .005), -.32, .138 - i * .012), V(s * (.088 + i * .007), -.45, .142 - i * .012)]); L.push([over(.02 + s * .004, .070, .005), on(s * 40, 26, .018), V(s * .102, -.012, .079), V(s * .121, -.078, .076)]); } for (const a of [-100, -145, 180, 145, 100]) { const x = Math.sin(a * D), z = Math.cos(a * D), R = .126; L.push([V(x * .04, .128, z * .05 - .012), V(x * R, .0, z * (R + .006)), V(x * (R + .004), -.12, z * (R + .006)), V(x * (R + .008), -.24, z * (R + .032) - .010), V(x * (R + .004), -.36, z * (R + .044) - .014), V(x * (R - .018), -.52, z * (R + .038) - .012)]); } return L; }

interface Bone { b: THREE.Bone; at: THREE.Vector3; axis: THREE.Vector3; len: number; k: number; up: number; cur: THREE.Vector3; old: THREE.Vector3; clear: number[] }
export interface Ball { of: THREE.Object3D; at: THREE.Vector3; r: number }
const a = V(), b = V(), c = V(), d = V(), hp = V(), air = V(), gust = V(), mv = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), inv = new THREE.Quaternion(), DOWN = V(0, -1, 0);

export class Hair {
  group = new THREE.Group(); private bones: Bone[] = []; private rot: THREE.Quaternion[] = []; private balls: Ball[] = []; private last = V(); private vel = V(); private t = -1; private fresh = true; private ph = Math.random() * 9;
  constructor(readonly he: boolean, skin: THREE.Material) {
    const clumps = he ? clumpsHim() : clumpsHer(), chains = he ? chainsHim() : chainsHer(), head = new THREE.Bone(), list: THREE.Bone[] = [head]; this.group.add(head);
    const seg: { a: THREE.Vector3; b: THREE.Vector3; bone: number }[][] = chains.map(p => p.slice(0, -1).map((_, i) => ({ a: p[i], b: p[i + 1], bone: 0 }))); chains.forEach((p, ci) => { let up = 0; for (let i = 1; i < p.length - 1; i++) { const o = new THREE.Bone(), prev = i > 1 ? p[i - 1] : V(); o.position.copy(p[i]).sub(prev); (i > 1 ? list[up] : head).add(o); const n = list.push(o) - 1; seg[ci][i].bone = n; const ax = p[i + 1].clone().sub(p[i]), len = ax.length(), f = (i - 1) / Math.max(1, p.length - 3); this.bones.push({ b: o, at: o.position.clone(), axis: ax.normalize(), len, k: he ? 420 - f * 200 : 150 - f * 105, up, cur: V(), old: V(), clear: [] }); up = n; } });
    // ---- the mesh: one closed, tapered lens per clump ----
    const P: number[] = [], N: number[] = [], T: number[] = [], S: number[] = [], I: number[] = [], SI: number[] = [], SW: number[] = [], K = 10, o = V(), t0 = V(), out = V(), side = V(), nn = V(), axis = V();
    const bind = (pts: THREE.Vector3[]) => { // the two hanging sections nearest to this clump
      const w = chains.map(ch => { let s = 0; for (const u of [.45, .7, 1]) { const x = pts[Math.round(u * (pts.length - 1))]; let m = 1e9; for (let i = 0; i < ch.length - 1; i++) { b.subVectors(ch[i + 1], ch[i]); const k = clamp(a.subVectors(x, ch[i]).dot(b) / b.lengthSq(), 0, 1); m = Math.min(m, c.copy(ch[i]).addScaledVector(b, k).distanceTo(x)); } s += m; } return s; }), l = w.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]).slice(0, 2), p = l.map(([v]) => 1 / (v + .01) ** 2), sum = p[0] + p[1]; return l.map(([, i], n) => [i, p[n] / sum]); };
    const weigh = (x: THREE.Vector3, to: number[][]) => { const e: [number, number][] = []; for (const [ci, w] of to) { const sg = seg[ci]; let m = 1e9, j = 0, f = 0; sg.forEach((g, i) => { b.subVectors(g.b, g.a); const k = clamp(a.subVectors(x, g.a).dot(b) / b.lengthSq(), 0, 1), dd = c.copy(g.a).addScaledVector(b, k).distanceTo(x); if (dd < m - 1e-6) { m = dd; j = i; f = k; } }); if (f < .5) { const was = j ? sg[j - 1].bone : 0; e.push([was, w * (.5 - f)], [sg[j].bone, w * (.5 + f)]); } else if (j < sg.length - 1) e.push([sg[j].bone, w * (1.5 - f)], [sg[j + 1].bone, w * (f - .5)]); else e.push([sg[j].bone, w], [0, 0]); } for (const [i, w] of e) { SI.push(i); SW.push(w); } };
    clumps.forEach((q, ci) => { const cv = new THREE.CatmullRomCurve3(q.p, false, 'centripetal'), n = q.n ?? 14, base = P.length / 3, id = (ci * .61803) % 1, to = bind(q.p), flat = q.flat ?? .5; for (let i = 0; i <= n; i++) { const t = i / n; cv.getPoint(t, o); cv.getTangent(t, t0); axis.set(0, Math.min(o.y, 0), -.01); out.subVectors(o, axis).normalize(); side.crossVectors(t0, out).normalize(); nn.crossVectors(side, t0).normalize(); if (q.twist) { const w = q.twist * t; a.copy(side); side.multiplyScalar(Math.cos(w)).addScaledVector(nn, Math.sin(w)); nn.multiplyScalar(Math.cos(w)).addScaledVector(a, -Math.sin(w)); }
      const root = q.root ?? .38, w = q.w * (root + (1 - root) * ss(t, 0, .26)) * Math.pow(Math.max(0, 1 - Math.pow(t, q.full ?? 3)), .85) + .0004; for (let k = 0; k < K; k++) { const g = k / K * Math.PI * 2, x = Math.cos(g), y = Math.sin(g) * (Math.sin(g) > 0 ? 1 : .45); a.copy(o).addScaledVector(side, x * w).addScaledVector(nn, y * w * flat); P.push(a.x, a.y, a.z); b.copy(side).multiplyScalar(x * flat).addScaledVector(nn, y).normalize(); N.push(b.x, b.y, b.z); T.push(t0.x, t0.y, t0.z); S.push(t, x, id); weigh(a, to); if (i) { const u = base + i * K + k, v = base + i * K + (k + 1) % K; I.push(u, v, u - K, v, v - K, u - K); } } } });
    // scalp under the clumps, cut to the hairline
    const line0 = (az: number) => { const m = Math.abs(((az + 540) % 360) - 180); return he ? m < 60 ? 45 - m * .15 : m < 84 ? 36 - (m - 60) * 1.7 : m < 112 ? 6 : 6 - (m - 112) * .62 : m < 55 ? 45 - m * .30 : m < 85 ? 28.5 - (m - 55) * 1.6 : -20 - (m - 85) * .2; }; const base = P.length / 3, A = 48, R = 12; for (let i = 0; i <= R; i++) for (let k = 0; k <= A; k++) { const az = k / A * 360, u0 = line0(az), u = u0 + (90 - u0) * i / R, p = on(az, u, .003 * Math.min(1, i / 2)); P.push(p.x, p.y, p.z); b.copy(p).setY(p.y * .8).normalize(); N.push(b.x, b.y, b.z); a.copy(on(az, u - 2)).sub(on(az, u + 2)).normalize(); T.push(a.x, a.y, a.z); S.push(.12, Math.sin(k * 2.4), .37); SI.push(0, 0, 0, 0); SW.push(1, 0, 0, 0); if (i && k) { const v = base + i * (A + 1) + k; I.push(v, v - 1, v - A - 2, v, v - A - 2, v - A - 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('strand', new THREE.Float32BufferAttribute(S, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I);
    this.group.updateMatrixWorld(true); const sk = new THREE.Skeleton(list), mesh = new THREE.SkinnedMesh(g, hairMat(he)), ink = new THREE.SkinnedMesh(strokes(g, i => { // each strand is one stroke of the pen: it lands softly, swells, and lifts off at the tip
      const t = S[i * 3], id = S[i * 3 + 2], lift = 1 - ss(t, .70, .99), press = Math.sin(Math.PI * clamp(.03 + t * .93, 0, 1)) ** .6; return { fine: .0024 * press * (.55 + .75 * id), bold: .0074 * lift * (.8 + .2 * press), color: he ? HIS : TINT.lerpColors(HERS, TIPS, ss(t, .42, .88)) }; }), penMat()); mesh.castShadow = true; ink.userData.noInk = mesh.userData.noInk = true; for (const m of [mesh, ink]) { this.group.add(m); m.updateMatrixWorld(true); m.bind(sk); m.frustumCulled = false; } this.ink = ink;
    if (!he) { const p: number[] = [], ix: number[] = []; for (let i = 0; i <= 8; i++) { const z = .068 - i * .0085, w = .0011 * Math.sin((i + .6) / 9.2 * Math.PI) + .0003; for (const s of [-1, 1]) { const v = over(.020 + s * w, z, .0040); p.push(v.x, v.y, v.z); } if (i) ix.push(i * 2, i * 2 - 2, i * 2 + 1, i * 2 + 1, i * 2 - 2, i * 2 - 1); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals(); const m = new THREE.Mesh(f, new THREE.MeshBasicMaterial({ color: '#6e4038' })); m.userData.noInk = true; this.group.add(m); } // the parting
  }
  ink: THREE.SkinnedMesh;
  /** The hair at rest, in world space. */
  still() { const g = new THREE.BufferGeometry(), s = this.ink.geometry; this.ink.updateWorldMatrix(true, false); g.setAttribute('position', s.attributes.position.clone()); g.setIndex(s.index!.clone()); return g.applyMatrix4(this.ink.matrixWorld); }
  /** What the hair rests against. Call once, with the body standing straight. */
  settle(balls: Ball[]) { this.balls = balls; this.group.updateWorldMatrix(true, true); for (const n of this.bones) { n.b.getWorldPosition(a); b.copy(n.axis).multiplyScalar(n.len).applyMatrix4(c0.extractRotation(this.group.matrixWorld)); a.add(b); n.clear = balls.map(q => Math.min(q.r, a.distanceTo(q.of.localToWorld(b.copy(q.at))) - .002)); } }
  /** Swing for one step. `t` is game time, so slow motion slows the hair as well. */
  update(t: number) {
    let dt = t - this.t; this.t = t; if (dt <= 0) return; if (dt > .2) { this.fresh = true; dt = 1 / 60; } dt = Math.min(dt, 1 / 30); const g = this.group; g.updateWorldMatrix(true, false); g.matrixWorld.decompose(hp, q0, d); const sc = d.x; a.subVectors(hp, this.last); const jump = a.length(); if (this.fresh || jump > .9) { this.last.copy(hp); this.vel.set(0, 0, 0); a.set(0, 0, 0); this.pose(q0, sc); this.fresh = false; }
    this.last.copy(hp); this.vel.lerp(b.copy(a).divideScalar(dt), 1 - Math.exp(-dt * 7)); const sp = this.vel.length(), carry = 1 - .30 / (1 + jump / .02); // most of the ride is taken out, so speed shows as wind and not as a stretched spring
    const w = this.ph; air.copy(this.vel).multiplyScalar(-Math.min(1.5, 13 / (sp + 5))); const f = 1 + sp * .5; gust.set(Math.sin(t * (1.3 + sp * .5) + w) + .6 * Math.sin(t * (2.9 + sp * .9) + w * 2), .5 * Math.sin(t * (2.1 + sp * .7) + w * 3), Math.cos(t * (1.1 + sp * .5) + w * 1.7)).multiplyScalar(Math.min(6, .32 * f)); air.add(gust); air.y += Math.min(5, sp * .35);
    // when the head tips, the hair still hangs down
    d.copy(DOWN).applyQuaternion(q0); air.addScaledVector(DOWN, 9.8).addScaledVector(d, -9.8); const stiff = this.he ? .55 : 1, drag = Math.exp(-dt * (this.he ? 9 : 4.6)); this.rot.length = this.bones.length + 1; const R = this.rot; R[0] = (R[0] ?? new THREE.Quaternion()).copy(q0); let i = 0; const cs = this.balls.map((q, n) => q.of.localToWorld((B[n] ??= V()).copy(q.at))); for (const n of this.bones) { i++; const up = R[n.up], len = n.len * sc; const at = (W[i] ??= V()); n.up ? at.copy(n.at).multiplyScalar(sc).applyQuaternion(up).add(W[n.up]) : at.copy(n.at).multiplyScalar(sc).applyQuaternion(q0).add(hp);
      n.cur.addScaledVector(a, carry); n.old.addScaledVector(a, carry); b.copy(n.axis).applyQuaternion(up); c.copy(at).addScaledVector(b, len).sub(n.cur).multiplyScalar(n.k).addScaledVector(air, stiff).multiplyScalar(dt * dt); mv.subVectors(n.cur, n.old).multiplyScalar(drag); d.copy(n.cur).add(mv).add(c).sub(at); d.setLength(len).add(at); cs.forEach((o, m) => { const r = n.clear[m] ?? 0, l = d.distanceTo(o); if (l < r) { d.sub(o).multiplyScalar(r / Math.max(l, 1e-4)).add(o); d.sub(at).setLength(len).add(at); } }); n.old.copy(n.cur); n.cur.copy(d);
      c.subVectors(d, at).normalize(); q1.setFromUnitVectors(b, c); const r = (R[i] ??= new THREE.Quaternion()).copy(q1).multiply(up); n.b.quaternion.copy(inv.copy(up).invert()).multiply(q2.copy(r)); }
  }
  /** Put every joint back where it rests. */
  private pose(q: THREE.Quaternion, sc: number) { let i = 0; for (const n of this.bones) { i++; const at = (W[i] ??= V()); n.up ? at.copy(n.at).multiplyScalar(sc).applyQuaternion(q).add(W[n.up]) : at.copy(n.at).multiplyScalar(sc).applyQuaternion(q).add(hp); n.cur.copy(b.copy(n.axis).applyQuaternion(q)).multiplyScalar(n.len * sc).add(at); n.old.copy(n.cur); } }
}
const W: THREE.Vector3[] = [], B: THREE.Vector3[] = [], c0 = new THREE.Matrix4();

function hairMat(he: boolean) {
  const m = toon({ color: he ? '#372a38' : '#3a2839' }); m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 along,strand; varying vec3 vT,vS; varying float vY;\n' + s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n vec3 tt=along;\n #ifdef USE_SKINNING\n tt=(skinMatrix*vec4(tt,0.)).xyz;\n #endif\n vT=normalize(normalMatrix*tt); vS=strand; vY=position.y;');
    s.fragmentShader = `varying vec3 vT,vS; varying float vY; float hn(float x){return fract(sin(x*127.1)*43758.5453);} float ns(float x){float i=floor(x),f=fract(x);return mix(hn(i),hn(i+1.),f*f*(3.-2.*f));}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float id=vS.z*61.; ${he ? '' : 'float dy=smoothstep(-.10,-.37,vY+(vS.z-.5)*.13+(ns(vS.y*3.+id)-.5)*.10); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.050,.145),dy);'}
        float g=vS.y*(2.3+fract(id)*1.2)+id, l=abs(fract(g)-.5), aw=fwidth(g); float ln=smoothstep(.035+aw,.0,.5-l)*(1.-smoothstep(.12,.45,aw)); diffuseColor.rgb*=1.-.42*ln*smoothstep(.06,.2,vS.x)*smoothstep(1.,.8,vS.x); // drawn strands inside a clump
        diffuseColor.rgb*=mix(.55,1.,smoothstep(.0,.30,vS.x))*(.90+.20*hn(floor(id))); }`)
      .replace('#include <opaque_fragment>', `{ vec3 E=normalize(vViewPosition),U=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),N=normalize(normal),L=U;
      #if NUM_DIR_LIGHTS > 0
        L=directionalLights[0].direction;
      #endif
        // Kajiya-Kay: the shine depends on the angle to the strand, so it runs round the head as a ring
        vec3 H=normalize(E+normalize(L*.8+U*1.1)),T=normalize(vT); float id=vS.z*61., j=(ns(vS.y*5.+id*3.)-.5)*.17+(ns(vS.y*14.+id*7.)-.5)*.09+(fract(id*1.7)-.5)*.10;
        float a=dot(normalize(T+N*(-.05+j)),H), b=dot(normalize(T+N*(.10+j*1.3)),H), k1=pow(max(0.,1.-a*a),44.), k2=pow(max(0.,1.-b*b),13.);
        float see=smoothstep(.12,.5,dot(N,E))*smoothstep(.05,.22,vS.x)*smoothstep(1.,.86,vS.x), day=.42+.58*smoothstep(-.15,.35,dot(N,L));
      #ifdef SELF
        day*=.45+.55*gSelf;
      #endif
        ${he ? 'vec3 c1=vec3(.30,.25,.33),c2=vec3(.080,.052,.075);' : 'float dy=smoothstep(-.10,-.37,vY); vec3 c1=mix(vec3(.44,.34,.47),vec3(.60,.27,.36),dy),c2=mix(vec3(.115,.064,.110),vec3(.21,.035,.085),dy);'}
        outgoingLight+=(c1*smoothstep(.50,.62,k1)+c2*smoothstep(.40,.50,k2))*see*day;
        outgoingLight+=vec3(1.,.72,.62)*smoothstep(.72,.78,1.-abs(dot(N,E)))*smoothstep(-.1,.4,N.y+.2)*.09*day; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'kk' + he; selfShade(m); return m;
}
