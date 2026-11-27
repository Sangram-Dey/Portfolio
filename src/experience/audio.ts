import type { ChapterId } from './chapters';
import { useJourney } from './store';

/**
 * Sound is synthesised with Web Audio (no files to download or license):
 * a low engine hum whose pitch follows scroll speed, a soft pad per chapter, and a tick for scramble text.
 * Every call is a no-op until the visitor turns sound on.
 */

const PAD: Record<ChapterId, number[]> = {
  origin: [220, 277.2, 329.6],
  bitcanny: [246.9, 311.1, 370],
  skills: [261.6, 329.6, 392],
  viacon: [293.7, 370, 440],
  lab: [196, 233.1, 293.7],
  arrival: [220, 277.2, 329.6, 440],
};

let ctx: AudioContext | null = null;
let master: GainNode;
let engine: OscillatorNode;
let pad: { oscs: OscillatorNode[]; gain: GainNode } | null = null;

const on = () => useJourney.getState().soundOn;

/** Scroll speed (progress per second; 0.25/s is a fast scroll) → engine pitch multiplier, 0.8–1.4. */
export const enginePitch = (v: number) => 0.8 + Math.min(1, Math.max(0, v) / 0.25) * 0.6;

export function initAudio() {
  if (!on() || ctx) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.25;
  master.connect(ctx.destination);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 240;
  const eg = ctx.createGain();
  eg.gain.value = 0.18;
  engine = ctx.createOscillator();
  engine.type = 'sawtooth';
  engine.frequency.value = 55 * 0.8;
  engine.connect(lp).connect(eg).connect(master);
  engine.start();
}

export function setChapterAmbience(id: ChapterId) {
  if (!on() || !ctx) return;
  const now = ctx.currentTime;
  if (pad) {
    const old = pad;
    old.gain.gain.setTargetAtTime(0, now, 0.5); // 1.5 s crossfade
    setTimeout(() => old.oscs.forEach((o) => o.stop()), 2000);
  }
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(0.05, now, 0.5);
  gain.connect(master);
  const oscs = PAD[id].map((f) => {
    const o = ctx!.createOscillator();
    o.type = 'sine';
    o.frequency.value = f / 2;
    o.connect(gain);
    o.start();
    return o;
  });
  pad = { oscs, gain };
}

export function setEngineSpeed(v: number) {
  if (!on() || !ctx) return;
  engine.frequency.setTargetAtTime(55 * enginePitch(v), ctx.currentTime, 0.1);
}

export function tick() {
  if (!on() || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = 1800;
  g.gain.setValueAtTime(0.03, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
  o.connect(g).connect(master);
  o.start();
  o.stop(ctx.currentTime + 0.05);
}

/** Tick when the 50 ms bucket changes to a multiple of 3 — once per bucket, not on every frame inside it. */
export const shouldTick = (prev: number, bucket: number) => bucket !== prev && bucket % 3 === 0;

/** Stop all sound and release the AudioContext (leaving the journey). */
export function disposeAudio() {
  ctx?.close();
  ctx = null;
  pad = null;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });
}

/** Mute/unmute after start (the toggle in the HUD). */
export function setMuted(muted: boolean) {
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.25, ctx.currentTime, 0.1);
}
