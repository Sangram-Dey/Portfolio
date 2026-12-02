import { describe, expect, it } from 'vitest';
import { CUES, cuesCrossed } from './soundCues';
import { SKILLS_AT, TOTAL } from './film';

describe('sound cues on the scroll', () => {
  it('every cue sits inside the film', () => {
    for (const c of CUES) {
      expect(c.at).toBeGreaterThan(0);
      expect(c.at).toBeLessThan(TOTAL);
    }
  });

  it('plays the discovery sequence going forward, in order', () => {
    expect(cuesCrossed(SKILLS_AT - 0.01, SKILLS_AT + 1.4, 1).map((c) => c.cue)).toEqual(['energy_buildup_riser', 'globe_expansion_whoosh', 'particle_scatter']);
  });

  it('plays only transitions when scrolling back, and one transition for a jump', () => {
    const back = cuesCrossed(SKILLS_AT + 1.4, SKILLS_AT - 0.01, 1).map((c) => c.cue);
    expect(back).not.toContain('globe_expansion_whoosh');
    expect(cuesCrossed(10, 90).map((c) => c.cue)).toEqual(['section_transition']);
    expect(cuesCrossed(SKILLS_AT - 0.01, SKILLS_AT + 1.4, 0.05).map((c) => c.cue)).toEqual(['section_transition']); // a fast glide
    expect(cuesCrossed(5, 5)).toEqual([]);
  });
});
