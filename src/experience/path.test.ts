import { describe, expect, it } from 'vitest';
import { CAMERA_KEYS, riderPose, road, skyAt } from './path';

describe('riderPose', () => {
  it('sits on the road at both ends', () => {
    expect(riderPose(0).position.distanceTo(road.getPointAt(0))).toBeLessThan(1e-6);
    expect(riderPose(1).position.distanceTo(road.getPointAt(1))).toBeLessThan(1e-6);
  });

  it('clamps progress and returns a unit tangent', () => {
    expect(riderPose(2).position.distanceTo(road.getPointAt(1))).toBeLessThan(1e-6);
    expect(riderPose(0.5).tangent.length()).toBeCloseTo(1);
  });
});

describe('CAMERA_KEYS', () => {
  it('are sorted and span 0–1', () => {
    expect(CAMERA_KEYS[0].p).toBe(0);
    expect(CAMERA_KEYS.at(-1)!.p).toBe(1);
    CAMERA_KEYS.slice(1).forEach((k, i) => expect(k.p).toBeGreaterThan(CAMERA_KEYS[i].p));
  });
});

describe('skyAt', () => {
  it('is darker in the lab than by day', () => {
    expect(skyAt(0.75).intensity).toBeLessThan(skyAt(0.2).intensity);
  });

  it('blends smoothly across a boundary', () => {
    const a = skyAt(0.649).intensity, b = skyAt(0.651).intensity;
    expect(Math.abs(a - b)).toBeLessThan(0.1);
  });
});
