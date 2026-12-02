import { Vector3 } from 'three';

/**
 * "A Journey Through My World": the whole film on one scroll timeline, in beats (VH_PER_BEAT viewport heights
 * each). Pure data and maths: the 3D world, the camera and the HUD all read from here, so they stay in sync.
 */
export const VH_PER_BEAT = 55;

export type SceneId = 'intro' | 'about' | 'skills' | 'projects' | 'experience' | 'contact';
export const SCENES: { id: SceneId; label: string; place: string; from: number; to: number }[] = [
  { id: 'intro', label: 'Intro', place: 'The Bedroom', from: 0, to: 6 },
  { id: 'about', label: 'About', place: 'The Descent', from: 6, to: 14 },
  { id: 'skills', label: 'Skills', place: 'The Bookshelf', from: 14, to: 21 },
  { id: 'projects', label: 'Projects', place: 'The Workshop', from: 21, to: 29 },
  { id: 'experience', label: 'Experience', place: 'The Hallway', from: 29, to: 38 },
  { id: 'contact', label: 'Contact', place: 'The Front Door', from: 38, to: 48 },
];
export const TOTAL = SCENES.at(-1)!.to;

export const sceneAt = (b: number): SceneId => SCENES.findLast((s) => b >= s.from)?.id ?? 'intro';
/** Where quick-nav lands: just inside the scene, after its arrival move. */
export const beatOf = (id: SceneId) => {
  const s = SCENES.find((x) => x.id === id)!;
  return s.id === 'intro' ? 0 : s.from + Math.min(2, (s.to - s.from) * 0.3);
};

/* ---------- the house (metres; the camera looks in through the missing front wall, toward -Z) ---------- */
export const UPPER = 3.2; // bedroom floor height
export const BACK_Z = -3;
export const HOUSE = { left: -6, right: 26, front: 2 };
/** The bedroom desk: he sits facing the back wall; the sit pose's hands are solved for this geometry. */
export const DESK = { x: -1.6, seatZ: -1.89 };
export const STAIRS = { top: new Vector3(0.2, UPPER, -1.3), bottom: new Vector3(4.2, 0, -1.3) };
export const SHELF_X = 6.6;
export const WORKSHOP_X = 11.8;
export const FRAMES_X = [16.6, 19.2, 21.8];
export const DOOR = { x: 24.6, width: 1.1, height: 2.2 };

/* ---------- the character ---------- */
type Pose = 'sit' | 'stand';
type CharKey = { b: number; pos: Vector3; yaw: number; pose: Pose; wave?: boolean };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const FACE_BACK = Math.PI; // the guide faces +Z in his own space
const FACE_RIGHT = Math.PI / 2;
const FACE_CAMERA = 0;

const sitPos = v(DESK.x, UPPER - 0.31, DESK.seatZ);
const standPos = v(DESK.x + 0.05, UPPER, DESK.seatZ + 0.45);
const shelfPos = v(SHELF_X - 1.5, 0, -1.55); // beside the shelf, so the skill books stay in view
const deskPos = v(WORKSHOP_X - 1.75, 0, -1.45); // at the end of the desk, so all three monitors stay in view
const doorPos = v(DOOR.x + DOOR.width / 2, 0, -2.1);

export const CHARACTER: CharKey[] = [
  { b: 0, pos: sitPos, yaw: FACE_BACK, pose: 'sit' },
  { b: 6, pos: sitPos, yaw: FACE_BACK, pose: 'sit' },
  { b: 6.8, pos: standPos, yaw: FACE_BACK, pose: 'stand' }, // stands up from the desk
  { b: 7.2, pos: standPos, yaw: FACE_RIGHT, pose: 'stand' },
  { b: 8.8, pos: STAIRS.top, yaw: FACE_RIGHT, pose: 'stand' }, // to the top of the stairs
  { b: 11.8, pos: STAIRS.bottom, yaw: FACE_RIGHT, pose: 'stand' }, // down
  { b: 13.6, pos: shelfPos, yaw: FACE_BACK + 0.6, pose: 'stand' }, // to the bookshelf, turned toward it
  { b: 21, pos: shelfPos, yaw: FACE_BACK + 0.6, pose: 'stand' },
  { b: 22.8, pos: deskPos, yaw: FACE_BACK + 0.7, pose: 'stand' }, // to the workshop monitors, turned toward them
  { b: 29, pos: deskPos, yaw: FACE_BACK + 0.7, pose: 'stand' },
  { b: 30, pos: v(14.6, 0, -0.7), yaw: FACE_RIGHT, pose: 'stand' },
  { b: 37.5, pos: v(23.2, 0, -0.7), yaw: FACE_RIGHT, pose: 'stand' }, // slowly down the hallway
  { b: 39.6, pos: doorPos, yaw: FACE_BACK, pose: 'stand' }, // to the front door
  { b: 42.6, pos: doorPos, yaw: FACE_BACK, pose: 'stand' },
  { b: 43.4, pos: doorPos, yaw: FACE_CAMERA, pose: 'stand', wave: true }, // turns to you and waves
  { b: 48, pos: doorPos, yaw: FACE_CAMERA, pose: 'stand', wave: true },
];

