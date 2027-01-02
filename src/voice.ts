/** Spoken lines. Each is a small sound file named after who says it and what they say, so an edited line simply falls back to a blip until `npm run voices` is run. */
export const voiceKey = (who: string, t: string) => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(who + '|' + t)) { h ^= b; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
export class Voices {
  private list: Record<string, number> = {}; private bufs = new Map<string, Promise<AudioBuffer | null>>(); private now: { s: AudioBufferSourceNode; g: GainNode; ch: string; who: string; at: number; rate: number; shape: Float32Array }[] = []; private acted: Record<string, string> = {}; private shapes = new WeakMap<AudioBuffer, Float32Array>(); private turn: Record<string, number> = {}; busyUntil = 0; off = false;
  constructor() { fetch('./voices/index.json').then(r => r.ok ? r.json() : {}).then(d => { this.list = d; }).catch(() => { }); fetch('./voices/moods.json').then(r => r.ok ? r.json() : {}).then(d => { this.acted = d; }).catch(() => { }); }
  /** The mood a line was acted in, if it was anything but plain talk. */
  mood(who: string, t: string) { return this.acted[voiceKey(who, t)] as string | undefined; }
  /** Loudness and brightness of a recording, forty times a second, so a mouth can follow it. */
  private shape(b: AudioBuffer) { let o = this.shapes.get(b); if (o) return o; const d = b.getChannelData(0), n = Math.floor(b.sampleRate / 40), N = Math.ceil(d.length / n); o = new Float32Array(N * 2); let top = 1e-4; for (let i = 0; i < N; i++) { let e = 0, z = 0; const a = i * n, c = Math.min(d.length, a + n); for (let j = a + 1; j < c; j++) { e += d[j] * d[j]; if (d[j] * d[j - 1] < 0) z++; } const r = Math.sqrt(e / n); top = Math.max(top, r); o[i * 2] = r; o[i * 2 + 1] = Math.min(1, z / n * b.sampleRate / 5200); } for (let i = 0; i < N; i++) o[i * 2] = Math.min(1, o[i * 2] / top * 1.25); this.shapes.set(b, o); return o; }
  /** What this voice sounds like right now: [loudness, brightness], or null when it is silent. */
  mouth(c: AudioContext | null, who: string): [number, number] | null { if (!c) return null; for (const n of this.now) if (n.who === who) { const i = Math.floor((c.currentTime - n.at) * n.rate * 40) * 2; if (i >= 0 && i < n.shape.length) return [n.shape[i], n.shape[i + 1]]; } return null; }
  private get(c: AudioContext, k: string) { let b = this.bufs.get(k); if (!b) { b = fetch(`./voices/${k}.mp3`).then(r => r.arrayBuffer()).then(a => c.decodeAudioData(a)).catch(() => null); this.bufs.set(k, b); if (this.bufs.size > 90) this.bufs.delete(this.bufs.keys().next().value!); } return b; }
  /** Fetch ahead of time so a conversation has no gaps. */
  ready(c: AudioContext | null, l: { who: string; t: string }[]) { if (c) for (const q of l) { const k = voiceKey(q.who, q.t); if (this.list[k]) void this.get(c, k); } }
  /** Seconds the line will take, or 0 if nobody has recorded it. One voice per channel: a new line cuts off the old one. */
  say(c: AudioContext | null, out: AudioNode, who: string, t: string, ch = who, vol = 1, rate = 1) {
    const k = voiceKey(who, t), d = this.list[k]; if (!d || !c || this.off) { if (ch === 'talk') this.hush(c, ch); return 0; } this.hush(c, ch); const id = this.turn[ch] = (this.turn[ch] ?? 0) + 1, sec = d / 1000 / rate; if (vol > .5) this.busyUntil = Math.max(this.busyUntil, c.currentTime + sec);
    void this.get(c, k).then(b => { if (!b || this.turn[ch] !== id) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(out); s.start(); const n = { s, g, ch, who, at: c.currentTime, rate, shape: this.shape(b) }; this.now.push(n); s.onended = () => { this.now = this.now.filter(q => q !== n); }; }); return sec;
  }
  /** True when this line has been recorded and voices are on. */
  has(who: string, t: string) { return !this.off && !!this.list[voiceKey(who, t)]; }
  hush(c: AudioContext | null, ch: string) { this.turn[ch] = (this.turn[ch] ?? 0) + 1; if (!c) return; for (const n of this.now) if (n.ch === ch) { n.g.gain.setTargetAtTime(0, c.currentTime, .02); try { n.s.stop(c.currentTime + .1); } catch { /* already over */ } } if (ch === 'talk') this.busyUntil = c.currentTime; }
}
