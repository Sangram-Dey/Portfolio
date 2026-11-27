/** Morph amount around a chapter boundary: 0 before `boundary - width`, 1 after `boundary + width`, smoothstep between. */
export function morphT(p: number, boundary: number, width = 0.015): number {
  const t = Math.min(1, Math.max(0, (p - (boundary - width)) / (2 * width)));
  return t * t * (3 - 2 * t);
}
