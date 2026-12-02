/**
 * Frontier sound effects, synthesised with Web Audio (no files to download or license).
 * Nothing plays until initSfx() runs inside the visitor's click, which browsers require.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

export function initSfx() {
  if (ctx || typeof AudioContext === 'undefined') return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function setMuted(m: boolean) {
  muted = m;
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.05);
}
export const isMuted = () => muted;

export function disposeSfx() {
  ctx?.close();
  ctx = master = null;
  hum = null;
}

/** One enveloped oscillator: the building block of every effect. */
function tone(freq: number, { at = 0, dur = 0.3, type = 'sine' as OscillatorType, gain = 0.2, to, attack = 0.01 }: { at?: number; dur?: number; type?: OscillatorType; gain?: number; to?: number; attack?: number } = {}) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Filtered noise burst (whooshes, power thunks). */
function noise(dur: number, { at = 0, from = 400, to = 4000, gain = 0.25 } = {}) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + at;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

let hum: { osc: OscillatorNode; gain: GainNode } | null = null;

export const sfx = {
  /** Power switch: a click and a low thunk. */
  click() {
    tone(1800, { dur: 0.04, type: 'square', gain: 0.08 });
    tone(90, { dur: 0.35, type: 'sine', gain: 0.4, to: 45 });
  },
  /** The setup coming alive: rising sweep, LED chirps, monitor beeps, then a room hum that stays. */
  boot() {
    tone(80, { dur: 2.2, type: 'sawtooth', gain: 0.05, to: 320, attack: 0.6 });
    [0, 1, 2, 3, 4, 5].forEach((i) => tone(660 + i * 110, { at: 0.5 + i * 0.12, dur: 0.12, type: 'triangle', gain: 0.07 }));
    tone(988, { at: 1.5, dur: 0.18, type: 'sine', gain: 0.12 });
    tone(1318, { at: 1.68, dur: 0.3, type: 'sine', gain: 0.12 });
    noise(0.6, { at: 1.4, from: 2000, to: 6000, gain: 0.05 });
    [523.3, 659.3, 784, 1046.5].forEach((f) => tone(f, { at: 2.2, dur: 1.6, type: 'sine', gain: 0.05, attack: 0.3 }));
    this.hum();
  },
  /** A barely-there electrical hum under everything. */
  hum() {
    if (!ctx || !master || hum) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 55;
    gain.gain.value = 0.0001;
    gain.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 3);
    osc.connect(gain).connect(master);
    osc.start();
    hum = { osc, gain };
  },
  /** Interface click: a short bright blip. */
  blip() {
    tone(1320, { dur: 0.08, type: 'sine', gain: 0.06 });
    tone(1980, { at: 0.03, dur: 0.07, type: 'sine', gain: 0.03 });
  },
  /** Diving through the screen. */
  whoosh() {
    noise(1.1, { from: 300, to: 5000, gain: 0.3 });
    tone(220, { dur: 1, type: 'sine', gain: 0.12, to: 880 });
  },
  /** Crossing into a new world. */
  chime(base = 440) {
    tone(base, { dur: 0.9, type: 'triangle', gain: 0.09 });
    tone(base * 1.5, { at: 0.08, dur: 0.9, type: 'sine', gain: 0.06 });
    noise(0.5, { from: 1500, to: 300, gain: 0.05 });
  },
};

export function stopHum() {
  hum?.osc.stop();
  hum = null;
}
