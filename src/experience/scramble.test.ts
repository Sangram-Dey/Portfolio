import { afterEach, describe, expect, it, vi } from 'vitest';
import { scramble } from './scramble';
import { canRun3D } from './capability';

describe('scramble', () => {
  it('returns the target once done', () => {
    expect(scramble('SANGRAM', 1)).toBe('SANGRAM');
  });

  it('is all glyphs at the start', () => {
    expect(scramble('AB', 0)).toMatch(/^[-=+]{2}$/);
  });

  it('keeps spaces', () => {
    expect(scramble('A B', 0)[1]).toBe(' ');
  });

  it('reveals left to right', () => {
    expect(scramble('ABCD', 0.6).slice(0, 2)).toBe('AB');
  });
});

describe('canRun3D', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects when WebGL is missing', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(canRun3D()).toEqual({ ok: false, reason: 'no-webgl' });
  });

  it('rejects reduced motion and small screens', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext);
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    expect(canRun3D().reason).toBe('reduced-motion');
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('innerWidth', 500);
    expect(canRun3D().reason).toBe('small-screen');
    vi.stubGlobal('innerWidth', 1440);
    expect(canRun3D()).toEqual({ ok: true });
  });
});
