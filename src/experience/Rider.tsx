import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { riderPose } from './path';
import { riderClip } from './riderClip';
import { useJourney } from './store';
import { ACCENT } from './fx/materials';

// shortcut: stylised stand-in built from primitives; swap for the café racer + avatar GLB (Task 6 step 2) when the owner has downloaded it.
const SHELL = { color: '#f4f6f9', roughness: 0.25, metalness: 0.1 };
const DARK = { color: '#1b2230', roughness: 0.55 };

function Wheel({ z, spin }: { z: number; spin: React.RefObject<Group | null> }) {
  return (
    <group position={[0, 0.34, z]} ref={spin}>
      <mesh rotation-y={Math.PI / 2} castShadow>
        <torusGeometry args={[0.3, 0.07, 14, 36]} />
        <meshStandardMaterial {...DARK} />
      </mesh>
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.2, 0.2, 0.06, 24]} />
        <meshStandardMaterial color="#c9d1dc" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function Rider() {
  const root = useRef<Group>(null);
  const front = useRef<Group>(null);
  const back = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const body = useRef<Group>(null);
  const lastP = useRef(0);

  useFrame((state, dt) => {
    const p = useJourney.getState().progress;
    const { position, tangent } = riderPose(p);
    const g = root.current!;
    g.position.copy(position);
    g.lookAt(position.clone().add(tangent)); // the model's front is +z
    const speed = Math.abs(p - lastP.current) / Math.max(dt, 1e-3);
    lastP.current = p;
    const roll = speed * 300 * dt;
    front.current!.rotation.x -= roll;
    back.current!.rotation.x -= roll;

    const clip = riderClip(p);
    body.current!.position.y = clip === 'ride' ? 0 : 0.25; // sits up when parked
    body.current!.rotation.x = clip === 'ride' ? 0.35 : 0;
    arm.current!.rotation.z = clip === 'wave' ? 2.4 + Math.sin(state.clock.elapsedTime * 8) * 0.35 : 0.4;
  });

  return (
    <group ref={root} scale={1.4}>
      <Wheel z={0.62} spin={front} />
      <Wheel z={-0.62} spin={back} />
      {/* tank and frame */}
      <mesh position={[0, 0.72, 0.15]} castShadow>
        <capsuleGeometry args={[0.18, 0.42, 6, 16]} />
        <meshStandardMaterial {...SHELL} />
      </mesh>
      <mesh position={[0, 0.72, 0.15]} rotation-x={Math.PI / 2} scale={[1, 1.4, 0.9]}>
        <capsuleGeometry args={[0.17, 0.4, 6, 16]} />
        <meshStandardMaterial {...SHELL} />
      </mesh>
      <mesh position={[0, 0.58, -0.05]} castShadow>
        <boxGeometry args={[0.22, 0.28, 0.6]} />
        <meshStandardMaterial {...DARK} />
      </mesh>
      {/* café seat with accent hump */}
      <mesh position={[0, 0.82, -0.32]}>
        <boxGeometry args={[0.24, 0.08, 0.42]} />
        <meshStandardMaterial {...DARK} />
      </mesh>
      <mesh position={[0, 0.86, -0.52]}>
        <boxGeometry args={[0.26, 0.14, 0.12]} />
        <meshStandardMaterial color={ACCENT} roughness={0.4} />
      </mesh>
      {/* fork, headlight, clip-on bars */}
      <mesh position={[0, 0.62, 0.55]} rotation-x={-0.35}>
        <cylinderGeometry args={[0.03, 0.03, 0.62, 8]} />
        <meshStandardMaterial color="#c9d1dc" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.88, 0.66]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.11, 0.09, 0.12, 24]} />
        <meshStandardMaterial {...SHELL} emissive="#fff4e0" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 0.9, 0.48]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.018, 0.018, 0.6, 8]} />
        <meshStandardMaterial {...DARK} />
      </mesh>

      {/* rider: helmet stays on */}
      <group ref={body} position={[0, 0, 0]}>
        <group position={[0, 0.86, -0.18]} rotation-x={0}>
          <mesh position={[0, 0.34, 0.08]} castShadow>
            <capsuleGeometry args={[0.16, 0.36, 6, 16]} />
            <meshStandardMaterial color="#2a3446" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.78, 0.16]} castShadow>
            <sphereGeometry args={[0.17, 24, 18]} />
            <meshStandardMaterial {...SHELL} />
          </mesh>
          <mesh position={[0, 0.77, 0.3]} scale={[1, 0.55, 0.5]}>
            <sphereGeometry args={[0.12, 20, 14]} />
            <meshStandardMaterial color="#10151f" roughness={0.1} metalness={0.4} />
          </mesh>
          <group ref={arm} position={[0.18, 0.5, 0.1]}>
            <mesh position={[0.18, 0, 0.12]} rotation-z={-1.2}>
              <capsuleGeometry args={[0.05, 0.36, 4, 10]} />
              <meshStandardMaterial color="#2a3446" roughness={0.7} />
            </mesh>
          </group>
          <mesh position={[-0.2, 0.42, 0.25]} rotation-x={1.1}>
            <capsuleGeometry args={[0.05, 0.36, 4, 10]} />
            <meshStandardMaterial color="#2a3446" roughness={0.7} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