const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const shortest = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function segment(keys: { b: number }[], b: number) {
  let i = 0;
  while (i < keys.length - 2 && b >= keys[i + 1].b) i++;
  const a = keys[i];
  const z = keys[i + 1];
  return { i, t: z.b > a.b ? clamp01((b - a.b) / (z.b - a.b)) : 1 };
}

/** Horizontal distance walked from the start up to key i (stride drives the leg cycle, so legs stay in step with scroll). */
const CUM = CHARACTER.map((_, i) => CHARACTER.slice(1, i + 1).reduce((d, k, j) => d + Math.hypot(k.pos.x - CHARACTER[j].pos.x, k.pos.z - CHARACTER[j].pos.z), 0));

export type CharState = { pos: Vector3; yaw: number; pose: Pose; walk: number; stride: number; wave: boolean; climbing: boolean };

/** Where the character is and what he is doing at beat b. */
export function characterAt(b: number, out: CharState) {
  const { i, t } = segment(CHARACTER, b);
  const a = CHARACTER[i];
  const z = CHARACTER[i + 1];
  const dx = z.pos.x - a.pos.x;
  const dz = z.pos.z - a.pos.z;
  const dist = Math.hypot(dx, dz);
  const walking = dist > 0.3;
  // walk at an even pace (linear), ease only the small moves (standing up, turning)
  const k = walking ? t : smooth(t);
  out.pos.lerpVectors(a.pos, z.pos, k);
  if (walking) {
    const heading = Math.atan2(dx, dz);
    const turnIn = smooth(clamp01(t / 0.15));
    const turnOut = smooth(clamp01((t - 0.85) / 0.15));
    const y1 = a.yaw + shortest(heading - a.yaw) * turnIn;
    out.yaw = y1 + shortest(z.yaw - y1) * turnOut;
  } else out.yaw = a.yaw + shortest(z.yaw - a.yaw) * k;
  out.pose = t > 0.3 ? z.pose : a.pose;
  // legs move while walking, easing in and out at the ends of the walk
  out.walk = walking ? Math.min(1, t / 0.06, (1 - t) / 0.06) : 0;
  out.stride = CUM[i] + dist * k;
  out.wave = !!(a.wave && z.wave) || (!!z.wave && t > 0.5);
  out.climbing = walking && Math.abs(z.pos.y - a.pos.y) > 0.5;
  return out;
}

/* ---------- the camera ---------- */
type CamKey =
  | { b: number; pos: Vector3; look: Vector3 }
  | { b: number; follow: Vector3; lookAhead: Vector3 };

