import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, type Points } from 'three';
import { District } from './District';
import { Caption } from './Caption';
import { Building } from './Building';
import { besideRoad } from '../path';
import { ACCENT } from '../fx/materials';
import { experiences } from '../../data/experience';

const N = 260;

/** Data particles streaming in an arc from the Corda tower to the Semgrades tower. */
function DataStream() {
  const ref = useRef<Points>(null);
  const [a, b] = useMemo(() => [besideRoad(0.5, 9, 9).position, besideRoad(0.57, -9, 8).position], []);
  const seeds = useMemo(() => Float32Array.from({ length: N }, () => Math.random()), []);
  const pos = useMemo(() => new BufferAttribute(new Float32Array(N * 3), 3), []);

  useFrame(({ clock }) => {
    for (let i = 0; i < N; i++) {
      const t = (seeds[i] + clock.elapsedTime * 0.12) % 1;
      const wobble = Math.sin(seeds[i] * 50 + clock.elapsedTime) * 0.4;
      pos.setXYZ(i, a.x + (b.x - a.x) * t + wobble, a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 6, a.z + (b.z - a.z) * t + wobble);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry attributes={{ position: pos }} />
      <pointsMaterial color={ACCENT} size={0.18} sizeAttenuation toneMapped={false} />
    </points>
  );
}

export function Viacon() {
  const e = experiences.find((x) => x.company === 'Viacon')!;
  return (
    <>
      <District p={0.48} side={-13} lift={4}>
        <Caption id="viacon" eyebrow={e.duration} title="Viacon" lines={[e.role, 'AI-driven SEO SaaS, analytics and career guidance']} />
      </District>
      <Building p={0.5} side={9} id="corda" height={12} width={8} note="NestJS · PostgreSQL · PayPal subscriptions · admin console" />
      <Building p={0.57} side={-9} id="semgrades" height={10} width={8} note="Moz · Ahrefs · Semrush · RBAC with super-admin" />
      <Building p={0.62} side={8} id="visionCompass" height={6} width={5.5} />
      <DataStream />
    </>
  );
}
