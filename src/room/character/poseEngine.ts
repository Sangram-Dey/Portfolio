import { Bone, Euler, Matrix4, Object3D, Quaternion, Vector3 } from 'three';

/** Bone names of a Mixamo-style rig, without the "_063" suffixes or "mixamorig:" prefixes exporters add. */
export type BoneName =
  | 'Hips' | 'Spine' | 'Spine1' | 'Spine2' | 'Neck' | 'Head'
  | 'LeftShoulder' | 'LeftArm' | 'LeftForeArm' | 'LeftHand'
  | 'RightShoulder' | 'RightArm' | 'RightForeArm' | 'RightHand'
  | 'LeftUpLeg' | 'LeftLeg' | 'LeftFoot'
  | 'RightUpLeg' | 'RightLeg' | 'RightFoot';

/**
 * A pose: for each listed bone, its world orientation as a rotation of its bind orientation, in character
 * space (+Z forward, +Y up, +X the character's left), as Euler XYZ radians (applied Z, then Y, then X).
 * A listed bone is set absolutely; an unlisted bone keeps its bind local rotation and follows its parent.
 */
export type BoneDeltas = Partial<Record<BoneName, [number, number, number]>>;

export const boneKey = (name: string) => name.replace(/^mixamorig\d*:?/i, '').replace(/_\d+$/, '');

/** Finger joints that can curl (thumbs left out), e.g. "RightHandIndex1". */
export type FingerJoint = `${'Left' | 'Right'}Hand${'Index' | 'Middle' | 'Ring' | 'Pinky'}${1 | 2 | 3}`;
export const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'] as const;
/** Curl per finger joint, radians (bending toward the palm, relative to the hand). */
export type Curl = Partial<Record<FingerJoint, number>>;

// in the bind T-pose the fingers point out along ∓X with the palms down, so curling toward the palm turns
// right-hand fingers about +Z and left-hand fingers about -Z (character space)
const CURL_AXIS = { Right: new Vector3(0, 0, 1), Left: new Vector3(0, 0, -1) };

const e = new Euler();
const q = new Quaternion();

/**
 * The poses are written for a T-pose rest (arms straight out, palms down, thumbs forward). A model that rests in an
 * A-pose (arms hanging, palms in, e.g. Ready Player Me) gets its arms straightened into that T-pose first, so the
 * same poses fit it; a model already in a T-pose is left untouched.
 */
export function toTPose(root: Object3D) {
  root.updateMatrixWorld(true);
  const rootQ = root.getWorldQuaternion(new Quaternion());
  const inChar = (v: Vector3) => v.applyQuaternion(rootQ.clone().invert()); // world → character space
  const toWorld = (v: Vector3) => v.applyQuaternion(rootQ);
  const find = (n: string) => {
    let f: Object3D | undefined;
    root.traverse((o) => { if (!f && (o as Bone).isBone && boneKey(o.name) === n) f = o; });
    return f;
  };
  const pos = (o: Object3D) => o.getWorldPosition(new Vector3());
  const turnWorld = (b: Object3D, r: Quaternion) => {
    const pw = b.parent!.getWorldQuaternion(new Quaternion());
    const bw = b.getWorldQuaternion(new Quaternion());
    b.quaternion.copy(pw.invert().multiply(r).multiply(bw));
    b.updateMatrixWorld(true);
  };
  for (const side of ['Left', 'Right'] as const) {
    const out = new Vector3(side === 'Left' ? 1 : -1, 0, 0); // character space: his left is +X
    const chain = [`${side}Arm`, `${side}ForeArm`, `${side}Hand`, `${side}HandMiddle1`].map(find);
    if (chain.some((b) => !b)) continue;
    const [arm, fore, hand, middle] = chain as Object3D[];
    const upper = inChar(pos(fore).sub(pos(arm)).normalize());
    if (Math.abs(upper.y) < 0.35) continue; // already (near enough) a T-pose
    // each segment points straight out from the shoulder
    for (const [b, child] of [[arm, fore], [fore, hand], [hand, middle]] as const) {
      const now = pos(child).sub(pos(b)).normalize();
      turnWorld(b, new Quaternion().setFromUnitVectors(now, toWorld(out.clone())));
    }
    // then the hand rolls about its length until the palm faces down (index knuckle in front of the pinky's)
    const index = find(`${side}HandIndex1`);
    const pinky = find(`${side}HandPinky1`);
    if (index && pinky) {
      const across = inChar(pos(index).sub(pos(pinky)));
      across.x = 0; // only the roll about the arm's length
      if (across.lengthSq() > 1e-10) {
        const roll = Math.atan2(across.y, across.z); // angle from +Z (forward) toward +Y
        const axis = toWorld(out.clone());
        turnWorld(hand, new Quaternion().setFromAxisAngle(axis, side === 'Left' ? roll : -roll));
      }
    }
  }
}

/** Drives a skinned rig with world-space poses, whatever the local axes of each bone. */
export class PoseRig {
  private readonly bones: Bone[] = [];
  private readonly byName = new Map<string, Bone>();
  private readonly bindLocal = new Map<Bone, Quaternion>();
  private readonly bindWorld = new Map<Bone, Quaternion>(); // relative to the rig root
  private readonly baseWorld = new Map<Object3D, Quaternion>(); // non-bone ancestors, relative to the root
  private readonly current = new Map<Object3D, Quaternion>();

