/**
 * /portfolio's sound: every sound is synthesised with the Web Audio API (no files to load, license or fail), in one
 * family: a warm, reverberant sci-fi lab. Off by default; nothing is created until the visitor turns it on (a click,
 * which browsers require). The preference is remembered; if it was on, sound resumes at their first interaction.
 *
 * Graph: [one-shot cues] → fx bus ─┐
 *        [drone, globe hum]  → ambient bus ─┼→ master → speakers
 *        both buses also feed a shared hall reverb ────┘
 */

export type Cue =
  | 'system_awaken' | 'energy_buildup_riser' | 'globe_expansion_whoosh' | 'particle_scatter' | 'hologram_formation'
  | 'technology_select' | 'panel_reveal' | 'panel_close' | 'section_transition' | 'ui_hover' | 'ui_click' | 'ui_confirm'
  | 'network_activation' | 'globe_reformation' | 'power_down' | 'dive'
  // the room's keyboard and terminal
  | 'key' | 'print'
  // one sound per kind of action
  | 'ui_nav' | 'ui_home' | 'ui_select' | 'ui_link' | 'ui_copy' | 'ui_download' | 'ui_page' | 'replay' | 'skill_hover';

const KEY = 'portfolio-sound';
const prefs = (() => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { on?: boolean; ambient?: number };
    return { on: !!p.on, ambient: typeof p.ambient === 'number' ? Math.min(1, Math.max(0, p.ambient)) : 0.6 };
  } catch {
    return { on: false, ambient: 0.6 };
  }
})();
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* private mode: just don't remember */ }
};

type Engine = {
  ctx: AudioContext;
  master: GainNode;
  fx: GainNode;
  amb: GainNode;
  verb: ConvolverNode;
  drone: GainNode;
  hum: GainNode;
  humPitch: OscillatorNode[];
  noise: AudioBuffer;
};
let E: Engine | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

/** A hall: two seconds of decaying stereo noise. */
function impulse(ctx: AudioContext, seconds = 2.6) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  }
  return b;
}

function build(): Engine | null {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const verb = ctx.createConvolver();
  verb.buffer = impulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  verb.connect(wet).connect(master);
  const fx = ctx.createGain();
  fx.gain.value = 0.55; // effects sit at their own level, under the ambience's control
  fx.connect(master);
  fx.connect(verb);
  const amb = ctx.createGain();
  amb.gain.value = prefs.ambient;
  amb.connect(master);
  amb.connect(verb);

  // a few seconds of noise, shared by every textured sound
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const loopNoise = () => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    s.start();
    return s;
  };
  const lfo = (hz: number, depth: number, target: AudioParam) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = hz;
    g.gain.value = depth;
    o.connect(g).connect(target);
    o.start();
  };

  // ambient_space_drone: a low fifth, slowly breathing through a drifting low-pass, with a whisper of air
  const drone = ctx.createGain();
  drone.gain.value = 0;
  const dlp = ctx.createBiquadFilter();
  dlp.type = 'lowpass';
  dlp.frequency.value = 320;
  dlp.Q.value = 0.7;
  lfo(0.031, 140, dlp.frequency); // never quite the same twice: three unrelated slow cycles
  [[55, 'sine', 0.5], [82.41, 'triangle', 0.22], [110.3, 'sine', 0.12]].forEach(([f, type, g]) => {
    const o = ctx.createOscillator();
    o.type = type as OscillatorType;
    o.frequency.value = f as number;
    lfo(0.047 + (f as number) / 9000, 0.6, o.frequency);
    const og = ctx.createGain();
    og.gain.value = g as number;
    o.connect(og).connect(dlp);
    o.start();
  });
  const air = ctx.createBiquadFilter();
  air.type = 'bandpass';
  air.frequency.value = 900;
  air.Q.value = 0.6;
  const airG = ctx.createGain();
  airG.gain.value = 0.05;
  lfo(0.07, 0.03, airG.gain);
  loopNoise().connect(air).connect(airG).connect(dlp);
  dlp.connect(drone).connect(amb);

  // globe_energy_hum: a soft plasma hum with a slow tremolo and a breathy band of crackle-texture above it
  const hum = ctx.createGain();
  hum.gain.value = 0;
  const humPitch: OscillatorNode[] = [];
  const trem = ctx.createGain();
  trem.gain.value = 0.8;
  lfo(0.23, 0.2, trem.gain);
  [[110, 0.35], [164.8, 0.12], [220.4, 0.08]].forEach(([f, g]) => {
    const o = ctx.createOscillator();
    o.frequency.value = f;
    const og = ctx.createGain();
    og.gain.value = g;
    o.connect(og).connect(trem);
    o.start();
    humPitch.push(o);
  });
  const plasma = ctx.createBiquadFilter();
  plasma.type = 'bandpass';
  plasma.frequency.value = 2400;
  plasma.Q.value = 2;
  const plasmaG = ctx.createGain();
  plasmaG.gain.value = 0.018;
  lfo(0.13, 0.012, plasmaG.gain);
  loopNoise().connect(plasma).connect(plasmaG).connect(trem);
  trem.connect(hum).connect(amb);

  return { ctx, master, fx, amb, verb, drone, hum, humPitch, noise };
}

