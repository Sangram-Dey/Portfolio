import { describe, expect, it } from 'vitest';
import { spokenAt, typedAt } from './narration';
import { DIVE, TEXT } from './film';
import { STEPS } from '../room/story/room';

describe('narration', () => {
  it('has a line for the room steps and every stage panel, and stays quiet through the dive', () => {
    expect(spokenAt(STEPS.greet[0] + 0.5)?.id).toBe('room:greet');
    expect(spokenAt(STEPS.skills[0] + 0.5)?.text).toMatch(/learning Docker and AWS/);
    expect(spokenAt(DIVE.start + 0.1)).toBeNull();
    for (const [id, [from, to]] of Object.entries(TEXT)) expect(spokenAt((from + to) / 2)?.id, id).toBe(id);
  });

  it('counts typed keys and printed lines only ever up through the room', () => {
    let last = typedAt(0);
    for (let b = 0; b <= 21; b += 0.25) {
      const now = typedAt(b);
      expect(now.keys).toBeGreaterThanOrEqual(last.keys);
      expect(now.lines).toBeGreaterThanOrEqual(last.lines);
      last = now;
    }
    expect(last.keys).toBeGreaterThan(20);
  });
});
