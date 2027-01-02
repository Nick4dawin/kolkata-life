import * as THREE from 'three';
import type { Mood } from './face';
import { AH, DOWN, EE, GASP, GRIN, LAUGH, lips, OH, POUT, REST, SMALL, SMIRK, TENDER } from './visage';
/** Bends the head itself: the jaw drops and the cheeks lift. `p` is a point on the head at rest. Used by the face and by its ink line. */
export const FLEX = `uniform float jaw,cheek; vec3 flex(vec3 p){ float k=smoothstep(-.068,-.104,p.y)*smoothstep(-.035,.035,p.z), c=exp(-(pow((abs(p.x)-.055)/.019,2.)+pow((p.y+.044)/.017,2.)))*smoothstep(0.,.04,p.z); p+=normalize(vec3(p.x,.0,p.z))*cheek*c; p.y+=cheek*.6*c-jaw*k; p.z-=jaw*.30*k; return p; }\n`;
/** One look. Pairs are for the wearer's left and right eye. Eye cells: 0 open, 1 half, 2 shut, 3 laughing, 4 wide, 5 smiling, 6 sad, 7 cross. Brows: `up` in pixels, `tilt` turns the outer end up, `arch` lifts the middle, `in` pulls them together. */
interface Look { e: [number, number]; m: number; then?: number; up?: [number, number]; tilt?: [number, number]; arch?: number; in?: number; blush?: number; hot?: number; cheek?: number; gaze?: [number, number]; iris?: number; happy?: boolean }
const LOOKS: Record<Mood, Look> = {
  soft: { e: [0, 0], m: REST }, smile: { e: [5, 5], m: GRIN, then: TENDER, up: [5, 5], arch: 4, cheek: .0024, blush: .10, happy: true }, grin: { e: [5, 5], m: GRIN, up: [8, 8], arch: 5, cheek: .0028, blush: .12, happy: true }, laugh: { e: [3, 3], m: LAUGH, up: [13, 13], arch: 6, cheek: .0034, blush: .18, happy: true },
  blink: { e: [2, 2], m: REST, up: [-2, -2] }, sleepy: { e: [1, 1], m: REST, up: [3, 3], tilt: [-.06, -.06] }, shock: { e: [4, 4], m: GASP, up: [27, 27], arch: 9, iris: .80 }, surprise: { e: [4, 4], m: OH, up: [18, 18], arch: 7, iris: .92 },
  shy: { e: [0, 0], m: TENDER, up: [7, 7], tilt: [-.13, -.13], in: 3, blush: .62, hot: 1, cheek: .0014, gaze: [.17, -.20], happy: true }, love: { e: [5, 5], m: TENDER, up: [6, 6], tilt: [-.07, -.07], arch: 3, blush: .46, cheek: .0020, happy: true }, angry: { e: [7, 7], m: POUT, up: [-11, -11], tilt: [.23, .23], in: 10, blush: .40 },
  tease: { e: [0, 5], m: SMIRK, up: [19, -3], tilt: [.02, .12], arch: 5, cheek: .0014, happy: true }, wink: { e: [3, 0], m: GRIN, then: SMIRK, up: [-3, 14], arch: 4, cheek: .0022, happy: true }, sad: { e: [6, 6], m: DOWN, up: [7, 7], tilt: [-.27, -.27], in: 8, gaze: [0, -.10] }, worry: { e: [0, 0], m: SMALL, up: [12, 12], tilt: [-.22, -.22], in: 9, iris: .94 }, think: { e: [0, 5], m: REST, up: [15, 1], tilt: [0, .08], gaze: [.26, .24] } };
