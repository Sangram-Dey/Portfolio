import { describe, expect, it } from 'vitest';
import { projects } from '../data/projects';
import { BRANCHES } from './content';
import { BURST, projectAt } from './burstLayout';
import { BRANCH_AT, BRANCH_LEN, projectRing, PROJECT_AT, PROJECT_LEN, skillDial, TEXT } from './film';

const R = 0.8;

describe('the project ring', () => {
  it('turns to bring each project to the top while its window is up', () => {
    projects.forEach((_, j) => {
      const { at, on } = projectRing(PROJECT_AT(j) + 3);
      expect(at).toBe(j);
      expect(on).toBe(1);
      expect(projectAt(j, at, R).y).toBeCloseTo(R * BURST.ringRim);
    });
    expect(projectRing(PROJECT_AT(0) + PROJECT_LEN - 0.01).at).toBeGreaterThan(0.9);
  });
});

describe('the skills dial', () => {
  it('is a full disc with the lit branch at the front and its skills up while its text is read', () => {
    BRANCHES.forEach((_, i) => {
      const d = skillDial(TEXT[`branch${i}`][0]);
      expect(d.flat).toBeCloseTo(1);
      expect(d.turn).toBeCloseTo(i);
      expect(d.active).toBe(i);
      expect(d.emerge).toBeGreaterThan(0.95);
    });
  });

  it('turns one notch per branch, only forward, and floats skills opposite the text', () => {
    let last = -Infinity;
    for (let b = BRANCH_AT(0) - 1; b < BRANCH_AT(BRANCHES.length); b += 0.05) {
      const { turn } = skillDial(b);
      expect(turn).toBeGreaterThanOrEqual(last - 1e-9);
      last = turn;
    }
    expect(skillDial(BRANCH_AT(0) + 2).side).toBe(-skillDial(BRANCH_AT(1) + 2).side);
    expect(skillDial(BRANCH_AT(0) + BRANCH_LEN / 2).turn).toBe(0);
  });

  it('leaves the sphere round outside the skills', () => {
    expect(skillDial(BRANCH_AT(0) - 3).flat).toBe(0);
    expect(skillDial(PROJECT_AT(0)).flat).toBe(0);
  });
});
