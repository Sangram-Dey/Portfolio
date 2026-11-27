import { useMemo, type ReactNode } from 'react';
import { besideRoad } from '../path';

/** Places its children beside the road at progress `p`, `side` units off (negative = left), turned to face the road. */
export function District({ p, side, lift = 0, children }: { p: number; side: number; lift?: number; children: ReactNode }) {
  const { position, yaw } = useMemo(() => besideRoad(p, side, lift), [p, side, lift]);
  return (
    <group position={position} rotation-y={yaw}>
      {children}
    </group>
  );
}
