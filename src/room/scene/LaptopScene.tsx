import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Box3, CanvasTexture, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Quaternion, PointLight, SRGBColorSpace, Vector3 } from 'three';
import { ASSETS, LAPTOP_PARTS } from '../config/assets';
import { inRoom, journey, roomBeat } from '../animation/timeline';
import { LAPTOP, STEPS, stepProgress, typed } from '../story/room';
import { drawTerminal, planarUV, type TerminalTheme } from './Screens';
import { DeskSetup, DESK_HEIGHT } from './DeskSetup';
import { RoomShell } from './RoomShell';
import { Safe } from '../components/Safe';
import { Guide, type GuideState } from '../character/Guide';

/** The swivel point of the guide's chair (in front of the laptop); he faces the desk at rest. */
// pulled in close enough for his hands to rest on the keyboard (the sit pose's arm angles are solved for z = 0.7)
export const SEAT = { pivot: [0, 0, 0.7] as [number, number, number], hipDrop: -0.31 };
/** Roughly his chest/face while seated, for the camera to frame him when he turns to greet. */
export const GUIDE_FOCUS = new Vector3(0, 1.1, SEAT.pivot[2]);
/** How far the chair swivels to face the visitor during the hello (radians). */
const SWIVEL = 2.26;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The guide in the room, timed in room beats (story/room.ts): he swivels round and waves hello, turns back and
 * types each command on the laptop, then dissolves into the screen just before the camera dives (and is back
 * when you return).
 */
/** Where his wrists rest while typing (world): just in front of the keys, either side of centre; set once the laptop loads. */
const wrists = { left: new Vector3(), right: new Vector3(), ready: false };
const guest = { wavedAt: -1e9 }; // a click on him triggers an extra wave (decays over 2 s, whatever the frame rate)
/** 0 at the laptop, 1 swivelled round to face the visitor (the hello). */
export const greeting = () => {
  const b = roomBeat();
  const end = STEPS.greet[1];
  return journey.ret > 0 ? 0 : smooth(0, 0.7, b) * (1 - smooth(end - 0.6, end, b));
};
/** 1 while one of his commands is being typed on the laptop. */
const typing = (b: number) =>
  (['dev', 'build', 'success'] as const).some((st) => {
    const p = stepProgress(st, b);
    return p > 0 && p < 1;
  })
    ? 1
    : 0;

const CHAIR_AT: [number, number, number] = [0.65, 0, -0.615]; // the chair's origin sits off its seat; this puts the seat under him
/** Below this height (m) the chair is its five-star base and wheels, which stay on the floor while the seat swivels. */
const BASE_TOP = 0.29;
const CHAIR_TURN = Math.PI / 4;
const UP = new Vector3(0, 1, 0);

/**
 * The chair model is merged by material, so split it by height: two copies sharing the vertex data, one keeping
 * only the triangles of the base (wholly under BASE_TOP), the other the rest (column, seat, back, arms).
 */
function splitChair(chair: Object3D) {
  const base = chair.clone();
  const seat = chair.clone();
  for (const part of [base, seat]) part.position.set(...CHAIR_AT);
  base.updateMatrixWorld(true);
  const v = new Vector3();
  const keep = (root: Object3D, low: boolean) =>
    root.traverse((o) => {
      const m = o as Mesh;
      const idx = m.isMesh ? m.geometry.index : null;
      if (!m.isMesh || !idx) return;
      const pos = m.geometry.attributes.position;
      const src = base.getObjectByName(m.name) as Mesh; // same node in the measured copy: its world matrix
      const y = (i: number) => v.fromBufferAttribute(pos, i).applyMatrix4(src.matrixWorld).y;
      const out: number[] = [];
      for (let t = 0; t < idx.count; t += 3) {
        const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
        if ((Math.max(y(a), y(b), y(c)) < BASE_TOP) === low) out.push(a, b, c);
      }
      m.geometry = m.geometry.clone();
      m.geometry.setIndex(out);
    });
  keep(seat, false);
  keep(base, true);
  // the gas column sits in the middle of the star base: the seat turns about it
  const mid = new Box3().setFromObject(base).getCenter(new Vector3());
  const axis = new Vector3(mid.x, 0, mid.z);
  // the model's backrest points 45° off to the side; turn it about the column so it sits square behind him, facing the desk
  for (const part of [base, seat]) {
    part.rotation.y = CHAIR_TURN;
    part.position.sub(axis).applyAxisAngle(UP, CHAIR_TURN).add(axis);
  }
  return { base, seat, axis };
}

