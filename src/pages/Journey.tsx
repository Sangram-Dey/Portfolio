import { lazy, Suspense } from 'react';
import { StartGate } from '../experience/StartGate';
import { useJourney } from '../experience/store';
import { ContentLayer } from '../experience/ContentLayer';

const Experience = lazy(() => import('../experience/Experience').then((m) => ({ default: m.Experience })));

export function Journey() {
  const started = useJourney((s) => s.started);
  const start = useJourney((s) => s.start);

  return (
    <main id="main-content" aria-label="3D career journey">
      {started ? (
        <>
          <ContentLayer />
          <Suspense fallback={null}>
            <Experience />
          </Suspense>
        </>
      ) : (
        <StartGate onStart={start} />
      )}
    </main>
  );
}
