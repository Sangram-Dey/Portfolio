import { describe, expect, it } from 'vitest';
import { enginePitch, initAudio, setChapterAmbience, setEngineSpeed, tick } from './audio';
import { useJourney } from './store';

describe('enginePitch', () => {
  it('maps scroll speed (progress/s, full throttle at 0.25) into 0.8–1.4', () => {
    expect(enginePitch(0)).toBe(0.8);
    expect(enginePitch(-1)).toBe(0.8);
    expect(enginePitch(0.125)).toBeCloseTo(1.1);
    expect(enginePitch(5)).toBe(1.4);
  });
});

describe('with sound off', () => {
  it('never creates audio', () => {
    useJourney.getState().setSoundOn(false);
    // jsdom has no AudioContext: any attempt to create one would throw
    expect(() => {
      initAudio();
      setChapterAmbience('lab');
      setEngineSpeed(0.5);
      tick();
    }).not.toThrow();
  });
});