/** The chair and the guide on it: seat and guide swivel together, the base stays put. */
function SeatedGuide() {
  const model = useGLTF(ASSETS.chair).scene;
  const chair = useMemo(() => splitChair(model), [model]);
  useEffect(() => () => [chair.base, chair.seat].forEach((r) => r.traverse((o) => (o as Mesh).isMesh && (o as Mesh).geometry.dispose())), [chair]);
  const swivel = useRef<Group>(null);
  useFrame(() => {
    if (swivel.current) swivel.current.rotation.y = SWIVEL * greeting();
  });
  return (
    <group position={SEAT.pivot}>
      <primitive object={chair.base} />
      <group ref={swivel} position={chair.axis}>
        <group position={chair.axis.clone().negate()}>
        <primitive object={chair.seat} />
        <Guide state={roomGuide} position={[0, SEAT.hipDrop, -0.015]} rotation-y={Math.PI} onClick={(e) => { e.stopPropagation(); guest.wavedAt = performance.now(); }} />
        </group>
      </group>
    </group>
  );
}
const roomGuide = (): GuideState => {
  const b = roomBeat();
  const greet = greeting();
  const clickWave = Math.max(0, 1 - (performance.now() - guest.wavedAt) / 2000);
  // wave once the swivel has him facing you, done before he turns back; talk eases off while the hand is up
  const end = STEPS.greet[1];
  const wave = Math.max(smooth(0.7, 1.0, b) * (1 - smooth(end - 1.0, end - 0.7, b)), clickWave);
  return {
    pose: greet > 0.5 ? 'sitRelaxed' : 'sit',
    look: 0.15 * greet,
    wave,
    talk: Math.max(greet * (1 - 0.7 * wave), roomLaunch.speaking ? 0.5 : 0),
    type: greet > 0.2 ? 0 : typing(b),
    // at the desk his wrists go to the keys (eased off as he swivels round; the waving hand lets go)
    reach: wrists.ready ? { left: wrists.left, right: wrists.right, leftAmount: 1 - smooth(0, 0.35, greet), rightAmount: (1 - smooth(0, 0.35, greet)) * (1 - wave) } : undefined,
    opacity: journey.ret > 0 ? smooth(0.35, 0.55, 1 - journey.cam) : 1 - smooth(STEPS.dive[0] + 0.2, STEPS.dive[0] + 1.2, b),
  };
};

export const LID_OPEN = -Math.PI / 2 - 0.28; // GLB stores the lid upright (-90°); lean it back a little more
const LID_CLOSED = 0; // flat over the keyboard

/** Where the open screen sits in world space; the camera rig flies into it. Filled once the laptop loads. */
export const screenAnchor = { ready: false, center: new Vector3(), normal: new Vector3(0, 0, 1) };

const LAPTOP_THEME: TerminalTheme = {
  bg: '#040b16',
  bar: '#0b1626',
  title: 'sangram@frontier: ~/frontier — zsh',
  prompt: '~/frontier $ ',
  px: 34,
  colors: { cmd: '#eafdff', out: '#7fd8ff', ok: '#7dffb2', dim: '#4f6d8c', head: '#eafdff' },
};