/** A part that is shown from a sheet of cells. It melts from one cell into the next within a few hundredths of a second. */
class Flip { a = 0; b = 0; k = 1; constructor(readonly sec: number) { } to(n: number) { if (n === this.b) return; if (this.k > .5) { this.a = this.b; this.k = 0; } this.b = n; } run(dt: number) { this.k = Math.min(1, this.k + dt / this.sec); } mix(f: (n: number) => number) { const s = this.k * this.k * (3 - 2 * this.k); return f(this.a) + (f(this.b) - f(this.a)) * s; } get s() { return this.k * this.k * (3 - 2 * this.k); } }
/** What one lead's face is doing: the mood of the scene, a feeling that comes and goes with a line, the mouth while speaking, blinks and glances. */
export class Express {
  readonly u = { eyeN: { value: new THREE.Vector4() }, eyeMix: { value: new THREE.Vector2(1, 1) }, lipN: { value: new THREE.Vector3(0, 0, 1) }, browL: { value: new THREE.Vector4() }, browR: { value: new THREE.Vector4() }, gaze: { value: new THREE.Vector2() }, iris: { value: 1 }, blush: { value: 0 }, hot: { value: 0 }, jaw: { value: 0 }, cheek: { value: 0 }, jawOpen: { value: 0 }, lipW: { value: 0 }, lipUp: { value: 0 } };
  private eL = new Flip(.05); private eR = new Flip(.05); private lip = new Flip(.07); private mood: Mood = 'soft'; private since = 0; private over: { m: Mood; end: number } | null = null; private t = 0; private blinkAt = 2; private look = [0, 0, 0]; private v = -1; private k = .5; private nextLip = 0; private said = REST; private idle = [8, 0]; private beat = 0; private chin = 0;
  constructor(private he: boolean) { this.blinkAt = 1 + Math.random() * 3; }
  set(m: Mood) { if (m !== this.mood) { this.mood = m; this.since = this.t; } this.over = null; }
  /** A feeling for a while, on top of the mood of the scene. */
  feel(m: Mood, sec: number) { if (!this.over || this.over.m !== m) this.since = this.t; this.over = { m, end: this.t + sec }; }
  /** How loud the voice is right now (0 to 1, or -1 when silent) and how bright: dark is "oo", bright is "ee". */
  hear(v: number, k = .5) { this.v = v; this.k = k; }
  get now() { return this.over?.m ?? this.mood; }
  /** Jump straight to the look, for a picture. */
  snap() { for (let i = 0; i < 30; i++) this.update(this.t + .05, true); }
  update(t: number, still = false) {
    let dt = t - this.t; if (dt < 0 || dt > 1) { const d = t - this.t; this.since += d; this.blinkAt += d; this.nextLip = 0; this.look[2] += d; this.idle[0] += d; this.idle[1] += d; if (this.over) this.over.end += d; dt = .016; } this.t = t; if (this.over && t > this.over.end) { this.over = null; this.since = t; } const m = this.now, L = LOOKS[m], age = t - this.since, talk = this.v >= 0, u = this.u;
    // lids: a blink goes through the half-closed cell both ways
    let [l, r] = L.e; if (!still && t > this.blinkAt) { const q = t - this.blinkAt; if (q > .20) this.blinkAt = t + (Math.random() < .16 ? .12 : 1.9 + Math.random() * (talk ? 2.2 : 3.6)); else { const c = q < .05 || q > .14 ? 1 : 2; if (l !== 3 && l !== 2) l = c; if (r !== 3 && r !== 2) r = c; } } this.eL.to(l); this.eR.to(r);
    // mouth
    let w = L.then !== undefined && age > 2.4 ? L.then : L.m; if (!still && m === 'soft' && !talk) { if (t > this.idle[0]) { this.idle[1] = t + 1.6 + Math.random() * 2.4; this.idle[0] = t + 7 + Math.random() * 9; } if (t < this.idle[1]) w = TENDER; }
    if (talk) { if (t > this.nextLip) { const v = this.v, k = this.k; this.nextLip = t + .075; this.said = v < .10 ? L.happy ? TENDER : m === 'sad' ? DOWN : REST : v < .34 ? L.happy || k > .58 ? EE : SMALL : v < .72 ? L.happy ? k > .5 ? GRIN : AH : k > .62 ? EE : k < .30 ? OH : AH : L.happy && k > .35 ? LAUGH : k < .24 ? OH : AH; } w = this.said; } this.lip.to(w); for (const f of [this.eL, this.eR, this.lip]) f.run(dt);
    u.eyeN.value.set(this.eL.a, this.eL.b, this.eR.a, this.eR.b); u.eyeMix.value.set(this.eL.s, this.eR.s); u.lipN.value.set(this.lip.a, this.lip.b, this.lip.s); u.jawOpen.value = this.lip.mix(n => lips(this.he, n)[0]); u.lipW.value = this.lip.mix(n => lips(this.he, n)[1]); u.lipUp.value = this.lip.mix(n => lips(this.he, n)[2]);
    const ease = (s: number) => 1 - Math.exp(-dt / s), f = ease(.055), g = ease(.12), go = (o: { value: number }, x: number, k: number) => { o.value += (x - o.value) * k; }; this.beat += ((talk ? Math.max(0, this.v - .35) * 9 : 0) - this.beat) * ease(.09); this.chin = this.lip.mix(n => lips(this.he, n)[3]) + (talk ? Math.max(0, this.v) * .0014 : 0);
    for (const [b, i] of [[u.browL.value, 0], [u.browR.value, 1]] as const) { b.x += ((L.up?.[i] ?? 0) + this.beat - b.x) * f; b.y += ((L.tilt?.[i] ?? 0) - b.y) * f; b.z += ((L.arch ?? 0) + this.beat * .3 - b.z) * f; b.w += ((L.in ?? 0) - b.w) * f; }
    go(u.jaw, this.chin, ease(.035)); go(u.cheek, L.cheek ?? 0, g); go(u.iris, L.iris ?? 1, f); go(u.blush, (this.he ? .13 : .24) + (L.blush ?? 0), ease(.35)); go(u.hot, L.hot ?? 0, ease(.3));
    // glances
    const q = this.look; if (!still && t > q[2]) { const far = Math.random() < .4; q[0] = far ? (Math.random() - .5) * .5 : 0; q[1] = far ? (Math.random() - .55) * .22 : 0; q[2] = t + (far ? .5 : 1.4) + Math.random() * 1.8; } const e = ease(.04); u.gaze.value.x += ((still ? 0 : q[0]) + (L.gaze?.[0] ?? 0) - u.gaze.value.x) * e; u.gaze.value.y += ((still ? 0 : q[1]) + (L.gaze?.[1] ?? 0) - u.gaze.value.y) * e;
  }
}
/** The look that goes with a line: how it was acted in the recording, sharpened by what is written. */
export function feeling(t: string, acted?: string): Mood | null { if (/HAHA|haha|Haha|hehe|Hehe|hihi/.test(t)) return 'laugh'; if (/^(Aww|Awww)/.test(t)) return 'love'; switch (acted) { case 'happy': return /!/.test(t) ? 'grin' : 'smile'; case 'surprise': return /!\?|\?!|!/.test(t) ? 'shock' : 'surprise'; case 'sad': return 'sad'; case 'anger': return 'angry'; case 'fear': return 'worry'; case 'disgust': return 'tease'; } if (/^(Hmm|Umm|Uh)/i.test(t)) return 'think'; return null; }