/* ---------- building blocks ---------- */
type ToneOpts = { at?: number; dur?: number; type?: OscillatorType; gain?: number; to?: number; attack?: number; pan?: number; panTo?: number };
function tone(freq: number, { at = 0, dur = 0.3, type = 'sine', gain = 0.1, to, attack = 0.01, pan = 0, panTo }: ToneOpts = {}) {
  if (!E) return;
  const { ctx, fx } = E;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const p = ctx.createStereoPanner();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  p.pan.setValueAtTime(pan, t);
  if (panTo !== undefined) p.pan.linearRampToValueAtTime(panTo, t + dur);
  // exponential envelope from silence: no pops at the start or the end
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(p).connect(fx);
  o.start(t);
  o.stop(t + dur + 0.05);
}
type AirOpts = { at?: number; from?: number; to?: number; gain?: number; q?: number; pan?: number; panTo?: number; peak?: number };
function air(dur: number, { at = 0, from = 300, to = 3000, gain = 0.12, q = 1, pan = 0, panTo, peak = 0.5 }: AirOpts = {}) {
  if (!E) return;
  const { ctx, fx, noise } = E;
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource();
  s.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + dur * peak);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const p = ctx.createStereoPanner();
  p.pan.setValueAtTime(pan, t);
  if (panTo !== undefined) p.pan.linearRampToValueAtTime(panTo, t + dur);
  s.connect(f).connect(g).connect(p).connect(fx);
  s.start(t, Math.random() * 3);
  s.stop(t + dur + 0.05);
}
/** A few bright, quiet partials scattered in time and across the stereo field (sparkle, never one per particle). */
function sparkle(n: number, { at = 0, spread = 0.8, base = 1800, gain = 0.025 } = {}) {
  for (let i = 0; i < n; i++)
    tone(base * (1 + Math.random() * 1.5), { at: at + Math.random() * spread, dur: 0.25 + Math.random() * 0.3, gain, pan: Math.random() * 1.6 - 0.8 });
}