/** The laptop's terminal: npm run dev, then build and push, then the launch, each typed in its own step. */
function useTerminalTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 680;
    const g = canvas.getContext('2d')!;
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    let last = '';
    const draw = (b: number) => {
      const acts = (['dev', 'build', 'success'] as const).map((st) => typed(LAPTOP[st], stepProgress(st, b)));
      const view = { lines: acts.flatMap((a) => a.lines), typing: acts.some((a) => a.typing), cursor: Math.floor(performance.now() / 530) % 2 === 0 };
      const key = JSON.stringify(view);
      if (key === last) return;
      last = key;
      drawTerminal(g, canvas.width, canvas.height, LAPTOP_THEME, view);
      tex.needsUpdate = true;
    };
    draw(0);
    return { tex, draw };
  }, []);
}

/** When the laptop switches from the terminal to the live city view (after "launching journey..."). */
const PREVIEW_AT = STEPS.success[0] + 1.2;
/**
 * What the laptop shows at the launch when there is no city to preview (pages without the ride, like /launch,
 * put their own first frame here so the dive lands on the same picture).
 */
import { roomLaunch } from './roomLaunch';
export { roomLaunch };
/** Key widths per row (in key units); the space-bar row last. Every row is stretched to the keyboard's full width. */
const KEY_ROWS = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1, 1, 1.5],
];
/** The backlight glows with the laptop's screen (journey.glow); the caps' own material is lit by the room. */
export const keyGlow = new MeshStandardMaterial({ color: '#000000', emissive: '#ff9a4a', emissiveIntensity: 0, roughness: 1 });

/**
 * The laptop model's deck is plain, so its keyboard is built here: a dark recessed well, a warm backlight under it
 * and one rounded cap per key (a single instanced mesh), w x depth metres, top face facing +y, centred on the origin.
 */
function buildKeys(w: number, depth: number) {
  const g = new Group();
  g.name = 'laptopKeys';
  const well = new Mesh(new PlaneGeometry(w * 1.02, depth * 1.06).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#060607', roughness: 0.9 }));
  const glow = new Mesh(new PlaneGeometry(w * 0.99, depth).rotateX(-Math.PI / 2), keyGlow);
  glow.position.y = 0.0003;
  const rowH = depth / KEY_ROWS.length;
  const capH = 0.0028;
  const caps = new InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.18), new MeshStandardMaterial({ color: '#232226', roughness: 0.55, metalness: 0.15 }), KEY_ROWS.flat().length);
  const m = new Matrix4();
  let n = 0;
  KEY_ROWS.forEach((row, r) => {
    const unit = w / row.reduce((a, b) => a + b, 0);
    const fn = r === 0 ? 0.62 : 1; // the function row is half height, as on a real laptop
    let x = -w / 2;
    row.forEach((k) => {
      const kw = k * unit;
      const z = -depth / 2 + rowH * (r + 0.5) + (r === 0 ? rowH * 0.19 : 0);
      m.compose(new Vector3(x + kw / 2, capH / 2 + 0.0006, z), new Quaternion(), new Vector3(kw - unit * 0.16, capH, rowH * fn - unit * 0.16));
      caps.setMatrixAt(n++, m);
      x += kw;
    });
  });
  g.add(well, glow, caps);
  return g;
}

/** Typing wrists: half the gap between them (m) and their height over the deck. */
const WRIST = { spread: 0.085, lift: 0.03 };

