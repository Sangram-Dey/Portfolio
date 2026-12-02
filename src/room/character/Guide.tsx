import { useEffect, useMemo, useRef, type ComponentProps } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { type Bone, Box3, Group, Material, Mesh, Quaternion, Vector3 } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSETS } from '../config/assets';
import { blendPoses, boneKey, FINGERS, PoseRig, turn, type BoneDeltas, type Curl } from './poseEngine';
import { POSES, type PoseName } from './poses';

/** What the guide is doing this frame; read by Guide every frame (no React re-renders). */
export type GuideState = {
  pose: PoseName;
  /** 0..1 extra layers on top of the pose */
  talk?: number;
  wave?: number;
  /** typing on the keyboard: quick small forearm taps */
  type?: number;
  /** walking: 0..1 amount, and the distance walked so far (metres), which drives the leg cycle */
  walk?: number;
  stride?: number;
  /** head turn (radians, + to his left) */
  look?: number;
  /** 0 = invisible, 1 = solid; used for his dissolve into the laptop screen */
  opacity?: number;
  /** pull the wrists to these world points (the keyboard), whatever the model's proportions; amount 0..1 per hand */
  reach?: { left: Vector3; right: Vector3; leftAmount: number; rightAmount: number };
};

const BLEND_SECONDS = 0.6;
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const SIDES = ['Left', 'Right'] as const;
/** Resting finger curl per joint (radians); the typing pose's wrist height assumes it. */
const TYPE_CURL = 0.25;
/** Each finger taps at its own speed and phase (index, middle, ring, pinky), so strokes never line up. */
const TAP_SPEED = [11.3, 9.1, 7.7, 6.2];
const TAP_PHASE = { Left: [0, 2.1, 4.4, 1.3], Right: [3.3, 0.7, 5.1, 2.6] };
/** Standing height in metres. */
export const HEIGHT = 1.75;

const qa = new Quaternion();
const qb = new Quaternion();
const va = new Vector3();
const vb = new Vector3();
const vc = new Vector3();
const vd = new Vector3();
/** Turn bone b by a world-space rotation r (its children follow). */
function rotateWorld(b: Bone, r: Quaternion) {
  b.parent!.getWorldQuaternion(qa);
  b.getWorldQuaternion(qb);
  b.quaternion.copy(qa.invert().multiply(r).multiply(qb));
  b.updateMatrixWorld(true);
}
/**
 * Two-bone IK: bend the elbow so shoulder→wrist spans the distance to `target`, then swing the upper arm to point
 * the wrist at it. The elbow keeps the side it already bends to (the pose's), and the hand keeps its world
 * orientation (palms stay down). `amount` blends from the pose (0) to the solved arm (1).
 */
function reachTo(arm: Bone, fore: Bone, hand: Bone, target: Vector3, amount: number) {
  if (amount <= 0.001) return;
  const keepArm = arm.quaternion.clone();
  const keepFore = fore.quaternion.clone();
  const handWorld = hand.getWorldQuaternion(new Quaternion());
  const s = arm.getWorldPosition(new Vector3());
  const e0 = fore.getWorldPosition(new Vector3());
  const w0 = hand.getWorldPosition(new Vector3());
  const a = e0.distanceTo(s);
  const b = w0.distanceTo(e0);
  const d = Math.min(Math.max(target.distanceTo(s), Math.abs(a - b) + 1e-3), a + b - 1e-3);
  // the elbow: from its current angle to the one that spans d
  const axis = vc.subVectors(e0, s).cross(vd.subVectors(w0, e0)).normalize();
  if (axis.lengthSq() > 1e-8) {
    const now = va.subVectors(s, e0).angleTo(vb.subVectors(w0, e0));
    const want = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - d * d) / (2 * a * b))));
    rotateWorld(fore, new Quaternion().setFromAxisAngle(axis, now - want));
  }
  // the shoulder: point the (now right-length) arm at the target
  const w1 = hand.getWorldPosition(new Vector3());
  rotateWorld(arm, new Quaternion().setFromUnitVectors(va.subVectors(w1, s).normalize(), vb.subVectors(target, s).normalize()));
  if (amount < 1) {
    arm.quaternion.copy(keepArm.slerp(arm.quaternion, amount));
    fore.quaternion.copy(keepFore.slerp(fore.quaternion, amount));
    arm.updateMatrixWorld(true);
  }
  // the hand keeps the pose's world orientation (blended as the arm blends)
  hand.parent!.getWorldQuaternion(qa);
  const solved = qa.clone().invert().multiply(handWorld);
  hand.quaternion.slerp(solved, amount);
  hand.updateMatrixWorld(true);
}

