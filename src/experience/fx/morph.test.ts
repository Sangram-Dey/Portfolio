import { describe, expect, it } from 'vitest';
import { morphT } from './morph';

describe('morphT', () => {
  it('is 0 before the window and 1 after it', () => {
    expect(morphT(0.1, 0.12)).toBe(0);
    expect(morphT(0.15, 0.12)).toBe(1);
  });

  it('is halfway at the boundary', () => {
    expect(morphT(0.12, 0.12)).toBeCloseTo(0.5);
  });

  it('respects a custom width', () => {
    expect(morphT(0.11, 0.12, 0.005)).toBe(0);
  });
});
