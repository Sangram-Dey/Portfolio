import { describe, expect, it } from 'vitest';
import { CHAPTERS, chapterAt, localProgress } from './chapters';
import { useJourney } from './store';

describe('chapterAt', () => {
  it('maps progress to chapters with later-wins boundaries', () => {
    expect(chapterAt(0)).toBe('origin');
    expect(chapterAt(0.12)).toBe('bitcanny');
    expect(chapterAt(0.99)).toBe('arrival');
  });

  it('clamps out-of-range progress', () => {
    expect(chapterAt(1.5)).toBe('arrival');
    expect(chapterAt(-1)).toBe('origin');
  });
});

describe('localProgress', () => {
  it('is 0–1 within the chapter', () => {
    expect(localProgress(0.22, 'bitcanny')).toBeCloseTo(0.5);
    expect(localProgress(0.05, 'bitcanny')).toBe(0);
    expect(localProgress(0.9, 'bitcanny')).toBe(1);
  });
});

describe('CHAPTERS', () => {
  it('are contiguous and cover 0–1', () => {
    expect(CHAPTERS[0].start).toBe(0);
    expect(CHAPTERS.at(-1)!.end).toBe(1);
    CHAPTERS.slice(1).forEach((c, i) => expect(c.start).toBe(CHAPTERS[i].end));
  });
});

describe('useJourney', () => {
  it('derives the chapter from progress', () => {
    useJourney.getState().setProgress(0.7);
    expect(useJourney.getState().chapter).toBe('lab');
  });
});
