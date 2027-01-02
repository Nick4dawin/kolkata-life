import { low } from './device';
/**
 * The painted parts of the two leads' faces. The skin with the nose is one picture. Eyes, brows and mouths are painted apart, each in a sheet of
 * cells, and the shader lays them on the skin. So the eyes can laugh while the mouth talks, and one brow can go up on its own.
 * All sizes are in canvas pixels: the face picture is 1024 wide, the eyes sit at 520.
 */
type P2 = [number, number]; type G = CanvasRenderingContext2D;
/** Brushes: `nib` is one stroke of a pen, `soft` a breath of colour. */
export function brushes(g: G) {
  /** One stroke along a curve: lands thin, swells to `w` at `peak`, lifts off thin. */
  const nib = (p: P2[], w: number, col: string, peak = .5, tip = .12) => { const q = (t: number) => { let a = p; while (a.length > 1) a = a.slice(1).map((v, i) => [a[i][0] + (v[0] - a[i][0]) * t, a[i][1] + (v[1] - a[i][1]) * t] as P2); return a[0]; }, L: P2[] = [], R: P2[] = [], n = 28; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = q(t), a = q(Math.max(0, t - .01)), b = q(Math.min(1, t + .01)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = t < peak ? t / peak : (1 - t) / (1 - peak), k = w / 2 * (tip + (1 - tip) * Math.sin(u * Math.PI / 2) ** .8); L.push([x - dy / l * k, y + dx / l * k]); R.unshift([x + dy / l * k, y - dx / l * k]); } g.fillStyle = col; g.beginPath(); L.concat(R).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const soft = (x: number, y: number, rx: number, ry: number, a: number, col = '150,82,58', r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
  return { nib, soft };
}
/** What makes each face: skin, where the eyes sit and how big they are, where the lips meet, and the colours of lips, lines and brows. */
export const HER = { skin: '#dfa47d', eye: 172, iris: 57, w: 84, h: 59, yi: 16, yo: -15, up: [.76, .90, .30, 1.22], dn: [.80, .64, .44, .96], browY: -112, brow: '#33201f', blush: [238, 650, 112, 86], my: 764, mw: 94, top: '#82303a', low: '#a8434a', rim: '#4a1420', gum: '#54121f', thick: [22, 30], ink: '#21121b', fine: '#93503f' };
export const HIM: typeof HER = { skin: '#dd9f77', eye: 176, iris: 42, w: 72, h: 43, yi: 13, yo: -7, up: [.60, .96, .40, 1.18], dn: [.68, .78, .48, .88], browY: -86, brow: '#231821', blush: [250, 640, 100, 84], my: 763, mw: 100, top: '#a9604f', low: '#c07a66', rim: '#4a2230', gum: '#5a1a28', thick: [19, 27], ink: '#25141f', fine: '#7d4636' };
export const AMAN: typeof HER = { ...HIM, skin: '#d2936a', eye: 174, iris: 44, w: 74, h: 46, yi: 12, yo: -9, browY: -88, brow: '#1f161c', blush: [246, 646, 104, 86], mw: 104, top: '#a25a4b', low: '#b87060' }, SUBHAM: typeof HER = { ...HIM, skin: '#e0a67f', eye: 173, iris: 43, w: 71, h: 42, yo: -5, browY: -84, brow: '#2a1c22', mw: 96, top: '#b0675a', low: '#c5806f' };
export type Lead = typeof HER;
/** Where a sheet's cell lies around the eye, the brow or the middle of the mouth, and how many cells there are. */
export const EYES = { x: -132, y: -98, w: 288, h: 196, nx: 4, ny: 2 }, LIPS = { x: -160, y: -80, w: 320, h: 216, nx: 4, ny: 3 }, BROW = { x: -150, y: -62, w: 300, h: 124 };
/** Skin, nose and the soft shapes of the face. No eyes, no mouth, no blush. */
export function skinOf(g: G, L: Lead) {
  const { nib, soft } = brushes(g), he = L !== HER, my = L.my; g.fillStyle = L.skin; g.fillRect(0, 0, 1024, 1024); g.lineCap = g.lineJoin = 'round';
  if (he) { // a straight nose with a broad tip, and cheeks that fall in under the bone
    for (const s of [-1, 1]) { soft(512 + s * 38, 556, 24, 104, s > 0 ? .34 : .22); soft(512 + s * 76, 486, 50, 34, .26); soft(512 + s * 268, 694, 122, 74, .34, '150,82,58', s * -.42); soft(512 + s * 44, 652, 20, 26, .26); nib([[512 + s * 56, 634], [512 + s * 71, 655], [512 + s * 53, 675]], 6, L.fine, .55, .05); nib([[512 + s * 45, 672], [512 + s * 31, 661], [512 + s * 15, 675]], 9, '#5f2f26', .5, .1); }
    g.fillStyle = '#c98563'; g.globalAlpha = .55; g.beginPath(); g.moveTo(462, 671); g.quadraticCurveTo(512, 704, 562, 671); g.quadraticCurveTo(536, 668, 512, 679); g.quadraticCurveTo(488, 668, 462, 671); g.fill(); g.globalAlpha = 1; nib([[496, 679], [512, 684], [529, 678]], 4.5, L.fine, .5, .1); soft(508, 642, 15, 20, .55, '255,234,212'); nib([[511, 506], [507, 560], [509, 616]], 9, 'rgba(255,232,208,.34)', .5, .1); soft(512, 440, 120, 60, .16, '255,226,196');
  } else { // a short nose with a round tip and full cheeks
    soft(512, 424, 150, 76, .20, '255,232,206'); for (const s of [-1, 1]) { soft(512 + s * 204, 612, 54, 26, .24, '255,234,214'); soft(512 + s * 30, 566, 20, 84, s > 0 ? .17 : .11); soft(512 + s * 74, 492, 42, 26, .14); soft(512 + s * 40, 652, 19, 25, .24); nib([[512 + s * 51, 640], [512 + s * 65, 658], [512 + s * 49, 677]], 5, L.fine, .55, .05); nib([[512 + s * 39, 673], [512 + s * 26, 664], [512 + s * 12, 675]], 8, '#6e3229', .5, .1); }
    g.globalAlpha = .42; g.fillStyle = '#c07a59'; g.beginPath(); g.moveTo(464, 672); g.quadraticCurveTo(512, 701, 560, 672); g.quadraticCurveTo(534, 669, 512, 679); g.quadraticCurveTo(490, 669, 464, 672); g.fill(); g.globalAlpha = 1; nib([[498, 679], [512, 683], [527, 678]], 4, L.fine, .5, .1); soft(508, 641, 19, 20, .62, '255,236,218'); nib([[511, 540], [508, 580], [509, 622]], 8, 'rgba(255,234,212,.30)', .5, .1); }
  soft(512, my + 58, 46, 13, .18);
}
// ---- eyes ----
/** open, half (on the way to a blink), shut, laughing arcs, wide, smiling (the lower lid pushes up), sad, cross. a, b: how far the lids open up and down; i, o: how much the upper lid drops at the inner and outer end. */
const LIDS = [{ a: 1, b: 1, i: 0, o: 0 }, { a: .34, b: .88, i: 5, o: 5 }, null, null, { a: 1.20, b: 1.14, i: 0, o: 0 }, { a: .88, b: .36, i: 2, o: 1 }, { a: .80, b: .94, i: -5, o: 13 }, { a: .90, b: .74, i: 24, o: -5 }];
type Lids = { a: number; b: number; i: number; o: number };
/** The upper lid as a curve, `off` higher. */
const upper = (L: Lead, q: Lids, off = 0, off2 = off): [P2, P2, P2, P2] => [[-L.w, L.yi + q.i * .25 - off * .1], [-L.w * L.up[0], -L.h * L.up[1] * q.a + q.i - off], [L.w * L.up[2], -L.h * L.up[3] * q.a + q.o - off2], [L.w, L.yo + q.o * .8 - off2 * .35]];
const opening = (g: G, L: Lead, q: Lids) => { const u = upper(L, q); g.beginPath(); g.moveTo(...u[0]); g.bezierCurveTo(...u[1], ...u[2], ...u[3]); g.bezierCurveTo(L.w * L.dn[0], L.h * L.dn[1] * q.b, -L.w * L.dn[2], L.h * L.dn[3] * q.b, ...u[0]); g.closePath(); };
function eye(g: G, L: Lead, n: number) {
  const { nib, soft } = brushes(g), he = L !== HER, { w, h, ink: INK, fine: FINE } = L, q = LIDS[n], LASH = '#4a2630';
  if (!q) { const up = n === 3; soft(0, -30, w * 1.15, 34, .16, '112,48,44');
    if (up) { nib([[-w - 2, 15], [-w * .05, he ? -44 : -54], [w + 8, 5]], he ? 13 : 15, INK, .62, .2); nib([[-w * .62, 40], [4, 26], [w * .76, 36]], 4, 'rgba(147,80,63,.55)', .5, .05); } else nib([[-w - 2, 10], [0, he ? 42 : 56], [w + 8, -2]], he ? 12 : 14, INK, .62, .2);
    if (!he) { nib([[w, 2], [w + 24, -8], [w + 44, -32]], 9, INK, .2, .08); nib([[w - 14, up ? -4 : 12], [w + 8, up ? -4 : 16], [w + 26, up ? -14 : 12]], 5, INK, .2, .05); if (!up) nib([[w - 40, 22], [w - 26, 32], [w - 12, 36]], 4.5, INK, .2, .05); }
    nib([[-w * .64, up ? -48 : -34], [8, up ? -78 : -62], [w, up ? -44 : -36]], 4, FINE); return; }
  const fold = upper(L, q, he ? 17 : 15, he ? 21 : 19); soft(4, -h * .74 * q.a + (q.i + q.o) / 2, w * 1.2, he ? 30 : 40, he ? .22 : .25, '112,48,44'); opening(g, L, q); g.fillStyle = '#fffaf7'; g.fill(); if (!he) { g.fillStyle = '#e9a193'; g.beginPath(); g.ellipse(-w + 9, L.yi - 1, 7, 5, 0, 0, 7); g.fill(); }
  // the upper lashes: one heavy line, thickest above the outer half
  const a = upper(L, q, -1), b = upper(L, q, he ? 7 : 8, he ? 15 : 18); g.fillStyle = INK; g.beginPath(); g.moveTo(-w - 7, a[0][1] + 5); g.bezierCurveTo(b[1][0], b[1][1], b[2][0], b[2][1], w + 3, b[3][1]); if (he) g.lineTo(w + 9, a[3][1] + 12); else { const y = a[3][1]; g.lineTo(w + 46, y - 33); g.lineTo(w + 10, y + 12); } g.bezierCurveTo(a[2][0] + 5, a[2][1] + 2, a[1][0] + 8, a[1][1] + 3, -w - 7, a[0][1] + 5); g.closePath(); g.fill();
  const lo = h * q.b; nib(he ? [[w * .02, lo * .72], [w * .62, lo * .68], [w + 2, -4]] : [[-w * .15, lo * .68], [w * .52, lo * .73], [w + 4, -8 + q.o * .6]], he ? 5 : 6, LASH, .74, .05);
  if (!he) { nib([[w * .60, lo * .46], [w * .76, lo * .54], [w * .88, lo * .74]], 4, INK, .15, .05); nib([[w * .84, lo * .24], [w * 1.0, lo * .32], [w * 1.13, lo * .46]], 4.5, INK, .15, .05); const y = b[3][1]; nib([[w * .74, y - h * .26 * q.a], [w * .96, y - h * .50 * q.a], [w * 1.20, y - h * .58 * q.a - 4]], 7, INK, .15, .05); }
  nib([[-w * .64, (fold[0][1] + fold[1][1]) * .5 - 6], [w * .08, fold[2][1] * 1.06 - 3], [w * 1.0, fold[3][1] - h * .34]], he ? 5 : 4.6, FINE, .6, .05); nib([[-w * .52, lo * .8 + (q.b < .5 ? 20 : 14)], [0, lo * .8 + 24], [w * .62, lo * .7 + 15]], 3.4, `rgba(147,80,63,${q.b < .5 ? .6 : .34})`, .5, .05);
}
/** Red where the eye is open, green where the upper lid shades it. */
function eyeMask(g: G, L: Lead, n: number) { const q = LIDS[n]; if (!q) return; const u = upper(L, q), h = L.h; opening(g, L, q); g.fillStyle = '#f00'; g.fill(); g.save(); g.clip(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt'; for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(0,255,0,.14)'; g.lineWidth = h * (.16 + i * .10); g.beginPath(); g.moveTo(u[0][0] - 8, u[0][1]); g.bezierCurveTo(...u[1], ...u[2], u[3][0] + 8, u[3][1]); g.stroke(); } g.restore(); }
/** One brow, white on black, drawn for the wearer's left side. */
function brow(g: G, L: Lead) {
  const { nib } = brushes(g), W = '#fff'; g.fillStyle = W; g.beginPath(); if (L !== HER) { g.moveTo(-112, 22); g.quadraticCurveTo(-20, 4, 38, 3); g.quadraticCurveTo(70, 7, 88, 28); g.quadraticCurveTo(76, -13, 34, -25); g.quadraticCurveTo(-34, -29, -106, -13); g.quadraticCurveTo(-121, 4, -112, 22); g.closePath(); g.fill(); for (let i = 0; i < 12; i++) { const x = -111 + i * 12.4, y = 13 - Math.sin(Math.min(1, (x + 111) / 160) * 1.5) * 17; nib([[x, y], [x + 8, y - 18], [x + 24, y - 29 + (i % 3) * 3]], 7, W, .35, .1); } return; }
  // soft at the inner end, a low arch, a fine tail
  g.globalAlpha = .9; g.moveTo(-88, 22); g.quadraticCurveTo(-4, 2, 48, -2); g.quadraticCurveTo(92, 4, 124, 34); g.quadraticCurveTo(94, -14, 48, -21); g.quadraticCurveTo(-20, -21, -86, -1); g.quadraticCurveTo(-98, 10, -88, 22); g.closePath(); g.fill(); g.globalAlpha = 1; for (let i = 0; i < 13; i++) { const x = -92 + i * 12, y = 14 - Math.sin(Math.min(1, (x + 92) / 150) * 1.5) * 20; g.globalAlpha = .55 + .4 * Math.min(1, i / 4); nib([[x, y], [x + 7, y - 12], [x + 21, y - 19 + (i % 3) * 3]], 5, W, .35, .1); } g.globalAlpha = 1;
}
// ---- mouths ----
/** w: width, c: how far the corners lift (left and right of the wearer), o: how far it opens, r: how round, t: teeth, s: tongue, u, d: fullness of the lips. */
interface Mouth { w: number; c: P2; o: number; r?: number; t?: number; t2?: number; s?: number; u?: number; d?: number; dim?: number; y?: number }
/** rest, tender smile, grin, laugh, small, ah, oh, ee, sad, pout, smirk, gasp */
export const REST = 0, TENDER = 1, GRIN = 2, LAUGH = 3, SMALL = 4, AH = 5, OH = 6, EE = 7, DOWN = 8, POUT = 9, SMIRK = 10, GASP = 11;
const MOUTHS: Mouth[] = [{ w: 1, c: [7, 7], o: 0 }, { w: 1.12, c: [19, 19], o: 0, dim: 1, u: .92, d: .94 }, { w: 1.24, c: [25, 25], o: 40, t: .58, dim: 1, u: .80, d: .78 }, { w: 1.26, c: [24, 24], o: 84, t: .30, s: 1, dim: 1, u: .74, d: .74 }, { w: .90, c: [5, 5], o: 15, t: .5, u: .94 }, { w: .92, c: [6, 6], o: 46, t: .28, s: .8, r: .35, u: .88, d: .88 }, { w: .62, c: [2, 2], o: 30, r: .9, u: 1, d: 1 }, { w: 1.06, c: [12, 12], o: 25, t: .62, t2: .22, u: .84, d: .84 }, { w: .92, c: [-15, -15], o: 0, y: 2, d: 1.06 }, { w: .78, c: [-9, -9], o: 0, u: .86, d: 1.20, y: -3 }, { w: 1.06, c: [25, 3], o: 0, dim: .6, u: .92, d: .94 }, { w: .68, c: [0, 0], o: 62, r: 1, t: .12, s: .7, u: .9, d: .9 }];
function mouth(g: G, L: Lead, n: number) {
  const { nib, soft } = brushes(g), m = MOUTHS[n], w = L.mw * m.w, r = m.r ?? 0, o = m.o, y0 = m.y ?? 0, cl = y0 - m.c[0], cr = y0 - m.c[1], mid = (cl + cr) / 2, tu = L.thick[0] * (m.u ?? 1), td = L.thick[1] * (m.d ?? 1);
  // x runs to the wearer's left. The line where the lips meet sags in the middle; an open mouth drops the lower one
  const top = y0 + 5 - o * .07 - r * o * .42 + (m.c[0] + m.c[1]) * .07, bot = top + o, cx = .46 + r * .50, ctl = (c: number, y: number) => (y - c * .25) / .75, ease = (c: number) => mid + (c - mid) * .35;
  const edge = (y: number, fwd: boolean, k = 1, e = cx) => { const a = ctl(ease(cl), y), b = ctl(ease(cr), y); fwd ? g.bezierCurveTo(-w * e, b, w * e, a, w * k, cl) : g.bezierCurveTo(w * e, a, -w * e, b, -w * k, cr); };
  const lid = () => { g.moveTo(-w, cr); g.bezierCurveTo(-w * .62, cr - tu * .62 + (top - cr) * .5, -44, top - tu - 2, -21, top - tu - 3); g.quadraticCurveTo(0, top - tu + 8, 21, top - tu - 3); g.bezierCurveTo(44, top - tu - 2, w * .62, cl - tu * .62 + (top - cl) * .5, w, cl); };
  soft(0, bot + td + 15, 52, 15, .20); g.fillStyle = L.low; g.beginPath(); g.moveTo(-w * .97, cr); edge(bot + td, true, .97, cx + .10); edge(top, false, .97); g.closePath(); g.fill(); g.fillStyle = L.top; g.beginPath(); lid(); edge(top + 2, false); g.closePath(); g.fill();
  if (o) { const hole = () => { g.beginPath(); g.moveTo(-w * .955, cr + 1); edge(top, true, .955); edge(bot, false, .955); g.closePath(); }; hole(); g.fillStyle = L.gum; g.fill(); g.save(); g.clip();
    if (m.s) { g.fillStyle = '#c2505a'; g.beginPath(); g.ellipse(0, bot + 4, w * .58, o * .40 * m.s + 4, 0, 0, 7); g.fill(); nib([[0, bot - o * .26 * m.s], [0, bot - 6], [0, bot + 2]], 4, 'rgba(120,30,44,.55)', .3, .1); }
    if (m.t) { const H = o * m.t; g.fillStyle = '#fffdfa'; g.beginPath(); g.moveTo(-w * .9, cr - 8); edge(top - 3, true, .9); g.lineTo(w * .9, cl + 4); g.bezierCurveTo(w * .5, ctl(ease(cl), top + H), -w * .5, ctl(ease(cr), top + H), -w * .9, cr + 4); g.closePath(); g.fill(); g.fillStyle = 'rgba(120,80,110,.20)'; g.fillRect(-w, top - 12, w * 2, 15); for (let i = -4; i < 5; i++) { const x = i * 21 * (1 - Math.abs(i) * .035); g.fillStyle = 'rgba(150,120,125,.26)'; g.fillRect(x - .9, top - 9 - Math.abs(i) * 2, 1.8, H + 9); } }
    if (m.t2) { const H = o * m.t2; g.fillStyle = '#f4eae6'; g.beginPath(); g.moveTo(-w * .7, mid + 6); g.bezierCurveTo(-w * .4, bot - H - 4, w * .4, bot - H - 4, w * .7, mid + 6); g.lineTo(w * .6, bot + 20); g.lineTo(-w * .6, bot + 20); g.closePath(); g.fill(); } g.restore();
    nib([[-w - 6, cr - 2], [-w * .46, ctl(ease(cr), top)], [w * .46, ctl(ease(cl), top)], [w + 6, cl - 2]], 5.5, L.rim, .5, .22); }
  else nib([[-w - 9, cr - 3], [-w * .5, ctl(ease(cr), top)], [w * .5, ctl(ease(cl), top)], [w + 9, cl - 3]], 6, L.rim, .5, .16);
  soft(-8, bot + td * .52, 40, 7, .5, '255,206,190'); for (const [s, c] of [[1, m.c[0]], [-1, m.c[1]]] as const) { const y = s > 0 ? cl : cr; if (c > 14) { nib([[s * (w + 4), y - 11], [s * (w + 12), y - 3], [s * (w + 7), y + 9]], 4.6, L.fine, .5, .1); if (m.dim) { nib([[s * (w + 15), y - 40], [s * (w + 27), y - 12], [s * (w + 20), y + 18]], 3.6, `rgba(147,80,63,${.5 * m.dim})`, .5, .05); soft(s * (w + 16), y - 2, 20, 30, .18 * m.dim); } } else if (c < -6) nib([[s * (w + 1), y - 3], [s * (w + 9), y + 5], [s * (w + 11), y + 14]], 4.4, L.fine, .4, .1); }
}
/** What a mouth does to the skin around it, in metres on the head: how far the lower lip drops, how much wider it gets, how far its corners rise, and how far the jaw opens. */
const MEASURE = [HIM, HER].map(L => { const of = (m: Mouth) => { const o = m.o, r = m.r ?? 0, top = (m.y ?? 0) + 5 - o * .07 - r * o * .42 + (m.c[0] + m.c[1]) * .07; return [top + o + L.thick[1] * (m.d ?? 1), L.mw * m.w, (m.c[0] + m.c[1]) / 2]; }, z = of(MOUTHS[0]); return MOUTHS.map(m => { const q = of(m); return [(q[0] - z[0]) / 3413, (q[1] - z[1]) / 3938, (q[2] - z[2]) / 3413, m.o * .000072]; }); });
export const lips = (he: boolean, n: number) => MEASURE[he ? 0 : 1][n];
// ---- the sheets ----
const sheet = (b: { x: number; y: number; w: number; h: number; nx?: number; ny?: number }, k: number, back: string, cell: (g: G, n: number) => void) => { const nx = b.nx ?? 1, ny = b.ny ?? 1, c = document.createElement('canvas'), W = Math.round(b.w * k), H = Math.round(b.h * k); c.width = W * nx; c.height = H * ny; const g = c.getContext('2d')!; g.fillStyle = back; g.fillRect(0, 0, c.width, c.height); for (let n = 0; n < nx * ny; n++) { g.save(); g.beginPath(); g.rect((n % nx) * W, Math.floor(n / nx) * H, W, H); g.clip(); g.translate((n % nx) * W, Math.floor(n / nx) * H); g.scale(W / b.w, H / b.h); g.translate(-b.x, -b.y); cell(g, n); g.restore(); } return c; };
/** Every cell is painted over the same skin as the face, so its edges never show. */
export function sheets(L: Lead) {
  const k = low ? .95 : 1.7, base = document.createElement('canvas'), S = low ? 768 : 1536; base.width = base.height = S; const g = base.getContext('2d')!; g.scale(S / 1024, S / 1024); skinOf(g, L); const under = (g: G, x: number, y: number) => { g.save(); g.translate(-x, -y); skinOf(g, L); g.restore(); };
  return { base, eyes: sheet(EYES, k, L.skin, (g, n) => { under(g, 512 + L.eye, 520); eye(g, L, n); }), open: sheet(EYES, k * .6, '#000', (g, n) => eyeMask(g, L, n)), lips: sheet(LIPS, k, L.skin, (g, n) => { under(g, 512, L.my); mouth(g, L, n); }), brow: sheet(BROW, k, '#000', g => brow(g, L)) };
}
