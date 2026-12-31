/** Timers and frame loops that stand still while the game is paused, so a scene picks up exactly where it stopped. */
let still = false, n = 0; const all = new Map<number, { f: () => void; left: number; from: number; id: number }>(), loops: (() => void)[] = [];
const arm = (k: number) => { const t = all.get(k)!; t.from = performance.now(); t.id = window.setTimeout(() => { all.delete(k); t.f(); }, t.left); };
export const later = (f: () => void, ms: number) => { const k = ++n; all.set(k, { f, left: ms, from: 0, id: 0 }); if (!still) arm(k); return k; };
export const nextFrame = (f: (t: number) => void) => { if (still) loops.push(() => requestAnimationFrame(f)); else requestAnimationFrame(f); };
export const stopClock = (on: boolean) => { if (on === still) return; still = on; if (on) { for (const t of all.values()) { clearTimeout(t.id); t.left = Math.max(0, t.left - (performance.now() - t.from)); } return; } [...all.keys()].forEach(arm); loops.splice(0).forEach(f => f()); };
