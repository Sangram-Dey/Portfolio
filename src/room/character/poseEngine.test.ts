import { describe, expect, it } from 'vitest';
import { Bone, Euler, Group, Quaternion, Vector3 } from 'three';
import { blendPoses, PoseRig, preRotate } from './poseEngine';

/** A leg whose bones have deliberately twisted bind rotations, hanging straight down in world space. */
function makeLeg() {
  const root = new Group();
  const twist = (x: number, y: number, z: number) => new Quaternion().setFromEuler(new Euler(x, y, z));
  const hips = new Bone();
  hips.name = 'Hips_01';
  hips.position.set(0, 1, 0);
  hips.quaternion.copy(twist(0.3, -0.7, 0.2));
  const thigh = new Bone();
  thigh.name = 'LeftUpLeg_063';
  thigh.quaternion.copy(twist(-1.1, 0.4, 2.5));
  const shin = new Bone();
  shin.name = 'LeftLeg_064';
  shin.quaternion.copy(twist(0.6, 1.2, -0.3));
  const foot = new Bone();
  foot.name = 'LeftFoot_065';
  root.add(hips);
  hips.add(thigh);
  thigh.add(shin);
  shin.add(foot);
  // place children so the leg hangs 0.4 m per segment straight down in world space, whatever the bind rotations
  root.updateMatrixWorld(true);
  const place = (child: Bone, parent: Bone, worldOffset: Vector3) => {
    const q = parent.getWorldQuaternion(new Quaternion()).invert();
    child.position.copy(worldOffset.applyQuaternion(q));
    root.updateMatrixWorld(true);
  };
  place(thigh, hips, new Vector3(0.1, 0, 0));
  place(shin, thigh, new Vector3(0, -0.4, 0));
  place(foot, shin, new Vector3(0, -0.4, 0));
  return { root, thigh, shin, foot };
}

const worldPos = (o: Bone) => o.getWorldPosition(new Vector3());

describe('pose engine', () => {
  it('leaves the bind pose untouched for an empty pose', () => {
    const { root, foot } = makeLeg();
    const before = worldPos(foot);
    const rig = new PoseRig(root);
    rig.apply({});
    root.updateMatrixWorld(true);
    expect(worldPos(foot).distanceTo(before)).toBeLessThan(1e-6);
  });

  it('swings the thigh forward in world space, independent of the bones’ local axes', () => {
    const { root, shin, foot } = makeLeg();
    const rig = new PoseRig(root);
    rig.apply({ LeftUpLeg: [-Math.PI / 2, 0, 0] }); // thigh forward; shin unset, so it follows the thigh
    root.updateMatrixWorld(true);
    const knee = worldPos(shin);
    expect(knee.z).toBeCloseTo(0.4, 4); // knee 0.4 m in front of the hip
    expect(knee.y).toBeCloseTo(1, 4); // at hip height
    expect(worldPos(foot).z).toBeCloseTo(0.8, 4); // straight leg sticks out forward
  });

  it('treats a pose entry as an absolute orientation: [0,0,0] keeps the bone hanging as in the bind pose', () => {
    const { root, foot, shin } = makeLeg();
    const rig = new PoseRig(root);
    rig.apply({ LeftUpLeg: [-Math.PI / 2, 0, 0], LeftLeg: [0, 0, 0] }); // seated: thigh forward, shin down
    root.updateMatrixWorld(true);
    const knee = worldPos(shin);
    const f = worldPos(foot);
    expect(f.z).toBeCloseTo(knee.z, 4);
    expect(f.y).toBeCloseTo(knee.y - 0.4, 4);
  });

  it('blends poses along the shortest rotation', () => {
    const close = (x: number[], y: number[]) => x.forEach((v, i) => expect(v).toBeCloseTo(y[i], 6));
    close(blendPoses({ Head: [0, 1, 0] }, { Head: [0, -1, 0] }, 0.5).Head!, [0, 0, 0]);
    close(blendPoses({ Head: [0, 1, 0] }, {}, 0.5).Head!, [0, 0.5, 0]);
    close(blendPoses({ Head: [0.2, 0, 0] }, { Head: [0.6, 0, 0] }, 0.25).Head!, [0.3, 0, 0]);
  });

  it('turns a pose further about a character-space axis', () => {
    const d = preRotate([0, 0, 0.3], new Vector3(0, 0, 1), 0.2);
    [0, 0, 0.5].forEach((v, i) => expect(d[i]).toBeCloseTo(v, 6));
  });
});
