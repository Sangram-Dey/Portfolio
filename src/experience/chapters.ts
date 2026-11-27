export type ChapterId = 'origin' | 'bitcanny' | 'skills' | 'viacon' | 'lab' | 'arrival';

export const CHAPTERS: { id: ChapterId; start: number; end: number; title: string }[] = [
  { id: 'origin', start: 0, end: 0.12, title: 'Origin' },
  { id: 'bitcanny', start: 0.12, end: 0.32, title: 'Bitcanny' },
  { id: 'skills', start: 0.32, end: 0.45, title: 'Skills' },
  { id: 'viacon', start: 0.45, end: 0.65, title: 'Viacon' },
  { id: 'lab', start: 0.65, end: 0.85, title: 'The lab' },
  { id: 'arrival', start: 0.85, end: 1, title: 'Arrival' },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The chapter at scroll progress `p`; an exact boundary belongs to the later chapter. */
export function chapterAt(p: number): ChapterId {
  const q = clamp01(p);
  return (CHAPTERS.findLast((c) => q >= c.start) ?? CHAPTERS[0]).id;
}

/** 0–1 progress inside chapter `id`. */
export function localProgress(p: number, id: ChapterId): number {
  const c = CHAPTERS.find((x) => x.id === id)!;
  return clamp01((p - c.start) / (c.end - c.start));
}
