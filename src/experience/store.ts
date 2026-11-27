import { create } from 'zustand';
import { chapterAt, type ChapterId } from './chapters';

interface Journey {
  progress: number;
  chapter: ChapterId;
  soundOn: boolean;
  quality: 'high' | 'low';
  started: boolean;
  setProgress: (p: number) => void;
  start: (soundOn: boolean) => void;
  setSoundOn: (on: boolean) => void;
  setQuality: (q: 'high' | 'low') => void;
}

export const useJourney = create<Journey>((set) => ({
  progress: 0,
  chapter: 'origin',
  soundOn: false,
  quality: 'high',
  started: false,
  setProgress: (progress) => set({ progress, chapter: chapterAt(progress) }),
  start: (soundOn) => set({ started: true, soundOn }),
  setSoundOn: (soundOn) => set({ soundOn }),
  setQuality: (quality) => set({ quality }),
}));
