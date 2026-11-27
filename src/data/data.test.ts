import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { profile } from './profile';
import { experiences } from './experience';
import { projects } from './projects';
import { SOCIAL_LINKS } from '../constants/navigation';
import { asset } from '../utils/asset';

describe('content matches the 2026 resume', () => {
  it('uses the resume email and Viacon title', () => {
    expect(profile.email).toBe('sangrambktpc17@gmail.com');
    expect(experiences[0].role).toBe('MERN Stack Developer');
  });

  it('has the resume products', () => {
    expect(projects.map((p) => p.id).sort()).toEqual(
      ['activityTime', 'corda', 'howzy', 'jobTracker', 'semgrades', 'sourcework', 'visionCompass'],
    );
  });

  it('every project has screens that exist under public/', () => {
    for (const p of projects) {
      expect(p.screens.length, p.id).toBeGreaterThan(0);
      for (const s of p.screens) expect(existsSync(`public/${s}`), s).toBe(true);
    }
  });

  it('ships no placeholder links', () => {
    const text = JSON.stringify({ projects, SOCIAL_LINKS });
    for (const bad of ['github.com/sangramdey', 'howzy.app', 'activitytime.io', 'adventurely.com', 'visioncompass.app']) {
      expect(text).not.toContain(bad);
    }
  });
});

describe('only dummy shots ship', () => {
  it('public/ has no real screenshots', () => {
    expect(existsSync('public/screens')).toBe(false);
    // design/reference is git-ignored, so on a fresh clone/CI there is nothing to compare against
    const real = existsSync('design/reference/screens') ? readdirSync('design/reference/screens', { recursive: true }).map(String) : [];
    const shipped = readdirSync('public', { recursive: true }).map(String);
    const leaked = shipped.filter((f) => real.some((r) => r.split(/[\\/]/).pop() === f.split(/[\\/]/).pop()));
    expect(leaked).toEqual([]);
  });
});

describe('asset()', () => {
  it('prefixes the GitHub Pages base path', () => {
    expect(asset('/resume.pdf')).toBe('/Portfolio/resume.pdf');
    expect(asset('shots/corda-1.png')).toBe('/Portfolio/shots/corda-1.png');
  });
});
