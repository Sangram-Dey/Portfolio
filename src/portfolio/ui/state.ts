import { KEYS, type SectionId } from './scene';

/**
 * Showcase scroll progress (0..1, smoothed by Lenis) and the section in view; written by the page, read by the
 * 3D. `keys` is the pose path (/launch swaps in LAUNCH_KEYS).
 */
export const show: { p: number; section: SectionId; keys: typeof KEYS } = { p: 0, section: 'hero', keys: KEYS };
