import { describe, expect, it } from 'vitest';
import { pageOf } from './App';

const base = import.meta.env.BASE_URL; // '/Portfolio/' here, '/' on Vercel

describe('pageOf', () => {
  it('shows the portfolio at the site root, with or without the trailing slash', () => {
    expect(pageOf(base)).toBe('home');
    expect(pageOf(base.replace(/\/$/, '') || '/')).toBe('home');
    expect(pageOf(`${base}index.html`)).toBe('home');
  });

  it('keeps the old /portfolio link working', () => {
    expect(pageOf(`${base}portfolio`)).toBe('home');
    expect(pageOf(`${base}portfolio/`)).toBe('home');
  });

  it('shows the 404 page for anything else', () => {
    expect(pageOf(`${base}launch`)).toBe('missing');
    expect(pageOf(`${base}portfolio/extra`)).toBe('missing');
  });
});
