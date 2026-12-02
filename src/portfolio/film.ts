import { Vector3 } from 'three';
import type { SectionId } from './ui/scene';
import { projects } from '../data/projects';
import { ROOM_BEATS, STEPS } from '../room/story/room';
import { BRANCHES } from './content';
import { CENTER, clusterCenter } from './circuitLayout';

/**
 * /portfolio: the coding room exactly as /launch tells it (hello, `npm run dev`, whoami, skills, build, CI/CD,
 * BUILD SUCCESS), its camera diving into the laptop screen, which by then shows the hero; the stage: hero, about,
 * the skills circuit (one branch at a time), the projects (each with its own entrance), contact; then back out
 * of the screen to the wide shot, the room powers down, and the page loops into the same power-on as the first
 * visit. One scroll timeline in page beats. Pure data and maths: the 3D, the bloom and the text all read from
 * here, so the text never drifts from what is on screen.
 */

/** The scroll timeline writes the page beat here; everything else reads it every frame. */
export const film = { beat: 0 };
/** Where the laptop screen is on the page (px), for the bloom: the canvas writes it while in the room. */
export const wipeOrigin = { x: 0, y: 0 };

/** Same pace as /launch's room. */
export const VH_PER_BEAT = 60;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
const bump = (b: number, w: { start: number; peak: number; end: number }) =>
  b <= w.peak ? smooth((b - w.start) / (w.peak - w.start)) : 1 - smooth((b - w.peak) / (w.end - w.peak));

/* ---------- the beats ---------- */
/** The camera stops where the laptop screen just fills the view (any closer and the hero's letters blow up past the frame). */
export const DIVE_HOLD = STEPS.dive[0] + 1.2;
/** Into the screen: a soft bloom from the glass covers the swap. */
export const DIVE = { start: DIVE_HOLD - 0.3, peak: DIVE_HOLD + 0.3, end: DIVE_HOLD + 0.8 };
const S = DIVE.end; // the stage's own beats start here
/**
 * The hero, beat by beat after the glow: the plasma sphere surfaces out of the dark (0–1.0), the laptop emerges
 * from its smoke (0.3–1.2), then the name, title, summary and buttons (from 1.0). It stays until the camera glides on.
 */
const HERO_TEXT = S + 1.0;
const ABOUT_MOVE = [S + 5.1, S + 6.9] as const;
export const SKILLS_AT = S + 11.2;
/** Branch i: lights + camera zooms in (0–0.8), nodes emerge (0.8–1.4), read (1.4–4.4), dims (4.9), camera pulls back (5.2). */
export const BRANCH_LEN = 5.2;
export const BRANCH_DIM = 4.9;
export const BRANCH_AT = (i: number) => SKILLS_AT + 2 + i * BRANCH_LEN;
export const SKILLS_END = BRANCH_AT(BRANCHES.length);
/** Project j: assembles slowly (0–2), read (2–5.5), breaks up (6.0–7.1). */
export const PROJECT_IN = 2.0;
export const PROJECT_LEN = 7.1;
export const PROJECT_BREAK = 6.0;
export const PROJECT_AT = (j: number) => SKILLS_END + 0.4 + j * PROJECT_LEN;
export const PROJECTS_END = PROJECT_AT(projects.length);
export const CONTACT_AT = PROJECTS_END + 2.0;
/** Back out of the screen: the room returns behind the bloom at the peak, the camera at the glass. */
export const RET = { start: CONTACT_AT + 5.8, peak: CONTACT_AT + 6.2, end: CONTACT_AT + 6.7 };
/**
 * The ending, one thing at a time: the laptop shows "journey complete" while the camera pulls back and holds it a
 * moment; the laptop switches off (screen, then lid); the screens go dark one by one; then the room's lights.
 */
const BACK = RET.peak + 3.4; // the camera has pulled back to the wide shot
export const LAPTOP_OFF = BACK + 0.8;
export const SCREENS_OFF = LAPTOP_OFF + 1.4;
export const LIGHTS_OFF = SCREENS_OFF + 1.3;
const DARK = LIGHTS_OFF + 1.5; // the room has powered down
export const TOTAL = DARK + 0.4;

