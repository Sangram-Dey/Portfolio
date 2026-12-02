import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, type Group, LineBasicMaterial, MeshBasicMaterial, Vector3 } from 'three';
import { canvasTex } from './ui/brand';
import { BRANCHES } from './content';
import { nodeOf } from './circuitLayout';
import { flameRim } from './burstLayout';
import { film, inStage, skillDial } from './film';
import { useInteract } from './interact';

/** The flattened flame's tilt toward the camera (rad), how flat it goes, how small, how much faster it spins, and the bezel's radius (in flame radii). */
export const DIAL = { tilt: 0.42, squash: 0.88, size: 0.78, spin: 1.2, bezel: 1.2 };
/** The disc's scale at flatness f (1 = the sphere as it is). */
export const discScale = (f: number) => 1 - (1 - DIAL.size) * f;

const D = BRANCHES.length;
const S = Math.max(...BRANCHES.map((b) => b.skills.length));
const STEP = (Math.PI * 2) / D;
const GOLD = new Color('#f2b33d');
const PLATE = { w: 0.36, h: 0.14 };
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};

/** A skill's hologram plate: a chamfered gold frame over scan lines, its number and its name. */
const plateTex = (name: string, k: number, m: number) =>
  canvasTex(512, 200, (g) => {
    const c = 22;
    const edge = () => {
      g.beginPath();
      g.moveTo(c + 6, 6);
      g.lineTo(506 - c, 6);
      g.lineTo(506, 6 + c);
      g.lineTo(506, 194 - c);
      g.lineTo(506 - c, 194);
      g.lineTo(6 + c, 194);
      g.lineTo(6, 194 - c);
      g.lineTo(6, 6 + c);
      g.closePath();
    };
    edge();
    g.fillStyle = 'rgba(242,179,61,0.10)';
    g.fill();
    g.fillStyle = 'rgba(242,179,61,0.07)';
    for (let y = 10; y < 194; y += 6) g.fillRect(8, y, 496, 2);
    g.shadowColor = 'rgba(255,190,90,0.9)';
    g.shadowBlur = 14;
    g.strokeStyle = 'rgba(242,179,61,0.95)';
    g.lineWidth = 4;
    edge();
    g.stroke();
    g.font = '600 22px Orbitron, "JetBrains Mono", monospace';
    g.fillStyle = 'rgba(242,179,61,0.85)';
    g.fillText(`${String(k + 1).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}`, 30, 46);
    g.fillRect(30, 160, 120, 4);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffe6b5';
    let size = 60;
    do g.font = `700 ${size}px Inter, "Segoe UI", sans-serif`;
    while (g.measureText(name).width > 440 && (size -= 4) > 24);
    g.fillText(name, 256, 108);
  });

const domainTag: React.CSSProperties = {
  display: 'block', whiteSpace: 'nowrap', pointerEvents: 'none', transform: 'translate(-50%, 0.6rem)',
  font: '500 0.68rem Orbitron, "JetBrains Mono", monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#f2b33d',
};
const purpose: React.CSSProperties = {
  display: 'block', width: '15rem', transform: 'translate(-50%, 2.6rem)', pointerEvents: 'none',
  font: '400 0.8rem/1.4 Inter, "Segoe UI", sans-serif', color: '#d3c3a8', padding: '0.4rem 0.6rem', borderRadius: 8,
  background: 'rgba(16,8,5,0.85)', border: '1px solid rgba(242,179,61,0.4)',
};

/** A plate's "what it is for" line, shown while its skill is hovered (only this re-renders on hover). */
function PlateTip({ node, text }: { node: number; text: string }) {
  const on = useInteract((st) => st.skill === node);
  return on ? (
    <Html zIndexRange={[6, 0]}>
      <span style={purpose}>{text}</span>
    </Html>
  ) : null;
}

