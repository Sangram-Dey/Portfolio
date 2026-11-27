import { lazy, Suspense, useEffect } from 'react';
import { StartGate } from '../experience/StartGate';
import { useJourney } from '../experience/store';
import { ContentLayer } from '../experience/ContentLayer';
import { SoundToggle } from '../experience/SoundToggle';
import { JourneyErrorBoundary } from '../experience/JourneyErrorBoundary';
import { disposeAudio, initAudio } from '../experience/audio';

const loadExperience = () => import('../experience/Experience').then((m) => ({ default: m.Experience }));
const Experience = lazy(loadExperience);

const loading = (
  <div role="status" style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: '#e6edf5', color: '#52627a', font: '500 14px Inter, system-ui, sans-serif' }}>
    Preparing the road…
  </div>
);

export function Journey() {
  const started = useJourney((s) => s.started);
  const start = useJourney((s) => s.start);

  useEffect(() => {
    loadExperience(); // fetch the 3D chunk while the visitor reads the gate, not after Start
    return disposeAudio; // leaving the journey (Back, /classic) stops the engine hum
  }, []);

  useEffect(() => {
    if (!started) return;
    // the gate unmounted with focus in it; hand focus to the scroller so arrow keys and Page Down move the journey
    const id = setInterval(() => {
      const el = [...document.querySelectorAll<HTMLElement>('#main-content div')].find((d) => getComputedStyle(d).overflowY === 'auto');
      if (!el) return;
      el.tabIndex = 0;
      el.setAttribute('aria-label', 'Scroll to ride through the journey');
      el.focus({ preventScroll: true });
      clearInterval(id);
    }, 200);
    return () => clearInterval(id);
  }, [started]);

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
          <JourneyErrorBoundary>
            <Suspense fallback={loading}>
              <Experience />
            </Suspense>
          </JourneyErrorBoundary>
        </>
      ) : (
        <StartGate onStart={onStart} />
      )}
    </main>
  );
}
