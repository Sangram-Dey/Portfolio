import { useMemo } from 'react';
import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { ParticleMorph } from './ParticleMorph';
import { CHAPTERS } from '../chapters';
import { besideRoad } from '../path';
import { useJourney } from '../store';
import { ACCENT } from './materials';
import { prefersReducedMotion } from '../capability';

const NEAR = 0.05;
const boundaries = CHAPTERS.slice(1).map((c) => c.start);

/** At each chapter boundary, the last district's shape dissolves into particles that re-form as the next one's. */
export function Transitions() {
  const quality = useJourney((s) => s.quality);
  const near = useJourney((s) => boundaries.findIndex((b) => Math.abs(s.progress - b) < NEAR));
  const shapes = useMemo(() => {
    const roof = new ConeGeometry(2.2, 2.4, 4), block = new BoxGeometry(3, 3, 3), keys = new BoxGeometry(4.5, 0.3, 4.5);
    const tower = new CylinderGeometry(1, 1, 5.5, 24), cloud = new SphereGeometry(2.3, 32, 24), ring = new TorusGeometry(1.8, 0.45, 16, 64);
    return [[roof, block], [block, keys], [keys, tower], [tower, cloud], [cloud, ring]] as const;
  }, []);
  if (near < 0 || prefersReducedMotion()) return null; // reduced motion: districts simply appear, no flying particles
  const b = boundaries[near];
  const { position } = besideRoad(b + 0.02, 0, 4);
  return (
    <group position={position}>
      <ParticleMorph
        key={near}
        from={shapes[near][0]}
        to={shapes[near][1]}
        boundary={b}
        colors={near === 3 ? ['#3f5f9e', '#8090ff'] : ['#3f5f9e', ACCENT]}
        count={quality === 'high' ? 60000 : 20000}
      />
    </group>
  );
}