  constructor(root: Object3D) {
    toTPose(root);
    root.updateMatrixWorld(true);
    const rootInv = new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(root.matrixWorld)).invert();
    const rel = (o: Object3D) => rootInv.clone().multiply(o.getWorldQuaternion(new Quaternion()));
    root.traverse((o) => {
      if ((o as Bone).isBone) {
        const b = o as Bone;
        this.bones.push(b); // traverse visits parents before children
        if (!this.byName.has(boneKey(b.name))) this.byName.set(boneKey(b.name), b);
        this.bindLocal.set(b, b.quaternion.clone());
        this.bindWorld.set(b, rel(b));
      } else this.baseWorld.set(o, rel(o));
    });
  }

  has(name: BoneName) {
    return this.byName.has(name);
  }

  /** Back to the bind pose. */
  reset() {
    for (const b of this.bones) b.quaternion.copy(this.bindLocal.get(b)!);
  }

  apply(pose: BoneDeltas, curl: Curl = {}) {
    const deltaFor = new Map<Bone, [number, number, number]>();
    for (const [name, d] of Object.entries(pose)) {
      const b = this.byName.get(name);
      if (b && d) deltaFor.set(b, d);
    }
    const curlFor = new Map<Bone, Quaternion>();
    for (const [name, a] of Object.entries(curl)) {
      const b = this.byName.get(name);
      if (b && a) curlFor.set(b, new Quaternion().setFromAxisAngle(CURL_AXIS[name.startsWith('Left') ? 'Left' : 'Right'], a));
    }
    this.current.clear();
    for (const b of this.bones) {
      const parent = b.parent!;
      const parentWorld = this.current.get(parent) ?? this.bindWorld.get(parent as Bone) ?? this.baseWorld.get(parent) ?? new Quaternion();
      const d = deltaFor.get(b);
      if (d) {
        // desired world = delta * bindWorld  →  local = parentWorld⁻¹ * desired
        const desired = q.setFromEuler(e.set(d[0], d[1], d[2], 'XYZ')).clone().multiply(this.bindWorld.get(b)!);
        b.quaternion.copy(parentWorld.clone().invert().multiply(desired));
      } else if (curlFor.has(b) && this.bindWorld.has(parent as Bone)) {
        // bend relative to the parent: local = parentBind⁻¹ · curl · bind (identity curl gives the bind local)
        b.quaternion.copy(this.bindWorld.get(parent as Bone)!.clone().invert().multiply(curlFor.get(b)!).multiply(this.bindWorld.get(b)!));
      } else b.quaternion.copy(this.bindLocal.get(b)!);
      this.current.set(b, parentWorld.clone().multiply(b.quaternion));
    }
  }
}

const qa = new Quaternion();
const qb = new Quaternion();
const toQ = (d: [number, number, number], out: Quaternion) => out.setFromEuler(e.set(d[0], d[1], d[2], 'XYZ'));
const toE = (quat: Quaternion): [number, number, number] => {
  e.setFromQuaternion(quat, 'XYZ');
  return [e.x, e.y, e.z];
};

const PARENT: Partial<Record<BoneName, BoneName>> = {
  Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck',
  LeftShoulder: 'Spine2', LeftArm: 'LeftShoulder', LeftForeArm: 'LeftArm', LeftHand: 'LeftForeArm',
  RightShoulder: 'Spine2', RightArm: 'RightShoulder', RightForeArm: 'RightArm', RightHand: 'RightForeArm',
  LeftLeg: 'LeftUpLeg', LeftFoot: 'LeftLeg', RightLeg: 'RightUpLeg', RightFoot: 'RightLeg',
};

/** A bone's delta in a pose; a bone the pose leaves out follows its parent, so it inherits the parent's delta. */
export function effective(pose: BoneDeltas, key: BoneName): [number, number, number] {
  const d = pose[key];
  if (d) return d;
  const p = PARENT[key];
  return p ? effective(pose, p) : [0, 0, 0];
}

/**
 * Blend from pose a (t=0) to pose b (t=1) along the shortest rotation per bone (so big turns, like an arm going
 * from the keyboard to a wave, never loop round); a bone missing on one side blends from/to what it inherits there.
 */
export function blendPoses(a: BoneDeltas, b: BoneDeltas, t: number): BoneDeltas {
  const out: BoneDeltas = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<BoneName>) {
    toQ(effective(a, key), qa);
    toQ(effective(b, key), qb);
    out[key] = toE(qa.slerp(qb, t));
  }
  return out;
}

/** Turns these bones of a pose further about a character-space axis (their children follow: swings, taps). */
export function turn(pose: BoneDeltas, bones: BoneName[], axis: Vector3, angle: number) {
  if (!angle) return;
  const ds = bones.map((b) => effective(pose, b)); // read all first: turning a parent must not change what a child inherits
  bones.forEach((b, i) => { pose[b] = preRotate(ds[i], axis, angle); });
}

/** A pose delta turned further by `angle` about a character-space axis (layers on top of a pose: swings, taps). */
export function preRotate(d: [number, number, number] | undefined, axis: Vector3, angle: number): [number, number, number] {
  toQ(d ?? [0, 0, 0], qa);
  return toE(qb.setFromAxisAngle(axis, angle).multiply(qa));
}
