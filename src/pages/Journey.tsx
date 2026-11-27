import { useState } from 'react';
import { StartGate } from '../experience/StartGate';

export function Journey() {
  // shortcut: local state until Task 4's journey store owns `started` and `soundOn`.
  const [started, setStarted] = useState(false);

  return started ? <main id="main-content" aria-label="3D career journey" /> : <StartGate onStart={() => setStarted(true)} />;
}
