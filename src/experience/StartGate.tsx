import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProgress } from '@react-three/drei';
import { scramble } from './scramble';
import { canRun3D } from './capability';
import { profile } from '../data/profile';
import styles from './StartGate.module.css';

const REASON = {
  'no-webgl': 'Your browser can’t run 3D, so the classic view is the way in.',
  'reduced-motion': 'You’ve asked for reduced motion, so the classic view is recommended.',
  'small-screen': 'The 3D journey is made for larger screens. The classic view fits yours.',
} as const;

interface Props {
  onStart: (soundOn: boolean) => void;
}

export function StartGate({ onStart }: Props) {
  const { progress, active } = useProgress();
  const [t, setT] = useState(0);
  const [sound, setSound] = useState(false);
  const [cap] = useState(canRun3D);
  const ready = !active && t >= 1;

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const next = Math.min(1, (performance.now() - t0) / 1400);
      setT(next);
      if (next < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={styles.gate} role="dialog" aria-labelledby="gate-name">
      <h1 id="gate-name" className={styles.name} aria-label={profile.name}>
        {scramble(profile.name.toUpperCase(), t)}
      </h1>
      <p className={styles.role}>{profile.title}</p>
      <div className={styles.progress} aria-hidden="true">
        <i style={{ width: `${active ? progress : 100}%` }} />
      </div>

      {cap.ok ? (
        <div className={styles.actions}>
          <button className={styles.start} disabled={!ready} onClick={() => onStart(sound)}>
            {ready ? 'Start the journey' : 'Loading…'}
          </button>
          <label className={styles.sound}>
            <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Sound on
          </label>
          <Link className={styles.classic} to="/classic">
            or open the classic view
          </Link>
        </div>
      ) : (
        <div className={styles.actions}>
          <p className={styles.reason}>{REASON[cap.reason!]}</p>
          <Link className={styles.start} to="/classic">
            Open the classic view
          </Link>
          <button className={styles.classic} onClick={() => onStart(false)}>
            Try the 3D journey anyway
          </button>
        </div>
      )}
    </div>
  );
}
