import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Box3, BufferGeometry, Material, Mesh, Object3D, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const KEEP = ['position', 'normal', 'uv'];

export type Part = { geometry: BufferGeometry; material: Material };

/**
 * Bake a loaded model into one geometry per material (world transforms applied), recentred so its
 * base sits on y=0 and it is `size` units along its longest horizontal side. Turns e.g. the
 * 103-mesh circuit-parts model into ~8 draw calls, and lets each part be drawn with <instancedMesh>.
 */
export function mergeByMaterial(root: Object3D, size: number): Part[] {
  root.updateMatrixWorld(true);
  const groups = new Map<Material, BufferGeometry[]>();
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return;
    let g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (g.index) g = g.toNonIndexed(); // mergeGeometries needs all-indexed or none
    for (const name of Object.keys(g.attributes)) if (!KEEP.includes(name)) g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    const list = groups.get(m.material) ?? [];
    list.push(g);
    groups.set(m.material, list);
  });

  // uv survives only if every mesh sharing the material has it (mergeGeometries needs identical attributes)
  for (const list of groups.values()) if (list.some((g) => !g.attributes.uv)) list.forEach((g) => g.deleteAttribute('uv'));

  const parts = [...groups].map(([material, list]) => ({ material, geometry: mergeGeometries(list)! })).filter((p) => p.geometry);
  const box = new Box3();
  for (const p of parts) box.union(new Box3().setFromBufferAttribute(p.geometry.attributes.position as never));
  const dim = box.getSize(new Vector3());
  const k = size / Math.max(dim.x, dim.z);
  const cx = (box.min.x + box.max.x) / 2;
  const cz = (box.min.z + box.max.z) / 2;
  for (const p of parts) p.geometry.translate(-cx, -box.min.y, -cz).scale(k, k, k);
  return parts;
}

/** A model merged per material and scaled to `size`, ready for <InstancedModel>. */
export function useParts(url: string, size: number) {
  const { scene } = useGLTF(url);
  return useMemo(() => mergeByMaterial(scene, size), [scene, size]);
}
