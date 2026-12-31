/** What the game is running on. Add ?touch to the address to try the phone controls with a mouse. */
const q = new URLSearchParams(location.search);
/** Fingers only: show the on-screen controls. */
export const touch = q.has('touch') || (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches);
/** A small graphics chip: smaller shadow maps, fewer particles, less grass. */
export const low = touch || q.has('low');
