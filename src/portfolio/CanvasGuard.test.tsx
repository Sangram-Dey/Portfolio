import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { CanvasGuard } from './CanvasGuard';

function Boom(): never {
  throw new Error('chunk failed to load');
}

describe('CanvasGuard', () => {
  it('tells the page when the 3D fails, instead of leaving it behind the loading screen', () => {
    const onFail = vi.fn();
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<CanvasGuard onFail={onFail}><Boom /></CanvasGuard>);
    quiet.mockRestore();
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(onFail.mock.calls[0][0]).toBeInstanceOf(Error);
  });

  it('renders its children when nothing goes wrong', () => {
    const { getByText } = render(<CanvasGuard onFail={() => {}}><p>scene</p></CanvasGuard>);
    expect(getByText('scene')).toBeTruthy();
  });
});
