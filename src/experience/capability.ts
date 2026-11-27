export type Capability = { ok: boolean; reason?: 'no-webgl' | 'reduced-motion' | 'small-screen' };

/** Whether this browser should get the 3D journey or be offered /classic. */
export function canRun3D(): Capability {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return { ok: false, reason: 'no-webgl' };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { ok: false, reason: 'reduced-motion' };
  if (innerWidth < 768) return { ok: false, reason: 'small-screen' };
  return { ok: true };
}
