import { useState } from 'react';
import { Html } from '@react-three/drei';
import { District } from './District';
import { Caption } from './Caption';
import { useJourney } from '../store';
import { credits } from '../credits';
import { profile } from '../../data/profile';
import { SOCIAL_LINKS } from '../../constants/navigation';
import styles from './Arrival.module.css';

/** The rider parks; contact links appear as real, clickable HTML. */
export function Arrival() {
  const active = useJourney((s) => s.chapter === 'arrival');
  const [showCredits, setShowCredits] = useState(false);
  return (
    <>
      <District p={0.99} side={-6} lift={4.2}>
        <Caption id="arrival" eyebrow="Arrival" title="Let’s build something" lines={['Open to full stack and AI roles']} />
      </District>
      {active && (
        <District p={0.99} side={-6} lift={1.2}>
          <Html transform distanceFactor={8} position={[2.6, 0, 0]} className={styles.card}>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            <a href={SOCIAL_LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
            <a href={SOCIAL_LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a href={profile.resumePath} download>Download resume</a>
            <button onClick={() => setShowCredits((v) => !v)}>Credits</button>
            {showCredits && (
              <small>
                Built with React, three.js, React Three Fiber and drei.
                {credits.map((c) => (
                  <span key={c.asset}> {c.asset} by {c.author} ({c.licence}).</span>
                ))}
              </small>
            )}
          </Html>
        </District>
      )}
    </>
  );
}
