import { Component, type ReactNode } from 'react';

/**
 * Isolates one part of the 3D scene: if a model fails to load (missing file, bad network) or throws,
 * only that part disappears and the rest of the journey keeps running. The reason goes to the console.
 */
export class Safe extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn(`[frontier] "${this.props.name}" was skipped:`, error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
