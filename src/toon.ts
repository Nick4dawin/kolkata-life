import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
/** Three-tone ramp. The shadow tone is zero so shade is coloured purely by the violet sky light. */
const ramp = (() => { const n = 128, d = new Uint8Array(n), s = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; for (let i = 0; i < n; i++) { const x = i / (n - 1); d[i] = 255 * (.6 * s(.5, .525, x) + .4 * s(.66, .69, x)); } const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
export const rimColor = { value: new THREE.Color('#ffc9a0') };
type P = THREE.MeshToonMaterialParameters & { roughness?: number; metalness?: number; rim?: number; shine?: number; flatShading?: boolean; skin?: boolean };
/** Faces and hands never sink into the dark: in deep shade they keep a little of their own colour, as if lit by the sky. */
export const FILL = 'outgoingLight=max(outgoingLight,diffuseColor.rgb*vec3(.50,.405,.445));';
/** Warm light bleeding through skin, right where it turns into shade. */
const BLOOD = `
#if NUM_DIR_LIGHTS > 0
{ float x=dot(normal,directionalLights[0].direction)*.5+.5, w=exp(-pow((x-.492)/.030,2.));
#ifdef SELF
w=max(w*gSelf,gSelf*(1.-gSelf)*2.6*step(.5,x));
#endif
outgoingLight+=diffuseColor.rgb*directionalLights[0].color*.3183*vec3(.66,.10,.02)*w*.62; }
#endif
`;
/** Cel material. `rim` adds a crisp backlight edge; `shine` adds a hard cartoon highlight. */
export function toon(p: P = {}) {
  const { roughness: _r, metalness: _m, flatShading: _f, rim = 0, shine = 0, skin = false, ...o } = p; void _r; void _m; void _f; const m = new THREE.MeshToonMaterial({ ...o, gradientMap: ramp });
  if (rim || shine) { m.onBeforeCompile = s => { s.uniforms.rimC = rimColor; s.fragmentShader = 'uniform vec3 rimC;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `${skin ? BLOOD + FILL : ''}{ vec3 V=normalize(vViewPosition); float f=1.-abs(dot(normal,V)); outgoingLight+=rimC*smoothstep(.64,.70,f)*smoothstep(-.1,.35,normal.y+normal.x*.35)*${rim.toFixed(2)}; vec3 Hh=normalize(V+normalize(vec3(-.35,.8,.45))); outgoingLight+=vec3(1.,.96,.92)*smoothstep(.955,.965,dot(normal,Hh))*${shine.toFixed(2)}; }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => `t${rim}|${shine}|${skin}`; }
  return m;
}
/** Close-up shadows for the two leads: their own small shadow map, sharp enough for a collar to shade the jacket under it. */
export const closeUp = { selfMap: { value: null as THREE.Texture | null }, faceMap: { value: null as THREE.Texture | null }, selfM: { value: new THREE.Matrix4() }, selfOn: { value: 0 }, selfPx: { value: 1 / 2048 }, /** A little extra light on the two of them after dark, the way a film would do it. */ fill: { value: new THREE.Color('#000') } };
/** `face`: only hair and helmet shade a face. Its normals are smoothed, so its own shadow would come out ragged. */
export function selfShade(m: THREE.Material, face = false) {
  if (m.userData.self || !(m instanceof THREE.MeshToonMaterial)) return; m.userData.self = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey(), CALL = 'getDirectionalLightInfo( directionalLight, directLight );'; m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, closeUp); s.vertexShader = 'uniform mat4 selfM; varying vec3 vSelf;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec3 wn=normalize(mat3(modelMatrix)*objectNormal); vec4 q=selfM*(modelMatrix*vec4(transformed,1.)+vec4(wn*.006,0.)); vSelf=q.xyz*.5+.5; }');
    s.fragmentShader = `#define SELF\nfloat gSelf=1.; uniform sampler2D ${face ? 'faceMap' : 'selfMap'}; uniform float selfOn,selfPx; uniform vec3 fill; varying vec3 vSelf;
      float selfLit(){ vec3 p=vSelf; if(selfOn<.5||p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.) return 1.; float s=0.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s+=step(p.z-${m.side === THREE.DoubleSide ? '.0042' : '.0014'},textureLod(${face ? 'faceMap' : 'selfMap'},p.xy+vec2(float(i),float(j))*selfPx*1.25,0.).x); return smoothstep(.34,.66,s/25.); }\n` + s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(CALL, CALL + ` gSelf=selfLit();${face ? ' gSelf=mix(1.,gSelf,smoothstep(.30,.46,vMapUv.y));' : ''} directLight.color *= gSelf;`)).replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*fill*(${face ? '.55' : '.62+.38*normal.y'});\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => key + (face ? 'selfF' : 'self') + m.side;
}
/** Inverted-hull ink line. Width is in metres and thins with distance. */
export const inkMat = (w: number, c: string) => { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n vec3 nn=normalize(normalMatrix*normal); mvPosition.xyz+=nn*${w.toFixed(4)}*clamp(-mvPosition.z*.22,.55,3.2); gl_Position=projectionMatrix*mvPosition;`); }; m.customProgramCacheKey = () => 'ink' + w; return m; };
const cache = new Map<string, THREE.Material>();
const hull = (g: THREE.BufferGeometry) => { const c = new THREE.BufferGeometry(); c.setAttribute('position', g.attributes.position.clone()); if (g.index) c.setIndex(g.index.clone()); const m = mergeVertices(c, 1e-4); m.computeVertexNormals(); return m; };
export function ink(root: THREE.Object3D, w = .009, c = '#1a1026') { const k = w + c, m = cache.get(k) ?? cache.set(k, inkMat(w, c)).get(k)!; const l: THREE.Mesh[] = []; root.traverse(o => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !o.userData.noInk) l.push(o); }); for (const o of l) { const q = o.userData.ink as number | undefined, h = new THREE.Mesh(hull(o.geometry), q ? cache.get(q + c) ?? cache.set(q + c, inkMat(q, c)).get(q + c)! : m); h.userData.noInk = true; o.add(h); } return root; }
/** Take a person or an animal away for good: the texture that holds its bones goes too. */
export const gone = (o: THREE.Object3D) => { o.removeFromParent(); o.traverse(q => { if (q instanceof THREE.SkinnedMesh) q.skeleton.dispose(); }); };
/** Collapse a rigid group into one mesh per material (keeps lights, empties and noInk parts). */
export function bake(g: THREE.Group) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map<THREE.Material, THREE.BufferGeometry[]>(), rest: [THREE.Object3D, THREE.Matrix4][] = [];
  g.traverse(o => { if (o === g || o instanceof THREE.Group) return; const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !o.userData.noInk) { let q: THREE.BufferGeometry = o.geometry.clone(); if (q.index) q = q.toNonIndexed(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.applyMatrix4(M); (by.get(o.material) ?? by.set(o.material, []).get(o.material)!).push(q); } else rest.push([o, M]); });
  g.clear(); for (const [o, M] of rest) { o.removeFromParent(); M.decompose(o.position, o.quaternion, o.scale); g.add(o); } for (const [m, l] of by) { const q = new THREE.Mesh(mergeGeometries(l), m); q.castShadow = q.receiveShadow = true; g.add(q); } return g;
}
