/**
 * /showcase: a premium product-style page whose visuals show the content: a gold SD monogram, a skills
 * constellation and project browser windows. Page scroll (0..1) drives one pose of them all.
 * Pure maths, shared by the 3D scene and the page, so the two never drift apart.
 */

/** Section heights in viewport heights, in page order. The keyframes below are placed on these boundaries. */
export const SECTION_VH = { hero: 100, about: 160, stack: 200, work: 380, contact: 120 } as const;
export type SectionId = keyof typeof SECTION_VH;
const ORDER = Object.keys(SECTION_VH) as SectionId[];
const TOTAL_VH = ORDER.reduce((n, k) => n + SECTION_VH[k], 0);
/** Scrollable distance (the last screen doesn't scroll). */
const SCROLL_VH = TOTAL_VH - 100;

/** Page progress (0..1) at which a section's top reaches the top of the viewport. */
export const sectionStart = (id: SectionId) => Math.min(1, ORDER.slice(0, ORDER.indexOf(id)).reduce((n, k) => n + SECTION_VH[k], 0) / SCROLL_VH);
/** Page progress at which the next section's top reaches the top of the viewport (this one has scrolled through). */
export const sectionEnd = (id: SectionId) => Math.min(1, ORDER.slice(0, ORDER.indexOf(id) + 1).reduce((n, k) => n + SECTION_VH[k], 0) / SCROLL_VH);
export const sectionAt = (p: number): SectionId => ORDER.findLast((id) => p >= sectionStart(id) - 0.02) ?? 'hero';

export type Pose = {
  /** where the visual sits in the frame (metres, + = right) */
  x: number;
  y: number;
  scale: number;
  /** turn of the whole visual (radians) */
  rotY: number;
  /** monogram visibility 0..1 */
  mono: number;
  /** skills constellation: 0 collapsed into the monogram, 1 spread out */
  burst: number;
  /** project windows visibility 0..1 */
  gallery: number;
};
type Key = { p: number } & Pose;

const at = (id: SectionId, f = 0) => sectionStart(id) + (sectionEnd(id) - sectionStart(id)) * f;

/** Which side the text column takes in each content section; the visual always takes the other half. */
export const TEXT_SIDE = { about: 'left', stack: 'right', work: 'left' } as const satisfies Record<'about' | 'stack' | 'work', 'left' | 'right'>;

export const KEYS: Key[] = [
  { p: 0, x: 0, y: 0.08, scale: 1, rotY: -0.35, mono: 1, burst: 0, gallery: 0 }, // hero: the gold SD, centred
  { p: at('about', 0.6), x: 0.3, y: 0.08, scale: 0.6, rotY: -0.2, mono: 1, burst: 0, gallery: 0 }, // about: smaller, right of the text
  { p: at('stack', 0.25), x: -0.26, y: 0.06, scale: 0.9, rotY: 0, mono: 0, burst: 1, gallery: 0 }, // stack: breaks into the skills, left
  { p: at('stack', 0.85), x: -0.26, y: 0.06, scale: 0.9, rotY: 0.6, mono: 0, burst: 1, gallery: 0 },
  { p: at('work', 0.12), x: 0.24, y: 0.06, scale: 1, rotY: 0, mono: 0, burst: 0, gallery: 1 }, // work: project windows, right
  { p: at('work', 0.92), x: 0.24, y: 0.06, scale: 1, rotY: 0, mono: 0, burst: 0, gallery: 1 },
  { p: at('contact', 0.7), x: 0, y: 0.08, scale: 0.8, rotY: -0.35, mono: 1, burst: 0, gallery: 0 }, // contact: back to the monogram
  { p: 1, x: 0, y: 0.08, scale: 0.8, rotY: -0.35, mono: 1, burst: 0, gallery: 0 },
];

const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * /launch arrives through the room laptop's screen, which shows the same SD: it starts face-on to the monogram
 * (the camera pulls back out of the screen) and settles into the hero pose by PULL_BACK.
 */
export const PULL_BACK = sectionStart('about') * 0.6;
export const LAUNCH_KEYS: Key[] = [{ ...KEYS[0], p: 0, rotY: 0 }, { ...KEYS[0], p: PULL_BACK }, ...KEYS.slice(1)];

const FIELDS = ['x', 'y', 'scale', 'rotY', 'mono', 'burst', 'gallery'] as const;

/** The visual's pose at page progress p: eased between keyframes, so every scroll position has exactly one pose. */
export function poseAt(p: number, out: Pose, keys: Key[] = KEYS): Pose {
  let i = 0;
  while (i < keys.length - 2 && p >= keys[i + 1].p) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (p - a.p) / (b.p - a.p || 1))));
  for (const k of FIELDS) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

/** Which of `count` steps p is on, across the [from, to] part of the page. */
const stepAt = (p: number, from: number, to: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(((p - from) / (to - from)) * count)));

/** Which skill group is lit while the stack section scrolls (0..count-1). */
export const groupAt = (p: number, count: number) => stepAt(p, at('stack', 0.1), at('stack', 0.9), count);

const WORK_FROM = at('work', 0.1);
const WORK_TO = at('work', 0.95);

/** Which project the windows show while the work section scrolls (0..count-1). */
export const projectAt = (p: number, count: number) => stepAt(p, WORK_FROM, WORK_TO, count);

/** Which of the current project's `screens` screenshots shows: they cycle inside that project's slice of the work section. */
export function screenAt(p: number, count: number, screens: number) {
  if (screens <= 1) return 0;
  const slice = (WORK_TO - WORK_FROM) / count;
  const i = projectAt(p, count);
  return stepAt(p, WORK_FROM + i * slice, WORK_FROM + (i + 1) * slice, screens);
}

/** Where a project window sits, by its distance from the current one (d = index - current). */
export function windowSlot(d: number) {
  if (d === 0) return { x: 0, y: 0, z: 0, scale: 1, opacity: 1 };
  if (d > 0) return { x: 0.08 * d, y: 0.05 * d, z: -0.35 * d, scale: 1, opacity: Math.max(0, 1 - 0.45 * d) };
  return { x: 0, y: 0, z: 0.5 * -d, scale: 1, opacity: Math.max(0, 1 - 1.5 * -d) };
}
