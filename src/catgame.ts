import * as THREE from 'three';
import { later } from './clock';
import { touch } from './device';
import type { Ctx } from './ctx';
import type { Cat } from './life';
import type { Person } from './people';
import { wrap } from './graph';
/** Making friends with a street cat, in two steps: creep up while it looks the other way, then hold out a hand at the right moment. */
type Open = (x: number, z: number, r: number) => boolean;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), near = .98;
const turnTo = (q: Cat, yaw: number, k: number) => { q.c.root.rotation.y += wrap(yaw - q.c.root.rotation.y) * k; }, place = (q: Cat, x: number, z: number) => { q.x = x; q.z = z; q.c.root.position.set(x, 0, z); };
/** How far you can walk in a straight line from here before something is in the way. */
const clear = (x: number, z: number, ux: number, uz: number, max: number, open: Open) => { let d = .6; while (d < max && open(x + ux * d, z + uz * d, .28)) d += .3; return d - .3; };
/** Gone. It picks whichever way is free and furthest from you. */
export async function bolt(c: Ctx, q: Cat, P: Person, open: Open, cam = true) {
  const a = Math.atan2(q.x - P.root.position.x, q.z - P.root.position.z); let best = { n: -9, u: 0, w: 0, d: 0 }; for (let i = 0; i < 16; i++) { const o = i / 16 * 6.283, u = Math.sin(a + o), w = Math.cos(a + o), d = clear(q.x, q.z, u, w, 9, open), n = d + Math.cos(o) * 4 - (c.area.ix.road(q.x + u * d, q.z + w * d).edge < 1 ? 4 : 0); if (n > best.n) best = { n, u, w, d }; }
  const x0 = q.x, z0 = q.z, yaw = Math.atan2(best.u, best.w); let d = 0, T = 0; q.done = true; q.c.sit(false); c.snd.meow(); c.ui.bubble(() => V(q.x, .62, q.z), '!!', 'sm', 700); if (cam) c.shot([P.root.position.x - best.u * 1.6, 1.25, P.root.position.z - best.w * 1.6], [x0 + best.u * 3, .3, z0 + best.w * 3], 46, 3.2);
  await new Promise<void>(ok => { q.play = (t, dt) => { T += dt; const v = T < .12 ? 0 : 5.4; d = Math.min(best.d, d + v * dt); turnTo(q, yaw, Math.min(1, dt * 16)); q.c.head.rotation.y *= .8; place(q, x0 + best.u * d, z0 + best.w * d); q.c.tick(t, d < best.d ? v : 0, dt); if (T > 1.5) { q.play = null; q.r.hx = q.r.x = q.x; q.r.hz = q.r.z = q.z; q.r.do = 'sit'; q.r.t = 20; q.c.sit(true); ok(); } }; });
}
/** Step one. True when you are close enough to kneel. */
export async function creep(c: Ctx, P: Person, q: Cat, open: Open, done: (why: 'ran' | 'bored') => void): Promise<boolean> {
  const B = c.rd, toBike = Math.atan2(B.x - q.x, B.z - q.z); let best = { n: -9, a: 0, d: 0 }; for (let i = 0; i < 24; i++) { const a = toBike + i / 24 * 6.283, d = clear(q.x, q.z, Math.sin(a), Math.cos(a), 5.2, open), n = d + Math.cos(a - toBike) * 1.4 - (c.area.ix.road(q.x + Math.sin(a) * d, q.z + Math.cos(a) * d).edge < -1 ? 1.2 : 0); if (n > best.n) best = { n, a, d }; } if (best.d < 2.2) return true;
  const ux = Math.sin(best.a), uz = Math.cos(best.a), sg = Math.random() < .5 ? 1 : -1, face = Math.atan2(-ux, -uz), body = best.a + sg * 2.25; let d = best.d, v = 0, st: 'away' | 'turn' | 'look' | 'trot' = 'away', T = 1.6, alarm = 0, idle = 0, res: ((ok: boolean) => void) | null = null, hop = q.r.shy > .45 ? .55 : 0, side = open(q.x - ux * 1.3 + uz * .6, q.z - uz * 1.3 - ux * .6, .2) ? 1 : -1, back = Math.max(.8, clear(q.x, q.z, -ux, -uz, 2.3, open)), cv = 0, first = true; const from = d, name = touch ? 'Hold' : 'Hold W';
  q.c.sit(true); q.c.root.rotation.y = body; c.put(P, q.x + ux * d, q.z + uz * d, face); P.setMood('soft'); /* the cat sits large in front, and you come sneaking up behind it */ const view = (cut = false) => { const n = 1 - (d - near) / Math.max(1, from - near), b = Math.min(back, .95 + n * 1.25), o = (.50 + n * .25) * side; c.shot([q.x - ux * b + uz * o, .40 + n * .42, q.z - uz * b - ux * o], [q.x + ux * d * .75 - uz * side * .10, .62 + n * .14, q.z + uz * d * .75 + ux * side * .10], 60, 4, cut); }; view(true); c.area.life.ghost(q.x, q.z, 9);
  const say = (s: string) => c.ui.bubble(() => V(q.x, .66, q.z), s, 'sm', 800), end = (ok: boolean) => { const r = res; res = null; c.ui.prompt(''); r?.(ok); };
  c.pose(P, (t, dt) => { const go = res && st !== 'trot' && c.key('KeyW', 'ArrowUp', 'KeyE') ? .80 : 0; v += (go - v) * Math.min(1, dt * 14); if (v < .02) v = 0; d = Math.max(near, d - v * dt); P.root.position.set(q.x + ux * d, 0, q.z + uz * d); P.root.rotation.y = face; cv += ((v ? 1 : 0) - cv) * Math.min(1, dt * 7); v ? P.walk(dt, v) : P.stand(t); P.chest.rotation.x += .20 + .10 * cv; P.head.rotation.x -= .12 + .06 * cv; if (!res) return; view();
    // moving while it looks at you is the only mistake there is
    idle = v ? 0 : idle + dt; if (st === 'look' && v > .14) { alarm += dt * 1.75; if (first) { first = false; say('?!'); } } else alarm = Math.max(0, alarm - dt * .22); c.ui.prompt(st === 'look' || st === 'turn' ? 'Freeze! It’s looking' : st === 'trot' ? 'Wait…' : `${name} to creep closer`, Math.min(1, alarm), st === 'look' || st === 'turn');
    if (alarm >= 1) { end(false); done('ran'); } else if (d <= near + .005 && st !== 'trot') end(true); else if (idle > 16 && st === 'away') { end(false); done('bored'); } });
  let hx = 0, hz = 0, h = 0; q.play = (t, dt) => { T -= dt; if (T < 0 && res) { if (st === 'away') { st = 'turn'; T = .62; say('?'); c.snd.note(660, .1, .05); } else if (st === 'turn') { st = 'look'; T = 1.0 + Math.random() * .9; first = true; } else if (st === 'look') { st = 'away'; T = 1.5 + Math.random() * 1.5; } }
    if (hop && res && st === 'away' && d < from * hop) { hop = 0; const k = Math.min(2.4, clear(q.x, q.z, -ux, -uz, 2.6, open)); if (k > 1) { st = 'trot'; h = k; hx = -ux; hz = -uz; q.c.sit(false); say('…'); } }
    if (st === 'trot') { const m = Math.min(h, 2.3 * dt); h -= m; d += m; place(q, q.x + hx * m, q.z + hz * m); turnTo(q, Math.atan2(hx, hz), Math.min(1, dt * 9)); q.c.tick(t, 2.3, dt); q.c.head.rotation.y *= .9; if (h <= .01) { st = 'look'; T = 1.1; q.c.sit(true); } return; }
    turnTo(q, body, Math.min(1, dt * 5)); const want = st === 'away' ? sg * .55 : Math.max(-1.25, Math.min(1.25, wrap(best.a - q.c.root.rotation.y))) * (st === 'turn' ? .55 : 1), k = Math.min(1, dt * (st === 'look' ? 11 : 6)); q.c.head.rotation.y += (want - q.c.head.rotation.y) * k; q.c.head.rotation.x += ((st === 'away' ? .30 + Math.sin(t * 7.5) * .16 : -.05) - q.c.head.rotation.x) * k; q.c.tick(t, 0, dt); };
  const ok = await new Promise<boolean>(r => { res = r; }); return ok;
}
/** Step two: a hand held out, and a cat deciding. Each good moment brings it nearer; the second bad one sends it off. `at` is told how near it is, 0 to 1. */
export async function offer(c: Ctx, at: (k: number, flinch: number) => void): Promise<boolean> {
  let hits = 0, bad = 0, t = Math.random() * 6, was = true, k = 0, jump = 0, lo = .36, w = .30, stop = false; const aim = () => { w = hits ? .25 : .31; lo = .12 + Math.random() * (.76 - w); }; aim(); const text = touch ? 'Tap when the paw is in the green' : 'Press E when the paw is in the green';
  return new Promise<boolean>(ok => { const end = (r: boolean) => { if (stop) return; stop = true; c.ui.gauge(null); c.ui.prompt(''); tick = null; later(() => ok(r), r ? 250 : 0); };
    let tick: ((dt: number) => void) | null = dt => { t += dt * (1.9 + hits * .35); const x = .5 + .5 * Math.sin(t), e = c.key('KeyE', 'Space'); c.ui.gauge({ x, lo, w, hits, need: 2, bad }); c.ui.prompt(text); if (e && !was) { if (x > lo - .012 && x < lo + w + .012) { hits++; c.snd.note(880, .18, .09); c.snd.note(1320, .22, .07, .07); c.snd.purr(); if (hits >= 2) { k = Math.max(k, .5); goal = 1; end(true); } else { goal = .5; aim(); } } else { bad++; jump = 1; c.snd.note(196, .25, .1, 0, 'triangle'); if (bad >= 2) end(false); else { c.snd.meow(); aim(); } } } was = e; };
    let goal = 0; drive = dt => { tick?.(dt); k += (goal - k) * Math.min(1, dt * 4); jump = Math.max(0, jump - dt * 1.6); at(k, jump); }; });
}
/** The scene's own clock turns this, so it stops when the game is paused. */
export let drive: ((dt: number) => void) | null = null; export const rest = () => { drive = null; };
