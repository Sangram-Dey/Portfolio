import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ContentLayer } from './ContentLayer';
import { useJourney } from './store';

describe('ContentLayer', () => {
  it('holds every chapter as real text', () => {
    const { container } = render(<ContentLayer />);
    expect(container.querySelectorAll('section')).toHaveLength(6);
    const text = container.textContent!;
    for (const s of ['Corda', 'Sourcework', 'Howzy', 'Sister Nivedita University', 'sangrambktpc17@gmail.com']) {
      expect(text).toContain(s);
    }
  });

  it('marks the active chapter', () => {
    useJourney.getState().setProgress(0.7);
    const { container } = render(<ContentLayer />);
    expect(container.querySelector('[aria-current="step"]')!.id).toBe('chapter-lab');
  });
});
