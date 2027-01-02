import * as THREE from 'three';
import type { Ctx } from './ctx';
import { nextFrame } from './clock';
import { type Act, SERGEANT, type Walker } from './folk';
import { Path, wrap } from './graph';
import { still } from './motors';
import { TEXT } from './story';
import type { Line } from './ui';
/** A place at the roadside where a bike can be waved down. x and z are on the edge of the road; `n` points at the traffic. */
export interface Kerb { x: number; z: number; nx: number; nz: number; yaw: number; /** No room for his motorbike. */ tight?: boolean }
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)], T = TEXT.police;
/** The sergeant at the crossing. He saw that. */
export class Police {
  private man!: Walker; private moto!: THREE.Group; private red = new THREE.MeshBasicMaterial(); private blue = new THREE.MeshBasicMaterial(); private made = false;
  constructor(readonly c: Ctx) { }
  /** Build him and his motorbike before anyone needs them. */
  ready() {
    if (this.made) return; this.made = true; this.man = SERGEANT(); this.moto = new THREE.Group(); const b = still('police'); for (const [m, s] of [[this.red, 1], [this.blue, -1]] as const) { const o = new THREE.Mesh(new THREE.SphereGeometry(.034, 12, 9).scale(1, 1.15, 1), m); o.position.set(.20 + s * .030, 1.31, -.84); o.userData.noInk = true; this.moto.add(o); } this.moto.add(b); this.moto.rotation.order = 'YXZ'; this.moto.visible = this.man.root.visible = false; this.c.S.scene.add(this.moto, this.man.root);
  }
  /** The first clear bit of kerb further along, or null if there is nowhere to stop. */
  spot(): Kerb | null {
    const { c } = this, { rd, area } = c, n = area.g.nearest(rd.x, rd.z, rd.yaw); if (!n || n.d > 14) return null; const p = new Path(n.e, n.t * n.e.len); for (let i = 0; i < 8 && p.left() < 90; i++) { const l = p.e[p.e.length - 1], o = area.g.onward(l).slice().sort((a, b) => Math.abs(wrap(a.yaw - l.yaw)) - Math.abs(wrap(b.yaw - l.yaw))); if (!o.length) break; p.e.push(o[0]); }
    for (let d = 7; d < 84; d += 3) { const v = area.life.verge(p, d, 1.6, (x, z, r) => !rd.s.push(x, z, r).hit); if (v) return { ...v, x: v.x + v.nx * 1.6, z: v.z + v.nz * 1.6 }; }
    // no wide verge anywhere: a place for one man to stand will do
    for (let d = 7; d < 84; d += 2) { let t = p.s + d; for (const e of p.e) { if (t > e.len) { t -= e.len; continue; } if (e.r.u || t < 3 || e.len - t < 3) break; const w = e.r.w / 2, x = e.a.x + e.dx * t, z = e.a.z + e.dz * t, ok = [1.25, 3].every(f => !rd.s.push(x + e.dx * f + e.dz * (w + .5), z + e.dz * f - e.dx * (w + .5), .3).hit); if (ok) return { x: x + e.dz * w, z: z - e.dx * w, nx: -e.dz, nz: e.dx, yaw: e.yaw, tight: true }; break; } } return null;
  }
  /** What he shouts across the road. */
  readonly shout = () => pick(T.stop).t;
  private at!: (f: number, l: number) => [number, number];
  /** The whole conversation. The bike is already at the kerb. `done` puts everything away. */
  async talk(k: Kerb, both: boolean) {
    this.ready(); const { c } = this, { man, moto } = this, s = Math.sin(k.yaw), q = Math.cos(k.yaw), at = this.at = (f, l) => [k.x + s * f - k.nx * l, k.z + q * f - k.nz * l]; const look = (a: [number, number], y: number, b: [number, number], y2: number, fov: number, cut = false, ease = 4) => c.shot([a[0], y, a[1]], [b[0], y2, b[1]], fov, ease, cut);
    const [bx, bz] = at(-1.5, 1.35); moto.position.set(bx, 0, bz); moto.rotation.set(0, k.yaw - .12, -.13); const A = at(3.7, 1.25), B = at(1.25, .42), R = at(.05, -.85), face = Math.atan2(R[0] - B[0], R[1] - B[1]); man.root.position.set(A[0], 0, A[1]); moto.visible = !k.tight; man.root.visible = true; man.root.rotation.y = Math.atan2(B[0] - A[0], B[1] - A[1]);
    const wide = (cut = false) => look(at(4.9, -2.9), 1.50, at(.55, -.42), 1.12, 42, cut, 3), his = () => look(at(.92, -2.15), 1.50, at(1.18, .35), 1.46, 33), ours = () => look(at(2.75, 1.05), 1.66, at(.0, -.85), 1.25, 34); wide(true);
    let on = true, act: Act | 'walk' | 'wag' = 'walk', w = 0, last = performance.now(), t = 0; const run = (now: number) => { if (!on) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; const b = Math.floor(t * 5.4) % 4; this.red.color.setRGB(b === 0 ? 5 : .32, .05, .07); this.blue.color.setRGB(.05, .12, b === 2 ? 6 : .42);
      if (act === 'walk') { w = Math.min(1, w + dt / 1.9); man.root.position.set(A[0] + (B[0] - A[0]) * w, 0, A[1] + (B[1] - A[1]) * w); man.walk(dt, w < 1 ? 1.45 : 0); if (w >= 1) act = 'akimbo'; } else { man.root.rotation.y += wrap(face - man.root.rotation.y) * Math.min(1, dt * 6); act === 'wag' ? man.wag(t) : man.act(act, t); } nextFrame(run); }; nextFrame(run);
    this.stop = () => { on = false; moto.visible = man.root.visible = false; };
    // whoever speaks is who you see
    const play = (l: Line[], how: (i: number) => [Act | 'wag', Parameters<Walker['mood']>[0]] = () => ['akimbo', 'talk']) => c.ui.talk(l.map((x, i) => ({ ...x, do: () => { if (x.who === 'other') { his(); const [a, m] = how(i); act = a; man.mood(m, 1.2 + x.t.length * .055); } else { ours(); const p = x.who === 'raina' ? c.she : c.he; p.setMood(x.who === 'raina' ? 'smile' : 'shy'); } } })));
    await c.wait(2100); await play([pick(T.ask)], () => ['akimbo', 'cross']); if (both && Math.random() < .6) await play(T.her, () => ['stand', 'happy']);
    ours(); act = 'akimbo'; c.he.setMood('shy'); const i = await c.ui.choose(T.choice, T.options, true); if (i === 0) { await play(T.say[0].slice(0, 2), () => ['wag', 'shout']); wide(); act = 'phone'; c.snd.note(1240, .05, .05); const off = c.ui.challan(T.slip); await c.wait(900); c.album.take('challan', { p: [at(3.3, -1.75)[0], 1.42, at(3.3, -1.75)[1]], t: [at(.62, -.12)[0], 1.16, at(.62, -.12)[1]], fov: 47 }, 500); c.he.setMood('smile'); if (both) c.she.setMood('smile'); await c.ui.talk(T.say[0].slice(2).map(x => ({ ...x, do: () => { act = 'stand'; man.mood('happy', 3); } }))); off(); }
    else await play(T.say[i], n => i === 1 && n === 1 ? ['stand', 'shock'] : ['stand', 'happy']);
    c.he.setMood('smile'); await play(T.bye, () => ['stand', 'happy']);
  }
  private stop = () => { };
  /** Back to directing everyone else. */
  away() { this.stop(); }
}
