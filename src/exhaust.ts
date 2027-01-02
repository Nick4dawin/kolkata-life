import * as THREE from 'three';
import { low } from './device';
/** What comes out of tail pipes: soft grey puffs that swell, drift up and thin out. Drawn in one go, and never in the way of a ride. */
const MAX = low ? 90 : 240;
interface Puff { p: THREE.Vector3; v: THREE.Vector3; s: number; t: number; life: number; a: number; d: number; r: number }
/** A tail pipe: where it is on the vehicle (x left, y up, z forward), how much it smokes and how dark. */
export interface Pipe { at: [number, number, number]; much: number; dark: number }
/** By name of vehicle. Totos are electric and a rickshaw has only legs. */
const PIPES: Record<string, Pipe> = { taxi: { at: [-.5, .30, -2.25], much: 1.2, dark: .5 }, auto: { at: [.34, .30, -1.38], much: .9, dark: .25 }, bus: { at: [.85, .46, -4.75], much: 2.1, dark: .9 }, mini: { at: [.75, .44, -3.35], much: 1.7, dark: .75 }, 'white car': { at: [-.5, .28, -1.98], much: .6, dark: .12 }, 'red car': { at: [-.5, .28, -1.98], much: .6, dark: .12 }, scooty: { at: [-.2, .34, -.9], much: .55, dark: .15 }, ronin: { at: [-.19, .41, -.92], much: .9, dark: .12 } };
export class Exhaust {
  mesh: THREE.Mesh; private q: Puff[] = []; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private g = new THREE.InstancedBufferGeometry(); private tint = { value: new THREE.Color() }; private due = new WeakMap<object, number>(); private was = new WeakMap<object, number>();
  constructor() {
    const g = this.g, pl = new THREE.PlaneGeometry(1, 1); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv); this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); for (const x of [this.a, this.b]) x.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.a); g.setAttribute('aD', this.b); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tint: this.tint }, vertexShader: `attribute vec4 aP,aD; varying vec2 vU; varying vec3 vD; void main(){ vU=uv*2.-1.; vD=aD.xzw; float c=cos(aD.y),s=sin(aD.y); vec4 m=viewMatrix*vec4(aP.xyz,1.); m.xy+=mat2(c,s,-s,c)*position.xy*aP.w; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform vec3 tint; varying vec2 vU; varying vec3 vD; void main(){ float r=length(vU),n=atan(vU.y,vU.x),e=.72+.10*sin(n*3.+vD.z*6.)+.07*sin(n*5.-vD.z*9.); float k=1.-smoothstep(e-.50,e,r); if(k<.01) discard; vec3 c=tint*mix(1.15,.34,vD.y)*(.86+.22*smoothstep(-.5,.6,vU.y)); gl_FragColor=vec4(c,k*k*vD.x); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false;
  }
  private puff(p: THREE.Vector3, v: THREE.Vector3, s: number, life: number, a: number, d: number) { if (this.q.length >= MAX) this.q.shift(); this.q.push({ p, v, s, t: 0, life, a, d, r: Math.random() * 6.28 }); }
  /** One vehicle for one moment. It puffs when it pulls away and ticks over quietly when it waits. */
  run(o: object, name: string, x: number, z: number, yaw: number, v: number, dt: number, pull?: number) { const pipe = PIPES[name]; if (!pipe) return;
    const before = this.was.get(o) ?? v, acc = pull ?? Math.max(0, Math.min(1, (v - before) / Math.max(dt, .001) / 2.2)); this.was.set(o, v); const rate = (2.2 + acc * 13 + Math.min(1, v / 9) * 3) * pipe.much, d = (this.due.get(o) ?? Math.random()) - rate * dt; this.due.set(o, d); if (d > 0) return; this.due.set(o, .7 + Math.random() * .6);
    const s = Math.sin(yaw), c = Math.cos(yaw), [l, h, f] = pipe.at, j = () => Math.random() - .5; this.puff(new THREE.Vector3(x + c * l + s * f, h, z - s * l + c * f), new THREE.Vector3(s * (v * .22 - .9) + j() * .3, .22 + Math.random() * .25, c * (v * .22 - .9) + j() * .3), (.13 + acc * .09 + Math.random() * .05) * (pipe.much > 1.2 ? 1.5 : 1), 1.1 + Math.random() * .7, (.20 + acc * .24) * Math.min(1.3, .7 + pipe.much * .3), pipe.dark);
  }
  tick(dt: number, fog: THREE.Color, night: number) {
    this.tint.value.copy(fog).lerp(new THREE.Color(.66, .68, .80), .72 * (1 - night * .55)); let n = 0; this.q = this.q.filter(q => (q.t += dt) < q.life); for (const q of this.q) { const k = Math.exp(-dt * 1.7); q.v.x *= k; q.v.z *= k; q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(q.r + q.t * 2) * .05 * dt; q.r += dt * .5; const u = q.t / q.life; this.a.setXYZW(n, q.p.x, q.p.y, q.p.z, q.s * (1 + u * 4.6)); this.b.setXYZW(n, q.a * Math.min(1, u * 7) * (1 - u) ** 1.3, q.r, q.d, q.r % 1); n++; } this.g.instanceCount = n; this.mesh.visible = n > 0; this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
