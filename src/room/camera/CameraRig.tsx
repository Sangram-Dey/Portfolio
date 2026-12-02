import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { inRoom, journey, roomBeat } from '../animation/timeline';
import { GUIDE_FOCUS, screenAnchor } from '../scene/LaptopScene';
import { deskAnchors } from '../scene/DeskSetup';
import { STEPS } from '../story/room';

const look = new Vector3();
const pos = new Vector3();
const smoothLook = new Vector3();
const dir = new Vector3();
const UP = new Vector3(0, 1, 0);
const right = new Vector3();

type Key = { b: number; pos: Vector3; look: Vector3 };

const smooth = (x: number) => x * x * (3 - 2 * x);

/** Position and look at room beat b along the keys: holds on each key, eases between them. */
function along(keys: Key[], b: number) {
  let i = 0;
  while (i < keys.length - 2 && b > keys[i + 1].b) i++;
  const a = keys[i];
  const z = keys[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (b - a.b) / (z.b - a.b))));
  pos.lerpVectors(a.pos, z.pos, t);
  look.lerpVectors(a.look, z.look, t);
  // lift a little mid-move so cuts between screens arc over the guide's head instead of through it
  pos.y += Math.sin(Math.PI * t) * Math.min(0.4, a.pos.distanceTo(z.pos) * 0.35);
}

/** The room shots, built once the laptop and monitors have been measured. */
/** Over-the-shoulder offsets from the laptop screen; a page can pass its own to frame the screen clear of the guide's head. */
export type ShoulderShots = { shoulder: [number, number, number]; shoulderClose: [number, number, number] };
const SHOULDER: ShoulderShots = { shoulder: [0.5, 0.32, 1.25], shoulderClose: [0.32, 0.22, 0.9] };

function roomKeys(shots: ShoulderShots = SHOULDER): { story: Key[]; back: Key[] } {
  const c = screenAnchor.center;
  const n = screenAnchor.normal;
  const L = deskAnchors.left;
  const Ln = deskAnchors.leftNormal;
  const M = deskAnchors.main;
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const wide = { pos: c.clone().add(v(-1.75, 0.25, 2.35)), look: GUIDE_FOCUS.clone().add(v(0, 0.05, 0)) };
  const hello = { pos: c.clone().add(v(-1.35, 0.2, 1.95)), look: GUIDE_FOCUS.clone().add(v(0, 0.12, 0)) };
  const shoulder = { pos: c.clone().add(v(...shots.shoulder)), look: c.clone().add(v(-0.05, -0.04, 0)) };
  const shoulderClose = { pos: c.clone().add(v(...shots.shoulderClose)), look: c.clone() };
  const left = { pos: L.clone().addScaledVector(Ln, 1.35).add(v(0.05, 0.02, 0)), look: L.clone() };
  const leftClose = { pos: L.clone().addScaledVector(Ln, 1.05), look: L.clone() };
  // the main monitor stands behind the laptop: look down at it from over the open lid
  const main = { pos: M.clone().add(v(0.05, 0.55, 0.7)), look: M.clone().add(v(0, -0.03, 0)) };
  const mainClose = { pos: M.clone().add(v(0.04, 0.5, 0.6)), look: M.clone().add(v(0, -0.03, 0)) };
  const behind = c.clone().addScaledVector(n, -2); // a point behind the screen keeps the view steady as we pass the glass
  const S = STEPS;
  const story: Key[] = [
    { b: 0, ...wide },
    // each move takes ~0.9 beat (about half a screen of scrolling), then the shot holds while the step plays
    { b: 0.7, ...hello },
    { b: S.greet[1] - 0.3, ...hello },
    { b: S.dev[0] + 0.9, ...shoulder },
    { b: S.dev[1] - 0.2, ...shoulder },
    { b: S.whoami[0] + 0.9, ...left },
    { b: S.skills[1] - 0.3, ...leftClose },
    { b: S.build[0] + 0.9, ...shoulder },
    { b: S.build[1] - 0.2, ...shoulder },
    { b: S.ci[0] + 0.9, ...main },
    { b: S.ci[1] - 0.2, ...mainClose },
    { b: S.success[0] + 0.9, ...shoulderClose },
    { b: S.dive[0] + 0.2, ...shoulderClose },
    { b: S.dive[0] + 1.2, pos: c.clone().addScaledVector(n, 0.4), look: behind },
    { b: S.dive[0] + 1.9, pos: c.clone().addScaledVector(n, 0.12), look: behind },
    // stop just short of the glass: the screen (the city) fills the view and the flash covers the cut
    { b: S.dive[1], pos: c.clone().addScaledVector(n, 0.025), look: behind },
  ];
  // on the way back out, cam runs 1 → 0: retreat from the screen to the wide shot
  const back: Key[] = [
    { b: 0, ...wide },
    { b: 0.55, ...shoulder },
    { b: 0.85, pos: c.clone().addScaledVector(n, 0.4), look: behind },
    { b: 1, pos: c.clone().addScaledVector(n, 0.025), look: behind },
  ];
  return { story, back };
}

