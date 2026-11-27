export type Capability = { ok: boolean; reason?: 'no-webgl' | 'reduced-motion' | 'small-screen' };

/** Whether this browser should get the 3D journey or be offered /classic. */
export function canRun3D(): Capability {
  // failIfMajorPerformanceCaveat rejects software renderers, so weak GPUs land on classic too
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null;
  if (!gl) return { ok: false, reason: 'no-webgl' };
  gl.getExtension?.('WEBGL_lose_context')?.loseContext(); // free the probe; browsers cap live contexts
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { ok: false, reason: 'reduced-motion' };
  if (innerWidth < 768) return { ok: false, reason: 'small-screen' };
  return { ok: true };
}

export const prefersReducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
