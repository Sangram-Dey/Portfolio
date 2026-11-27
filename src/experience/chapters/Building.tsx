import { RoundedBox, Text } from '@react-three/drei';
import { District } from './District';
import { ScreenPanel } from '../fx/ScreenPanel';
import { FrostedGlass } from '../fx/materials';
import { projects, type Project } from '../../data/projects';

/** A frosted building beside the road with a product screen and label on its road-facing side. */
export function Building({ p, side, id, height, width = 7, color = '#14202e', note }: {
  p: number; side: number; id: Project['id']; height: number; width?: number; color?: string; note?: string;
}) {
  const product = projects.find((x) => x.id === id)!;
  const screenW = width * 0.8;
  return (
    <District p={p} side={side}>
      <RoundedBox args={[width, height, 4]} radius={0.3} position={[0, height / 2, -2.4]} castShadow receiveShadow>
        <meshPhysicalMaterial {...FrostedGlass} />
      </RoundedBox>
      <group position={[0, Math.max(height * 0.55, screenW * 0.4 + 1), 0]}>
        <ScreenPanel product={product} width={screenW} />
        <Text position={[-screenW / 2, -screenW * 0.31 - 0.5, 0.05]} anchorX="left" fontSize={0.34} color={color}>
          {`${product.name} · ${product.tagline}`}
        </Text>
        {note && (
          <Text position={[-screenW / 2, -screenW * 0.31 - 1.0, 0.05]} anchorX="left" fontSize={0.24} color={color}>
            {note}
          </Text>
        )}
      </group>
    </District>
  );
}
