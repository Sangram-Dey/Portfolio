import { Component, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** If the 3D scene crashes (no WebGL, lost context, out of memory), offer the classic view instead of a blank page. */
export class JourneyErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', font: '500 16px Inter, system-ui, sans-serif', color: '#14202e', background: '#e6edf5', textAlign: 'center', padding: 24 }}>
        <div>
          <p>The 3D journey couldn’t start on this device.</p>
          <Link to="/classic" style={{ color: '#c2410c' }}>Open the classic view</Link>
        </div>
      </div>
    );
  }
}
