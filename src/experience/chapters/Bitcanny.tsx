import { Text } from '@react-three/drei';
import { District } from './District';
import { Caption } from './Caption';
import { Building } from './Building';
import { ACCENT } from '../fx/materials';
import { riderPose } from '../path';
import { experiences } from '../../data/experience';

/** A glowing arch over the road the rider passes through, labelled with a payment provider. */
function Gate({ p, label }: { p: number; label: string }) {
  const { position, tangent } = riderPose(p);
  // local z along the road, so the arch (XY plane) spans across it; text turned back toward the chasing camera
  return (
    <group position={position} rotation-y={Math.atan2(tangent.x, tangent.z)}>
      <mesh>
        <torusGeometry args={[3.4, 0.09, 12, 64, Math.PI]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
      <Text position={[0, 3.9, 0]} rotation-y={Math.PI} fontSize={0.42} color="#14202e">
        {label}
      </Text>
    </group>
  );
}

export function Bitcanny() {
  const e = experiences.find((x) => x.company.startsWith('Bitcanny'))!;
  return (
    <>
      <District p={0.15} side={-12} lift={3.5}>
        <Caption id="bitcanny" eyebrow={e.duration} title={e.company.replace(' Pvt. Ltd.', '')} lines={[e.role, 'Marketplaces and booking platforms, live with real customers']} />
      </District>
      <Building p={0.19} side={8} id="howzy" height={7} />
      <Gate p={0.22} label="Stripe" />
      <Building p={0.26} side={-8} id="activityTime" height={6} />
      <Gate p={0.29} label="OpenPix · AWS S3" />
    </>
  );
}