/* ---------- the library ---------- */
/** Each cue takes a pitch factor `k` (1 = as written), so related actions can share a sound family and still differ. */
const LIB: Record<Cue, (k: number) => void> = {
  // the room powers on / the globe emerges: a distant pulse, a slow swell, a soft activation chord
  system_awaken: () => {
    tone(55, { dur: 2.6, gain: 0.12, attack: 1.2 });
    air(2.4, { from: 200, to: 1400, gain: 0.05, peak: 0.7 });
    tone(220, { at: 1.6, dur: 1.8, gain: 0.04, attack: 0.4 });
    tone(329.6, { at: 1.75, dur: 1.8, gain: 0.03, attack: 0.4 });
    tone(440, { at: 1.9, dur: 1.6, type: 'triangle', gain: 0.02, attack: 0.3 });
  },
  dive: () => {
    air(1.4, { from: 250, to: 5200, gain: 0.12, peak: 0.6 });
    tone(110, { dur: 1.3, gain: 0.06, to: 440, attack: 0.3 });
  },
  // discovery, phase 1: a deep rumble and a rising tone that build with the glow
  energy_buildup_riser: () => {
    tone(41, { dur: 2.4, gain: 0.14, attack: 1.4 });
    tone(165, { dur: 2.2, type: 'sawtooth', gain: 0.012, to: 660, attack: 1.6 });
    air(2.3, { from: 150, to: 2600, gain: 0.07, peak: 0.85, q: 2 });
  },
  // phase 2: the expansion: a wide whoosh moving out across the stereo field, a resonant burst and a crystal shimmer
  globe_expansion_whoosh: () => {
    air(1.6, { from: 3000, to: 400, gain: 0.08, pan: -0.6, panTo: -1, peak: 0.25 });
    air(1.6, { from: 3000, to: 400, gain: 0.08, pan: 0.6, panTo: 1, peak: 0.25 });
    tone(82.4, { dur: 1.8, gain: 0.12, attack: 0.02 });
    [1318.5, 1975.5, 2637].forEach((f, i) => tone(f, { at: 0.05 + i * 0.06, dur: 1.4, gain: 0.018, attack: 0.05 }));
  },
  // phase 3: particles separating: a soft digital scatter, a handful of sparkles
  particle_scatter: () => {
    air(0.9, { from: 5000, to: 9000, gain: 0.025, q: 4, peak: 0.2 });
    sparkle(7, { spread: 0.9, gain: 0.018 });
  },
  // phase 4 / projects assembling: rising holographic arpeggio with a glassy edge
  hologram_formation: () => {
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.6, type: 'triangle', gain: 0.025, pan: -0.3 + i * 0.2 }));
    air(0.6, { from: 1200, to: 6000, gain: 0.025, q: 3 });
  },
  // the bezel clicks to the next category
  technology_select: () => {
    tone(1760, { dur: 0.05, type: 'square', gain: 0.012 });
    tone(880, { at: 0.02, dur: 0.22, gain: 0.04 });
    tone(1318.5, { at: 0.07, dur: 0.3, gain: 0.025 });
  },
  panel_reveal: (k) => {
    air(0.45, { from: 800 * k, to: 4000 * k, gain: 0.04, q: 1.5, peak: 0.6 });
    tone(987.8 * k, { at: 0.12, dur: 0.35, gain: 0.025 });
  },
  panel_close: () => {
    air(0.4, { from: 4000, to: 700, gain: 0.035, q: 1.5, peak: 0.3 });
    tone(740, { dur: 0.3, gain: 0.025, to: 494 });
  },
  section_transition: () => {
    air(0.9, { from: 400, to: 2400, gain: 0.06, peak: 0.55, pan: -0.3, panTo: 0.3 });
  },
  ui_hover: (k) => tone(2093 * k, { dur: 0.06, gain: 0.008 }),
  ui_click: () => {
    tone(1568, { dur: 0.05, type: 'triangle', gain: 0.03 });
    tone(2349, { at: 0.02, dur: 0.06, gain: 0.012 });
  },
  ui_confirm: () => {
    tone(659.3, { dur: 0.22, gain: 0.035 });
    tone(987.8, { at: 0.09, dur: 0.35, gain: 0.03 });
  },
  // contact: nodes connecting one after another, a gentle ping-pong across the field
  network_activation: () => {
    [587.3, 880, 739.9, 1174.7, 987.8].forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.4, gain: 0.022, pan: i % 2 ? 0.5 : -0.5 }));
    air(0.8, { from: 900, to: 3000, gain: 0.03, q: 2 });
  },
  // the disc filling back into the globe: a reversed scatter converging to the centre
  globe_reformation: () => {
    air(1.1, { from: 7000, to: 600, gain: 0.05, pan: -0.8, panTo: 0, peak: 0.8 });
    air(1.1, { from: 7000, to: 600, gain: 0.05, pan: 0.8, panTo: 0, peak: 0.8 });
    tone(110, { at: 0.9, dur: 0.8, gain: 0.06, attack: 0.05 });
  },
  // the laptop keys: a tiny plastic tick and a soft low thock, never quite the same twice
  key: () => {
    const v = 0.85 + Math.random() * 0.3;
    air(0.03, { from: 3800 * v, to: 2600 * v, gain: 0.05, q: 2.5, peak: 0.15, pan: Math.random() * 0.4 - 0.2 });
    tone(170 * v, { dur: 0.04, type: 'triangle', gain: 0.03 });
  },
  // a line of terminal output appearing
  print: () => tone(2637, { dur: 0.03, gain: 0.006 }),
  // the top bar's sections: a soft two-step tick, pitched by position along the bar
  ui_nav: (k) => {
    tone(1046.5 * k, { dur: 0.06, type: 'triangle', gain: 0.025 });
    tone(1568 * k, { at: 0.05, dur: 0.12, gain: 0.018 });
  },
  // the name, back to the start: a low, round tone
  ui_home: () => {
    tone(261.6, { dur: 0.4, gain: 0.05 });
    tone(392, { at: 0.06, dur: 0.4, gain: 0.025 });
  },
  // a secondary button: a short pluck
  ui_select: (k) => {
    tone(784 * k, { dur: 0.14, type: 'triangle', gain: 0.035 });
    tone(1174.7 * k, { at: 0.03, dur: 0.1, gain: 0.012 });
  },
  // reaching out (email): a glassy bell
  ui_link: () => {
    [1318.5, 1975.5].forEach((f, i) => tone(f, { at: i * 0.05, dur: 0.6, gain: 0.02, attack: 0.005 }));
  },
  // copied: two quick blips, the second higher
  ui_copy: () => {
    tone(1760, { dur: 0.05, gain: 0.025 });
    tone(2349, { at: 0.07, dur: 0.07, gain: 0.025 });
  },
  // the résumé: a short falling sparkle, like something landing in your hands
  ui_download: () => {
    [2637, 1975.5, 1568, 1174.7].forEach((f, i) => tone(f, { at: i * 0.05, dur: 0.25, gain: 0.015 }));
  },
  // paging screenshots in the viewer
  ui_page: (k) => air(0.18, { from: 1500 * k, to: 3500 * k, gain: 0.03, q: 2, peak: 0.4, pan: k > 1 ? 0.4 : -0.4 }),
  // replay: a long rising sweep back to the beginning
  replay: () => {
    air(1.2, { from: 4000, to: 300, gain: 0.06, peak: 0.7 });
    tone(880, { dur: 1.1, gain: 0.035, to: 220, attack: 0.05 });
  },
  // a skill under the pointer: a soft glass ping, pitched by the skill's place in its list
  skill_hover: (k) => tone(1318.5 * k, { dur: 0.2, gain: 0.014, attack: 0.004 }),
  power_down: () => {
    tone(440, { dur: 0.9, gain: 0.03, to: 110, attack: 0.02 });
    air(0.7, { from: 2000, to: 200, gain: 0.025, peak: 0.2 });
  },
};

