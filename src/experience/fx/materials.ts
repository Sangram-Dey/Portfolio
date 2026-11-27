/** The one warm accent: road line, call to action. Everything else stays pale and frosted. */
export const ACCENT = '#ff8a3d';

/** Frosted glass for frames and buildings. Physical transmission is a fraction of MeshTransmissionMaterial's cost (no extra scene pass). */
export const FrostedGlass = {
  color: '#eef3f9',
  transmission: 0.92,
  roughness: 0.38,
  thickness: 0.6,
  ior: 1.3,
  metalness: 0,
  clearcoat: 1,
  clearcoatRoughness: 0.2,
} as const;
