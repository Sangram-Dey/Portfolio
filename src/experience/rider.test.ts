import { describe, expect, it } from 'vitest';
import { riderClip } from './riderClip';

describe('riderClip', () => {
  it('rides until well into arrival', () => {
    expect(riderClip(0)).toBe('ride');
    expect(riderClip(0.5)).toBe('ride');
    expect(riderClip(0.9)).toBe('ride');
  });

  it('parks, then waves', () => {
    expect(riderClip(0.93)).toBe('park');
    expect(riderClip(0.99)).toBe('wave');
  });
});
