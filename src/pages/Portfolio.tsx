import { lazy, Suspense, useEffect, useState } from 'react';
import { ClassicView } from '../portfolio/ui/ClassicView';
import { profile } from '../data/profile';
import s from '../portfolio/ui/story.module.css';

// three.js, the room models and the 3D page's code download only when someone switches to 3D
const Portfolio3D = lazy(() => import('./Portfolio3D'));
const hasWebGL = () => !!document.createElement('canvas').getContext('webgl2');
const loading = <div style={{ position: 'fixed', inset: 0, background: '#0d0b0a' }} aria-busy="true" />;

/** The site: the classic page first, the 3D portfolio on request. */
export function Portfolio() {
  const [webgl] = useState(hasWebGL);
  const [mode, setMode] = useState<'classic' | '3d' | 'failed'>('classic');
  const go = (next: typeof mode) => { window.scrollTo(0, 0); setMode(next); };

  useEffect(() => {
    document.title = `${profile.name} — Portfolio`;
  }, []);

  if (mode === '3d') {
    return (
      <Suspense fallback={loading}>
        <Portfolio3D onClassic={() => go('classic')} onFail={() => go('failed')} />
      </Suspense>
    );
  }
  const can3d = webgl && mode !== 'failed';
  return (
    <main className={s.classicPage}>
      {!can3d && <p className={s.notice}>This browser can’t show the 3D portfolio, so here’s the classic view.</p>}
      <ClassicView onSwitch3d={can3d ? () => go('3d') : undefined} />
    </main>
  );
}
