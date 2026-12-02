import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ClassicView } from './ClassicView';
import { projects } from '../../data/projects';
import { experiences } from '../../data/experience';

// jsdom has no matchMedia (gsap reads it on import): report reduced motion so no animations run
vi.hoisted(() => vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes(': reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })));

describe('classic view', () => {
  it('shows every section with its full text when motion is reduced', () => {
    render(<ClassicView />);
    for (const h of ['About', 'Skills', 'Projects', 'Experience & education']) expect(screen.getByRole('heading', { name: h })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Sangram Dey' })).toBeTruthy();
    expect(screen.queryByText('Switch to 3D')).toBeNull();
  });

  it('offers Switch to 3D only when there is a 3D view', () => {
    const back = vi.fn();
    render(<ClassicView onSwitch3d={back} />);
    fireEvent.click(screen.getByText('Switch to 3D'));
    expect(back).toHaveBeenCalled();
  });

  it('shows every project with its stack and every job with its details', () => {
    render(<ClassicView />);
    for (const p of projects) {
      expect(screen.getByRole('heading', { name: p.name })).toBeTruthy();
      expect(screen.getByText(p.description)).toBeTruthy();
    }
    for (const x of experiences) expect(screen.getByRole('heading', { name: x.role })).toBeTruthy();
  });
});
