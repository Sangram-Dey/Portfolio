import { useEffect, useRef, useState } from 'react';
import { projects } from '../data/projects';
import { asset } from '../lib/asset';
import { screensOf } from './content';
import { useInteract } from './interact';
import p from './portfolio.module.css';

/**
 * A project's screenshots full size: a native modal <dialog> (focus stays inside, Esc closes), arrow keys or the
 * buttons step through the screens, a click on the backdrop closes it.
 */
export function Viewer() {
  const j = useInteract((s) => s.viewer);
  const close = useInteract((s) => s.closeViewer);
  const dialog = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const pr = projects[j];
  const shots = pr ? screensOf(pr) : [];

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (j >= 0 && !d.open) {
      setI(0);
      d.showModal();
    } else if (j < 0 && d.open) d.close();
  }, [j]);

  const step = (k: number) => setI((n) => (n + k + shots.length) % shots.length);

  return (
    <dialog
      ref={dialog}
      className={p.viewer}
      aria-label={pr ? `${pr.name} screenshots` : 'Screenshots'}
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
    >
      {pr && (
        <>
          <header className={p.viewerBar}>
            <h2>{pr.name}</h2>
            <span aria-live="polite">{i + 1} / {shots.length}</span>
            <button type="button" data-sound="panel_close" onClick={close} aria-label="Close">✕</button>
          </header>
          <img src={asset(shots[i])} alt={`${pr.name}, screen ${i + 1} of ${shots.length}`} />
          {shots.length > 1 && (
            <nav className={p.viewerNav}>
              <button type="button" data-sound="ui_page" data-sound-pitch="0.8" onClick={() => step(-1)} aria-label="Previous screen">←</button>
              <ol>
                {shots.map((s, k) => (
                  <li key={s}>
                    <button type="button" data-sound="ui_page" onClick={() => setI(k)} aria-label={`Screen ${k + 1}`} aria-current={k === i || undefined}>
                      <img src={asset(s)} alt="" loading="lazy" />
                    </button>
                  </li>
                ))}
              </ol>
              <button type="button" data-sound="ui_page" data-sound-pitch="1.25" onClick={() => step(1)} aria-label="Next screen">→</button>
            </nav>
          )}
          {(pr.demo || pr.github) && (
            <div className={p.actions}>
              {pr.demo && <a href={pr.demo} target="_blank" rel="noreferrer">Live ↗</a>}
              {pr.github && <a href={pr.github} target="_blank" rel="noreferrer">GitHub ↗</a>}
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
