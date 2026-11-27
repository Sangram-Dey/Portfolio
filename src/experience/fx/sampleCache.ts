import { Mesh, MeshBasicMaterial, Vector3, type BufferGeometry } from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

const cache = new WeakMap<BufferGeometry, Map<number, Float32Array>>();

/** `count` points on the surface of `geometry`, sampled once and reused (sampling 60k points stalls the main thread). */
export function sampleCached(geometry: BufferGeometry, count: number): Float32Array {
  let byCount = cache.get(geometry);
  if (!byCount) cache.set(geometry, (byCount = new Map()));
  const hit = byCount.get(count);
  if (hit) return hit;
  const sampler = new MeshSurfaceSampler(new Mesh(geometry, new MeshBasicMaterial())).build();
  const out = new Float32Array(count * 3);
  const v = new Vector3();
  for (let i = 0; i < count; i++) {
    sampler.sample(v);
    out.set([v.x, v.y, v.z], i * 3);
  }
  byCount.set(count, out);
  return out;
}
