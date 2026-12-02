import { describe, expect, it } from 'vitest';
import { groupAt, KEYS, LAUNCH_KEYS, poseAt, projectAt, PULL_BACK, screenAt, sectionAt, sectionEnd, sectionStart, TEXT_SIDE, windowSlot, type Pose, type SectionId } from './scene';

const pose = (): Pose => ({ x: 0, y: 0, scale: 1, rotY: 0, mono: 0, burst: 0, gallery: 0 });
const mid = (id: SectionId) => poseAt((sectionStart(id) + sectionEnd(id)) / 2, pose());

describe('showcase scroll', () => {
  it('places sections in order across the page', () => {
    expect(sectionStart('hero')).toBe(0);
    expect(sectionEnd('contact')).toBe(1);
    expect(sectionStart('stack')).toBeGreaterThan(sectionStart('about'));
    expect(sectionAt(0)).toBe('hero');
    expect(sectionAt((sectionStart('work') + sectionEnd('work')) / 2)).toBe('work');
    expect(KEYS.every((k, i) => !i || k.p > KEYS[i - 1].p)).toBe(true);
  });

  it('keeps the visual on the side opposite the text in every content section', () => {
    for (const id of ['about', 'stack', 'work'] as const) {
      const x = mid(id).x;
      if (TEXT_SIDE[id] === 'left') expect(x).toBeGreaterThan(0.15);
      else expect(x).toBeLessThan(-0.15);
    }
  });

  it('shows the monogram at hero and contact, the constellation in stack, the windows in work', () => {
    expect(poseAt(0, pose()).mono).toBe(1);
    expect(mid('stack')).toMatchObject({ burst: 1, mono: 0, gallery: 0 });
    expect(mid('work')).toMatchObject({ gallery: 1, burst: 0, mono: 0 });
    expect(poseAt(1, pose()).mono).toBe(1);
  });

  it('gives the same pose for the same scroll, either direction', () => {
    const a = poseAt(0.37, pose());
    poseAt(0.9, pose());
    expect(poseAt(0.37, pose())).toEqual(a);
  });

  it('steps through every project across the work section', () => {
    const seen = new Set<number>();
    for (let p = sectionStart('work'); p <= sectionEnd('work'); p += 0.002) seen.add(projectAt(p, 7));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('steps through every skill group across the stack section', () => {
    const seen = new Set<number>();
    for (let p = sectionStart('stack'); p <= sectionEnd('stack'); p += 0.002) seen.add(groupAt(p, 5));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('cycles screenshots, and a one-screenshot project always shows 0', () => {
    const ps: number[] = [];
    for (let p = sectionStart('work'); p <= sectionEnd('work'); p += 0.001) ps.push(p);
    expect(new Set(ps.map((p) => screenAt(p, 7, 1)))).toEqual(new Set([0]));
    expect(new Set(ps.filter((p) => projectAt(p, 7) === 0).map((p) => screenAt(p, 7, 3)))).toEqual(new Set([0, 1, 2]));
  });

  it('puts the current window in front and fades the others', () => {
    expect(windowSlot(0)).toEqual({ x: 0, y: 0, z: 0, scale: 1, opacity: 1 });
    expect(windowSlot(1).opacity).toBeLessThan(1);
    expect(windowSlot(1).z).toBeLessThan(0);
    expect(windowSlot(3).opacity).toBe(0);
    expect(windowSlot(-1).opacity).toBe(0);
  });

  it('/launch arrives face-on to the monogram and settles into the hero pose by PULL_BACK', () => {
    expect(poseAt(0, pose(), LAUNCH_KEYS)).toMatchObject({ rotY: 0, mono: 1 });
    expect(poseAt(PULL_BACK, pose(), LAUNCH_KEYS)).toEqual(poseAt(0, pose()));
    expect(LAUNCH_KEYS.every((k, i) => !i || k.p > LAUNCH_KEYS[i - 1].p)).toBe(true);
  });
});
