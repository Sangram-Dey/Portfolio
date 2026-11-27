import { CatmullRomCurve3, Color, Vector3 } from 'three';
import { CHAPTERS } from './chapters';

/** The one road the rider follows; each chapter's district sits beside its stretch. Forward is −z. */
export const road = new CatmullRomCurve3(
  [
    [0, 0, 0], [10, 0, -40], [-8, 0, -85], [6, 0.6, -130], [-10, 0, -175], [8, 0, -220], [-4, 0, -265], [0, 0, -300],
  ].map(([x, y, z]) => new Vector3(x, y, z)),
  false,
  'centripetal',
);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function riderPose(p: number): { position: Vector3; tangent: Vector3 } {
  const u = clamp01(p);
  return { position: road.getPointAt(u), tangent: road.getTangentAt(u).normalize() };
}

/** A spot `side` units to the right of the road at progress p (negative = left), lifted by `lift`, with a yaw that faces the road. */
export function besideRoad(p: number, side: number, lift = 0): { position: Vector3; yaw: number } {
  const { position, tangent } = riderPose(p);
  const right = tangent.clone().cross(new Vector3(0, 1, 0)).normalize();
  return {
    position: position.addScaledVector(right, side).add(new Vector3(0, lift, 0)),
    yaw: Math.atan2(-right.x * Math.sign(side || 1), -right.z * Math.sign(side || 1)),
  };
}

/** Camera offset in the rider's frame: x right, y up, z behind. */
export const CAMERA_KEYS: { p: number; offset: [number, number, number]; lookAhead: number }[] = [
  { p: 0, offset: [0, 2.2, 7], lookAhead: 6 },
  { p: 0.12, offset: [4, 3, 8], lookAhead: 8 },
  { p: 0.32, offset: [-5, 2.5, 6], lookAhead: 10 },
  { p: 0.45, offset: [0, 6, 10], lookAhead: 12 },
  { p: 0.65, offset: [5, 2, 7], lookAhead: 8 },
  { p: 0.85, offset: [-3, 3, 9], lookAhead: 4 },
  { p: 1, offset: [6, 2.5, 5], lookAhead: 0 },
];

/** Interpolated camera key at progress p (smoothstep between keys). */
export function cameraKeyAt(p: number) {
  const u = clamp01(p);
  let i = 0;
  while (i < CAMERA_KEYS.length - 2 && u > CAMERA_KEYS[i + 1].p) i++;
  const a = CAMERA_KEYS[i], b = CAMERA_KEYS[i + 1];
  const t = smooth(clamp01((u - a.p) / (b.p - a.p)));
  return {
    offset: new Vector3(...a.offset).lerp(new Vector3(...b.offset), t),
    lookAhead: a.lookAhead + (b.lookAhead - a.lookAhead) * t,
  };
}

type Sky = { sun: Color; ambient: Color; intensity: number };
const preset = (sun: string, ambient: string, intensity: number): Sky => ({ sun: new Color(sun), ambient: new Color(ambient), intensity });
const DAWN = preset('#ffc9a0', '#cfd8e8', 1.0);
const DAY = preset('#ffffff', '#e6edf5', 1.4);
const NIGHT = preset('#8090ff', '#1a2140', 0.35);
const DUSK = preset('#ff9a5a', '#e8c9b8', 0.9);
const SKY_BY_CHAPTER = [DAWN, DAY, DAY, DAY, NIGHT, DUSK];
const BLEND = 0.03;

/** Lighting for progress p: a preset per chapter, blended over ±0.03 around each boundary. */
export function skyAt(p: number): Sky {
  const u = clamp01(p);
  for (let i = 1; i < CHAPTERS.length; i++) {
    const b = CHAPTERS[i].start;
    if (Math.abs(u - b) < BLEND) {
      const t = smooth((u - (b - BLEND)) / (2 * BLEND));
      const from = SKY_BY_CHAPTER[i - 1], to = SKY_BY_CHAPTER[i];
      return {
        sun: from.sun.clone().lerp(to.sun, t),
        ambient: from.ambient.clone().lerp(to.ambient, t),
        intensity: from.intensity + (to.intensity - from.intensity) * t,
      };
    }
  }
  const idx = CHAPTERS.findLastIndex((c) => u >= c.start);
  return SKY_BY_CHAPTER[Math.max(0, idx)];
}
