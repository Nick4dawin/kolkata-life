import * as THREE from 'three';
import type { Ctx } from './ctx'; import type { Rules } from './rules'; import type { Album } from './album'; import type { Note } from './notes'; import type { Solids } from './ride';
import { Kit } from './props'; import { FLAT } from './north';
/** The hidden notes as things in the world: a glowing folded letter that turns slowly and chimes when you are close. */
export class Drops {
  private made = new Map<string, { g: THREE.Group; x: number; y: number; z: number }>(); private beam = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; varying float e; void main(){q=uv; vec4 m=modelViewMatrix*vec4(position,1.); e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz))); gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 q; varying float e; void main(){gl_FragColor=vec4(1.,.80,.42,pow(1.-q.y,1.6)*smoothstep(.0,.8,e)*.42);}' }); private ping = 0; private busy = false; after = () => { };
  constructor(readonly c: Ctx, readonly R: Rules, readonly album: Album, readonly list: Note[], readonly solids: () => Solids, /** Stop the world while something is being read. */ readonly pause: (f: () => Promise<void>) => Promise<void>) { }
  private letter() { const g = new THREE.Group(), k = new Kit(); k.lamp(.36, .25, .02, '#fff0c4', [0, 0, 0]).box(.375, .012, .026, '#d8a848', [0, .128, 0], [0, 0, 0], 0).box(.375, .012, .026, '#d8a848', [0, -.128, 0], [0, 0, 0], 0).box(.012, .26, .026, '#d8a848', [.183, 0, 0], [0, 0, 0], 0).box(.012, .26, .026, '#d8a848', [-.183, 0, 0], [0, 0, 0], 0); for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(.225, .010, .008, '#c98f3a', [s * .09, .055, q * .012], [0, 0, s * .62], 0); for (const q of [-1, 1]) k.ball(.030, .030, .012, '#ff4f8b', [0, -.012, q * .013]); g.add(k.mesh(.006)); return g; }
  private spot(n: Note): [number, number, number] | null {
    const { area } = this.c; if (n.where === 'gate' || n.where === 'munshi') { const q = area.g.nearest(n.at[0], n.at[1]); if (!q) return null; const e = q.e, s = Math.max(2, Math.min(e.len - 2, q.t * e.len)), o = e.r.w * (e.r.o ? .30 : .36); return [e.a.x + e.dx * s + e.dz * o, 1.15, e.a.z + e.dz * s - e.dx * o]; }
    const N = this.c.flatAt(n.at[0], n.at[1]); return N ? [N.x, (n.where === 'parking' ? 0 : n.where === 'roof' ? FLAT.roof : FLAT.y) + 1.0, N.z] : null;
  }
  /** Notes that belong to where the player is right now. */
  private here(n: Note) { const { c } = this; if (this.album.has(n.id)) return false; if (n.where === 'gate' || n.where === 'munshi') return c.area.name === n.where && !c.room; const y = n.where === 'parking' ? 0 : n.where === 'roof' ? FLAT.roof : FLAT.y; return c.area.name === 'munshi' && !!c.room && Math.abs(c.room.y - y) < 1; }
  near() { const { c } = this, f = c.mode === 'foot' ? c.foot : c.rd; return this.list.filter(n => this.here(n)).map(n => this.made.get(n.id)).filter(m => m && Math.hypot(m.x - f.x, m.z - f.z) < 150).map(m => ({ x: m!.x, z: m!.z })); }
  tick(dt: number, t: number) {
    const { c } = this, bike = c.mode === 'bike', f = bike ? c.rd : c.foot; this.ping -= dt; for (const n of this.list) {
      let m = this.made.get(n.id); const on = this.here(n); if (!on) { if (m) m.g.visible = false; continue; } if (!m) { const p = this.spot(n); if (!p) continue; const g = this.letter(); if (n.where === 'gate' || n.where === 'munshi') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.16, .34, 7, 16, 1, true), this.beam); b.position.y = 2.4; b.userData.noInk = true; g.add(b); g.scale.setScalar(1.55); } else g.scale.setScalar(.8); g.position.set(...p); c.area.group.add(g); g.updateMatrixWorld(true); m = { g, x: p[0], y: p[1], z: p[2] }; this.made.set(n.id, m); }
      m.g.visible = c.mode !== 'scene' && c.mode !== 'title'; m.g.position.y = m.y + Math.sin(t * 2 + m.x) * .06; m.g.children[0].rotation.y = t * 1.5; if (this.busy || this.R.busy || !(bike || c.mode === 'foot')) continue;
      const d = Math.hypot(m.x - f.x, m.z - f.z), r = bike ? 5.2 : .95; if (d < r * 6 && this.ping < 0) { this.ping = 1.1; c.snd.note(1318, .5, .035); c.snd.note(1568, .6, .03, .12); } if (d < r) { this.busy = true; m.g.visible = false; c.snd.chime(); c.fx.hearts(new THREE.Vector3(m.x, m.y, m.z), 6); void this.pause(() => this.album.found(n.id)).then(() => { this.busy = false; this.after(); }); return; }
    }
  }
}