export function LaptopScene() {
  const laptop = useGLTF(ASSETS.laptop);
  const root = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const { tex, draw } = useTerminalTexture();
  const screenMat = useMemo(() => new MeshBasicMaterial({ map: tex, toneMapped: false }), [tex]);

  const { laptopScene, lid } = useMemo(() => {
    const s = laptop.scene.clone();
    let lidNode: Object3D | undefined;
    s.traverse((o) => {
      if (o.name === LAPTOP_PARTS.lid) lidNode = o;
      const m = o as Mesh;
      if (m.isMesh && !Array.isArray(m.material) && m.material.name === LAPTOP_PARTS.screenMaterial) {
        m.geometry = m.geometry.clone();
        planarUV(m.geometry);
        m.material = screenMat;
      }
    });
    if (!lidNode) console.warn(`[frontier] laptop has no "${LAPTOP_PARTS.lid}" node; lid will not animate`);
    const box = new Box3().setFromObject(s);
    s.position.set(-(box.min.x + box.max.x) / 2, DESK_HEIGHT - box.min.y, 0.13 - (box.min.z + box.max.z) / 2);
    // the keys, laid flat on the deck: centred, a little in front of the hinge (under the guide's fingers), a palm rest left in front
    s.updateMatrixWorld(true);
    let deck: Mesh | undefined;
    s.traverse((o) => { if ((o as Mesh).isMesh && ((o as Mesh).material as MeshStandardMaterial).name === LAPTOP_PARTS.deckMaterial) deck = o as Mesh; });
    if (deck) {
      const d = new Box3().setFromObject(deck);
      const w = (d.max.x - d.min.x) * 0.86;
      const depth = (d.max.z - d.min.z) * 0.4;
      const keys = buildKeys(w, depth);
      keys.position.set((d.min.x + d.max.x) / 2, d.max.y + 0.0004, d.min.z + 0.05 + depth / 2);
      s.worldToLocal(keys.position);
      s.add(keys);
      // his wrists: on the palm rest just in front of the keys, a hand's width either side of centre (he faces -z,
      // so his left is world -x)
      const cx = (d.min.x + d.max.x) / 2;
      const wz = d.min.z + 0.05 + depth + 0.035;
      wrists.left.set(cx - WRIST.spread, d.max.y + WRIST.lift, wz);
      wrists.right.set(cx + WRIST.spread, d.max.y + WRIST.lift, wz);
      wrists.ready = true;
    }
    return { laptopScene: s, lid: lidNode };
  }, [laptop.scene, screenMat]);

  // measure the open screen once so the camera knows where to dive
  useEffect(() => {
    if (!lid || !root.current) return;
    lid.rotation.x = LID_OPEN;
    root.current.updateMatrixWorld(true);
    let screen: Mesh | undefined;
    lid.traverse((o) => { if ((o as Mesh).material === screenMat) screen = o as Mesh; });
    if (screen) new Box3().setFromObject(screen).getCenter(screenAnchor.center);
    const lean = -LID_OPEN - Math.PI / 2;
    screenAnchor.normal.set(0, Math.sin(lean), Math.cos(lean));
    screenAnchor.ready = true;
    lid.rotation.x = LID_CLOSED;
    return () => { screenAnchor.ready = false; };
  }, [lid, screenMat]);

  useFrame(() => {
    const visible = inRoom();
    if (root.current) root.current.visible = visible;
    if (!visible) return;
    if (lid) lid.rotation.x = LID_CLOSED + (LID_OPEN - LID_CLOSED) * journey.lid;
    const b = roomBeat();
    // typing follows scroll, so scrolling back un-types it; on the way back out everything stays written
    draw(b);
    // BUILD SUCCESS: the terminal gives way to the live city, with a bright pulse at the switch
    const live = journey.ret === 0 && b >= PREVIEW_AT;
    // on the way back out, a page's own screen (/portfolio's end card) stays up; otherwise the terminal
    const map = live ? (roomLaunch.screen ?? tex) : journey.ret > 0 && roomLaunch.screen ? roomLaunch.screen : tex;
    if (screenMat.map !== map) screenMat.map = map;
    const pulse = live ? 1.8 * (1 - smooth(PREVIEW_AT, PREVIEW_AT + 0.35, b)) : 0;
    screenMat.color.setScalar(0.04 + 0.96 * journey.glow + pulse);
    if (light.current) light.current.intensity = journey.glow * 1.6;
    keyGlow.emissiveIntensity = journey.glow * 0.5; // the backlight wakes and sleeps with the screen
  });

  return (
    <group ref={root}>
      <Safe name="DeskSetup">
        <DeskSetup />
      </Safe>
      <RoomShell />
      <Safe name="Guide">
        <SeatedGuide />
      </Safe>
      <pointLight ref={light} position={[0, DESK_HEIGHT + 0.25, 0.45]} distance={3} color="#4cc9ff" intensity={0} />
      <primitive object={laptopScene} />
    </group>
  );
}

useGLTF.preload(ASSETS.laptop);
useGLTF.preload(ASSETS.chair);
