/** What the game is running on. Add ?touch to the address to try the phone controls with a mouse. */
const q = new URLSearchParams(location.search), n = navigator as Navigator & { userAgentData?: { mobile: boolean } }, ua = n.userAgent;
/** Many Android phones also claim to have a mouse, so the pointer type alone cannot be trusted: ask what the device calls itself first. iPads call themselves Macs. */
const phone = n.maxTouchPoints > 0 && (!!n.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1));
/** Played with fingers: show the on-screen controls. */
export const touch = q.has('touch') || phone || matchMedia('(pointer:coarse)').matches;
/** A small graphics chip: smaller shadow maps, fewer particles, less grass. */
export const low = touch || q.has('low');
/** Last resort: a finger on a phone-sized screen that was taken for a laptop. Start again with the phone controls. */
if (!touch) { const f = (e: PointerEvent) => { if (e.pointerType !== 'touch') return; removeEventListener('pointerdown', f, true); if (Math.min(screen.width, screen.height) > 820) return; q.set('touch', ''); location.replace(location.pathname + '?' + q); }; addEventListener('pointerdown', f, true); }