/**
 * The guide character: the user's rigged model, posed by hand-built poses blended over ~0.6 s, with breathing,
 * talking hands and a waving forearm layered on top. Faces +Z in his own space; height in metres as modelled.
 */
export function Guide({ state, ...props }: { state: () => GuideState } & ComponentProps<'group'>) {
  const { scene } = useGLTF(ASSETS.character);
  const { model, rig, materials, arms } = useMemo(() => {
    const model = cloneSkinned(scene) as Group;
    // face +Z: in the bind T-pose his left hand must be on +X
    model.updateMatrixWorld(true);
    let left: Vector3 | null = null;
    model.traverse((o) => {
      if (!left && boneKey(o.name) === 'LeftHand') left = o.getWorldPosition(new Vector3());
    });
    if (left && (left as Vector3).x < 0) model.rotation.y = Math.PI;
    const holder = new Group();
    holder.add(model);
    // feet on y = 0 and a real-world height, whatever scale the file was exported at
    const box = new Box3().setFromObject(holder);
    model.position.y -= box.min.y;
    holder.scale.setScalar(HEIGHT / (box.max.y - box.min.y));
    const materials: Material[] = [];
    model.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      m.frustumCulled = false; // skinned bounds don't follow the pose
      const list = (Array.isArray(m.material) ? m.material : [m.material]).map((mat) => {
        return mat.clone();
      });
      m.material = Array.isArray(m.material) ? list : list[0];
      materials.push(...list);
    });
    const bone = (n: string) => {
      let found: Bone | undefined;
      model.traverse((o) => { if (!found && (o as Bone).isBone && boneKey(o.name) === n) found = o as Bone; });
      return found;
    };
    const arms = SIDES.map((side) => ({ arm: bone(`${side}Arm`), fore: bone(`${side}ForeArm`), hand: bone(`${side}Hand`) }));
    return { model: holder, rig: new PoseRig(holder), materials, arms };
  }, [scene]);

  const from = useRef<BoneDeltas>(POSES.stand);
  const target = useRef<PoseName>('stand');
  const t = useRef(1);

  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  const ease = (x: number) => x * x * (3 - 2 * x);
  const layers = useRef({ talk: 0, wave: 0, look: 0, type: 0, wavePhase: 0 });

  useFrame(({ clock }, dt) => {
    const s = state();
    // hidden (dissolved, or in the other scene): skip the rig work entirely
    if ((s.opacity ?? 1) <= 0.01) {
      model.visible = false;
      return;
    }
    dt = Math.min(dt, 0.1); // a tab switch or hitch must not jump the blend
    if (s.pose !== target.current) {
      // capture what is on screen (eased), so a pose change mid-blend doesn't snap
      from.current = blendPoses(from.current, POSES[target.current], ease(t.current));
      target.current = s.pose;
      t.current = 0;
    }
    t.current = Math.min(1, t.current + dt / BLEND_SECONDS);
    const pose = blendPoses(from.current, POSES[s.pose], ease(t.current));
    // damp the layers: scroll can flip them on/off abruptly, the body should ease in and out
    const L = layers.current;
    const d = 1 - Math.exp(-dt * 6);
    L.talk += ((s.talk ?? 0) - L.talk) * d;
    L.wave += ((s.wave ?? 0) - L.wave) * d;
    L.look += ((s.look ?? 0) - L.look) * d;
    L.type += ((s.type ?? 0) - L.type) * d;
    const time = clock.elapsedTime;

    // breathing: the chest rises a touch on top of whatever lean the pose has
    turn(pose, ['Spine2'], X, Math.sin(time * 1.6) * 0.02);
    // talking: small hand and head movement (the hands turn with the forearms)
    const talk = L.talk;
    if (talk > 0.01) {
      const g = Math.sin(time * 3.1) * 0.12 * talk;
      const h = Math.sin(time * 2.3 + 1) * 0.08 * talk;
      turn(pose, ['LeftForeArm', 'LeftHand'], X, g);
      turn(pose, ['LeftForeArm', 'LeftHand'], Y, h);
      turn(pose, ['RightForeArm', 'RightHand'], X, -h);
      turn(pose, ['RightForeArm', 'RightHand'], Y, -g);
      turn(pose, ['Head'], X, Math.sin(time * 2.7) * 0.05 * talk);
    }
    // fingers rest a little curled; while typing each finger taps on its own rhythm and the hands drift
    // across the keys, with a small wrist dip on each stroke
    const curl: Curl = {};
    const typing = L.type;
    for (const side of SIDES) {
      const open = side === 'Right' ? 1 - Math.min(1, L.wave * 1.5) : 1; // the waving hand opens flat
      let strokes = 0;
      FINGERS.forEach((f, i) => {
        const tap = typing * Math.max(0, Math.sin(time * TAP_SPEED[i] + TAP_PHASE[side][i])) ** 10;
        strokes += tap;
        curl[`${side}Hand${f}1`] = (TYPE_CURL + tap * 0.4) * open;
        curl[`${side}Hand${f}2`] = (TYPE_CURL + tap * 0.25) * open;
        curl[`${side}Hand${f}3`] = TYPE_CURL * open;
      });
      if (typing > 0.01) {
        const s = side === 'Right' ? 1 : -1;
        turn(pose, [`${side}ForeArm`, `${side}Hand`], Y, Math.sin(time * 1.3 + s) * 0.05 * typing);
        turn(pose, [`${side}Hand`], X, strokes * 0.05);
      }
    }
    if (typing > 0.01) turn(pose, ['Head'], X, 0.06 * typing);
    // walking: thighs swing from the hips, knees bend on the forward swing, arms counter-swing. The cycle runs off
    // the distance walked, so the feet keep pace with the ground (and scrolling back walks him backwards)
    const walk = s.walk ?? 0;
    if (walk > 0.01) {
      const ph = ((s.stride ?? 0) * Math.PI) / 0.7; // one step per 0.7 m
      const sw = Math.sin(ph) * walk;
      turn(pose, ['LeftUpLeg'], X, -0.42 * sw);
      turn(pose, ['RightUpLeg'], X, 0.42 * sw);
      turn(pose, ['LeftLeg'], X, Math.max(0, Math.sin(ph + 1.3)) * 0.6 * walk);
      turn(pose, ['RightLeg'], X, Math.max(0, -Math.sin(ph + 1.3)) * 0.6 * walk);
      turn(pose, ['LeftArm', 'LeftForeArm', 'LeftHand'], X, 0.3 * sw);
      turn(pose, ['RightArm', 'RightForeArm', 'RightHand'], X, -0.3 * sw);
      turn(pose, ['Spine2'], Y, 0.06 * sw);
    }
    // waving: raise the right arm (palm to the viewer) and swing the forearm about the elbow, the hand flicking
    // a beat behind and the shoulders and head moving on the same beat. The phase restarts at each wave.
    const wave = L.wave;
    if (wave > 0.005) {
      L.wavePhase += dt * 7;
      const ph = L.wavePhase;
      const w = blendPoses(pose, POSES.wave, wave);
      pose.RightArm = w.RightArm;
      pose.RightForeArm = w.RightForeArm;
      pose.RightHand = w.RightHand;
      const sw = Math.sin(ph) * 0.4 * wave;
      turn(pose, ['RightArm'], Z, sw * 0.15);
      turn(pose, ['RightForeArm', 'RightHand'], Z, sw);
      turn(pose, ['RightHand'], Z, Math.sin(ph - 0.7) * 0.25 * wave); // follow-through
      turn(pose, ['Spine2'], Z, sw * 0.06);
      turn(pose, ['Head'], Z, -sw * 0.1);
      turn(pose, ['Head'], X, 0.04 * wave);
    } else L.wavePhase = 0;
    if (L.look) turn(pose, ['Head'], Y, L.look);
    rig.apply(pose, curl);
    // the hands find the keys on whatever body this is (the poses were tuned on another model's proportions)
    if (s.reach) {
      model.updateMatrixWorld(true);
      arms.forEach(({ arm, fore, hand }, i) => {
        if (!arm || !fore || !hand) return;
        const left = SIDES[i] === 'Left';
        reachTo(arm, fore, hand, left ? s.reach!.left : s.reach!.right, left ? s.reach!.leftAmount : s.reach!.rightAmount);
      });
    }

    const o = s.opacity ?? 1;
    model.visible = o > 0.01;
    // transparent only while fading: an always-transparent skinned body mis-sorts (limbs show through the torso)
    const fading = o < 0.999;
    for (const m of materials) {
      m.opacity = o;
      m.transparent = fading;
      m.depthWrite = true;
    }
  });

  return (
    <group {...props}>
      <primitive object={model} />
    </group>
  );
}

useGLTF.preload(ASSETS.character);
