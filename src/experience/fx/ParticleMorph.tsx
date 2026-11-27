import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial, ShaderMaterial, Vector3 } from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { useJourney } from '../store';
import { morphT } from './morph';

const VERT = /* glsl */ `
attribute vec3 aB; attribute float aR;
uniform float uT, uTime, uSize, uDrift;
varying float vT;
void main() {
  float t = clamp((uT - aR * 0.35) / 0.65, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec3 p = mix(position, aB, t);
  float k = sin(t * 3.14159) * uDrift;
  p += vec3(sin(uTime * .7 + aR * 40.), cos(uTime * .9 + aR * 31.), sin(uTime * .5 + aR * 17.)) * k * 0.9;
  p.y += k * 1.4 * aR;
  vT = t;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform vec3 uA, uB; uniform float uAlpha;
varying float vT;
void main() {
  float d = length(gl_PointCoord - .5);
  if (d > .5) discard;
  gl_FragColor = vec4(mix(uA, uB, vT), (1.0 - smoothstep(0.0, 0.5, d)) * uAlpha);
}`;

function sample(geometry: BufferGeometry, count: number) {
  const sampler = new MeshSurfaceSampler(new Mesh(geometry, new MeshBasicMaterial())).build();
  const out = new Float32Array(count * 3);
  const v = new Vector3();
  for (let i = 0; i < count; i++) {
    sampler.sample(v);
    out.set([v.x, v.y, v.z], i * 3);
  }
  return out;
}

const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Points sampled from `from` that flow into the shape of `to` as progress crosses `boundary`.
 * Visible only around the boundary; with reduced motion it cross-fades without the drift.
 */
export function ParticleMorph({ from, to, boundary, colors, count }: {
  from: BufferGeometry; to: BufferGeometry; boundary: number; colors: [string, string]; count: number;
}) {
  const dpr = useThree((s) => s.viewport.dpr);
  // Build the material here so useFrame mutates the exact uniforms the GPU program reads.
  const { geometry, material, uniforms } = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(sample(from, count), 3));
    g.setAttribute('aB', new BufferAttribute(sample(to, count), 3));
    g.setAttribute('aR', new BufferAttribute(Float32Array.from({ length: count }, Math.random), 1));
    const uniforms = {
        uT: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 0 }, uSize: { value: 70 * dpr }, uDrift: { value: reduceMotion ? 0 : 1 },
        uA: { value: new Color(colors[0]) }, uB: { value: new Color(colors[1]) },
    };
    const material = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false });
    return { geometry: g, material, uniforms };
  }, [from, to, count, colors[0], colors[1], dpr]); // colors by value: callers pass a fresh array each render

  useFrame(({ clock }) => {
    const p = useJourney.getState().progress;
    const t = morphT(p, boundary);
    uniforms.uT.value = t;
    uniforms.uTime.value = clock.elapsedTime;
    const away = Math.min(1, Math.max(0, (Math.abs(p - boundary) - 0.02) / 0.025)); // fade out before the mount window ends
    uniforms.uAlpha.value = (0.3 + 0.7 * Math.sin(t * Math.PI)) * (1 - away); // brightest mid-morph
  });

  return (
    <points geometry={geometry} material={material} frustumCulled={false} />
  );
}
