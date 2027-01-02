import { later } from './clock';
import * as THREE from 'three';
import type { Ctx } from './ctx'; import type { Rules } from './rules'; import type { Break } from './smoke'; import { between, type Lay, type Person } from './people'; import { grab } from './hands';
import { Bag, LINES } from './lines'; import { TEXT } from './story'; import { bake, ink, toon } from './toon'; import { touch } from './device';
/** Songs for the road. All free to share: CC0 needs no credit, CC BY does, and every song is listed on the Credits page. `npm run songs` prepares the files. */
export interface Song { f: string; t: string; by: string; lic: 'CC BY 4.0' | 'CC0 1.0'; kind: 'indie' | 'lo-fi'; url: string }
const K = 'https://incompetech.com', H = 'https://freemusicarchive.org/music/holiznacc0/', k = (f: string, t: string): Song => ({ f, t, by: 'Kevin MacLeod', lic: 'CC BY 4.0', kind: 'indie', url: K }), h = (f: string, t: string, url: string): Song => ({ f, t, by: 'HoliznaCC0', lic: 'CC0 1.0', kind: 'lo-fi', url: H + url });
export const PLAYLIST: Song[] = [
  k('porch-swing-days', 'Porch Swing Days (slower)'), h('when-time-called-me-darling', 'When Time Called Me Darling', 'public-domain-lofi/when-time-called-me-darling-lofi-relaxing-chill/'), k('last-kiss-goodnight', 'Last Kiss Goodnight'), h('roof-tops', 'Roof Tops', 'summer-air-lo-fi/roof-tops/'),
  k('somewhere-sunny', 'Somewhere Sunny (ver 2)'), h('one-night-in-france', 'One Night In France', 'public-domain-lofi/one-night-in-france-lofi-nostalgic-chill/'), k('clear-air', 'Clear Air'), h('august-never-lasts', 'August Never Lasts', 'summer-air-lo-fi/august-never-lasts/'),
  k('windswept', 'Windswept'), h('tokyo-sunset', 'Tokyo Sunset', 'public-domain-lofi/tokyo-sunset-lofi-peaceful-soft/'), k('almost-bliss', 'Almost Bliss'), h('dreamy-reverie', 'Dreamy Reverie', 'public-domain-lofi/dreamy-reverie-lofi-nostalgic-chill/'),
];
/** The Credits page: every song with its maker and licence. */
export const CREDITS = () => `<h2>Credits</h2><p>Songs on the road, cut to a smaller size and an even loudness:</p><ul class="songs">${PLAYLIST.map(s => `<li><b>${s.t}</b> ${s.by}, <a href="${s.lic === 'CC0 1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://creativecommons.org/licenses/by/4.0/'}" target="_blank" rel="noopener">${s.lic}</a>, <a href="${s.url}" target="_blank" rel="noopener">source</a></li>`).join('')}</ul><p>The songs in the story scenes were written for this game. Map data © OpenStreetMap contributors, Overture Maps Foundation, ODbL. Sign lettering: Hind Siliguri, Baloo Da 2 and Galada, SIL Open Font License. Voices made with Chatterbox by Resemble AI and svara-TTS.</p>`;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const KEY = 'the-other-side:radio', QUIET = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
/** One black earbud. The tip points into the ear (towards -x), the stem hangs down. */
function bud() {
  const g = new THREE.Group(), body = toon({ color: '#1b1a22', rim: .7, shine: 1 }), m = (q: THREE.BufferGeometry, c: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(q, c); o.position.set(x, y, z); g.add(o); };
  m(new THREE.SphereGeometry(.0100, 18, 14).scale(.9, 1.05, 1.1), body); m(new THREE.CapsuleGeometry(.0042, .021, 6, 12), body, .004, -.018, .003); m(new THREE.SphereGeometry(.0058, 12, 10), toon({ color: '#3a3844', rim: .3 }), -.0085); m(new THREE.BoxGeometry(.0012, .008, .0022), toon({ color: '#8f8ca0' }), .0083, -.016, .003);
  bake(g); ink(g, .0009); return g;
}
/** The case: a black pebble with a hinged lid, two wells and one small light. */
function pod() {
  const g = new THREE.Group(), lid = new THREE.Group(), black = toon({ color: '#1f1d27', rim: .65, shine: 1, side: THREE.DoubleSide }), dark = toon({ color: '#100f16' }), W = .031, D = .0145, round = (a: number, b: number) => { const s = new THREE.SphereGeometry(1, 36, 20, 0, 6.2832, a, b), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e); p.setXYZ(i, q(x, .62) * W, q(y, .72) * .026, q(z, .8) * D); } s.computeVertexNormals(); return s; };
  const split = 1.28; g.add(new THREE.Mesh(round(split, Math.PI - split), black)); const floor = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .002, 36).scale(W * .93, 1, D * .9), dark); floor.position.y = .0085; g.add(floor); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.0082, .0012, 8, 22).rotateX(Math.PI / 2), toon({ color: '#4a4658' })); w.position.set(s * .0135, .0098, 0); g.add(w); }
  const cap = new THREE.Mesh(round(0, split), black); cap.position.set(0, -.0125, D); lid.add(cap); lid.position.set(0, .0125, -D); g.add(lid); const led = new THREE.Mesh(new THREE.SphereGeometry(.0016, 8, 6), new THREE.MeshBasicMaterial({ color: '#39424a' })); led.position.set(0, -.001, D + .0002); g.add(led); ink(g, .0011); return { g, lid, led: led.material as THREE.MeshBasicMaterial };
}
type Who = 'sagnik' | 'raina';
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** One pair of earbuds between two people: his right ear, her left. Either of them can change the song. */
export class Radio {
  /** The earbuds have been shared at least once. */ had = false; on = true; i = 0; private el = new Audio(); private vol: AudioParam | null = null; private level = 0; private live = false; private bad = 0; private blocked = false; private swap = 40; private skips: number[] = []; private stopping = false; private staged = false; private busy = false; private halted = false;
  private box: HTMLElement; private buds = { his: bud(), hers: bud() }; private pod = pod(); private b = Object.fromEntries((['tuneHer', 'tuneHe', 'tuneHerR', 'tuneHeR', 'skipHer', 'skipHe'] as const).map(q => [q, new Bag(LINES[q])])) as Record<'tuneHer' | 'tuneHe' | 'tuneHerR' | 'tuneHeR' | 'skipHer' | 'skipHe', Bag<string>>;
  constructor(readonly c: Ctx, readonly rules: Rules, readonly rest: Break) {
    try { const d = JSON.parse(localStorage.getItem(KEY) ?? '{}'); this.had = !!d.had; this.on = d.on !== false; this.i = (d.i | 0) % PLAYLIST.length; } catch { /* private window */ }
    const e = this.box = document.createElement('div'), key = (q: string) => touch ? '' : `<kbd>${q}</kbd>`; e.className = 'tune'; e.hidden = true; e.innerHTML = `<button class="share" data-k="toggle" tabindex="-1">Share the earbuds${key('N')}</button><p><i><b></b><b></b><b></b></i><strong></strong><span></span></p><nav><button data-k="prev" tabindex="-1" aria-label="Previous song"><svg viewBox="0 0 24 24"><path d="M19 5L9 12l10 7zM6 5v14"/></svg>${key('B')}</button><button data-k="toggle" tabindex="-1" aria-label="Music on or off"><svg viewBox="0 0 24 24"><path class="pa" d="M8 5v14M16 5v14"/><path class="pl" d="M7 4l13 8-13 8z"/></svg>${key('X')}</button><button data-k="next" tabindex="-1" aria-label="Next song"><svg viewBox="0 0 24 24"><path d="M5 5l10 7-10 7zM18 5v14"/></svg>${key('N')}</button></nav>`; c.ui.hud.appendChild(e);
    e.querySelectorAll('button').forEach(b => b.onclick = () => this.press(b.dataset.k as 'next')); this.el.preload = 'none'; this.el.onended = () => this.go(1); this.el.onplaying = () => { this.bad = 0; this.paint(); }; this.el.onerror = () => { if (this.el.src.startsWith('data:') || !this.live) return; if (++this.bad > 3) { this.on = false; this.bad = 0; c.ui.toast('The songs won’t load. Check the internet and try again.'); this.paint(); } else this.go(1); };
    addEventListener('pointerup', () => { if (this.blocked) { this.blocked = false; this.play(); } }); c.snd.onHold = on => { this.halted = on; if (on) this.el.pause(); else if (this.level > 0) this.play(); };
    for (const [p, q, s] of [[c.he, this.buds.his, -1], [c.she, this.buds.hers, 1]] as const) { q.visible = false; p.head.add(q); this.seat(q, s); }
  }
  private save() { try { localStorage.setItem(KEY, JSON.stringify({ had: this.had, on: this.on, i: this.i })); } catch { /* full or blocked */ } }
  /** Where a bud sits on a head. `s` is -1 for the right ear, 1 for the left. */
  private seat(q: THREE.Object3D, s: number) { q.position.set(s * .1075, -.016, .004); q.rotation.set(-.12, 0, s * .10); q.scale.set(s, 1, 1); }
  /** A new story starts with the earbuds still in his pocket. */
  reset() { this.had = false; this.on = true; this.i = 0; this.save(); }
  /** Phones only let a page play sound that began with a tap, so this runs inside the very first one. */
  unlock() { this.el.src = QUIET; void this.el.play().catch(() => { }); }
  get song() { return PLAYLIST[this.i]; }
  get state() { return { had: this.had, on: this.on, live: this.live, level: this.level, song: this.song.t, at: this.el.currentTime, playing: !this.el.paused, vol: this.vol?.value ?? 0 }; }
  private play() { if (this.halted || !this.live) return; this.vol ??= this.c.snd.plug(this.el); this.vol?.setTargetAtTime(this.level, 0, .5); const src = `./music/${this.song.f}.mp3`; if (!this.el.src.endsWith(src.slice(1))) this.el.src = src; this.el.play().catch((e: DOMException) => { if (e.name === 'NotAllowedError') this.blocked = true; }); }
  private go(d: number) { this.i = (this.i + d + PLAYLIST.length) % PLAYLIST.length; this.save(); this.paint(true); if (this.live && this.on) this.play(); }
  private paint(pop = false) { const e = this.box, s = this.song, q = (n: string) => e.querySelector(n) as HTMLElement; e.classList.toggle('new', !this.had); e.classList.toggle('off', !this.on); q('strong').textContent = s.t; e.dataset.song = this.on ? s.t : 'Music off'; q('span').textContent = this.on ? `${s.by}, ${s.kind}` : 'Music off'; if (pop) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
  private get me(): Who { return this.c.who; }
  /** You changed the song, and the other one has an opinion. */
  press(what: 'next' | 'prev' | 'toggle') {
    const { c, rules } = this; if (c.mode !== 'bike' || rules.busy || !rules.both || this.stopping) return; if (!this.had) { this.stopping = true; return; } c.snd.click(); if (what === 'toggle') { this.on = !this.on; this.save(); this.paint(true); if (this.on) this.play(); return; }
    if (!this.on) { this.on = true; } this.go(what === 'next' ? 1 : -1); this.swap = 50 + Math.random() * 35; const now = c.time, n = this.skips = [...this.skips.filter(t => now - t < 14), now]; if (rules.sulk || rules.wet) return; const he = this.me === 'sagnik'; if (n.length === 3) { this.skips = []; later(() => this.say(he ? 'raina' : 'sagnik', he ? 'skipHer' : 'skipHe'), 350); } else if (n.length === 1 && Math.random() < .6) later(() => this.say(he ? 'raina' : 'sagnik', he ? 'tuneHerR' : 'tuneHeR'), 1100);
  }
  private say(w: Who, k: keyof Radio['b']) { if (this.c.mode === 'bike' && !this.rules.busy) this.rules.say(w === 'raina' ? this.c.she : this.c.he, this.b[k].next(), 2400); }
  /** Every so often the other one reaches over and changes it. */
  private grab() { const he = this.me === 'raina'; this.say(he ? 'sagnik' : 'raina', he ? 'tuneHe' : 'tuneHer'); later(() => { if (this.live && this.on) { this.c.snd.click(); this.go(1); } }, 1300); if (Math.random() < .7) later(() => this.say(he ? 'raina' : 'sagnik', he ? 'tuneHerR' : 'tuneHeR'), 3600); }
  tick(dt: number) {
    const { c, rules } = this, ride = c.mode === 'bike' && rules.both; if (this.stopping) { if (!ride || rules.busy) this.stopping = false; else { c.rd.v = Math.max(0, c.rd.v - 8 * dt); if (c.rd.v < .4) { this.stopping = false; void this.share(true); } } }
    // it plays on while they stop for a cat, a shower or a smoke, and makes way for the story
    if (ride) this.live = true; else if (!(c.mode === 'bike' || rules.busy || this.rest.off) || this.busy) this.live = false; const want = this.live && this.had && this.on ? ride ? .62 : .34 : 0; if (want !== this.level) { this.level = want; if (want) this.play(); this.vol?.setTargetAtTime(want, 0, want ? .5 : .35); c.snd.under(want ? 0 : 1); c.snd.ears = want > 0; if (!want) later(() => { if (!this.level) this.el.pause(); }, 1400); }
    if (!this.busy) { const in_ = this.had && this.live; this.buds.his.visible = this.buds.hers.visible = in_; } if (this.box.hidden === ride) { this.box.hidden = !ride; this.paint(); }
    if (ride && want && !rules.busy && c.rd.v > 4 && !rules.wet && !rules.sulk && !rules.target && (this.swap -= dt) < 0) { this.swap = 65 + Math.random() * 45; this.grab(); }
  }
  // ---- the scene ----
  private at(a: number, l: number) { return this.rest.at(a, l); } private clear(x: number, z: number) { return !this.c.area.ix.building(x, z) && !this.c.rd.s.push(x, z, .2).hit; }
  private cam(a: number, l: number, h: number, ta: number, tl: number, th: number, fov: number, k: number, cut = true) { let L = l; while (L > 1.3 && !this.clear(...this.at(a, L))) L -= .2; const p = this.at(a, L), t = this.at(ta, tl); this.c.shot([p[0], h, p[1]], [t[0], th, t[1]], fov, k, cut); }
  private s = { up: 0, lid: 0, give: 0, hers: 0, his: 0, bop: 0 }; private want_ = { ...this.s };
  /** Both of them standing by the parked bike, half turned to each other. */
  stage() {
    const { c, rest } = this, { he, she, rd } = c; this.staged = this.busy = true; c.setMode('scene'); rest.park(); c.poseBike(); c.area.life.ghost(rd.x, rd.z, 8); const out = rd.yaw + Math.PI / 2, A = .33, L = .95; c.put(he, ...this.at(A, L), out + 1.02); c.put(she, ...this.at(-A, L), out - 1.02); he.setMood('soft'); she.setMood('smile'); Object.assign(this.s, { up: 0, lid: 0, give: 0, hers: 0, his: 0, bop: 0 }); Object.assign(this.want_, this.s);
    const P = this.pod, B = this.buds, hl = he.arms.find(a => a.s > 0)!, hr = he.arms.find(a => a.s < 0)!, sl = she.arms.find(a => a.s > 0)!, sr = she.arms.find(a => a.s < 0)!, W = V(), q = new THREE.Quaternion(), to = new THREE.Quaternion(), pos = { his: V(), hers: V() }; c.S.scene.add(P.g, B.his, B.hers); for (const b of [B.his, B.hers]) { b.scale.set(1, 1, 1); b.visible = false; } P.g.visible = false; let first = true;
    c.pose(he, (t, dt) => {
      const s = this.s, w = this.want_; for (const n of Object.keys(s) as (keyof typeof s)[]) s[n] += Math.sign(w[n] - s[n]) * Math.min(Math.abs(w[n] - s[n]), dt * (n === 'up' ? 1.5 : n === 'hers' || n === 'his' ? .82 : 1.9)); const up = ease(s.up), g = ease(s.give), f = ease(s.his), busy = Math.max(g * (1 - ease(s.hers)), 0);
      he.stand(t); he.chest.rotation.z = Math.sin(t * 4.1) * .03 * s.bop; he.head.rotation.set(.30 * up * (1 - f) - .03 + Math.abs(Math.sin(t * 4.1)) * .07 * s.bop, .32 * (1 - up) + .12 * busy + .20 * f, -.05 + .05 * f);
      he.root.updateMatrixWorld(true); const C = (x: number, y: number, z: number) => he.from(he.chest, V(x, y, z)), low_ = he.hang(hl), away = ease((s.his - .66) / .34);
      // left: the case stands on his open palm
      const carry: Lay = { at: C(mix(.070, .150, f), mix(.135, -.02, f), mix(.285, .25, f)), palm: V(0, 1, -.10), point: V(-.66, .04, .70), hold: 'palm', pole: V(.85, -.75, -.25) }, hold_ = between(he.as(hl, low_, 'palm'), carry, up * (1 - away), .05); he.lay(hl, up * (1 - away) < .04 ? low_ : hold_); he.root.updateMatrixWorld(true);
      const grow = ease((s.up - .42) / .2) * (1 - ease((s.his - .60) / .12)); P.g.visible = grow > .02; hl.hand.localToWorld(W.copy(grab('palm', 1))); he.root.getWorldQuaternion(q); P.g.position.copy(W).add(V(0, .0330, 0)); to.setFromEuler(new THREE.Euler(.10, Math.PI - .25, 0)); P.g.quaternion.copy(q).multiply(to); P.g.scale.setScalar(1.25 * Math.max(.02, grow)); P.lid.rotation.x = -1.9 * ease(s.lid) * (1 - ease((s.his - .1) / .3)); P.led.color.set(s.lid > .5 ? '#d8fff0' : '#39424a').multiplyScalar(s.lid > .5 ? 1.6 : 1); P.g.updateMatrixWorld(true);
      // right: two fingertips take a bud out, lay it in her hand, come back for the other one and bring it up to his ear
      const well = (x: number): Lay => ({ at: he.from(P.g, V(x * .0135, .026, 0)), palm: V(.10, -.75, -.60), point: V(.60, -.62, .42), hold: 'pinch', pole: V(-.9, -.45, -.35) }), hers = he.root.worldToLocal(she.chest.localToWorld(V(-.005, .165, .345))).add(V(0, .030, 0)), D = hers.clone().sub(he.from(hr.up, V())).setY(0).normalize(), H = he.head, n = (v: THREE.Vector3) => he.from(H, v).sub(he.from(H, V())).normalize(), low = he.as(hr, he.hang(hr), 'pinch');
      const offer: Lay = { at: hers, palm: V(0, -1, 0).addScaledVector(D, -.45), point: D.clone().multiplyScalar(.80).add(V(0, -.52, 0)), hold: 'pinch', pole: V(-.9, -.6, -.3) }, toEar: Lay = { at: he.from(H, V(-.1200, -.020, .012)), palm: n(V(1, .05, -.18)), point: n(V(-.06, .70, -.70)), hold: 'pinch', pole: V(-.60, -1, .30) }, back = ease((s.hers - .22) / .46), pick = ease(s.lid) * (1 - ease((s.his - .64) / .36));
      let L = between(low, well(back > .5 ? 1 : -1), ease(s.lid), .05); L = between(L, offer, g * (1 - back), .05); L = between(L, toEar, ease(s.his / .40), .09); L = between(L, low, ease((s.his - .62) / .38), .07); he.lay(hr, pick < .03 ? he.hang(hr) : L);
    });
    c.pose(she, (t, dt) => {
      const s = this.s, g = ease(s.give), h_ = ease(s.hers); she.stand(t); she.chest.rotation.z = Math.sin(t * 4.1 + .6) * .03 * s.bop; she.head.rotation.set(.26 * ease(s.up) * (1 - h_) - .03 + Math.abs(Math.sin(t * 4.1 + .6)) * .07 * s.bop, -.30 * (1 - ease(s.up) * .6) - .14 * h_, .05 - .04 * h_); she.root.updateMatrixWorld(true); const H = she.head, n = (v: THREE.Vector3) => she.from(H, v).sub(she.from(H, V())).normalize(), low = she.hang(sl);
      // her palm waits, closes on the bud and takes it up under her hair
      const open: Lay = { at: she.from(she.chest, V(-.005, .165, .345)), palm: V(0, 1, -.08), point: V(-.50, .03, .86), hold: 'palm', pole: V(.85, -.75, -.25) }, toEar: Lay = { at: she.from(H, V(.1215, -.022, .014)), palm: n(V(-1, .05, -.18)), point: n(V(.06, .70, -.70)), hold: 'pinch', pole: V(.60, -1, .30) }; let L = between(she.as(sl, low, 'palm'), open, g, .05); if (s.hers > .30) { L = between(she.as(sl, L, 'pinch'), toEar, ease((s.hers - .30) / .34), .07); L = between(L, she.as(sl, low, 'pinch'), ease((s.hers - .72) / .28), .07); } she.lay(sl, g < .03 || s.hers > .99 ? low : L);
      // each bud goes from the case to a hand to an ear, sliding between them so nothing pops
      she.root.updateMatrixWorld(true); const put = (b: THREE.Group, n: 'his' | 'hers') => { const mine = n === 'his', p = mine ? he : she, x = mine ? 1 : -1, k_ = mine ? s.his : s.hers, held = mine ? s.hers > .66 : s.give > .12, ear_ = k_ > (mine ? .44 : .68); if (ear_) { p.head.localToWorld(W.set(mine ? -.1075 : .1075, -.016, .004)); p.head.getWorldQuaternion(to); } else if (held) { const his_ = mine || (s.give < .99 && s.hers < .02), lies = !his_ && s.hers < .32, hnd = his_ ? hr : sl; hnd.hand.localToWorld(W.copy(grab(lies ? 'palm' : 'pinch', hnd.s)).multiplyScalar(his_ ? 1 : .925)); if (lies) W.y += .008; p.root.getWorldQuaternion(to); if (lies) to.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .4, 1.35))); } else { P.g.localToWorld(W.set(x * .0135 * (mine ? 1 : 1), .018, 0)); P.g.getWorldQuaternion(to); } if (first) pos[n].copy(W); pos[n].lerp(W, 1 - Math.exp(-dt * 22)); b.position.copy(pos[n]); b.quaternion.slerp(to, 1 - Math.exp(-dt * 14)); b.visible = s.lid > .25; if (ear_) b.scale.set(mine ? -1 : 1, 1, 1); }; put(B.hers, 'hers'); put(B.his, 'his'); first = false;
    });
    this.cam(1.15, 2.75, 1.42, 0, .9, 1.28, 38, .6); this.cam(.35, 2.55, 1.42, 0, .9, 1.30, 36, .35, false);
  }
  /** He takes the case out, and one of the two is hers. `cut`: start from the middle of a ride. */
  async share(cut = false) {
    const { c, rules } = this, { ui, snd, he, she } = c; rules.busy = true; ui.prompt(''); if (cut) { c.blink(); await c.wait(140); } if (!this.staged) this.stage(); const S = this.want_; await c.wait(700); await ui.talk(TEXT.buds.before);
    S.up = 1; snd.paper(); he.setMood('smile'); await c.wait(620); { const p = this.at(.02, 1.62), t = this.at(.20, 1.02); c.shot([p[0], 1.42, p[1]], [t[0], 1.20, t[1]], 26, 1.2, true); } await c.wait(560); S.lid = 1; snd.click(); await c.wait(1150); she.setMood('smile');
    this.cam(-.10, 2.25, 1.52, .02, .98, 1.42, 38, .8); await c.hold(c.who === 'raina' ? TEXT.buds.take : TEXT.buds.give, 1.5, p => { S.give = Math.max(S.give, Math.min(1, p * 1.6)); }); S.give = 1; await c.wait(620); S.hers = 1; await c.wait(880); snd.note(1180, .12, .07); await c.wait(420); S.his = 1; await c.wait(620); snd.note(1180, .12, .07); snd.note(1570, .18, .07, .1); await c.wait(640);
    this.cam(.05, 2.30, 1.62, 0, .95, 1.55, 35, .5); this.cam(-.05, 2.12, 1.62, 0, .95, 1.56, 35, .2, false); await ui.talk(TEXT.buds.after); // and then there is music, for two people only
    this.had = true; this.on = true; this.save(); this.busy = false; this.live = true; S.bop = 1; she.setMood('shy'); for (let i = 0; i < 5; i++) later(() => { for (const p of [he, she]) c.fx.note(p.head.getWorldPosition(V()).add(V(0, .24, 0)), i % 2 ? '#ffe9b0' : '#ffb3cf'); }, i * 420); c.album.take('buds', undefined, 900); await c.wait(1500); rules.say(she, TEXT.buds.nice, 2000); await c.wait(2100);
    c.blink(); await c.wait(140); c.pose(he, null); c.pose(she, null); this.pod.g.removeFromParent(); he.head.add(this.buds.his); she.head.add(this.buds.hers); this.seat(this.buds.his, -1); this.seat(this.buds.hers, 1); for (const a of [...he.arms, ...she.arms]) a.hand.rotation.set(0, 0, 0); c.mount(he, true); c.mount(she, true); he.setMood('soft'); she.setMood('smile'); this.staged = false; this.swap = 60; c.poseBike(); this.paint(); rules.busy = false; c.setMode('bike');
  }
}
export type { Person };