export const inStage = (b: number) => b >= DIVE.peak && b < RET.peak;
/** 0 → 1 → 0 around each swap: the soft bloom that covers it. */
export const wipeAmount = (b: number) => Math.max(bump(b, DIVE), bump(b, RET));

/**
 * The flame in the middle of the background, all through the stage: it surfaces after the glow, burns full behind
 * the hero and the contact finale, and dims while there is text or a circuit to read in front of it.
 */
export function flameLevel(b: number) {
  if (!inStage(b)) return 0;
  const sec = sectionOf(b);
  const level = sec === 'hero' || sec === 'contact' ? 1 : sec === 'about' ? 0.9 : sec === 'stack' ? 0.85 : 0.7;
  return smooth((b - DIVE.peak) / 1.0) * level;
}

/** How far the hero's sphere and laptop have come in (0 → 1), and how far they have gone again as the camera moves on. */
export function heroPhase(b: number) {
  const out = smooth((b - ABOUT_MOVE[0]) / 1.2);
  return { sphere: smooth((b - DIVE.peak) / 1.0) * (1 - out), laptop: smooth((b - (S + 0.3)) / 0.9) * (1 - out) };
}

/* ---------- the room: /launch's own state, driven from the page beat ---------- */
export type RoomState = {
  world: number; ret: number; cam: number; lid: number; glow: number;
  /** null: leave the boot to the page (it plays on load and on loop) */ boot: number | null;
  /** the ending's power-down order; null before it */ power: { screens: number; lights: number } | null;
};
/**
 * The frontier room's journey values at page beat b. Up to the dive: one room beat per page beat, the lid and
 * glow exactly as /launch's timeline sets them. On the way home: /launch's own return path (ret), the camera
 * pulling back from the glass to the wide shot, then lid, glow and power going down.
 */
export function roomState(b: number): RoomState {
  if (b < RET.peak) {
    const cam = clamp01(Math.min(b, DIVE_HOLD) / ROOM_BEATS);
    const r = cam * ROOM_BEATS;
    return { world: inStage(b) ? 1 : 0, ret: 0, cam, lid: smooth((r - STEPS.dev[0]) / 0.6), glow: smooth((r - (STEPS.dev[0] + 0.3)) / 0.5), boot: null, power: null };
  }
  return {
    world: 0,
    ret: 1,
    cam: 1 - smooth((b - RET.peak) / (BACK - RET.peak)),
    glow: 1 - smooth((b - LAPTOP_OFF) / 0.5),
    lid: 1 - smooth((b - (LAPTOP_OFF + 0.4)) / 0.9),
    power: { screens: 1 - clamp01((b - SCREENS_OFF) / 1.1), lights: 1 - clamp01((b - LIGHTS_OFF) / 1.2) },
    boot: 1 - smooth((b - (DARK - 0.4)) / 0.4), // last, the standby light blinks as the power goes
  };
}

/* ---------- the stage ---------- */
/** Which skill branch is on, how lit it is, and how far its nodes have emerged. */
export function branchPhase(b: number) {
  const i = Math.floor((b - BRANCH_AT(0)) / BRANCH_LEN);
  if (i < 0 || i >= BRANCHES.length) return { active: -1, light: 0, emerge: 0 };
  const t = b - BRANCH_AT(i);
  const fall = 1 - smooth((t - BRANCH_DIM) / 0.3);
  return { active: i, light: smooth(t / 0.8) * fall, emerge: smooth((t - 0.8) / 0.6) * fall };
}
/**
 * The skills dial, every value straight from the scroll: the flame flattens into a spinning disc as the skills
 * begin and fills back out as they end; the bezel round it turns one notch as each branch lights (`turn` is the
 * branch at the front, fractional mid-turn); `emerge` lifts the lit branch's skills; `side` is where they float
 * (opposite the text).
 */
