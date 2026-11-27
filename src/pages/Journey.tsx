import { StartGate } from '../experience/StartGate';
import { useJourney } from '../experience/store';

export function Journey() {
  const started = useJourney((s) => s.started);
  const start = useJourney((s) => s.start);

  return started ? <main id="main-content" aria-label="3D career journey" /> : <StartGate onStart={start} />;
}