/** A circle of `n` segments in the XZ plane (the disc's plane), radius 1. */
const circle = (n: number, r = 1) => {
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([Math.cos((i / n) * Math.PI * 2) * r, 0, Math.sin((i / n) * Math.PI * 2) * r], i * 3);
  return new BufferGeometry().setAttribute('position', new BufferAttribute(p, 3));
};
/** The bezel's notches: a long one at each branch, short ones between. */
const ticks = () => {
  const n = D * 8;
  const p = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 2;
    const len = i % 8 === 0 ? 0.14 : 0.05;
    p.set([Math.cos(a) * DIAL.bezel, 0, Math.sin(a) * DIAL.bezel, Math.cos(a) * (DIAL.bezel + len), 0, Math.sin(a) * (DIAL.bezel + len)], i * 6);
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(p, 3));
};

/**
 * The skills dial. While the skills play the flame lies flat as a spinning disc (Plasma); round it a gold bezel
 * turns one notch per branch, bringing that branch to the marker at the front; the lit branch's skills rise off
 * the disc as hologram plates fanned out on the side opposite the text, each on a beam of light. Every position
 * comes from the scroll (skillDial), so scrolling back plays it in reverse; only the plates' gentle sway runs on the clock.
 */
export function Dial() {
  const root = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const ring = useRef<Group>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const plates = useRef<(Group | null)[]>([]);
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);
  // hover is read per frame (getState), not as React state: a re-render of the whole dial on every hover stalls a frame
  const setSkill = useInteract((st) => st.setSkill);

  const res = useMemo(() => {
    const line = (o: number) => new LineBasicMaterial({ color: GOLD, transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
    const beam = new BufferGeometry();
    beam.setAttribute('position', new BufferAttribute(new Float32Array(S * 6), 3));
    beam.setAttribute('color', new BufferAttribute(new Float32Array(S * 6), 3));
    return {
      inner: circle(128),
      outer: circle(128, DIAL.bezel + 0.16),
      bezel: circle(128, DIAL.bezel),
      ticks: ticks(),
      ringMat: line(0.9),
      faintMat: line(0.35),
      beam,
      beamMat: new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
      dotMat: new MeshBasicMaterial({ color: GOLD, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
      texes: BRANCHES.map((br, k) => br.skills.map((sk, m) => plateTex(sk.name, k, m))),
      plateMats: Array.from({ length: S }, () => new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false })),
    };
  }, []);
  useEffect(() => () => {
    [res.inner, res.outer, res.bezel, res.ticks, res.ringMat, res.faintMat, res.beam, res.beamMat, res.dotMat, ...res.plateMats].forEach((x) => x.dispose());
    res.texes.flat().forEach((t) => t.dispose());
  }, [res]);
  useEffect(() => {
    res.plateMats.forEach((m, i) => {
      m.map = res.texes[shown][i] ?? null;
      m.needsUpdate = true;
    });
  }, [shown, res]);

  const v = useMemo(() => ({ from: new Vector3(), to: new Vector3() }), []);

  useFrame(({ clock }) => {
    const b = film.beat;
    const d = skillDial(b);
    const g = root.current;
    if (!g || !tilt.current || !ring.current) return;
    g.visible = inStage(b) && d.flat > 0.002;
    if (!g.visible) {
      labels.current.forEach((el) => el && (el.style.opacity = '0')); // Html labels don't follow the group's visibility
      return;
    }
    if (d.active >= 0 && d.active !== shownRef.current) {
      setShown((shownRef.current = d.active));
      setSkill(-1);
    }
    const r = flameRim.r * discScale(d.flat);
    const t = clock.elapsedTime;

    // the bezel: in the disc's plane, sized to the flame, turned to bring the current branch to the front marker
    tilt.current.rotation.x = DIAL.tilt * d.flat;
    tilt.current.scale.setScalar(r);
    ring.current.rotation.y = d.turn * STEP;
    res.ringMat.opacity = 0.9 * d.flat;
    res.faintMat.opacity = 0.35 * d.flat;
    res.dotMat.opacity = d.flat;
    labels.current.forEach((el, k) => {
      if (!el) return;
      const front = Math.sin(Math.PI / 2 + (k - d.turn) * STEP); // 1 at the marker, -1 at the back
      const me = Math.abs(k - d.turn) < 0.5;
      el.style.opacity = (d.flat * (me ? 1 : 0.15 + 0.35 * Math.max(0, front))).toFixed(3);
      el.style.fontWeight = me ? '700' : '500';
    });

    // the plates: rise off the disc's rim and fan out on the free side, one after another
    const n = BRANCHES[shownRef.current].skills.length;
    const hovered = useInteract.getState().skill;
    const pos = res.beam.attributes.position as BufferAttribute;
    const col = res.beam.attributes.color as BufferAttribute;
    const fan = r * 2.3;
    for (let m = 0; m < S; m++) {
      const p = plates.current[m];
      const e = m < n ? smooth(d.emerge * 1.7 - m * 0.12) : 0;
      if (!p) continue;
      p.visible = e > 0.002;
      res.plateMats[m].opacity = e;
      if (!p.visible) {
        pos.setXYZ(m * 2, 0, 0, 0);
        pos.setXYZ(m * 2 + 1, 0, 0, 0);
        continue;
      }
      const a = (n > 1 ? 0.7 - (m / (n - 1)) * 1.45 : 0); // from up high down past the middle
      v.to.set(d.side * (Math.cos(a) * fan), Math.sin(a) * fan * 0.62 + 0.04 + Math.sin(t * 1.2 + m) * 0.008, 0.05);
      v.from.set(d.side * r * DIAL.bezel * 0.95, -r * 0.08, 0.1);
      p.position.lerpVectors(v.from, v.to, e);
      p.scale.setScalar(0.55 + 0.45 * e);
      p.rotation.set(Math.sin(t * 0.6 + m) * 0.05, -d.side * 0.32 + Math.sin(t * 0.8 + m * 1.7) * 0.08, 0);
      const hot = hovered >= 0 && hovered === nodeOf(shownRef.current, m);
      res.plateMats[m].color.setScalar(hot ? 1.5 : 1);
      // the beam: from the rim to the plate's near edge, bright at the plate
      pos.setXYZ(m * 2, v.from.x, v.from.y, v.from.z);
      pos.setXYZ(m * 2 + 1, p.position.x - d.side * PLATE.w * 0.5 * p.scale.x, p.position.y, p.position.z);
      col.setXYZ(m * 2, 0.05 * e, 0.03 * e, 0);
      col.setXYZ(m * 2 + 1, GOLD.r * e * 0.8, GOLD.g * e * 0.8, GOLD.b * e * 0.8);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  });

  const skills = BRANCHES[shown].skills;
  return (
    <group ref={root} visible={false}>
      <group ref={tilt}>
        <lineLoop geometry={res.bezel} material={res.ringMat} />
        <lineLoop geometry={res.outer} material={res.faintMat} />
        <group ref={ring}>
          <lineSegments geometry={res.ticks} material={res.ringMat} />
          {BRANCHES.map((br, k) => {
            const a = Math.PI / 2 + k * STEP;
            const at: [number, number, number] = [Math.cos(a) * (DIAL.bezel + 0.2), 0, Math.sin(a) * (DIAL.bezel + 0.2)];
            return (
              <group key={br.id} position={at}>
                <mesh material={res.dotMat}>
                  <sphereGeometry args={[0.025, 12, 8]} />
                </mesh>
                <Html zIndexRange={[5, 0]}>
                  <span ref={(el) => { labels.current[k] = el; }} style={domainTag}>{br.title}</span>
                </Html>
              </group>
            );
          })}
        </group>
        {/* the fixed marker at the front, pointing in at the current branch */}
        <mesh material={res.dotMat} position={[0, 0, DIAL.bezel + 0.36]} rotation-x={-Math.PI / 2}>
          <coneGeometry args={[0.04, 0.1, 3]} />
        </mesh>
        <lineLoop geometry={res.inner} material={res.faintMat} scale={1.08} />
      </group>
      <lineSegments geometry={res.beam} material={res.beamMat} frustumCulled={false} />
      {Array.from({ length: S }, (_, m) => (
        <group key={m} ref={(el) => { plates.current[m] = el; }} visible={false}>
          <mesh
            material={res.plateMats[m]}
            onPointerOver={() => m < skills.length && setSkill(nodeOf(shown, m))}
            onPointerOut={() => setSkill(-1)}
          >
            <planeGeometry args={[PLATE.w, PLATE.h]} />
          </mesh>
          {m < skills.length && <PlateTip node={nodeOf(shown, m)} text={skills[m].use} />}
        </group>
      ))}
    </group>
  );
}