export function skillDial(b: number) {
  const flat = smooth((b - SKILLS_AT) / 1.4) * (1 - smooth((b - SKILLS_END + 0.6) / 0.8));
  const { active, emerge } = branchPhase(b);
  const i = Math.min(Math.max(Math.floor((b - BRANCH_AT(0)) / BRANCH_LEN), 0), BRANCHES.length - 1);
  const turn = i - 1 + smooth((b - BRANCH_AT(i)) / 0.8);
  return { flat, turn, active, emerge: emerge * flat, side: visualSide(`branch${Math.max(active, 0)}`) };
}
/** The project ring: how far it is out, and which project sits at the top (fractional while the ring turns to the next). */
export function projectRing(b: number) {
  const on = smooth((b - PROJECT_AT(0) + 0.6) / 1.2) * (1 - smooth((b - PROJECTS_END) / 0.8));
  const x = b - PROJECT_AT(0);
  const j = Math.min(Math.max(Math.floor(x / PROJECT_LEN), 0), projects.length - 1);
  const turn = smooth((x - j * PROJECT_LEN - PROJECT_BREAK) / (PROJECT_LEN - PROJECT_BREAK));
  return { on, at: Math.min(j + turn, projects.length - 1) };
}

/** Project j's scatter amount: 1 = not here yet / gone, 0 = whole. */
export function projectPhase(j: number, b: number) {
  const t = b - PROJECT_AT(j);
  if (t < 0 || t >= PROJECT_LEN) return 1;
  return t < PROJECT_IN ? 1 - smooth(t / PROJECT_IN) : smooth((t - PROJECT_BREAK) / (PROJECT_LEN - PROJECT_BREAK));
}
/**
 * Which of project j's n screens shows while its story is read: the reading time is split evenly between them and
 * each crossfades into the next over the last part of its turn (`mix` 0 → 1). The last one holds into the exit.
 */
export function screenAt(j: number, b: number, n: number) {
  const span = (PROJECT_BREAK - PROJECT_IN) / n;
  const x = Math.min(Math.max((b - PROJECT_AT(j) - PROJECT_IN) / span, 0), n - 1);
  const cur = Math.floor(x);
  const FADE = 0.3;
  return { cur, next: Math.min(cur + 1, n - 1), mix: smooth((x - cur - (1 - FADE)) / FADE) };
}

/* ---------- text ---------- */
/** When each text panel is on screen (page beats). The room tells its own story in its caption bar. */
export const TEXT: Record<string, [number, number]> = {
  hero: [HERO_TEXT, S + 4.6],
  about: [S + 7.0, S + 10.6],
  ...Object.fromEntries(BRANCHES.map((_, i) => [`branch${i}`, [BRANCH_AT(i) + 1.4, BRANCH_AT(i) + 4.4]])),
  ...Object.fromEntries(projects.map((_, j) => [`project${j}`, [PROJECT_AT(j) + PROJECT_IN, PROJECT_AT(j) + PROJECT_BREAK - 0.5]])),
  contact: [CONTACT_AT + 0.4, RET.start - 0.6],
};

/**
 * Which side a text panel sits on: always opposite its visual. Skill branches and projects alternate (their
 * cluster or window swaps sides with them), so the eye moves left and right through the journey.
 */
export function sideOf(id: string): 'left' | 'right' | 'center' {
  const n = Number(id.replace(/\D/g, ''));
  if (id.startsWith('branch') || id.startsWith('project')) return n % 2 ? 'right' : 'left';
  return id === 'about' || id === 'hero' ? 'left' : 'center'; // the hero's planet and laptop stand on the right
}
/** Which side the visual for a branch or project stands on (the other side from its text). */
export const visualSide = (id: string) => (sideOf(id) === 'left' ? 1 : -1);

/**
 * Where to ease the scroll to when the visitor stops mid-fade: the first fully readable frame of a window they
 * stopped just before (or just inside), or its last one if they stopped as it fades out. Elsewhere (a camera move
 * between scenes) leave them be.
 */
export function snapTarget(b: number): number | null {
  for (const [from, to] of Object.values(TEXT)) {
    if (b >= from - 0.3 && b < from + 0.6) return from + 0.6;
    if (b > to && b <= to + 0.5) return to;
  }
  return null;
}