/** Minimum gap per cue (ms), so fast scrolling or quick hovers never pile sounds up. */
const GAP: Partial<Record<Cue, number>> = { key: 35, print: 60, skill_hover: 120, ui_page: 120, ui_hover: 140, ui_click: 80, technology_select: 250, particle_scatter: 600, hologram_formation: 500, panel_reveal: 300, panel_close: 300, section_transition: 700 };
const last: Partial<Record<Cue, number>> = {};
let active = 0; // one-shots playing (roughly): cap overlaps

/* ---------- the voice ---------- */
const voice = { speaking: false, chosen: null as SpeechSynthesisVoice | null };
/** A natural male English voice if the device has one: Indian English first, then British, then any English. */
function pickVoice() {
  if (voice.chosen || typeof speechSynthesis === 'undefined') return voice.chosen;
  const all = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (!all.length) return null; // the list loads late on some browsers; the next line will try again
  const male = /(male|prabhat|ravi|hemant|george|ryan|guy|daniel|david|mark|rishi|thomas|arthur)/i;
  const rank = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase() === 'en-in' ? 4 : v.lang.toLowerCase() === 'en-gb' ? 2 : 1) + (male.test(v.name) ? 3 : 0) + (/natural|neural|online/i.test(v.name) ? 2 : 0);
  voice.chosen = all.sort((a, b) => rank(b) - rank(a))[0];
  return voice.chosen;
}

