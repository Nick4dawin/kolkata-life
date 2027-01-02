import * as THREE from 'three';
import { toon } from './toon';
import type { MapIndex } from './mapdata';
import { gate } from './gate';
import { crackpotCafe, mioShop, roudraGate } from './cafes';
export { bulbs, front, swag } from './kit';
const std = (color: string, o: Parameters<typeof toon>[0] = {}) => toon({ color, ...o });
export const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
export function sign(w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, glow = .9, px = 128) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: glow * .42, roughness: .6 }));
}
const at = (o: THREE.Object3D, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
export const potted = (x: number, z: number, s = 1, flower = '#d8315b') => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(.17, .12, .3, 10), std('#e9e4da')); p.position.y = .15; g.add(p); for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 0), std(i % 3 ? '#3f6b2c' : flower)); l.position.set(Math.cos(i * 2.4) * .13, .4 + (i % 3) * .11, Math.sin(i * 2.4) * .13); g.add(l); } g.position.set(x, 0, z); g.scale.setScalar(s); return g; };

function roadSign(x: number, z: number, yaw: number) { const g = new THREE.Group(); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.add(box(.12, .5, .12, std(i % 2 ? '#f2f2f2' : '#141414'), s * .8, .25 + i * .5, 0)); g.add(at(sign(2.5, 2.9, (c, W, H) => { c.fillStyle = '#0c7a4a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16); c.fillStyle = '#fff'; const r = [['বিমানবন্দর', 'Airport', '↑'], ['হাতিয়াড়া', 'Hatiara', '→'], ['চিংড়িঘাটা', 'Chingrighata', '←']]; r.forEach((t, i) => { const y = H * (i + .5) / 3; if (i) c.fillRect(8, H * i / 3 - 2, W - 16, 4); c.font = `600 ${H * .1}px "Nirmala UI",sans-serif`; c.fillText(t[0], W * .45, y - H * .06); c.fillText(t[1], W * .45, y + H * .07); c.font = `${H * .15}px sans-serif`; c.fillText(t[2], W * .87, y); }); }, .45), 0, 4.2, .1), box(2.6, 3, .08, std('#777'), 0, 4.2, .03)); g.position.set(x, 0, z); g.rotation.y = yaw; return g; }
export function landmarks(ix: MapIndex) { const g = new THREE.Group(), a = gate(ix), m = mioShop(ix), r = roudraGate(ix), c = crackpotCafe(ix); g.add(a.g, m.g, r.g, c.g, roadSign(-68, 218, Math.atan2(-.28, .96))); g.updateMatrixWorld(true); const seats = c.seats.map(s => c.g.localToWorld(s.clone())); return { g, mio: m.f, roudrachaya: r.f, crackpot: c.f, seats, /** Things to bump into. */ solids: a.lifts }; }
