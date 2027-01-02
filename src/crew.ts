/** Building work that may take a while, done in small bites between frames so that the ride never hitches. Every `yield` is a place where the work may pause; `yield 1` says that a new shape is waiting to be sent to the graphics card. */
export type Job<T = void> = Generator<number | void, T>;
/** Do all of it now: behind a loading screen, or for a test picture. */
export const run = <T>(g: Job<T>): T => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
let until = 0, sent = 0;
export const crew = {
  /** Called once per frame: how many milliseconds of building fit into this one. */
  open(ms: number) { until = performance.now() + ms; sent = 0; },
  get left() { return sent < 3 ? until - performance.now() : 0; },
  /** Carry on with a job while there is time. Returns true once it is finished. */
  work(g: Job<unknown>) { while (performance.now() < until && sent < 3) { const r = g.next(); if (r.done) return true; if (r.value) sent += r.value as number; } return false; },
};
