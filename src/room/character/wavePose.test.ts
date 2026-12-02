import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { PoseRig, type BoneDeltas, type Curl } from './poseEngine';
import { loadSkeleton } from '../../test/guideRig';
import { POSES } from './poses';

/** Bone positions in metres, character space (+Z forward), for a pose. */
function posed(pose: BoneDeltas, curl: Curl = {}, file?: string) {
  const { holder, bone } = loadSkeleton(file);
  const raw = (n: string) => holder.worldToLocal(bone(n).getWorldPosition(new Vector3()));
  const k = 1.75 / (raw('HeadTop_End').y - raw('LeftToe_End').y);
  new PoseRig(holder).apply(pose, curl);
  holder.updateMatrixWorld(true);
  return (n: string) => raw(n).multiplyScalar(k);
}

describe('guide poses on the real rig', () => {

  it('straightens an A-pose rig (cool-man) into the T-pose the poses are written for', () => {
    const at = posed({}, {}, 'cool-man.glb');
    for (const [side, sx] of [['Left', 1], ['Right', -1]] as const) {
      const arm = at(`${side}ForeArm`).sub(at(`${side}Arm`)).normalize();
      const hand = at(`${side}HandMiddle1`).sub(at(`${side}Hand`)).normalize();
      expect(arm.x * sx).toBeGreaterThan(0.99); // straight out to his side
      expect(hand.x * sx).toBeGreaterThan(0.99);
      // palm down: the index knuckle sits in front of the pinky's and level with it (it is also a little further out)
      const across = at(`${side}HandIndex1`).sub(at(`${side}HandPinky1`)).normalize();
      expect(across.z).toBeGreaterThan(0.9);
      expect(Math.abs(across.y)).toBeLessThan(0.05);
    }
  });

  it('waves the same way on the A-pose rig (cool-man)', () => {
    const at = posed(POSES.wave, {}, 'cool-man.glb');
    const shoulder = at('RightArm');
    const elbow = at('RightForeArm');
    const hand = at('RightHand');
    expect(elbow.x).toBeLessThan(shoulder.x - 0.15);
    expect(hand.y - elbow.y).toBeGreaterThan(0.15); // forearm up
    const palm = new Vector3().crossVectors(at('RightHandMiddle1').sub(hand), at('RightHandIndex1').sub(at('RightHandPinky1'))).negate().normalize();
    expect(palm.z).toBeGreaterThan(0.8); // palm to the viewer
  });

});