/** The film has ended once its beat has truly reached the end (the scrub caught up) and rested there a moment. */
export const loopReady = (beat: number, heldMs: number) => beat >= TOTAL - 0.02 && heldMs >= 800;

/** The stage camera's moves between chapters, and the way each travels. */
export const MOVES = [
  { id: 'aboutGlide', from: ABOUT_MOVE[0], to: ABOUT_MOVE[1], dir: 'right' },
  { id: 'reveal', from: SKILLS_AT + 0.7, to: SKILLS_AT + 2, dir: 'out' },
  { id: 'contactPush', from: PROJECTS_END, to: CONTACT_AT, dir: 'in' },
] as const;

/** Which showcase section a page beat belongs to (drives the giant word behind the stage). */
export const sectionOf = (b: number): SectionId =>
  b < ABOUT_MOVE[0] ? 'hero' : b < SKILLS_AT ? 'about' : b < SKILLS_END ? 'stack' : b < PROJECTS_END ? 'work' : 'contact';

/* ---------- the stage camera ---------- */
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
type Key = { b: number; pos: Vector3; look: Vector3 };
type Shot = Omit<Key, 'b'>;

/** Where the stage's pieces stand (stage coordinates); a project window stands at ±windowX, opposite its text. */
export const SPOTS = { circuit: v(0, 0.08, 0), windowX: 0.3, windowY: 0.08 };
const overview = (b: number): Key => ({ b, pos: CENTER.clone().add(SPOTS.circuit).add(v(0, 0, 1.75)), look: CENTER.clone().add(SPOTS.circuit) });
/** Close on branch i: its cluster on the third opposite its text. */
const focus = (i: number, b: number): Key => {
  const look = clusterCenter(i).add(SPOTS.circuit).add(v(-0.12 * visualSide(`branch${i}`), 0, 0));
  return { b, pos: look.clone().add(v(0, 0, 0.55)), look };
};
const HERO: Shot = { pos: v(0, 0.32, 1.32), look: v(0, 0.08, 0) };
const ABOUT: Shot = { pos: v(0.18, 0.3, 1.32), look: v(0.18, 0.08, 0) };
const WORK: Shot = { pos: v(0, 0.3, 1.32), look: v(0, 0.08, 0) };
const CONTACT: Shot = { pos: v(0, 0.2, 0.95), look: v(0, 0.08, 0) };
/** The stage shots (stage coordinates). */
export const STAGE_CAM: Key[] = [
  { b: DIVE.peak, ...HERO },
  { b: ABOUT_MOVE[0], ...HERO },
  { b: ABOUT_MOVE[1], ...ABOUT }, // glides right
  { b: SKILLS_AT, ...ABOUT },
  { b: SKILLS_AT + 0.7, pos: CENTER.clone().add(SPOTS.circuit).add(v(0, 0, 0.3)), look: CENTER.clone().add(SPOTS.circuit) }, // close on the central node
  overview(SKILLS_AT + 2), // zooms out to reveal the whole circuit
  ...BRANCHES.flatMap((_, i) => [focus(i, BRANCH_AT(i) + 0.8), focus(i, BRANCH_AT(i) + BRANCH_DIM), overview(BRANCH_AT(i) + BRANCH_LEN)]),
  { b: PROJECT_AT(0), ...WORK },
  { b: PROJECTS_END, ...WORK },
  { b: CONTACT_AT, ...CONTACT }, // pushes in, centred
  { b: RET.peak, ...CONTACT },
];

/** Where the stage sits in the shared canvas (far from the room, so neither one's lights reach the other). */
export const STAGE_AT = new Vector3(0, 0, -400);

/** The stage camera at page beat b (stage coordinates). The room's camera is /launch's own rig. */
export function cameraFor(b: number, pos: Vector3, look: Vector3) {
  const keys = STAGE_CAM;
  let i = 0;
  while (i < keys.length - 2 && b >= keys[i + 1].b) i++;
  const a = keys[i];
  const z = keys[i + 1];
  const t = smooth((b - a.b) / (z.b - a.b));
  pos.lerpVectors(a.pos, z.pos, t);
  look.lerpVectors(a.look, z.look, t);
}
