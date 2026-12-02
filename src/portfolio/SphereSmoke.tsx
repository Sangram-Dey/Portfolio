import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, Color, type Group, type Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import { prefersReducedMotion } from '../lib/capability';
import { flameRim } from './burstLayout';
import { film, flameLevel, inStage } from './film';

/** A wisp of smoke: a few overlapping soft blobs, white (each sprite tints it gold or ember red). */
function wispTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 22; i++) {
    const x = 128 + (Math.random() - 0.5) * 150;
    const y = 128 + (Math.random() - 0.5) * 60;
    const r = 14 + Math.random() * 34;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.16)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const TINTS = [new Color('#f2b33d'), new Color('#e5452b'), new Color('#ff8a3d')];

/**
 * Smoke round the flame, all through the stage: soft gold and ember-red wisps that circle it slowly, rise, swell
 * and thin out, then start again lower down. Lives in the flame's frame, so it stays with the sphere (and the
 * skills disc) whatever the camera does; as bright as the flame itself (flameLevel), so it dims behind text.
 */
export function SphereSmoke({ narrow }: { narrow: boolean }) {
  const root = useRef<Group>(null);
  const sprites = useRef<(Sprite | null)[]>([]);
  const still = useMemo(prefersReducedMotion, []);
  const n = narrow ? 10 : 18;
  const tex = useMemo(wispTex, []);
  const puffs = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => ({
        a: (i / n) * Math.PI * 2 + Math.random() * 0.5, // round the flame
        r: 0.85 + Math.random() * 0.7, // in flame radii
        phase: Math.random(), // where in its rise it is
        speed: 0.035 + Math.random() * 0.03,
        spin: (Math.random() - 0.5) * 0.3,
        mat: new SpriteMaterial({ map: tex, color: TINTS[i % TINTS.length], transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }),
      })),
    [n, tex],
  );
  useEffect(() => () => { tex.dispose(); puffs.forEach((p) => p.mat.dispose()); }, [tex, puffs]);

  useFrame((_, dt) => {
    const b = film.beat;
    const on = inStage(b) ? flameLevel(b) : 0;
    if (root.current) root.current.visible = on > 0.002;
    if (!on) return;
    const r = flameRim.r;
    puffs.forEach((p, i) => {
      const s = sprites.current[i];
      if (!s) return;
      p.phase = (p.phase + dt * p.speed * (still ? 0.15 : 1)) % 1;
      p.a += dt * 0.05 * (still ? 0.15 : 1);
      const k = p.phase; // 0: just appeared low down, 1: risen and thinned away
      s.position.set(Math.cos(p.a) * r * p.r, (k - 0.45) * r * 1.6, Math.sin(p.a) * r * 0.5);
      s.scale.setScalar(r * (0.7 + k * 1.1));
      p.mat.rotation += dt * p.spin;
      p.mat.opacity = on * 0.16 * Math.sin(k * Math.PI); // fades in, then out
    });
  });

  return (
    <group ref={root} visible={false}>
      {puffs.map((p, i) => (
        <sprite key={i} ref={(s) => { sprites.current[i] = s; }} material={p.mat} />
      ))}
    </group>
  );
}