export const CAMERA: CamKey[] = [
  { b: 0, pos: v(-3.4, UPPER + 2.1, 4.6), look: v(-2.4, UPPER + 1.1, -1.6) }, // wide on the bedroom
  { b: 5, pos: v(-0.4, UPPER + 1.7, 1.6), look: v(-1.9, UPPER + 1.0, -2.2) }, // pushed in over his shoulder
  { b: 6.6, pos: v(-0.4, UPPER + 1.7, 1.9), look: v(-1.6, UPPER + 1.1, -1.6) },
  { b: 8, follow: v(0.6, 1.7, 5.4), lookAhead: v(1.2, 0.9, -0.8) }, // tracks him across the landing and down
  { b: 13, follow: v(0.4, 1.6, 4.8), lookAhead: v(0.8, 0.9, -0.8) },
  { b: 14.4, pos: v(SHELF_X + 0.6, 1.5, 2.3), look: v(SHELF_X + 0.75, 1.25, BACK_Z) }, // the bookshelf, left of frame (the panel is on the right)
  { b: 21, pos: v(SHELF_X + 0.6, 1.5, 2.3), look: v(SHELF_X + 0.75, 1.25, BACK_Z) },
  { b: 22.6, pos: v(WORKSHOP_X - 0.3, 1.75, 2.3), look: v(WORKSHOP_X + 0.5, 1.2, BACK_Z) }, // the workshop desk, left of frame
  { b: 29, pos: v(WORKSHOP_X - 0.3, 1.75, 2.3), look: v(WORKSHOP_X + 0.5, 1.2, BACK_Z) },
  { b: 30.4, follow: v(-0.6, 1.5, 4.0), lookAhead: v(1.6, 1.1, -2.2) }, // glides along the hallway frames
  { b: 37.4, follow: v(-0.6, 1.5, 4.0), lookAhead: v(1.6, 1.1, -2.2) },
  { b: 39.8, pos: v(DOOR.x - 1.2, 1.7, 3.0), look: v(DOOR.x + 0.6, 1.35, BACK_Z) }, // the front door
  { b: 42.6, pos: v(DOOR.x - 0.4, 1.6, 2.2), look: v(DOOR.x + 0.6, 1.4, BACK_Z - 2) }, // pushing toward the open door
  { b: 48, pos: v(DOOR.x - 0.2, 1.55, 1.9), look: v(DOOR.x + 0.55, 1.3, -1.6) },
];

const tA = new Vector3();
const tB = new Vector3();
const lA = new Vector3();
const lB = new Vector3();

function resolve(k: CamKey, char: Vector3, pos: Vector3, look: Vector3) {
  if ('pos' in k) {
    pos.copy(k.pos);
    look.copy(k.look);
  } else {
    pos.copy(char).add(k.follow);
    look.copy(char).add(k.lookAhead);
  }
}

/** Camera position and look target at beat b, given where the character is now. */
export function cameraAt(b: number, char: Vector3, pos: Vector3, look: Vector3) {
  const { i, t } = segment(CAMERA, b);
  resolve(CAMERA[i], char, tA, lA);
  resolve(CAMERA[i + 1], char, tB, lB);
  const k = smooth(t);
  pos.lerpVectors(tA, tB, k);
  look.lerpVectors(lA, lB, k);
}

/** 0..1: how lit each hallway frame is as he passes it. */
export const frameLight = (charX: number, frameX: number) => clamp01(1 - Math.abs(charX - frameX) / 2.2);
/** 0 shut → 1 open, as he reaches the door. */
export const doorOpen = (b: number) => smooth(clamp01((b - 40) / 2.4));
/** 0..1: the workshop monitors power on as he walks up. */
export const monitorsOn = (b: number) => smooth(clamp01((b - 21.6) / 1.2));

/**
 * When each piece of HUD is on screen (beats): panels come in once their shot has settled and leave before the
 * camera moves on. The HUD reads these against the story beat every frame (see `fade`), so it can never drift
 * from the 3D scene, whichever way or however fast you scroll.
 */
export const WINDOWS: Record<Exclude<SceneId, 'intro'> | 'line1' | 'line2' | 'name', [number, number]> = {
  line1: [0.35, 1.9],
  line2: [2.2, 3.4],
  name: [3.8, 5.6],
  about: [7.6, 13.6],
  skills: [14.6, 20.6],
  projects: [22.8, 28.6],
  experience: [30.2, 37.6],
  contact: [42.6, Infinity],
};

/** 0..1 visibility of a window at beat b (fading in over 0.6 beat, out over 0.5), and its y offset (px). */
export function fade(b: number, [from, to]: [number, number]) {
  const inT = Math.min(1, Math.max(0, (b - from) / 0.6));
  const outT = Math.min(1, Math.max(0, (b - to) / 0.5));
  const k = inT * (1 - outT);
  return { alpha: k * k * (3 - 2 * k), y: (1 - inT) * 24 - outT * 18 };
}
