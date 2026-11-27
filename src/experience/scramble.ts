const GLYPHS = '-=+';

/** Text that resolves left to right from `-=+` noise as `t` goes 0 → 1. */
export function scramble(target: string, t: number, seed = 0): string {
  const n = target.length;
  return Array.from(target, (ch, i) => {
    if (ch === ' ' || t >= 1 || t > i / n) return ch;
    return GLYPHS[(i * 7 + seed) % GLYPHS.length];
  }).join('');
}