/* ---------- public API ---------- */
export const sound = {
  get on() { return prefs.on; },
  get ambient() { return prefs.ambient; },
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },

  /** Turn sound on (call from a click): builds the engine once, then fades in. */
  enable() {
    prefs.on = true;
    save();
    this.resume();
    notify();
  },
  /** Fade out and sleep; nothing runs while off. */
  disable() {
    prefs.on = false;
    save();
    this.hush();
    if (E) {
      const { ctx, master } = E;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      setTimeout(() => { if (!prefs.on) E?.ctx.suspend(); }, 700);
    }
    notify();
  },
  /** Start (or wake) the engine if the preference is on; must run inside a user gesture the first time. */
  resume() {
    if (!prefs.on) return;
    try {
      E ??= build();
    } catch {
      E = null; // no audio on this device: the site carries on silently
    }
    if (!E) return;
    const { ctx, master } = E;
    void ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(1, ctx.currentTime, 0.6);
  },
  setAmbient(v: number) {
    prefs.ambient = Math.min(1, Math.max(0, v));
    save();
    if (E) E.amb.gain.setTargetAtTime(prefs.ambient, E.ctx.currentTime, 0.1);
    notify();
  },
  /** Play a cue (ignored while off, rate-limited, capped); `k` shifts its pitch (1 = as written). */
  play(cue: Cue, k = 1) {
    if (!prefs.on || !E || E.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - (last[cue] ?? -1e9) < (GAP[cue] ?? 0)) return;
    if (active > 8 && (cue.startsWith('ui_') || cue === 'key')) return;
    last[cue] = now;
    active++;
    setTimeout(() => { active--; }, 600);
    LIB[cue](k);
  },
  /** Is he speaking right now? (the room reads it to move his head while he talks) */
  get speaking() { return voice.speaking; },
  /** The character's voice: the browser's own speech synthesis (no files); replaces anything still being said. */
  say(text: string) {
    if (!prefs.on || typeof speechSynthesis === 'undefined') return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = v?.lang ?? 'en-IN';
    u.rate = 0.98;
    u.pitch = 0.95;
    u.volume = 0.95;
    u.onstart = () => { voice.speaking = true; };
    u.onend = u.onerror = () => { voice.speaking = false; };
    speechSynthesis.speak(u);
  },
  /** Stop talking (scrolled away, sound off). */
  hush() {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    voice.speaking = false;
  },
  /**
   * The beds, every frame: the drone's level (room 0..1), the globe's hum (its visibility 0..1) and its pitch
   * (drifting gently as it turns). Smoothed, so scrolling never makes them jump.
   */
  bed(drone: number, hum: number, spin: number) {
    if (!E || !prefs.on) return;
    const { ctx } = E;
    E.drone.gain.setTargetAtTime(0.5 * drone, ctx.currentTime, 0.5);
    E.hum.gain.setTargetAtTime(0.5 * hum, ctx.currentTime, 0.4);
    E.humPitch.forEach((o, i) => o.detune.setTargetAtTime(Math.sin(spin + i) * 12, ctx.currentTime, 0.8));
  },
  /** An occasional quiet plasma crackle (the caller decides when). */
  crackle() {
    if (!prefs.on || !E) return;
    air(0.06, { from: 3000 + Math.random() * 3000, to: 1500, gain: 0.02, q: 6, pan: Math.random() - 0.5, peak: 0.1 });
  },
};

// a hidden tab goes quiet; it wakes when the visitor comes back
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (!E || !prefs.on) return;
    if (document.hidden) void E.ctx.suspend();
    else void E.ctx.resume();
  });
