const GLYPHS = '-=+';

/** scramble(), except reduced-motion visitors get the final text straight away. */
export const scrambleFor = (target: string, t: number, reduced: boolean, seed = 0) => (reduced ? target : scramble(target, t, seed));

/** Text that resolves left to right from `-=+` noise as `t` goes 0 → 1. */
export function scramble(target: string, t: number, seed = 0): string {
  const n = target.length;
  return Array.from(target, (ch, i) => {
    if (ch === ' ' || t >= 1 || t > i / n) return ch;
    return GLYPHS[(i * 7 + seed) % GLYPHS.length];
  }).join('');
}
