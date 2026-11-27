import { RoundedBox } from '@react-three/drei';
import { District } from './District';
import { Caption } from './Caption';
import { FrostedGlass } from '../fx/materials';
import { profile } from '../../data/profile';

/** A frosted-glass university the rider pulls out past at dawn. */
export function Origin() {
  const { degree, university, duration, cgpa } = profile.education;
  return (
    <>
      <District p={0.05} side={-9}>
        <group position={[0, 0, -2]}>
          <RoundedBox args={[10, 0.4, 5]} radius={0.15} position-y={0.2} receiveShadow>
            <meshStandardMaterial color="#e7edf4" roughness={0.8} />
          </RoundedBox>
          <RoundedBox args={[8, 4.2, 3.6]} radius={0.25} position-y={2.5} castShadow>
            <meshPhysicalMaterial {...FrostedGlass} />
          </RoundedBox>
          {[-3, -1.5, 0, 1.5, 3].map((x) => (
            <mesh key={x} position={[x, 2.5, 1.95]} castShadow>
              <cylinderGeometry args={[0.18, 0.18, 4.2, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, 5.4, 0.2]} castShadow>
            <coneGeometry args={[5, 1.6, 4]} />
            <meshPhysicalMaterial {...FrostedGlass} />
          </mesh>
        </group>
      </District>
      <District p={0.08} side={11} lift={3.5}>
        <Caption
          id="origin"
          eyebrow={`Origin · ${duration}`}
          title={profile.name}
          lines={[profile.title, `${degree}`, `${university} · CGPA ${cgpa}`]}
        />
      </District>
    </>
  );
}
