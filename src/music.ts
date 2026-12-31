/**
 * Original songs for the game, played by a small synthesised band: plucked guitar, bass, brushes, pad, felt piano and a hummed voice.
 * Written for this project, so there is nothing to license and nothing to download.
 */
type Ctx = BaseAudioContext;
type Note = [beat: number, midi: number, len: number];
interface Song { bpm: number; swing: number; chords: number[][]; pick: [beat: number, string: number, vel: number][]; tune: Note[]; lead: 'hum' | 'piano' | 'bell' | 'violin'; keys?: boolean; drums: number; pad: number; bass: boolean; gain: number; rest: number }
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Chords are voiced low to high: bass note first, then five strings. Four beats to a chord. */
export const SONGS: Record<string, Song> = {
  // Munshi and the rides: easy, sunny, a little nervous
  stall: { bpm: 94, swing: .08, gain: 1.35, drums: .8, pad: .35, bass: true, lead: 'bell', rest: 8,
    chords: [[43, 55, 59, 62, 67, 71], [42, 54, 57, 62, 66, 69], [40, 55, 59, 62, 64, 71], [36, 55, 60, 62, 64, 67], [43, 55, 59, 62, 67, 71], [47, 54, 59, 62, 66, 71], [36, 55, 60, 62, 64, 67], [38, 57, 60, 62, 66, 69]],
    pick: [[0, 1, .8], [0, 3, .5], [.5, 4, .45], [1, 5, .7], [1.5, 3, .4], [2, 2, .65], [2.5, 4, .5], [3, 5, .7], [3.5, 3, .4]],
    tune: [[0, 74, 1], [1, 71, .5], [1.5, 74, 1.5], [4, 73, .5], [4.5, 74, .5], [5, 69, 2], [8, 71, 1], [9, 74, .5], [9.5, 76, 1.5], [12, 74, 1], [13, 71, 2], [16, 74, 1], [17, 71, .5], [17.5, 74, 1.5], [20, 78, .5], [20.5, 76, .5], [21, 74, 2], [24, 76, 1], [25, 74, 1], [26, 72, 1], [28, 71, 1], [29, 69, 3]] },
  // One rug, two people, dogs downstairs
  porch: { bpm: 72, swing: .05, gain: 1.7, drums: .5, pad: .55, bass: true, lead: 'hum', rest: 8,
    chords: [[36, 52, 55, 59, 64, 67], [40, 52, 55, 59, 62, 67], [33, 52, 57, 60, 64, 67], [41, 53, 57, 60, 64, 69], [36, 52, 55, 59, 64, 67], [35, 50, 55, 59, 62, 67], [41, 53, 57, 60, 64, 69], [43, 53, 57, 59, 62, 67]],
    pick: [[0, 1, .75], [.5, 3, .5], [1, 4, .55], [1.5, 5, .6], [2, 2, .6], [2.5, 4, .5], [3, 5, .55], [3.5, 3, .42]],
    tune: [[0, 64, 2], [2, 62, 1], [3, 60, 1], [4, 59, 2.6], [7, 55, 1], [8, 60, 1.5], [9.5, 62, .5], [10, 64, 2], [12, 60, 3], [16, 64, 1], [17, 67, 2], [19, 64, 1], [20, 62, 2.6], [23, 59, 1], [24, 57, 1], [25, 60, 1], [26, 62, 1], [27, 60, 1], [28, 59, 3.4]] },
  // The roof: mostly silence between the notes
  roof: { bpm: 58, swing: 0, gain: 1.6, drums: 0, pad: 1, bass: true, lead: 'piano', rest: 8,
    chords: [[41, 53, 57, 60, 64, 69], [40, 55, 60, 64, 67, 72], [38, 53, 57, 60, 64, 69], [33, 52, 57, 60, 64, 67], [41, 53, 57, 60, 64, 69], [43, 55, 59, 62, 64, 71], [36, 55, 60, 62, 64, 67], [36, 52, 55, 60, 64, 67]],
    pick: [[0, 1, .6], [1, 3, .42], [2, 5, .5], [3, 4, .36]],
    tune: [[0, 76, 1.5], [1.5, 77, .5], [2, 72, 2], [4, 79, 1.5], [6, 76, 1.5], [8, 74, 1], [9, 76, 1], [10, 69, 2], [12, 72, 3], [16, 76, 1.5], [17.5, 77, .5], [18, 81, 2], [20, 79, 1.5], [22, 74, 1.5], [24, 76, 1], [25, 74, 1], [26, 72, 4]] },
  // The phone page: far too much violin for the situation
  sad: { bpm: 60, swing: 0, gain: 1.5, drums: 0, pad: .7, bass: true, lead: 'violin', keys: true, rest: 8,
    chords: [[38, 57, 62, 65, 69, 74], [34, 53, 58, 62, 65, 70], [43, 55, 58, 62, 67, 70], [33, 52, 57, 61, 64, 69], [38, 57, 62, 65, 69, 74], [43, 55, 58, 62, 67, 70], [33, 55, 57, 61, 64, 69], [38, 57, 62, 65, 69, 74]],
    pick: [[0, 1, .7], [.5, 2, .42], [1, 3, .5], [1.5, 4, .42], [2, 5, .55], [2.5, 4, .4], [3, 3, .46], [3.5, 2, .36]],
    tune: [[0, 81, 1.5], [1.5, 79, .5], [2, 77, 2], [4, 82, 2.4], [6.5, 81, .5], [7, 77, 1], [8, 79, 1.5], [9.5, 77, .5], [10, 74, 2], [12, 76, 1], [13, 73, 1], [14, 69, 2], [16, 77, 1], [17, 81, 1], [18, 86, 2], [20, 84, .5], [20.5, 82, .5], [21, 79, 3], [24, 76, 1], [25, 77, .5], [25.5, 76, .5], [26, 73, 2], [28, 74, 3.8]] },
};
/** Karplus-Strong string: a burst of noise circling a delay line until it sings. */
function pluck(c: Ctx, m: number) {
  const f = hz(m), sr = c.sampleRate, P = Math.max(2, Math.floor(sr / f + .5)), n = Math.floor(sr * 2.8), b = c.createBuffer(1, n, sr), a = b.getChannelData(0), line = new Float32Array(P); let s = m * 7919 + 1, lp = 0;
  for (let i = 0; i < P; i++) { s = (s * 16807) % 2147483647; const w = s / 1073741823.5 - 1; lp += (w - lp) * .42; line[i] = lp; } const cut = Math.floor(P * .19), q = line.slice(); for (let i = 0; i < P; i++) line[i] = q[i] - q[(i + P - cut) % P] * .8; let mean = 0; for (const v of line) mean += v / P; for (let i = 0; i < P; i++) line[i] -= mean;
  const dec = Math.pow(.001, 1 / (f * (3.4 - (m - 36) * .035))); let k = 0, pk = 0; for (let i = 0; i < n; i++) { const j = (k + 1) % P, v = line[k]; a[i] = v; line[k] = (v + line[j]) * .5 * dec; k = j; pk = Math.max(pk, Math.abs(v)); } for (let i = 0; i < n; i++) a[i] *= Math.min(1, (n - i) / (sr * .4)) / (pk || 1);
  return { b, rate: f * (P - .5) / sr };
}
export class Band {
  out: GainNode; private dry: GainNode; private wet: GainNode; private strings = new Map<number, { b: AudioBuffer; rate: number }>(); private noise: AudioBuffer; private song: Song | null = null; private name = ''; private bar = 0; private next = 0; private timer = 0; private lvl = 1;
  constructor(readonly c: Ctx, dest: AudioNode) {
    const g = (v: number) => { const n = c.createGain(); n.gain.value = v; return n; }; this.out = g(0); const tape = c.createBiquadFilter(); tape.type = 'lowpass'; tape.frequency.value = 6800; const warm = c.createBiquadFilter(); warm.type = 'peaking'; warm.frequency.value = 210; warm.Q.value = .8; warm.gain.value = 3; this.dry = g(1); this.wet = g(.34);
    const n = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, n, c.sampleRate); let s = 17; for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; const t = i / n; l += ((s / 1073741823.5 - 1) - l) * (.55 - .45 * t); a[i] = l * (1 - t) ** 3.2; } } const rv = c.createConvolver(); rv.buffer = ir; this.dry.connect(tape); this.dry.connect(rv).connect(this.wet).connect(tape); tape.connect(warm).connect(this.out).connect(dest);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = this.noise.getChannelData(0); for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 1073741823.5 - 1; }
  }
  private env(t: number, v: number, at: number, hold: number, rel: number) { const g = this.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.setValueAtTime(v, t + at + hold); g.gain.exponentialRampToValueAtTime(.0004, t + at + hold + rel); g.connect(this.dry); return g; }
  string(t: number, m: number, v: number) { const k = this.strings.get(m) ?? this.strings.set(m, pluck(this.c, m)).get(m)!, s = this.c.createBufferSource(), g = this.c.createGain(), f = this.c.createBiquadFilter(); s.buffer = k.b; s.playbackRate.value = k.rate; f.type = 'lowpass'; f.frequency.value = 1300 + v * 3200; g.gain.value = v * .26; s.connect(f).connect(g).connect(this.dry); s.start(t); }
  hum(t: number, m: number, len: number, v = .1) { const c = this.c, g = this.env(t, v, .13, Math.max(.05, len - .2), .32), lp = c.createBiquadFilter(), nz = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 1.4; nz.type = 'peaking'; nz.frequency.value = 280; nz.gain.value = 6; lp.connect(nz).connect(g); const lfo = c.createOscillator(), d = c.createGain(); lfo.frequency.value = 4.9; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(9, t + .55); lfo.connect(d); lfo.start(t); lfo.stop(t + len + .6); for (const [dt, w] of [[-5, .5], [4, .5]]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m) * .965, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + .11); o.detune.value = dt; d.connect(o.detune); q.gain.value = w; o.connect(q).connect(lp); o.start(t); o.stop(t + len + .6); } }
  piano(t: number, m: number, len: number, v = .1) { const c = this.c; for (const [k, a, d] of [[1, 1, 2.6], [2, .32, 1.5], [3, .10, .8], [4.02, .04, .4]]) { const o = c.createOscillator(); o.frequency.value = hz(m) * k; o.connect(this.env(t, v * a, .012, .02, Math.max(d, len * .8))); o.start(t); o.stop(t + Math.max(d, len) + .3); } }
  /** A very sorry violin: slides up into each note, then wobbles. */
  violin(t: number, m: number, len: number, v = .07) { const c = this.c, g = this.env(t, v, .11, Math.max(.05, len - .16), .22), hp = c.createBiquadFilter(), body = c.createBiquadFilter(), air = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 230; body.type = 'peaking'; body.frequency.value = 520; body.Q.value = 1.2; body.gain.value = 5; air.type = 'peaking'; air.frequency.value = 1150; air.Q.value = 1.4; air.gain.value = 4; lp.type = 'lowpass'; lp.frequency.value = 3300; hp.connect(body).connect(air).connect(lp).connect(g); const lfo = c.createOscillator(), d = c.createGain(); lfo.frequency.value = 5.7; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(len > .8 ? 24 : 8, t + Math.min(.5, len * .6)); lfo.connect(d); lfo.start(t); lfo.stop(t + len + .5); for (const [dt, w] of [[-3, .55], [4, .45]]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m) * (len > .8 ? .915 : .97), t); o.frequency.exponentialRampToValueAtTime(hz(m), t + (len > .8 ? .19 : .07)); o.detune.value = dt; d.connect(o.detune); q.gain.value = w; o.connect(q).connect(hp); o.start(t); o.stop(t + len + .5); } }
  bell(t: number, m: number, v = .05) { for (const [k, a, d] of [[1, 1, 1.1], [3.98, .22, .35]]) { const o = this.c.createOscillator(); o.frequency.value = hz(m) * k; o.connect(this.env(t, v * a, .006, .01, d)); o.start(t); o.stop(t + d + .2); } }
  private hit(t: number, f: number, q: number, v: number, d: number) { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(this.env(t, v, .012, .01, d)); s.start(t, (t * 7.3) % .6, d + .2); }
  /** Write one bar of the current song at time t. */
  bar_(S: Song, i: number, t: number) {
    const B = 60 / S.bpm, n = S.chords.length, ch = S.chords[i % n], pass = Math.floor(i / n), k = (((i * 48271) % 97) / 97 - .5) * .012, at = (b: number) => t + b * B + (b % 1 ? S.swing * B : 0);
    for (const [b, s, v] of S.pick) if (S.keys) this.piano(at(b) + k, ch[s], B * .9, v * .085); else this.string(at(b) + (s % 3) * .004 + k, ch[s], v * (.92 + ((i * 7 + s * 3) % 5) * .03)); if (S.bass) for (const [b, v] of S.drums ? [[0, .19], [2.5, .10]] : [[0, .15]]) { const o = this.c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(ch[0]); const f = this.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; o.connect(f).connect(this.env(at(b), v, .02, B * .7, B * 1.1)); o.start(at(b)); o.stop(at(b) + B * 2.4); }
    if (S.pad) for (const s of [2, 3, 4]) for (const d of [-6, 6]) { const o = this.c.createOscillator(), f = this.c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = hz(ch[s]); o.detune.value = d; f.type = 'lowpass'; f.frequency.value = 520; o.connect(f).connect(this.env(t, .011 * S.pad, B * 1.2, B * 1.9, B * 1.6)); o.start(t); o.stop(t + B * 5); }
    if (S.drums && i >= 2) { const d = S.drums; for (const b of [0, 2]) { const o = this.c.createOscillator(); o.frequency.setValueAtTime(92, at(b)); o.frequency.exponentialRampToValueAtTime(44, at(b) + .09); o.connect(this.env(at(b), .16 * d, .004, .02, .18)); o.start(at(b)); o.stop(at(b) + .4); } for (const b of [1, 3]) this.hit(at(b), 1900, .6, .05 * d, .16); for (let b = 0; b < 4; b += .5) this.hit(at(b), 6200, .9, (b % 1 ? .012 : .020) * d, .06); }
    if (S.lead === 'violin' || pass % 2 === (S.lead === 'piano' ? 0 : 1) || (S.lead === 'hum' && pass > 0)) for (const [b, m, l] of S.tune) if (Math.floor(b / 4) === i % n) { const q = at(b % 4); if (S.lead === 'violin') this.violin(q, m, l * B * .97, .062); else if (S.lead === 'hum') this.hum(q, m, l * B * .94, .085); else if (S.lead === 'piano') this.piano(q, m, l * B, .075); else this.bell(q, m, .045); }
    return t + 4 * B;
  }
  get playing() { return this.name; }
  play(name: string, level = 1, fade = 1.6) { const t = this.c.currentTime; this.lvl = level; if (this.name === name) { this.out.gain.setTargetAtTime(level * SONGS[name].gain, t, fade / 3); return; } this.name = name; this.song = SONGS[name]; this.bar = 0; this.next = t + (this.timer ? .5 : .12); this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, .08); this.out.gain.setTargetAtTime(level * this.song.gain, t + .4, fade / 3); if (!this.timer) this.timer = window.setInterval(() => this.pump(), 120); this.pump(); }
  stop(fade = 1.5) { const t = this.c.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, fade / 3); this.name = ''; this.song = null; }
  private pump() { if (!this.song) return; const t = this.c.currentTime; if (this.next < t - .3) this.next = t + .1; while (this.song && this.next < t + .7) this.next = this.bar_(this.song, this.bar++, this.next); }
}
