import { useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute, Vector3, type Curve } from 'three';
import { road } from './path';
import { ACCENT } from './fx/materials';

const UP = new Vector3(0, 1, 0);

/** A flat strip of `width` following `curve`, lifted by `lift`. */
function ribbon(curve: Curve<Vector3>, width: number, lift: number, segments = 600) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPointAt(u);
    const side = curve.getTangentAt(u).cross(UP).normalize().multiplyScalar(width / 2);
    pos.push(p.x - side.x, p.y + lift, p.z - side.z, p.x + side.x, p.y + lift, p.z + side.z);
    if (i < segments) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); // counter-clockwise from above, so the face points up
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function Road() {
  const surface = useMemo(() => ribbon(road, 4.5, 0.01), []);
  const line = useMemo(() => ribbon(road, 0.14, 0.02), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#dde4ec" roughness={1} />
      </mesh>
      <mesh geometry={surface} receiveShadow>
        <meshStandardMaterial color="#f1f4f8" roughness={0.6} />
      </mesh>
      <mesh geometry={line}>
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
    </group>
  );
}