/** Drag to look around the room (yaw all the way round, a little pitch); let go or scroll and it eases back. */
function useLookAround() {
  const gl = useThree((s) => s.gl);
  const state = useMemo(() => ({ yaw: 0, pitch: 0, dragging: false, x: 0, y: 0 }), []);
  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      if (!inRoom() || e.button !== 0) return;
      state.dragging = true;
      state.x = e.clientX;
      state.y = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!state.dragging) return;
      state.yaw += ((e.clientX - state.x) / el.clientWidth) * Math.PI * 1.6;
      // touch: horizontal only, so a vertical swipe still scrolls the story
      if (e.pointerType === 'mouse') state.pitch = Math.max(-0.5, Math.min(0.5, state.pitch + ((e.clientY - state.y) / el.clientHeight) * 1.2));
      state.x = e.clientX;
      state.y = e.clientY;
    };
    const up = () => { state.dragging = false; };
    el.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
  }, [gl, state]);
  return state;
}

/** The room story's camera (keyed to room beats); the page owns the camera after the dive. */
export function CameraRig({ shots }: { shots?: ShoulderShots }) {
  const keys = useMemo(() => ({ value: null as ReturnType<typeof roomKeys> | null, lastCam: 0 }), []);
  const turn = useLookAround();

  useFrame(({ camera, pointer }, dt) => {
    if (!inRoom()) {
      turn.yaw = turn.pitch = 0;
      return;
    }
    if (!screenAnchor.ready) return;
    keys.value ??= roomKeys(shots);
    if (journey.ret > 0) along(keys.value.back, journey.cam);
    else along(keys.value.story, roomBeat());
    // a little handheld drift from the pointer, fading out as we commit to the dive
    const drift = (1 - journey.cam) * 0.04;
    pos.x += pointer.x * drift;
    pos.y += pointer.y * drift * 0.5;
    // look around: turn the view about the camera (a head turn, so it never clips into the walls)
    const scrolled = Math.abs(journey.cam - keys.lastCam) > 1e-4;
    keys.lastCam = journey.cam;
    if (!turn.dragging) {
      const ease = 1 - Math.exp(-dt * (scrolled ? 6 : 1.8));
      turn.yaw -= turn.yaw * ease;
      turn.pitch -= turn.pitch * ease;
    }
    if (turn.yaw || turn.pitch) {
      dir.subVectors(look, pos).applyAxisAngle(UP, turn.yaw);
      right.crossVectors(dir, UP).normalize();
      dir.applyAxisAngle(right, -turn.pitch);
      look.copy(pos).add(dir);
    }
    // snap when coming back from the world (scrolling up through the portal), otherwise ease
    const snap = camera.position.distanceTo(pos) > 5;
    if (snap) camera.position.copy(pos);
    else camera.position.lerp(pos, 1 - Math.exp(-dt * 4.5));
    smoothLook.lerp(look, snap || turn.dragging ? 1 : 1 - Math.exp(-dt * 4));
    camera.lookAt(smoothLook);
  });

  return null;
}
