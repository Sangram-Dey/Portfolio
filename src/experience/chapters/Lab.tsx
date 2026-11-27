import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { BufferAttribute, Color } from 'three';
import { District } from './District';
import { Caption } from './Caption';
import { Building } from './Building';
import { localProgress } from '../chapters';
import { useJourney } from '../store';
import { ACCENT } from '../fx/materials';

const N = 1800;
const ANSWER = 160; // points that the question pulls together
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Sourcework's flow as points: a page (grid) → passages scattered into an embedding cloud →
 * the question pulls the nearest points into one bright answer.
 */
function RagCloud() {
  const { page, cloud, answer, pos, col } = useMemo(() => {
    const page = new Float32Array(N * 3), cloud = new Float32Array(N * 3), answer = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const cols = 45;
      page.set([((i % cols) / cols - 0.5) * 3, 1 + (Math.floor(i / cols) / (N / cols)) * 4, 0], i * 3);
      const r = 3.5 * Math.cbrt(Math.random()), th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      cloud.set([r * Math.sin(ph) * Math.cos(th), 4 + r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
      const a = (i / ANSWER) * Math.PI * 2;
      answer.set(i < ANSWER ? [Math.cos(a) * 0.6, 4 + Math.sin(a) * 0.6, 0] : cloud.slice(i * 3, i * 3 + 3), i * 3);
    }
    return { page, cloud, answer, pos: new BufferAttribute(page.slice(), 3), col: new BufferAttribute(new Float32Array(N * 3), 3) };
  }, []);
  const dim = useMemo(() => new Color('#7f93ff'), []);
  const hot = useMemo(() => new Color(ACCENT), []);

  useFrame(({ clock }) => {
    const l = localProgress(useJourney.getState().progress, 'lab');
    const scatter = smooth(0.08, 0.35, l), pull = smooth(0.38, 0.55, l);
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < 3; k++) {
        const j = i * 3 + k;
        const v = page[j] + (cloud[j] - page[j]) * scatter;
        pos.array[j] = v + (answer[j] - v) * pull + (k === 1 ? Math.sin(clock.elapsedTime + i) * 0.03 * scatter : 0);
      }
      const c = i < ANSWER && pull > 0 ? hot : dim;
      col.setXYZ(i, c.r, c.g, c.b);
    }
    pos.needsUpdate = col.needsUpdate = true;
  });

  return (
    <points>
      <bufferGeometry attributes={{ position: pos, color: col }} />
      <pointsMaterial vertexColors size={0.07} sizeAttenuation toneMapped={false} />
    </points>
  );
}

export function Lab() {
  const l = useJourney((s) => (localProgress(s.progress, 'lab') > 0.38 ? 1 : 0));
  return (
    <>
      <District p={0.675} side={-12} lift={4}>
        <Caption id="lab" eyebrow="After hours" title="The lab" lines={['AI products I build end to end', 'RAG, embeddings, structured output']} color="#eef2ff" />
      </District>
      <District p={0.72} side={7}>
        <RagCloud />
        <Text position={[0, 8.4, 0]} fontSize={0.36} color="#eef2ff">“How many remote days can I take?”</Text>
        {l === 1 && (
          <Text position={[0, 2.6, 0]} fontSize={0.28} color={ACCENT}>
            8 days a month [1] · agreed 48 h ahead [2]
          </Text>
        )}
      </District>
      <Building p={0.77} side={-8} id="sourcework" height={7} color="#eef2ff" note="Pinecone · LangChain · Gemini · cited answers · field export · embeddable widget" />
      <Building p={0.82} side={8} id="jobTracker" height={7} color="#eef2ff" note="Every step approved by you before anything goes out" />
    </>
  );
}
