import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, useTexture } from '@react-three/drei';
import { SRGBColorSpace, Vector3, type Group, type MeshBasicMaterial, type Texture } from 'three';
import type { Project } from '../../data/projects';
import { asset } from '../../utils/asset';
import { FrostedGlass } from './materials';

const ASPECT = 0.625; // every shot is 1600×1000
const HOLD = 4; // seconds per screen
const FADE = 0.8;
const toCam = new Vector3();

/** A 16:10 product screen in a frosted frame. Cycles the product's shots and turns a little toward the camera. */
export function ScreenPanel({ product, width }: { product: Project; width: number }) {
  const textures = useTexture(product.screens.map(asset), (t) => {
    for (const tex of ([] as Texture[]).concat(t)) {
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = 8;
    }
  }) as Texture[];
  const group = useRef<Group>(null);
  const a = useRef<MeshBasicMaterial>(null);
  const b = useRef<MeshBasicMaterial>(null);
  const h = width * ASPECT;

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime / HOLD;
    const i = Math.floor(t) % textures.length;
    const fade = Math.min(1, (t % 1) * HOLD / FADE);
    a.current!.map = textures[(i - 1 + textures.length) % textures.length];
    b.current!.map = textures[i];
    b.current!.opacity = textures.length > 1 ? fade : 1;

    const g = group.current!;
    g.getWorldPosition(toCam);
    toCam.sub(camera.position).normalize();
    g.rotation.y += ((Math.atan2(-toCam.x, -toCam.z) * 0.35) - g.rotation.y) * 0.05; // a slight turn, not a billboard
  });

  return (
    <group ref={group}>
      <RoundedBox args={[width + 0.25, h + 0.25, 0.12]} radius={0.08} position-z={-0.07} castShadow>
        <meshPhysicalMaterial {...FrostedGlass} />
      </RoundedBox>
      <mesh>
        <planeGeometry args={[width, h]} />
        <meshBasicMaterial ref={a} toneMapped={false} />
      </mesh>
      <mesh position-z={0.002}>
        <planeGeometry args={[width, h]} />
        <meshBasicMaterial ref={b} toneMapped={false} transparent />
      </mesh>
    </group>
  );
}
