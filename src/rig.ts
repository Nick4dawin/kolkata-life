import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { low } from './device'; import { toon } from './toon';
/** One bending body per character: every part is sewn into a single skinned mesh, so a detailed figure costs two draw calls (body and ink). */
export type Bind = (x: number, y: number, z: number) => [bone: number, weight: number][];
export type P3 = [number, number, number];
/** Cloth and fur drawn by the shader, so they stay sharp at any distance. */
export const PAT = { plain: 0, check: 1, stripe: 2, saree: 3, knit: 4, argyle: 5, hoop: 6, dots: 7, tabby: 8, patch: 9, hair: 11, lungi: 12, denim: 13, fur: 14, gloss: 15, skin: 20 } as const;
export interface Dye { c: string; c2?: string; pat?: keyof typeof PAT; uv?: (x: number, y: number, z: number, u: number, v: number) => [number, number]; shade?: (x: number, y: number, z: number) => number; /** Another base colour at this spot. */ tint?: (x: number, y: number, z: number) => string | undefined }
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const K1 = new THREE.Color(), K2 = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
/** White cloth is never pure white, or it glows in full sun. */
const soft = (k: THREE.Color, c: string) => { k.set(c); const m = Math.max(k.r, k.g, k.b); return m > .70 ? k.multiplyScalar(.70 / m + (1 - .70 / m) * .25) : k; };
export class Sew {
  P: number[] = []; N: number[] = []; C: number[] = []; D: number[] = []; U: number[] = []; J: number[] = []; W: number[] = []; I: number[] = [];
  add(g: THREE.BufferGeometry, dye: Dye, bind: Bind, m?: THREE.Matrix4) {
    const p = g.attributes.position, q = g.attributes.normal, t = g.attributes.uv, at = this.P.length / 3, id = PAT[dye.pat ?? 'plain']; soft(K1, dye.c); soft(K2, dye.c2 ?? dye.c); if (m) nm.getNormalMatrix(m); const flip = m ? m.determinant() < 0 : false;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i); if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); } this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z); const s = dye.shade?.(v.x, v.y, v.z) ?? 1, tn = dye.tint?.(v.x, v.y, v.z); if (dye.tint) soft(K1, tn ?? dye.c); this.C.push(K1.r * s, K1.g * s, K1.b * s); this.D.push(K2.r * s, K2.g * s, K2.b * s);
      const [a, b] = dye.uv ? dye.uv(v.x, v.y, v.z, t ? t.getX(i) : 0, t ? t.getY(i) : 0) : [t ? t.getX(i) : 0, t ? t.getY(i) : 0]; this.U.push(a, b, id); const w = bind(v.x, v.y, v.z).filter(k => k[1] > .001).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((x, k) => x + k[1], 0) || 1; for (let k = 0; k < 4; k++) { this.J.push(w[k]?.[0] ?? 0); this.W.push((w[k]?.[1] ?? 0) / sum); }
    }
    const ix = g.index, c = ix ? ix.count : p.count, e = (i: number) => at + (ix ? ix.getX(i) : i); for (let i = 0; i < c; i += 3) flip ? this.I.push(e(i), e(i + 2), e(i + 1)) : this.I.push(e(i), e(i + 1), e(i + 2)); return this;
  }
  geo() { const g = new THREE.BufferGeometry(), f = (k: string, a: number[], s: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('dye', this.D, 3); f('pat', this.U, 3); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.J, 4)); f('skinWeight', this.W, 4); g.setIndex(this.I); return g; }
}
/** Skin, cloth, hair and fur in one cel material. */
export const sewn = (() => {
  const m = toon({ vertexColors: true, rim: .26 }), was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    was.call(m, s, r); s.vertexShader = 'attribute vec3 dye,pat; varying vec3 vDye,vPat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDye=dye; vPat=pat;');
    s.fragmentShader = `varying vec3 vDye,vPat;
      float hN(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5); }
      float vN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hN(i),hN(i+vec2(1,0)),f.x),mix(hN(i+vec2(0,1)),hN(i+1.),f.x),f.y); }
      float bar(float x,float w,float a){ x=abs(fract(x)-.5); return 1.-smoothstep(w*.5-a,w*.5+a,x); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      int id=int(vPat.z+.5); { vec2 u=vPat.xy, fw=fwidth(u)+1e-5; float k=0.;
      if(id==1){ vec2 a=fw*16.; float q=max(a.x,a.y); k=mix(max(bar(u.x*16.,.34,a.x),bar(u.y*16.,.34,a.y))*.55+bar(u.x*16.+.5,.08,a.x)*.45,.28,smoothstep(.25,.8,q)); }
      else if(id==2){ float a=fw.x*26.; k=mix(bar(u.x*26.,.22,a),.22,smoothstep(.3,.9,a)); }
      else if(id==3){ float b=u.x,a=fw.x; k=smoothstep(.052+a,.052-a,b); k=max(k,smoothstep(.008+a,.008-a,abs(b-.070))); vec2 c=vec2(u.y*11.,b*11.); c.x+=.5*step(1.,mod(c.y,2.)); vec2 f=fract(c)-.5; float w=length(fw)*11.; k=max(k,smoothstep(.15+w,.15-w,length(f))*step(.1,b)*(1.-smoothstep(.2,.7,w))); k=mix(k,k*.75,step(b,.052)*bar(u.y*40.,.4,fw.y*40.)); }
      else if(id==4){ float a=fw.x*70.; k=bar(u.x*70.,.34,a)*(1.-smoothstep(.4,1.,a))*.45; }
      else if(id==5){ vec2 c=u*vec2(8.,6.); float a=(fw.x+fw.y)*7.; vec2 f=abs(fract(c)-.5); k=smoothstep(.34+a,.34-a,f.x+f.y)*.8; k=max(k,bar(c.x+c.y,.06,a)*.6); k=mix(k,.35,smoothstep(.3,.9,a)); }
      else if(id==6){ float a=fw.y*13.; k=mix(bar(u.y*13.,.42,a),.42,smoothstep(.4,1.,a)); }
      else if(id==7){ vec2 c=u*17.; c.x+=.5*step(1.,mod(c.y,2.)); float a=length(fw)*17.; k=smoothstep(.20+a,.20-a,length(fract(c)-.5))*(1.-smoothstep(.3,1.,a)); }
      else if(id==12){ vec2 a=fw*9.; k=max(bar(u.x*9.,.5,a.x),bar(u.y*9.,.5,a.y))*.45+bar(u.x*9.,.5,a.x)*bar(u.y*9.,.5,a.y)*.35; k=mix(k,.45,smoothstep(.4,1.,max(a.x,a.y))); }
      else if(id==13){ float a=(fw.x+fw.y)*90.; k=bar((u.x+u.y)*90.,.4,a)*.22*(1.-smoothstep(.4,1.,a)); }
      else if(id==8){ float w=u.x*9.+vN(u*vec2(7.,13.))*1.7; float a=fwidth(w); k=smoothstep(.5-a,.5+a,sin(w*6.283)*.5+.5-(1.-u.y)*.75)*step(.01,u.y); }
      else if(id==9){ float w=vN(u*vec2(3.3,2.6)+3.7)+vN(u*7.)*.25; float a=fwidth(w); k=smoothstep(.66-a,.66+a,w); }
      diffuseColor.rgb=mix(diffuseColor.rgb,vDye,clamp(k,0.,1.)); }`).replace('#include <opaque_fragment>', `
      { vec3 E=normalize(vViewPosition),H=normalize(E+normalize(vec3(-.25,.9,.35))); float h=dot(normal,H);
      if(id==11) outgoingLight+=mix(vec3(.95,.80,.86),diffuseColor.rgb*3.,.35)*smoothstep(.965,.985,h)*.20;
      if(id==15||id==14) outgoingLight+=vec3(1.,.92,.95)*smoothstep(.955,.965,h)*(id==15?.8:.13);
      #if NUM_DIR_LIGHTS > 0
      if(id==20){ float x=dot(normal,directionalLights[0].direction)*.5+.5,w=exp(-pow((x-.492)/.03,2.)); outgoingLight+=diffuseColor.rgb*directionalLights[0].color*.3183*vec3(.66,.10,.02)*w*.6; }
      #endif
      }
      #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'sewn'; return m;
})();
const inks = new Map<number, THREE.Material>();
/** Inverted-hull ink that bends with the body. */
const bentInk = (w: number) => { let m = inks.get(w); if (!m) { const q = new THREE.MeshBasicMaterial({ color: '#1a1026', side: THREE.BackSide }); q.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n vec3 nn=normalize(normalMatrix*objectNormal); mvPosition.xyz+=nn*${w.toFixed(4)}*clamp(-mvPosition.z*.22,.5,3.0); gl_Position=projectionMatrix*mvPosition;`); }; q.customProgramCacheKey = () => 'bent' + w; inks.set(w, m = q); } return m; };
export interface Joint { at: P3; of: number }
export interface Pattern { geo: THREE.BufferGeometry; hull: THREE.BufferGeometry; joints: Joint[]; inv: THREE.Matrix4[]; ink: number; ball: THREE.Sphere }
/** Finish a sewn body: its ink hull has shared corners, so the line never splits at a seam. */
export function pattern(s: Sew, joints: Joint[], ink: number, ball: THREE.Sphere): Pattern {
  const geo = s.geo(), h = new THREE.BufferGeometry(); for (const k of ['position', 'skinIndex', 'skinWeight']) h.setAttribute(k, geo.attributes[k].clone()); h.setIndex(geo.index!.clone()); const hull = mergeVertices(h, 1e-4); hull.computeVertexNormals(); return { geo, hull, joints, inv: joints.map(j => new THREE.Matrix4().makeTranslation(-j.at[0], -j.at[1], -j.at[2])), ink, ball };
}
export interface Body { root: THREE.Group; bones: THREE.Bone[]; skin: THREE.SkinnedMesh; line: THREE.SkinnedMesh }
/** A living copy of a pattern, with bones of its own. */
export function wake(p: Pattern): Body {
  const bones = p.joints.map(() => new THREE.Bone()), root = new THREE.Group(); p.joints.forEach((j, i) => { const b = bones[i], o = j.of < 0 ? [0, 0, 0] : p.joints[j.of].at; b.position.set(j.at[0] - o[0], j.at[1] - o[1], j.at[2] - o[2]); if (j.of >= 0) bones[j.of].add(b); else root.add(b); });
  const sk = new THREE.Skeleton(bones, p.inv), I = new THREE.Matrix4(), skin = new THREE.SkinnedMesh(p.geo, sewn), line = new THREE.SkinnedMesh(p.hull, bentInk(p.ink)); for (const m of [skin, line]) { m.bind(sk, I); m.boundingSphere = p.ball.clone(); root.add(m); } skin.castShadow = skin.receiveShadow = true; line.userData.noInk = true; return { root, bones, skin, line };
}
/** Two bones reaching for a spot in the side view: the angles of both. `bow` is which way the joint in the middle points. */
export const reach2 = (hy: number, hz: number, ty: number, tz: number, a: number, c: number, bow: number): [number, number] => { const dy = ty - hy, dz = tz - hz, D = Math.max(Math.abs(a - c) + .002, Math.min(a + c - .001, Math.hypot(dy, dz))), f = Math.atan2(dz, -dy), k = Math.acos(Math.max(-1, Math.min(1, (a * a + D * D - c * c) / (2 * a * D)))), p = f + bow * k, ky = hy - Math.cos(p) * a, kz = hz + Math.sin(p) * a; const ny = hy + Math.cos(f) * -D, nz = hz + Math.sin(f) * D; return [p, Math.atan2(nz - kz, -(ny - ky))]; };
// ---- shapes ----
export interface Ring { y: number; w: number; d: number; x?: number; z?: number }
/** Segment count that suits the device. */
export const seg = (k: number) => low ? Math.max(6, Math.round(k * .62)) : k;
/** A closed tube along y. `fold(angle, y)` pushes the cloth in and out; angle 0 is the front. UVs are in metres. */
export function tube(R: Ring[], k = 20, fold?: (a: number, y: number) => number, caps = true, sq = .88) {
  k = seg(k); const P: number[] = [], U: number[] = [], I: number[] = [], up = R[0].y < R[R.length - 1].y; let L = 0; const mean = R.reduce((a, r) => a + r.w + r.d, 0) / R.length / 2; R.forEach((r, i) => { if (i) L += Math.hypot(r.y - R[i - 1].y, r.w - R[i - 1].w); for (let j = 0; j <= k; j++) { const a = j / k * 6.2832, s = Math.sin(a), c = Math.cos(a), f = fold?.(a > Math.PI ? a - 6.2832 : a, r.y) ?? 0; P.push((r.x ?? 0) + Math.sign(s) * Math.abs(s) ** sq * (r.w + f), r.y, (r.z ?? 0) + Math.sign(c) * Math.abs(c) ** sq * (r.d + f)); U.push(a * mean, L); if (i && j) { const b = i * (k + 1) + j, q = b - k - 1; up ? I.push(b, b - 1, q - 1, b, q - 1, q) : I.push(b, q - 1, b - 1, b, q, q - 1); } } });
  if (caps) for (const e of [0, R.length - 1]) { const o = P.length / 3, r = R[e]; P.push(r.x ?? 0, r.y, r.z ?? 0); U.push(0, 0); for (let j = 1; j <= k; j++) { const b = e * (k + 1) + j; (e > 0) === up ? I.push(o, b - 1, b) : I.push(o, b, b - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const q = g.attributes.normal; for (let i = 0; i < R.length; i++) { const a = i * (k + 1), b = a + k; n.fromBufferAttribute(q, a).add(v.fromBufferAttribute(q, b)).normalize(); q.setXYZ(a, n.x, n.y, n.z); q.setXYZ(b, n.x, n.y, n.z); } return g;
}
/** A body lofted along any spine: each ring has a centre, half width, half height and a tilt. Used for animals. */
export interface Hoop { p: P3; w: number; h: number; tilt?: number }
export function loft(R: Hoop[], k = 16, pinch?: (i: number, a: number) => number) {
  k = seg(k); const P: number[] = [], U: number[] = [], I: number[] = [], n0 = R.length; R.forEach((r, i) => { const t = r.tilt ?? 0, cy = Math.cos(t), sy = Math.sin(t); for (let j = 0; j <= k; j++) { const a = j / k * 6.2832, f = pinch?.(i, a > Math.PI ? a - 6.2832 : a) ?? 1, x = Math.sin(a) * r.w * f, h = Math.cos(a) * r.h * f; P.push(r.p[0] + x, r.p[1] + h * cy, r.p[2] - h * sy); U.push(i / (n0 - 1), (Math.cos(a) + 1) / 2); if (i && j) { const b = i * (k + 1) + j, q = b - k - 1; I.push(b, q - 1, b - 1, b, q, q - 1); } } });
  for (const e of [0, n0 - 1]) { const o = P.length / 3; P.push(...R[e].p); U.push(e ? 1 : 0, .5); for (let j = 1; j <= k; j++) { const b = e * (k + 1) + j; e ? I.push(o, b, b - 1) : I.push(o, b - 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const q = g.attributes.normal; for (let i = 0; i < n0; i++) { const a = i * (k + 1), b = a + k; n.fromBufferAttribute(q, a).add(v.fromBufferAttribute(q, b)).normalize(); q.setXYZ(a, n.x, n.y, n.z); q.setXYZ(b, n.x, n.y, n.z); } return g;
}
/** A limb or tail through a list of points, with a half width and half thickness at each. */
export function rope(pts: P3[], rad: [number, number][], k = 12, sub = 3) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), m = (pts.length - 1) * (low ? Math.max(1, sub - 1) : sub), H: Hoop[] = [], p = new THREE.Vector3(), d = new THREE.Vector3(); for (let i = 0; i <= m; i++) { const u = i / m * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(u)), t = u - a; c.getPoint(i / m, p); c.getTangent(i / m, d); H.push({ p: [p.x, p.y, p.z], w: rad[a][0] + (rad[a + 1][0] - rad[a][0]) * t, h: rad[a][1] + (rad[a + 1][1] - rad[a][1]) * t, tilt: Math.atan2(d.y, d.z) }); } return loft(H, k); }
/** Weights for a chain of bones: each spot follows the nearest stretch, with a soft change at every joint. */
export function chain(pts: P3[], bones: number[], soft: number, root = -1): Bind { const A = pts.map(p => new THREE.Vector3(...p)), q = new THREE.Vector3(), d = new THREE.Vector3(), L = A.slice(1).map((p, i) => p.distanceTo(A[i])), sum = L.reduce<number[]>((a, l) => [...a, a[a.length - 1] + l], [0]); return (x, y, z) => { let best = 1e9, s = 0; for (let i = 0; i < L.length; i++) { d.subVectors(A[i + 1], A[i]); const t = Math.max(0, Math.min(1, q.set(x, y, z).sub(A[i]).dot(d) / (L[i] * L[i]))), w = q.set(x, y, z).distanceToSquared(d.multiplyScalar(t).add(A[i])); if (w < best - 1e-9) { best = w; s = sum[i] + t * L[i]; } } const o: [number, number][] = []; for (let i = 0; i < L.length; i++) { const a = i ? smooth(sum[i] - soft, sum[i] + soft, s) : root < 0 ? 1 : smooth(-soft * .2, soft * 1.6, s), b = i < L.length - 1 ? smooth(sum[i + 1] - soft, sum[i + 1] + soft, s) : 0; o.push([bones[i], a * (1 - b)]); if (!i && root >= 0) o.push([root, 1 - a]); } return o; }; }
/** One tapered tuft of hair or fur along a curve. */
export function tuft(pts: P3[], r: number, flat = .5, steps = 7, k = 6, tip = .72) {
  steps = low ? Math.max(4, steps - 2) : steps; k = low ? 5 : k; const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), P: number[] = [], U: number[] = [], I: number[] = [], o = new THREE.Vector3(), T = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(); for (let i = 0; i <= steps; i++) { const t = i / steps; c.getPoint(t, o); c.getTangent(t, T); const w = r * Math.pow(Math.sin(Math.PI * Math.min(1, 1 - tip + t * tip)), .75) + .0005; out.set(o.x, o.y * .3, o.z).normalize(); side.crossVectors(T, out).normalize(); out.crossVectors(side, T).normalize(); for (let j = 0; j <= k; j++) { const a = j / k * 6.2832, x = Math.cos(a) * w, y = Math.sin(a) * w * flat; P.push(o.x + side.x * x + out.x * y, o.y + side.y * x + out.y * y, o.z + side.z * x + out.z * y); U.push(j / k * .1, t); if (i && j) { const b = i * (k + 1) + j, q = b - k - 1; I.push(b - 1, b, q - 1, b, q, q - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const ball = (rx: number, ry: number, rz: number, k = 14) => new THREE.SphereGeometry(1, seg(k), seg(Math.round(k * .7))).scale(rx, ry, rz);
const E = new THREE.Euler(), Q = new THREE.Quaternion();
export const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(s, s, s));
