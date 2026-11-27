import { lazy, Suspense } from 'react';
import { StartGate } from '../experience/StartGate';
import { useJourney } from '../experience/store';
import { ContentLayer } from '../experience/ContentLayer';
import { SoundToggle } from '../experience/SoundToggle';
import { initAudio } from '../experience/audio';

const Experience = lazy(() => import('../experience/Experience').then((m) => ({ default: m.Experience })));

export function Journey() {
  const started = useJourney((s) => s.started);
  const start = useJourney((s) => s.start);

  const onStart = (soundOn: boolean) => {
    start(soundOn);
    initAudio(); // inside the Start click, so the browser lets audio begin; no-op when sound is off
  };

  return (
    <main id="main-content" aria-label="3D career journey">
      {started ? (
        <>
          <ContentLayer />
          <SoundToggle />
          <Suspense fallback={null}>
            <Experience />
          </Suspense>
        </>
      ) : (
        <StartGate onStart={onStart} />
      )}
    </main>
  );
}
