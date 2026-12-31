/** Where the story got to. Written at every scene, and every couple of seconds while riding, so a reload carries on from there. */
export interface Save { who: 'sagnik' | 'raina'; step: string; ride: [number, number, number] | null; pets: number; when: number }
const KEY = 'the-other-side:save';
export const load = (): Save | null => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; return s?.step && s.who ? s : null; } catch { return null; } };
export const store = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
