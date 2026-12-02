import { projects } from '../data/projects';
import { BRANCHES } from './content';
import {
  BRANCH_AT, CONTACT_AT, DIVE, LAPTOP_OFF, LIGHTS_OFF, PROJECT_AT, PROJECT_BREAK, PROJECT_IN, PROJECTS_END, RET, SCREENS_OFF, SKILLS_AT,
  SKILLS_END, TEXT,
} from './film';
import type { Cue } from './sound';

/**
 * Where each sound sits on the scroll (page beats), so it lands with its picture whatever the scroll speed.
 * `both`: also plays when scrolling back across it (transitions); the rest only play going forward
 * (a discovery heard in reverse would sound wrong).
 */
export type BeatCue = { at: number; cue: Cue; both?: boolean; k?: number };

export const CUES: BeatCue[] = [
  { at: DIVE.start, cue: 'dive', both: true },
  { at: DIVE.peak + 0.2, cue: 'system_awaken' }, // the globe surfaces out of the dark
  { at: TEXT.about[0], cue: 'section_transition', both: true },
  { at: TEXT.about[0] + 0.3, cue: 'panel_reveal', k: 0.75 }, // calm and low for the about
  // the skills: the discovery sequence (buildup → expansion → particles → each category forms → assembled)
  { at: SKILLS_AT, cue: 'energy_buildup_riser' },
  { at: SKILLS_AT + 1.0, cue: 'globe_expansion_whoosh' },
  { at: SKILLS_AT + 1.3, cue: 'particle_scatter' },
  ...BRANCHES.flatMap((_, i) => [
    { at: BRANCH_AT(i) + 0.4, cue: 'technology_select' as Cue, both: true }, // the bezel clicks round
    { at: BRANCH_AT(i) + 1.0, cue: 'hologram_formation' as Cue }, // its skills rise
    { at: TEXT[`branch${i}`][0], cue: 'panel_reveal' as Cue, k: 2 ** ((i * 2) / 12) }, // each skill area a step higher
  ]),
  { at: BRANCH_AT(0) + 1.5, cue: 'ui_confirm' }, // the structure is complete
  { at: SKILLS_END - 0.4, cue: 'globe_reformation' },
  // the projects: each window projects up, its story appears, it collapses back down
  { at: PROJECT_AT(0) - 0.3, cue: 'section_transition', both: true },
  ...projects.flatMap((_, j) => [
    { at: PROJECT_AT(j) + 0.15, cue: 'hologram_formation' as Cue },
    { at: PROJECT_AT(j) + PROJECT_IN, cue: 'panel_reveal' as Cue, k: 1.25 },
    { at: PROJECT_AT(j) + PROJECT_BREAK, cue: 'panel_close' as Cue },
  ]),
  // contact: the network connects, then a confirmation once it is all there
  { at: PROJECTS_END + 0.2, cue: 'section_transition', both: true },
  { at: CONTACT_AT + 0.3, cue: 'network_activation' },
  { at: TEXT.contact[0] + 0.6, cue: 'ui_confirm' },
  // home: back out through the screen, then the room powers down piece by piece
  { at: RET.start, cue: 'dive', both: true },
  { at: LAPTOP_OFF, cue: 'power_down' },
  { at: SCREENS_OFF, cue: 'power_down' },
  { at: LIGHTS_OFF, cue: 'power_down' },
];

/** Faster than this (beats per second) is travelling, not reading: a nav click's glide, a replay, a hard fling. */
export const TRAVEL_SPEED = 6; // a brisk wheel scroll stays under it; a nav glide (tens of beats in 1.6 s) is far over

/**
 * The cues crossed moving the beat from `prev` to `next` in `dt` seconds. Travelling crosses too much to play it
 * all back, so it gets one transition instead (rate-limited by the player).
 */
export function cuesCrossed(prev: number, next: number, dt = 1 / 60, cues: BeatCue[] = CUES): BeatCue[] {
  if (next === prev) return [];
  if (isTravel(prev, next, dt)) return cues.some((c) => c.at > Math.min(prev, next) && c.at <= Math.max(prev, next)) ? [{ at: next, cue: 'section_transition' }] : [];
  if (next > prev) return cues.filter((c) => c.at > prev && c.at <= next);
  return cues.filter((c) => c.both && c.at <= prev && c.at > next);
}

/** Moving fast enough that this is travel, not reading. */
export const isTravel = (prev: number, next: number, dt: number) =>
  Math.abs(next - prev) > 3 || Math.abs(next - prev) / Math.max(dt, 1e-3) > TRAVEL_SPEED;
