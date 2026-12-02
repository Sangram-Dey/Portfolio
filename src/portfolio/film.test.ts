import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { ROOM_BEATS, STEPS } from '../room/story/room';
import { BRANCHES, STORIES } from './content';
import { projects } from '../data/projects';
import {
  branchPhase, BRANCH_AT, BRANCH_DIM, cameraFor, DIVE, DIVE_HOLD, screenAt, inStage, loopReady, MOVES, projectPhase, PROJECT_AT, PROJECT_BREAK, PROJECT_LEN, RET, roomState, sideOf,
  snapTarget, TEXT, TOTAL, wipeAmount, LAPTOP_OFF, SCREENS_OFF, LIGHTS_OFF,
} from './film';

const windows = () => Object.entries(TEXT).sort((a, b) => a[1][0] - b[1][0]);

describe('/portfolio film', () => {
  it('plays the room story exactly as /launch does, one room beat per page beat, and dives after the build succeeds', () => {
    for (const b of [0, 1.5, 4, 9, 15, 19]) expect(roomState(b)).toMatchObject({ world: 0, ret: 0, cam: b / ROOM_BEATS });
    expect(roomState(DIVE.peak).cam).toBeCloseTo(DIVE_HOLD / ROOM_BEATS); // the camera holds with the screen filling the view, then the stage takes over
    expect(DIVE.start).toBeGreaterThanOrEqual(STEPS.success[1]); // only after BUILD SUCCESS
    expect(roomState(STEPS.dev[0] - 0.01).lid).toBe(0); // the lid opens with `npm run dev`, as on /launch
    expect(roomState(STEPS.dev[0] + 0.6).lid).toBe(1);
  });

  it('text windows never overlap: each starts ≥0.3 beat after the previous fully fades', () => {
    const w = windows();
    w.forEach(([id, cur], i) => i && expect(cur[0], id).toBeGreaterThanOrEqual(w[i - 1][1][1] + 0.5 + 0.3));
  });

  it('gives every reading window at least 2.9 beats on screen', () => {
    for (const [id, [from, to]] of windows()) expect(to - from, id).toBeGreaterThanOrEqual(2.9 - 1e-9);
  });

  it('puts text on both sides, always opposite its visual, alternating through skills and projects', () => {
    const sides = BRANCHES.map((_, i) => sideOf(`branch${i}`));
    sides.forEach((s, i) => i && expect(s).not.toBe(sides[i - 1]));
    const ps = projects.map((_, j) => sideOf(`project${j}`));
    ps.forEach((s, j) => j && expect(s).not.toBe(ps[j - 1]));
    expect(new Set([...sides, ...ps])).toEqual(new Set(['left', 'right']));
  });

  it('each skill branch text appears after its nodes have emerged, and leaves before the branch dims', () => {
    BRANCHES.forEach((_, i) => {
      const [from, to] = TEXT[`branch${i}`];
      expect(branchPhase(from)).toMatchObject({ active: i });
      expect(branchPhase(from).emerge).toBeGreaterThanOrEqual(0.95);
      expect(to + 0.5).toBeLessThanOrEqual(BRANCH_AT(i) + BRANCH_DIM);
    });
  });

  it('each project text appears once it is assembled, and leaves before it breaks up', () => {
    projects.forEach((_, j) => {
      const [from, to] = TEXT[`project${j}`];
      expect(projectPhase(j, from)).toBe(0);
      expect(to + 0.5).toBeLessThanOrEqual(PROJECT_AT(j) + PROJECT_BREAK);
    });
  });

  it('projects form and break up slowly enough to follow (≥2 beats in, ≥1 beat out)', () => {
    let formed = -1;
    for (let t = 0; t < PROJECT_LEN; t += 0.01) if (formed < 0 && projectPhase(0, PROJECT_AT(0) + t) === 0) formed = t;
    expect(formed).toBeGreaterThanOrEqual(2 - 0.011);
    expect(PROJECT_LEN - PROJECT_BREAK).toBeGreaterThanOrEqual(1);
  });

  it('every project has its story (one projection effect brings each in)', () => {
    for (const p of projects) expect(STORIES[p.id], p.id).toMatchObject({ problem: expect.any(String), contribution: expect.any(String) });
  });

  it('the stage camera moves in the stated directions', () => {
    const p = new Vector3();
    const l = new Vector3();
    const at = (b: number) => (cameraFor(b, p, l), p.clone());
    for (const m of MOVES) {
      const a = at(m.from + 0.02);
      const z = at(m.to - 0.02);
      if (m.dir === 'right') expect(z.x - a.x, m.id).toBeGreaterThan(0.1);
      if (m.dir === 'in') expect(z.z, m.id).toBeLessThan(a.z - 0.2);
      if (m.dir === 'out') expect(z.z, m.id).toBeGreaterThan(a.z + 0.2);
    }
  });

  it('both swaps happen behind a soft bloom, one world at a time', () => {
    expect(wipeAmount(DIVE.peak)).toBe(1);
    expect(wipeAmount(RET.peak)).toBe(1);
    expect(wipeAmount(DIVE.start - 0.01)).toBe(0);
    expect(inStage(DIVE.peak - 0.01)).toBe(false);
    expect(inStage(DIVE.peak)).toBe(true);
    expect(inStage(RET.peak - 0.01)).toBe(true);
    expect(inStage(RET.peak)).toBe(false);
  });

  it('comes home out of the screen: the camera pulls back from the glass to the wide shot, then the room powers down', () => {
    expect(roomState(RET.peak)).toMatchObject({ world: 0, ret: 1, cam: 1 }); // at the glass
    expect(roomState(TOTAL)).toMatchObject({ world: 0, cam: 0, lid: 0, glow: 0, boot: 0 }); // wide shot, dark room
  });

  it('the start of the film is that same dark room on the wide shot (the page then powers it on, as on the first visit)', () => {
    expect(roomState(0)).toMatchObject({ world: 0, ret: 0, cam: 0, lid: 0, glow: 0, boot: null });
    expect(windows().every(([, [from, to]]) => TOTAL < from || TOTAL > to + 0.5)).toBe(true);
  });

  it('powers the room down one thing at a time: laptop, then screens, then lights', () => {
    expect(roomState(LAPTOP_OFF - 0.01)).toMatchObject({ glow: 1, lid: 1, power: { screens: 1, lights: 1 } }); // end card still up
    expect(roomState(SCREENS_OFF)).toMatchObject({ glow: 0, lid: 0, power: { screens: 1, lights: 1 } }); // laptop off, screens on
    expect(roomState(LIGHTS_OFF)).toMatchObject({ power: { screens: 0, lights: 1 } }); // screens off, lights on
    expect(roomState(TOTAL).power).toEqual({ screens: 0, lights: 0 });
  });

  it('loops once the film has really reached its end and rested there', () => {
    expect(loopReady(TOTAL, 900)).toBe(true);
    expect(loopReady(TOTAL, 300)).toBe(false);
    expect(loopReady(TOTAL - 5, 5000)).toBe(false);
  });

  it('settles onto readable frames when you stop mid-fade, and leaves you alone otherwise', () => {
    const [from, to] = TEXT.about;
    expect(snapTarget(from + 0.2)).toBeCloseTo(from + 0.6);
    expect(snapTarget(to + 0.2)).toBeCloseTo(to);
    expect(snapTarget((from + to) / 2)).toBeNull();
    expect(snapTarget(from - 1)).toBeNull();
  });
});

describe('screenAt', () => {
  it('splits the reading time between the screens, crossfading into each next one', () => {
    const at = (t: number) => screenAt(0, PROJECT_AT(0) + t, 4);
    expect(at(0)).toEqual({ cur: 0, next: 1, mix: 0 });
    expect(at(2.5).cur).toBe(0); // first quarter of the 2.0–6.0 reading window
    expect(at(2.95).mix).toBeGreaterThan(0); // fading into screen 2 at the end of its turn
    expect(at(3.5).cur).toBe(1);
    expect(at(6.5)).toEqual({ cur: 3, next: 3, mix: 0 }); // the last one holds into the exit
    expect(screenAt(0, PROJECT_AT(0) + 4, 1)).toEqual({ cur: 0, next: 0, mix: 0 }); // one screen: never changes
  });
});
