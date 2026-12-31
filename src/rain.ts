import * as THREE from 'three';
import type { createScene } from './scene';
import { ink, toon } from './toon';
import { Kit } from './props';
/** Where the plastic-sheet shelter stands: `n` points at the road, `yaw` is the direction of travel beside it. */
export interface Hut { x: number; z: number; nx: number; nz: number; yaw: number }
const HEAD = 'uniform float time,k; uniform vec3 cam,vel; uniform vec4 hut; attribute vec4 r; bool dry(vec3 p){vec2 d=p.xz-hut.xy; float a=abs(d.x*hut.w-d.y*hut.z),b=abs(d.x*hut.z+d.y*hut.w); return a<2.15&&b<1.4&&p.y<2.5;} vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx);}';
/** The rain itself, the sky behind it, and somewhere to wait it out. Nothing here knows about rules or dialogue. */
export class Rain {
  /** How hard it is raining, how dark the sky is, and where both are heading. */
  lit = false; k = 0; sky = 0; want = 0; wantSky = 0; hut: Hut | null = null; hutG = new THREE.Group(); /** the bulb: always present, only sometimes bright */ bulb = new THREE.PointLight('#ffd9a0', 0, 7, 1.2); group = new THREE.Group(); private flash = 0; private u = { time: { value: 0 }, k: { value: 0 }, cam: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3() }, hut: { value: new THREE.Vector4(1e6, 1e6, 0, 1) } };
  constructor(readonly S: ReturnType<typeof createScene>) {
    const inst = (n: number, vs: string, fs: string) => { const p = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = p.index; g.setAttribute('position', p.attributes.position); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('r', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: HEAD + vs, fragmentShader: fs })); m.frustumCulled = false; m.userData.noInk = true; m.renderOrder = 6; this.group.add(m); };
    // streaks: they lean into the wind and, on a moving bike, towards you
    inst(2600, `varying float a; varying vec2 q; void main(){ vec3 B=vec3(30.,15.,30.),w=vec3(1.8,-19.,.7); vec3 p=vec3(r.x*B.x+w.x*time,(r.y-fract(time*(1.05+r.w*.4)))*B.y,r.z*B.z+w.z*time); p=mod(p-cam,B)-B*.5+cam; vec3 d=normalize(w-vel*.8); vec3 to=p-cam; float D=length(to); vec3 s=normalize(cross(d,to)); vec3 v=p+d*position.y*(.5+r.w*.45)+s*position.x*.016*clamp(D*.17,.7,2.6); q=vec2(position.x,position.y); a=smoothstep(.7,2.4,D)*(1.-smoothstep(11.,15.,D))*(.42+.30*r.w); if(fract(r.w*7.3)>k||dry(p)||v.y<.02) v=vec3(0.,-99.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`, 'varying float a; varying vec2 q; void main(){gl_FragColor=vec4(.86,.93,1.12,a*(1.-smoothstep(.2,.5,abs(q.x)))*smoothstep(-.5,.1,-q.y));}');
    // rings where drops land
    inst(520, `varying vec2 q; varying float t; void main(){ vec3 B=vec3(26.,1.,26.); float c=time*2.3+r.w*9.,n=floor(c); t=fract(c); vec3 h=h3(vec3(r.x*91.,r.y*83.,n+r.z*71.)); vec3 p=vec3(h.x*B.x,0.,h.y*B.z); p.xz=mod(p.xz-cam.xz,B.xz)-B.xz*.5+cam.xz; q=position.xy*2.; float s=mix(.05,.30,t); vec3 v=vec3(p.x+position.x*s,.07,p.z+position.y*s); if(h.z>k||dry(vec3(p.x,.1,p.z))) v=vec3(0.,-99.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`, 'varying vec2 q; varying float t; void main(){float d=length(q); float e=smoothstep(.62,.78,d)*(1.-smoothstep(.86,1.,d)); if(e<.01)discard; gl_FragColor=vec4(.9,.96,1.1,e*(1.-t)*.75);}');
    this.buildHut(); this.hutG.visible = false; S.scene.add(this.group, this.bulb);
  }
  /** Bamboo, bricks, a blue sheet and a bench. +z faces the road. */
  private buildHut() {
    const k = new Kit(), B = '#c9a25c', top = (x: number, z: number) => 2.34 + z * .13 - .16 * Math.cos(x * 1.55) * Math.cos(z * 1.2) + (Math.abs(x) > 1.8 ? .07 : 0);
    for (const x of [-1.95, 1.95]) for (const z of [-1.1, 1.15]) { const h = top(x, z) + .06; k.cyl(.035, .042, h, B, [x, h / 2, z], [0, 0, 0], 8); for (const y of [.62, 1.3, 1.95]) k.cyl(.044, .044, .025, '#9c7838', [x, y, z], [0, 0, 0], 8); }
    for (const z of [-1.1, 1.15]) k.cyl(.028, .028, 4.1, B, [0, top(1.95, z) - .01, z], [0, 0, Math.PI / 2], 8);
    k.box(2.7, .06, .40, '#a8693f', [-.35, .46, -.72]).box(2.7, .05, .06, '#7d4a2c', [-.35, .40, -.54]); for (const x of [-1.5, .8]) k.box(.08, .44, .34, '#7d4a2c', [x, .22, -.72]); k.box(.52, .36, .4, '#d8433c', [1.45, .18, -.62]).box(.46, .06, .34, '#a82f2c', [1.45, .37, -.62]); for (let i = 0; i < 4; i++) k.cyl(.036, .026, .07, '#b8623c', [1.36 + (i % 2) * .1, .435 + Math.floor(i / 2) * .055, -.6]); k.box(.24, .10, .12, '#b8583c', [-1.3, top(-1.3, -.9) + .07, -.9], [0, .3, 0]).box(.24, .10, .12, '#c8684a', [1.1, top(1.1, -.95) + .07, -.95], [0, -.4, 0]);
    k.cyl(.006, .006, .3, '#2a2430', [0, 2.1, .1], [0, 0, 0], 5).lamp(.07, .10, .07, '#ffdf9a', [0, 1.92, .1]); this.hutG.add(k.mesh(.010));
    const g = new THREE.BoxGeometry(4.5, .025, 2.95, 18, 1, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + top(x, z) + .07 - (Math.abs(z) > 1.4 ? .09 : 0) - (Math.abs(x) > 2.1 ? .13 : 0)); } g.computeVertexNormals(); const sheet = new THREE.Mesh(g, toon({ color: '#2f7de0', rim: .3, side: THREE.DoubleSide })); sheet.castShadow = true; ink(sheet, .010); this.hutG.add(sheet);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 150; const x = cv.getContext('2d')!; x.fillStyle = '#ffe9a8'; x.fillRect(0, 0, 512, 150); x.strokeStyle = '#c8323c'; x.lineWidth = 10; x.strokeRect(9, 9, 494, 132); x.fillStyle = '#c8323c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 54px "Nirmala UI","Kohinoor Bangla","Noto Sans Bengali",sans-serif'; x.fillText('একটু দাঁড়িয়ে যান', 256, 80); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.BoxGeometry(1.25, .37, .03), toon({ map: tx })); sg.position.set(0, 2.36, 1.42); sg.rotation.x = -.04; ink(sg, .008); this.hutG.add(sg);
  }
  place(h: Hut, into: THREE.Group) { this.hut = h; this.hutG.position.set(h.x, 0, h.z); this.hutG.rotation.y = Math.atan2(h.nx, h.nz); this.hutG.visible = true; into.add(this.hutG); this.bulb.position.set(h.x + h.nx * 1.35, 1.95, h.z + h.nz * 1.35); const a = this.hutG.rotation.y; this.u.hut.value.set(h.x, h.z, Math.sin(a), Math.cos(a)); }
  clear() { this.hut = null; this.hutG.visible = false; this.u.hut.value.set(1e6, 1e6, 0, 1); }
  bolt() { this.flash = 1; }
  /** `rush` empties the sky quickly, for when the story moves on. */
  tick(dt: number, t: number, vx: number, vz: number, rush: boolean) {
    this.bulb.intensity += ((this.lit ? 7 : 0) - this.bulb.intensity) * Math.min(1, dt * 5); const go = (a: number, b: number, up: number, down: number) => a + Math.max(-down * dt, Math.min(up * dt, b - a)), was = this.sky; this.k = go(this.k, this.want, .55, rush ? 2 : .3); this.sky = go(this.sky, this.wantSky, .42, rush ? 2 : .22);
    if (was !== this.sky) this.S.wet(this.sky); if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 2.4); const f = this.flash; this.S.flash(f > .72 || (f > .35 && f < .55) ? 1 : f * .4); }
    this.group.visible = this.k > .002 || t < 4; this.u.time.value = t % 3600; this.u.k.value = this.k; this.u.cam.value.copy(this.S.camera.position); this.u.vel.value.set(vx, 0, vz);
  }
}
