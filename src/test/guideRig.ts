import { readFileSync } from 'node:fs';
import { Bone, Group, Object3D, Vector3 } from 'three';
import { boneKey } from '../room/character/poseEngine';

type GltfNode = { name?: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] };

/** Test helper: the guide's real skeleton from the GLB (node transforms only), set up the way Guide.tsx sets it up. */
export function loadSkeleton(file = 'cool-man.glb') {
  const buf = readFileSync(`public/models/character/${file}`);
  const json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  const joints = new Set<number>(json.skins.flatMap((s: { joints: number[] }) => s.joints));
  const nodes: Object3D[] = json.nodes.map((n: GltfNode, i: number) => {
    const o = joints.has(i) ? new Bone() : new Object3D();
    o.name = n.name ?? '';
    if (n.translation) o.position.fromArray(n.translation);
    if (n.rotation) o.quaternion.fromArray(n.rotation);
    if (n.scale) o.scale.fromArray(n.scale);
    return o;
  });
  json.nodes.forEach((n: GltfNode, i: number) => n.children?.forEach((c) => nodes[i].add(nodes[c])));
  const model = new Group();
  for (const i of json.scenes[json.scene ?? 0].nodes) model.add(nodes[i]);
  model.updateMatrixWorld(true);
  const left = nodes.find((o) => boneKey(o.name) === 'LeftHand')!.getWorldPosition(new Vector3());
  if (left.x < 0) model.rotation.y = Math.PI;
  const holder = new Group();
  holder.add(model);
  holder.updateMatrixWorld(true);
  const bone = (name: string) => nodes.find((o) => boneKey(o.name) === name)!;
  return { holder, bone };
}

