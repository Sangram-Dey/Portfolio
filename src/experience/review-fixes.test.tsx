import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canRun3D } from './capability';
import { JourneyErrorBoundary } from './JourneyErrorBoundary';
import { ContentLayer } from './ContentLayer';
import { disposeAudio, initAudio, shouldTick } from './audio';
import { useJourney } from './store';
import { scrambleFor } from './scramble';
import { sampleCached } from './fx/sampleCache';
import { BoxGeometry } from 'three';
import { MemoryRouter } from 'react-router-dom';

afterEach(() => vi.unstubAllGlobals());

describe('review #2: no WebGL or weak GPU', () => {
  it('asks for a performant context and releases the probe', () => {
    const lose = vi.fn();
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ getExtension: () => ({ loseContext: lose }) } as unknown as RenderingContext);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('innerWidth', 1440);
    canRun3D();
    expect(spy).toHaveBeenCalledWith('webgl2', { failIfMajorPerformanceCaveat: true });
    expect(lose).toHaveBeenCalled();
  });

  it('a crashing 3D scene falls back to a classic link', () => {
    const Boom = () => {
      throw new Error('WebGL context failed');
    };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <MemoryRouter>
        <JourneyErrorBoundary>
          <Boom />
        </JourneyErrorBoundary>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /classic/i }).getAttribute('href')).toBe('/classic');
  });
});

describe('review #4: reduced motion', () => {
  it('shows text immediately instead of scrambling', () => {
    expect(scrambleFor('SANGRAM', 0, true)).toBe('SANGRAM');
    expect(scrambleFor('AB', 0, false)).toMatch(/^[-=+]{2}$/);
  });
});

describe('review #5: keyboard', () => {
  it('hidden content links are not tab stops', () => {
    const { container } = render(<ContentLayer />);
    for (const a of container.querySelectorAll('a')) expect(a.getAttribute('tabindex')).toBe('-1');
  });
});

describe('review #7/#8: audio', () => {
  it('closes the AudioContext on dispose', () => {
    const close = vi.fn();
    const node = () => ({ connect: () => node(), gain: { value: 0, setTargetAtTime() {} }, frequency: { value: 0 }, type: '', start() {} });
    vi.stubGlobal('AudioContext', class { currentTime = 0; destination = {}; createGain = node; createBiquadFilter = node; createOscillator = node; close = close; });
    useJourney.getState().setSoundOn(true);
    initAudio();
    disposeAudio();
    expect(close).toHaveBeenCalled();
    useJourney.getState().setSoundOn(false);
  });

  it('ticks once per bucket change, not every frame', () => {
    expect(shouldTick(3, 3)).toBe(false);
    expect(shouldTick(2, 3)).toBe(true);
    expect(shouldTick(3, 4)).toBe(false);
  });
});

describe('review #1: morph sampling', () => {
  it('samples each shape once and reuses it', () => {
    const g = new BoxGeometry(1, 1, 1);
    expect(sampleCached(g, 100)).toBe(sampleCached(g, 100));
  });
});

describe('review #11: shipped SEO', () => {
  it('index.html, robots and sitemap carry no stale domain or email', () => {
    const text = ['index.html', 'public/robots.txt', 'public/sitemap.xml'].map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(text).not.toMatch(/sangramdey\.dev|sangram\.official04|github\.com\/sangramdey/);
  });
});
