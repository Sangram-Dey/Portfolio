import { localProgress } from './chapters';

export type RiderClip = 'ride' | 'park' | 'wave';

/** Which animation the rider plays at progress p: ride, then park and wave at the end of arrival. */
export function riderClip(p: number): RiderClip {
  const a = localProgress(p, 'arrival');
  return a > 0.7 ? 'wave' : a > 0.4 ? 'park' : 'ride';
}
