import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, type Group, type InstancedMesh, LineBasicMaterial, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import { projects } from '../data/projects';
import { flameRim, projectAt } from './burstLayout';
import { film, inStage, projectRing } from './film';

const GOLD = new Color('#ffb347');
const P = projects.length;

const backOut = (x: number) => {
  const t = Math.min(1, Math.max(0, x)) - 1;
  return 1 + t * t * (2.7 * t + 1.7);
};
const projectTag: React.CSSProperties = {
  display: 'block', whiteSpace: 'nowrap', pointerEvents: 'none',
  font: '600 0.8rem Orbitron, "JetBrains Mono", monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#ffd28a',
};

/**
 * For the projects, a ring of points just outside the flame, turning to bring each project to the top as its
 * window forms. Lives in the flame's own frame, so it stays in the background middle whatever the camera does.
 */
export function Burst() {
  const root = useRef<Group>(null);
  const dots = useRef<InstancedMesh>(null);
  const anchor = useRef<Group>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const [project, setProject] = useState(0);
  const projectRef = useRef(0);

  const { lineGeo, lineMat, dotMat } = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(P * 6), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(P * 6), 3));
    return {
      lineGeo: g,
      lineMat: new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
      dotMat: new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    };
  }, []);
  useEffect(() => () => [lineGeo, lineMat, dotMat].forEach((x) => x.dispose()), [lineGeo, lineMat, dotMat]);
  const tmp = useMemo(() => new Object3D(), []);
  const pt = useMemo(() => ({ a: new Vector3(), c: new Color() }), []);

  useFrame(() => {
    const b = film.beat;
    const pr = projectRing(b);
    const g = root.current;
    if (!g || !dots.current) return;
    g.visible = inStage(b) && pr.on > 0.002;
    if (!g.visible) {
      if (tag.current) tag.current.style.visibility = 'hidden'; // Html tags don't follow the group's visibility
      return;
    }
    const top = Math.round(pr.at);
    if (top !== projectRef.current) setProject((projectRef.current = top));
    const r = flameRim.r;
    const pos = lineGeo.attributes.position as BufferAttribute;
    const col = lineGeo.attributes.color as BufferAttribute;
    for (let j = 0; j < P; j++) {
      const me = j === top;
      const at = projectAt(j, pr.at, r * (0.85 + 0.15 * backOut(pr.on)), pt.a);
      tmp.position.copy(at);
      tmp.scale.setScalar(Math.max(pr.on * (me ? 1.8 : 0.9), 1e-4));
      tmp.updateMatrix();
      dots.current.setMatrixAt(j, tmp.matrix);
      dots.current.setColorAt(j, pt.c.copy(GOLD).multiplyScalar(me ? 2.4 : 0.8));
      pos.setXYZ(j * 2, at.x * 0.82, at.y * 0.82, 0); // a short spoke in from the flame's edge
      pos.setXYZ(j * 2 + 1, at.x, at.y, 0);
      pt.c.copy(GOLD).multiplyScalar(pr.on * (me ? 0.9 : 0.25));
      col.setXYZ(j * 2, 0, 0, 0);
      col.setXYZ(j * 2 + 1, pt.c.r, pt.c.g, pt.c.b);
      if (me && anchor.current && tag.current) {
        anchor.current.position.copy(at);
        const alpha = pr.on * (1 - Math.abs(pr.at - top) * 2);
        tag.current.style.opacity = alpha.toFixed(3);
        tag.current.style.visibility = alpha > 0.02 ? 'visible' : 'hidden';
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    dots.current.instanceMatrix.needsUpdate = true;
    if (dots.current.instanceColor) dots.current.instanceColor.needsUpdate = true;
  });

  return (
    <group ref={root} visible={false}>
      <lineSegments geometry={lineGeo} material={lineMat} frustumCulled={false} />
      <instancedMesh ref={dots} args={[undefined, dotMat, P]} frustumCulled={false}>
        <sphereGeometry args={[0.014, 14, 10]} />
      </instancedMesh>
      <group ref={anchor}>
        <Html zIndexRange={[5, 0]}>
          <span ref={tag} style={{ ...projectTag, visibility: 'hidden', transform: 'translate(14px, -50%)' }}>{projects[project]?.name}</span>
        </Html>
      </group>
    </group>
  );
}
