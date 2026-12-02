import { describe, expect, it } from 'vitest';
import { ciState, LAPTOP, ROOM_BEATS, stepAt, stepProgress, STEPS, typed } from './room';

describe('room story', () => {
  it('steps tile the room beats in order with no gaps', () => {
    const spans = Object.values(STEPS);
    expect(spans[0][0]).toBe(0);
    expect(spans.at(-1)![1]).toBe(ROOM_BEATS);
    spans.forEach((s, i) => i && expect(s[0]).toBe(spans[i - 1][1]));
    expect(stepAt(0)).toBe('greet');
    expect(stepAt(STEPS.ci[0] + 0.01)).toBe('ci');
    expect(stepAt(99)).toBe('dive');
  });

  it('finishes typing before the step ends', () => {
    expect(stepProgress('dev', STEPS.dev[0])).toBe(0);
    expect(stepProgress('dev', STEPS.dev[1] - 0.1)).toBe(1);
  });

  it('types commands character by character and prints output whole', () => {
    expect(typed(LAPTOP.dev, 0)).toEqual({ lines: [], typing: false });
    const half = typed(LAPTOP.dev, 0.05);
    expect(half.typing).toBe(true);
    expect(LAPTOP.dev[0].t.startsWith(half.lines[0].t)).toBe(true);
    expect(typed(LAPTOP.dev, 1).lines).toEqual(LAPTOP.dev);
    // scrolling back un-types: fewer lines at lower progress
    expect(typed(LAPTOP.build, 0.4).lines.length).toBeLessThan(typed(LAPTOP.build, 0.8).lines.length);
  });

  it('runs CI jobs one after another', () => {
    expect(ciState(0).status.every((s) => s === 'queued')).toBe(true);
    const mid = ciState(0.5);
    expect(mid.status.slice(0, 3)).toEqual(['done', 'done', 'done']);
    expect(mid.done).toBe(false);
    expect(ciState(1).done).toBe(true);
  });
});
