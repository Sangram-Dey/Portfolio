import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { useJourney } from './store';

/** Glow on the accent and screens, film grain and vignette always; depth of field only on the high tier. Drops to low if fps sags. */
export function Effects() {
  const quality = useJourney((s) => s.quality);
  const setQuality = useJourney((s) => s.setQuality);
  return (
    <>
      <PerformanceMonitor bounds={() => [45, 60]} flipflops={1} onDecline={() => setQuality('low')} />
      <EffectComposer multisampling={quality === 'high' ? 4 : 0}>
        <Bloom luminanceThreshold={0.9} intensity={0.6} mipmapBlur />
        {quality === 'high' ? <DepthOfField focusDistance={0.015} focalLength={0.06} bokehScale={2.5} /> : <></>}
        <Noise opacity={0.035} />
        <Vignette offset={0.3} darkness={0.55} />
      </EffectComposer>
    </>
  );
}
