import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Matrix4, Object3D, type InstancedMesh } from 'three';
import { District } from './District';
import { ScrambleText } from '../fx/ScrambleText';
import { riderPose } from '../path';
import { CHAPTERS } from '../chapters';
import { useJourney } from '../store';
import { ACCENT } from '../fx/materials';
import { skillCategories } from '../../data/skills';

const { start, end } = CHAPTERS.find((c) => c.id === 'skills')!;
const PER_ROW = 5;
const ROWS = 70;
const PALETTE = ['#9fb4d8', '#a7c7c0', '#c8b6e2', '#f1c3a1', '#b7d3a8', '#e6b8c8', '#c9d1dc'];
const AHEAD = 0.025; // keys rise this far ahead of the rider, so the road builds as you go

/** Keycap i: which row and lane it sits in, and the progress at which its row is reached. */
function keyAt(i: number) {
  const row = Math.floor(i / PER_ROW), lane = i % PER_ROW;
  const p = start + ((row + 0.5) / ROWS) * (end - start);
  const { position, tangent } = riderPose(p);
  return { row, lane, p, position, yaw: Math.atan2(tangent.x, tangent.z) };
}

/** The road ahead assembles itself from keycaps, one skill group at a time. */
export function SkillsBridge() {
  const mesh = useRef<InstancedMesh>(null);
  const keys = useMemo(() => Array.from({ length: ROWS * PER_ROW }, (_, i) => keyAt(i)), []);
  const group = useJourney((s) => Math.min(skillCategories.length - 1, Math.max(-1, Math.floor(((s.progress - start) / (end - start)) * skillCategories.length))));
  const tmp = useMemo(() => new Object3D(), []);
  const m = useMemo(() => new Matrix4(), []);

  useLayoutEffect(() => {
    const c = new Color();
    keys.forEach((k, i) => {
      const g = Math.floor((k.row / ROWS) * skillCategories.length);
      mesh.current!.setColorAt(i, c.set(k.lane === 2 && k.row % 4 === 0 ? ACCENT : PALETTE[g % PALETTE.length]));
    });
    mesh.current!.instanceColor!.needsUpdate = true;
  }, [keys]);

  useFrame(() => {
    const p = useJourney.getState().progress;
    keys.forEach((k, i) => {
      const rise = Math.min(1, Math.max(0, (p + AHEAD - k.p) / 0.012));
      tmp.position.copy(k.position);
      tmp.rotation.set(0, k.yaw, 0);
      tmp.translateX((k.lane - (PER_ROW - 1) / 2) * 0.86);
      tmp.position.y += -2.5 + rise * 2.62;
      tmp.rotation.x = (1 - rise) * 1.2;
      tmp.updateMatrix();
      mesh.current!.setMatrixAt(i, m.copy(tmp.matrix));
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, keys.length]} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.22, 0.78]} />
        <meshStandardMaterial roughness={0.45} />
      </instancedMesh>
      {skillCategories.map((c, i) => (
        <District key={c.id} p={start + ((i + 0.5) / skillCategories.length) * (end - start)} side={i % 2 ? 5.5 : -5.5} lift={2.6}>
          <ScrambleText text={c.title.toUpperCase()} position={[0, 0.6, 0]} size={0.34} color={ACCENT} active={group === i} />
          <ScrambleText text={c.skills.map((s) => s.name).join(' · ')} size={0.3} active={group === i} />
        </District>
      ))}
    </>
  );
}
