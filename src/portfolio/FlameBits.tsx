import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, type Points, ShaderMaterial } from 'three';
import { prefersReducedMotion } from '../lib/capability';
import { flameRim } from './burstLayout';
import { film, flameLevel, inStage } from './film';
import { NOISE } from './noise';

/**
 * The flame as thousands of small embers sitting in its shell, turning and flickering with the same fire, so it
 * reads as the flame you know. They live in the flame's frame, so they flatten with it into the skills dial.
 */
const bitsShader = (px: number) =>
  new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uR: { value: 0.62 }, uReveal: { value: 0 }, uPx: { value: px } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      ${NOISE}
      uniform float uTime, uR, uPx;
      attribute vec4 aSeed;
      varying vec3 vCol; varying float vA;
      void main(){
        float a = uTime * 0.2;
        vec3 p = position;
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
        p += 0.05 * vec3(snoise(p * 2. + uTime * 0.2), snoise(p * 2. + 7. + uTime * 0.25), snoise(p * 2. + 13. - uTime * 0.2));
        float heat = smoothstep(-0.45, 0.8, snoise(p * 2.3 + vec3(0., -uTime * 0.35, 0.)));
        vCol = mix(vec3(0.95, 0.26, 0.05), vec3(1.0, 0.85, 0.45), heat);
        vA = 0.25 + 0.6 * heat;
        vec4 mv = modelViewMatrix * vec4(p * uR, 1.);
        gl_PointSize = (2.2 + aSeed.w * 2.8) * uPx / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uReveal; varying vec3 vCol; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = (1. - smoothstep(0.05, 0.5, d)) * vA * uReveal;
        gl_FragColor = vec4(vCol * a, a);
      }`,
  });

/** The ember flame (see bitsShader). */
export function FlameBits({ narrow }: { narrow: boolean }) {
  const ref = useRef<Points>(null);
  const still = useMemo(prefersReducedMotion, []);
  const count = narrow ? 2500 : 6000;
  const px = useThree((st) => st.size.height * st.viewport.dpr * 0.0028);
  const mat = useMemo(() => bitsShader(px), [px]);
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let n = 0; n < count; n++) {
      // a shell, thickest just under the surface, as the fire is
      const u = Math.random() * 2 - 1;
      const t = Math.random() * Math.PI * 2;
      const r = 1 - Math.pow(Math.random(), 2.2) * 0.3;
      const s = Math.sqrt(1 - u * u) * r;
      pos.set([Math.cos(t) * s, u * r, Math.sin(t) * s], n * 3);
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new BufferAttribute(new Float32Array(count * 4).map(() => Math.random()), 4));
    return g;
  }, [count]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);

  const state = useMemo(() => ({ t: 0 }), []);
  useFrame((_, dt) => {
    const b = film.beat;
    const on = inStage(b) ? flameLevel(b) : 0;
    if (ref.current) ref.current.visible = on > 0.002;
    state.t += still ? dt * 0.15 : dt;
    const u = mat.uniforms;
    u.uTime.value = state.t;
    u.uR.value = flameRim.r;
    u.uReveal.value = on * 0.5; // a texture on the flame
  });

  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}
