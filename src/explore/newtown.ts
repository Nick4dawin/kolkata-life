import * as THREE from 'three';
import type { Bld } from '../mapdata';
import { landmarks } from '../landmarks'; import { GATE_AREA } from '../world';
import { candor, CAMPUS, inside } from './candor'; import { FOOD_KEEP, foodpark } from './foodpark'; import type { Book, Hero } from './land'; import { dusk } from './parts'; import type { ExploreBld } from './types';
/** The Candor campus and the food park's forecourt: only what was modelled by hand stands here. */
const GROUNDS = [846, 413, 858, 435, 863, 504, 864, 534, 870, 649, 873, 702, 1208, 480, 1186, 190, 1172, 196], FORE = [818, 536, 838, 536, 842, 672, 818, 672], STOP = [822, 450, 836, 450, 838, 476, 824, 476];
const middle = (b: ExploreBld) => { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } return [x / b.p.length * 2, z / b.p.length * 2] as const; };
/** Area 1: New Town. Roudrachaya, the Gate, Candor TechSpace and the food park across the road from it. */
export const NEWTOWN: Book = {
  id: 'newtown', n: 'New Town', line: 'Roudrachaya, the Gate, Candor and the food park', mood: 'evening',
  A: { ...GATE_AREA, keep: [...GATE_AREA.keep, ...FOOD_KEEP, [874, 600, 17], [1180, 206, 15], [831, 462, 5], [1146, 200, 5], [890, 566, 20], [912, 600, 18], [884, 530, 16], [876, 486, 14], [872, 450, 12]], skip: [513994244, ...Object.keys(CAMPUS).map(Number)] }, signals: [{ x: 2, z: -1, r: 36, name: 'Biswa Bangla Gate' }, { x: 822, z: 357, r: 27, name: 'Tata Medical Centre' }, { x: 1170, z: 174, r: 25, name: 'Unitech Gate' }],
  needs: [[-125.6, 1035]], start: [-106.2, 320.1], look: [-118, 325], free: [[-112, 330, 16], [-64, 332, 16], [-120, 1030, 16], ...FOOD_KEEP.map(([x, z]) => [x, z, 11])],
  /** Gate 2 takes cars both ways. */ road(r) { if (r.id === 892) r.w = 7.6; }, dress(b) { const k = CAMPUS[b.id]; if (k) b.h = k[1]; }, drop(b) { if (CAMPUS[b.id] || (!b.f && !b.e)) return false; const [x, z] = middle(b); return b.id !== 513994244 && (inside(GROUNDS, x, z) || inside(FORE, x, z) || inside(STOP, x, z)); },
  *heroes(L) {
    const h: Hero[] = [], m = landmarks(L.ix); yield; const all = new THREE.Group(); all.add(m.g); h.push({ o: all, x: -60, z: 400, r: 1e9, solids: m.solids, tick: dusk });
    const c = yield* candor(L.d.buildings as Bld[]); h.push(...c.heroes); h[1].solids = c.solids; const f = yield* foodpark(); h.push(...f.heroes); all.add(f.lamps); h[h.length - 1].solids = f.solids; return h;
  },
};
