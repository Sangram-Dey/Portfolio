import { Component, type ReactNode } from 'react';

/**
 * Catches a 3D failure (a chunk that would not load, no WebGL, a lost context) and tells the page, so it can drop
 * the loading screen and show the classic view instead of sitting on "Loading · 0%" over a hidden error.
 */
export class CanvasGuard extends Component<{ onFail: (error: unknown) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[portfolio] the 3D scene failed to start', error);
    this.props.onFail(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
