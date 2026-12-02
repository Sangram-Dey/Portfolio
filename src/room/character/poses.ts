import type { BoneDeltas } from './poseEngine';

/**
 * Hand-built poses for the guide (no animation clips needed). Angles are world-space rotations of each bone
 * from its bind (T-) pose, in character space: +Z forward, +Y up, +X the character's left; Euler XYZ, applied
 * Z then Y then X. Left/right are mirrored by flipping the sign of Y and Z.
 */
export type PoseName = 'stand' | 'sit' | 'sitRelaxed' | 'ride' | 'wave' | 'point';

const DOWN = 1.28; // arm from horizontal to hanging

export const POSES: Record<PoseName, BoneDeltas> = {
  stand: {
    LeftArm: [0, 0, -DOWN],
    RightArm: [0, 0, DOWN],
    LeftForeArm: [-0.18, 0, -1.4],
    RightForeArm: [-0.18, 0, 1.4],
  },
  // at the desk, typing: leaning in, elbows down by his sides, wrists over the palm rest, palms down on the keys.
  // Arm angles solved by two-bone IK against the laptop keyboard (checked in wavePose.test.ts);
  // needs SEAT.pivot z = 0.7 and the fingers' resting curl (TYPE_CURL in Guide.tsx).
  sit: {
    Spine: [0.32, 0, 0],
    Head: [0.12, 0, 0],
    LeftUpLeg: [-1.48, 0, 0.08],
    RightUpLeg: [-1.48, 0, -0.08],
    LeftLeg: [0.08, 0, 0],
    RightLeg: [0.08, 0, 0],
    RightArm: [0.297, 1.368, 0.412],
    RightForeArm: [-2.026, 1.453, 1.647],
    RightHand: [1.287, 1.529, -0.99],
    LeftArm: [0.297, -1.368, -0.412],
    LeftForeArm: [-2.026, -1.453, -1.647],
    LeftHand: [1.287, -1.529, 0.99],
  },
  // turned to the visitor: sitting back, hands resting on his thighs
  sitRelaxed: {
    Spine: [-0.05, 0, 0],
    LeftUpLeg: [-1.48, 0, 0.1],
    RightUpLeg: [-1.48, 0, -0.1],
    LeftLeg: [0.08, 0, 0],
    RightLeg: [0.08, 0, 0],
    LeftArm: [-0.25, 0, -1.3],
    RightArm: [-0.25, 0, 1.3],
    LeftForeArm: [-1.2, 0, -1.45],
    RightForeArm: [-1.2, 0, 1.45],
  },
  // on the bike: leaning into the bars, knees forward, feet back on the pegs
  ride: {
    Spine: [0.45, 0, 0],
    Spine1: [0.55, 0, 0],
    Head: [0.12, 0, 0],
    LeftUpLeg: [-1.2, 0, 0.14],
    RightUpLeg: [-1.2, 0, -0.14],
    LeftLeg: [0.55, 0, 0.06],
    RightLeg: [0.55, 0, -0.06],
    LeftArm: [-1.05, 0, -1.2],
    RightArm: [-1.05, 0, 1.2],
    LeftForeArm: [-0.95, 0, -1.4],
    RightForeArm: [-0.95, 0, 1.4],
  },
  // friendly wave: elbow out a little above the shoulder, forearm up, open palm turned to the viewer;
  // Guide.tsx swings the forearm side to side about the elbow
  wave: {
    LeftArm: [0, 0, -DOWN],
    LeftForeArm: [-0.18, 0, -1.4],
    RightArm: [-1.554, 0.333, 0.172],
    RightForeArm: [-1.479, 1.173, 0.04],
    RightHand: [-1.486, 1.354, 0.05],
  },
  // right arm out toward something ahead and to his right
  point: {
    LeftArm: [0, 0, -DOWN],
    LeftForeArm: [-0.18, 0, -1.4],
    RightArm: [-0.25, 1.35, 0],
    RightForeArm: [-0.3, 1.45, 0],
  },
};
