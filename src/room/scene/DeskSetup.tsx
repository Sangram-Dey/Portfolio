import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, useGLTF } from '@react-three/drei';
import { AdditiveBlending, type AmbientLight, Box3, CanvasTexture, Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, SpotLight, SRGBColorSpace, Vector3 } from 'three';
import { ASSETS, WORKSPACE } from '../config/assets';
import { journey } from '../animation/timeline';
import { useParts } from '../utils/mergeByMaterial';
import { logScreen, monitorScreen, phoneScreen, planarUV } from './Screens';
import { roomLaunch } from './LaptopScene'; // read only inside the frame loop, so the circular import is safe

/** Desktop surface height of the workspace pack (it is modelled in metres). */
export const DESK_HEIGHT = 0.94;
const WALL_Z = -0.78;

/** The portrait monitor on the left: where it stands and which way its screen faces. */
const LEFT = { pos: [-0.68, DESK_HEIGHT + 0.47, -0.36] as [number, number, number], yaw: 0.5 };
/** Where the two desk monitors' screens are (world space), for the camera to visit; the main one is filled once the pack loads. */
export const deskAnchors = {
  left: new Vector3(...LEFT.pos),
  leftNormal: new Vector3(Math.sin(LEFT.yaw), 0, Math.cos(LEFT.yaw)),
  main: new Vector3(0.3, DESK_HEIGHT + 0.4, -0.45),
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth01 = (v: number) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};
/** Boot progress → 0..1 for one stage of the power-on sequence. */
const stage = (from: number, len: number) => clamp01((journey.boot - from) / len);
/** Item i of n during a power-down (v: 1 → 0): the last item goes dark first, item 0 last, each in its own slot. */
const inTurn = (v: number, i: number, n: number) => clamp01(v * n - i);

/** Drop the triangles of `m` whose centre lies inside any of `boxes` (world space); its geometry is cloned first. */
function cutInside(m: Mesh, boxes: Box3[]) {
  const g = m.geometry;
  if (!g.index || !boxes.length) return;
  const pos = g.attributes.position;
  const idx = g.index;
  const v = new Vector3();
  const c = new Vector3();
  const keep: number[] = [];
  for (let t = 0; t < idx.count; t += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(m.matrixWorld));
    c.divideScalar(3);
    if (!boxes.some((b) => b.containsPoint(c))) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
  }
  if (keep.length === idx.count) return;
  m.geometry = g.clone();
  m.geometry.setIndex(keep);
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const glowTex = () =>
  canvasTexture(256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.4, 'rgba(255,255,255,0.3)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  });

/**
 * The room around the laptop: the workspace pack (desk, monitor, PC, phone, cables) plus a portrait
 * monitor, wall shelf, warm lamp and RGB bias lighting. Starts dark; journey.boot (0→1, played on the
 * visitor's click) powers it on in stages.
 */
export function DeskSetup() {
  const { scene } = useGLTF(ASSETS.workspace);
  const mug = useParts(ASSETS.mug, 0.11);

  // place the pack: 1:1 scale, its monitor centred behind our laptop; hide the parts our laptop replaces
  const { pack, screen, glowing, phoneScreen: phoneMesh, monitorPanel } = useMemo(() => {
    const s = scene.clone();
    s.position.set(...WORKSPACE.offset);
    s.updateMatrixWorld(true);
    const gone: Box3[] = [];
    s.traverse((o) => {
      if (!WORKSPACE.hide.includes(o.name) && !WORKSPACE.hide.includes((o as Mesh).isMesh ? ((o as Mesh).material as MeshStandardMaterial).name : '')) return;
      o.visible = false;
      gone.push(new Box3().setFromObject(o).expandByScalar(0.01));
    });
    // the optimiser merged small parts into shared palette meshes, so a hidden part can leave pieces behind there
    // (the keyboard's keycaps floated over our laptop): cut every triangle that sits inside a hidden part
    s.traverse((o) => { if ((o as Mesh).isMesh && o.visible) cutInside(o as Mesh, gone); });
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) m.castShadow = m.receiveShadow = false;
    });
    // the monitor panel: the biggest mesh carrying a glowing (emissive) texture, i.e. its wallpaper
    // (node names don't survive the optimiser's flattening, so find it by what it is)
    const lit: Box3[] = [];
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && (m.material as MeshStandardMaterial)?.emissiveMap) lit.push(new Box3().setFromObject(m));
    });
    const face = (b: Box3) => (b.max.x - b.min.x) * (b.max.y - b.min.y);
    const panel = lit.sort((a, b) => face(b) - face(a))[0] ?? null;
    // the pack's own glowing parts (monitor wallpaper, PC lights): cloned so the boot can dim them
    const glowing: MeshStandardMaterial[] = [];
    s.traverse((o) => {
      const m = o as Mesh;
      const mat = m.material as MeshStandardMaterial;
      if (!m.isMesh || !mat?.emissiveMap) return;
      m.material = mat.clone();
      glowing.push(m.material as MeshStandardMaterial);
    });
    // the pack's phone (on its stand): its screen face, for the live clock
    // the phone's screen (found by material: the optimiser dropped the node names); it gets the live clock
    let phoneScreen: Mesh | undefined;
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && (m.material as MeshStandardMaterial)?.name === 'Phone_Screen_Final') phoneScreen = m;
    });
    if (phoneScreen) {
      phoneScreen.geometry = phoneScreen.geometry.clone();
      planarUV(phoneScreen.geometry, true); // the phone mesh's long axis runs top-to-bottom the other way from the laptop's
    }
    // the monitor's own panel (tilted back with the stand): its live screen is drawn on it, so it sits exactly inside the bezel
    let monitorPanel: Mesh | undefined;
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && (m.material as MeshStandardMaterial)?.name === 'Screen_Final') monitorPanel = m;
    });
    if (monitorPanel) {
      const g = (monitorPanel.geometry = monitorPanel.geometry.clone());
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) g.attributes.uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y));
      g.attributes.uv.needsUpdate = true;
    }
    return { pack: s, screen: panel, glowing, phoneScreen, monitorPanel };
  }, [scene]);

  // live screens: portrait = green log, main = about card then the CI/CD run, phone = clock (each redraws only on change)
  const live = useMemo(() => [logScreen(), monitorScreen(), phoneScreen()], []);
  const screens = useMemo(() => live.map((s) => new MeshBasicMaterial({ map: s.texture, toneMapped: false, color: 0x000000 })), [live]);
  if (phoneMesh) phoneMesh.material = screens[2];
  if (monitorPanel) monitorPanel.material = screens[1];
  const glow = useMemo(glowTex, []);
  const rgbMats = useMemo(() => [0, 1, 2, 3].map(() => new MeshBasicMaterial({ color: 0x000000, toneMapped: false })), []);
  const glowMats = useMemo(() => [0, 1].map(() => new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false })), [glow]);
  const standby = useMemo(() => new MeshStandardMaterial({ color: '#000', emissive: new Color('#ff3b3b'), emissiveIntensity: 0 }), []);
  const rgbLights = useRef<(PointLight | null)[]>([]);
  const lamp = useRef<SpotLight>(null);
  const fill = useRef<PointLight>(null);
  const color = useMemo(() => new Color(), []);

  const world = useThree((st) => st.scene);
  const ambient = useRef<AmbientLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // the room's background light: on /portfolio it rises with the power-on and sinks through the power-down,
    // smoothly, so the loop starts and ends in full dark (elsewhere it simply stays on)
    const pwr = roomLaunch.power;
    const amb = !roomLaunch.dark ? 1 : pwr ? smooth01(pwr.lights) : stage(0, 0.4);
    roomLaunch.ambience = amb;
    world.environmentIntensity = amb;
    if (ambient.current) ambient.current.intensity = 0.04 * amb;
    standby.emissiveIntensity = stage(0, 0.12) * 3 * (1 - stage(0.45, 0.2));
    // RGB sweeps on strip by strip, then slowly cycles hue (kept soft: it should tint the room, not flood it)
    const pw = roomLaunch.power;
    const rgbN = rgbMats.length + 1; // the strips, then the lamp (slot 0) last
    rgbMats.forEach((m, i) => {
      const on = stage(0.15 + i * 0.06, 0.15) * (pw ? inTurn(pw.lights, i + 1, rgbN) : 1);
      if (roomLaunch.warm) color.setHSL(0.055 + 0.055 * Math.sin(t * 0.25 + i * 1.3), 0.85, 0.55);
      else color.setHSL((t * 0.05 + i * 0.22) % 1, 0.9, 0.55);
      m.color.copy(color).multiplyScalar(on * 1.4);
      const l = rgbLights.current[i];
      if (l) {
        l.color.copy(color);
        l.intensity = on * (i === 0 ? 1.6 : 0.8);
      }
      if (i < glowMats.length) {
        glowMats[i].color.copy(color);
        glowMats[i].opacity = on * 0.45;
      }
    });
    // screens flicker on, then hold
    const flick = (s: number, i: number) => s * (s > 0 && s < 1 ? (Math.sin(t * 90 + i * 7) > 0.2 ? 1 : 0.15) : 1);
    screens.forEach((m, i) => m.color.setScalar(flick(stage(0.45 + i * 0.06, 0.2) * (pw ? inTurn(pw.screens, i + 1, screens.length + 1) : 1), i) * 0.9));
    const panel = stage(0.5, 0.2) * (pw ? inTurn(pw.screens, 0, screens.length + 1) : 1); // the monitor wallpaper goes last
    live.forEach((s) => s.redraw());
    glowing.forEach((m) => {
      m.emissiveIntensity = flick(panel, 2);
      m.color.setScalar(0.15 + 0.85 * panel); // a powered-off panel is dark, not wallpaper
    });
    const warm = stage(0.7, 0.3) * (pw ? inTurn(pw.lights, 0, rgbN) : 1);
    if (lamp.current) lamp.current.intensity = warm * 14;
    if (fill.current) fill.current.intensity = 0.4 * amb + warm * 1.2;
  });

  const top = DESK_HEIGHT;
  const mon = screen && !screen.isEmpty() ? screen : null;
  const monSize = mon?.getSize(new Vector3());
  const monCenter = mon?.getCenter(new Vector3());
  if (mon && monCenter) deskAnchors.main.set(monCenter.x, monCenter.y, mon.max.z + 0.004);

  return (
    <group>
      {/* soft studio reflections for the glossy laptop, monitor and desk (rendered locally, no HDR download) */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.2} color="#ffd8b0" position={[2, 3, 2]} scale={[3, 2, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#7a6bff" position={[-3, 2, -1]} scale={[3, 2, 1]} />
        <Lightformer form="ring" intensity={0.6} color="#2fd6ff" position={[0, 4, 0]} scale={2} />
      </Environment>
      <ambientLight ref={ambient} intensity={0.04} />
      <pointLight ref={fill} position={[0.4, 2.2, 2]} distance={6} color="#ffd2a1" intensity={0.4} />
      <spotLight ref={lamp} position={[1.6, 2.8, 0.8]} angle={0.8} penumbra={1} distance={7} decay={1.6} color="#ffb766" intensity={0} />

      {/* room */}
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#17120e" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.6, WALL_Z]}>
        <planeGeometry args={[8, 3.4]} />
        <meshStandardMaterial color="#8f8170" roughness={0.95} />
      </mesh>

      <primitive object={pack} />
      <ContactShadows position={[0.2, top + 0.002, -0.15]} scale={[2.6, 1.2]} far={0.6} blur={2.2} opacity={0.65} frames={1} resolution={512} />

      {/* the pack monitor's screen, lit by the boot */}
      {mon && monSize && monCenter && (
        <>
          <mesh position={[monCenter.x, monCenter.y, mon.min.z - 0.01]} material={rgbMats[0]}>
            <boxGeometry args={[monSize.x * 0.9, monSize.y * 0.85, 0.005]} />
          </mesh>
          <mesh position={[monCenter.x, monCenter.y + 0.05, WALL_Z + 0.01]} material={glowMats[0]}>
            <planeGeometry args={[2.2, 1.5]} />
          </mesh>
          <pointLight ref={(l) => { rgbLights.current[0] = l; }} position={[monCenter.x, monCenter.y, mon.min.z - 0.2]} distance={2.2} intensity={0} />
          <mesh position={[mon.max.x - 0.03, mon.min.y + 0.01, mon.max.z + 0.003]} material={standby}>
            <sphereGeometry args={[0.003, 8, 8]} />
          </mesh>
        </>
      )}

      {/* portrait monitor on the left, angled in */}
      <group position={LEFT.pos} rotation-y={LEFT.yaw}>
        <mesh>
          <boxGeometry args={[0.36, 0.62, 0.025]} />
          <meshStandardMaterial color="#0c0d10" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.0131]} material={screens[0]}>
          <planeGeometry args={[0.34, 0.6]} />
        </mesh>
        <mesh position={[0, 0, -0.016]} material={rgbMats[2]}>
          <boxGeometry args={[0.3, 0.54, 0.004]} />
        </mesh>
        <mesh position={[0, -0.39, -0.05]}>
          <boxGeometry args={[0.04, 0.18, 0.03]} />
          <meshStandardMaterial color="#1a1b20" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.47, -0.05]}>
          <boxGeometry args={[0.22, 0.01, 0.16]} />
          <meshStandardMaterial color="#1a1b20" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
      <mesh position={[-0.95, top + 0.45, WALL_Z + 0.01]} material={glowMats[1]}>
        <planeGeometry args={[1.1, 1.4]} />
      </mesh>
      <pointLight ref={(l) => { rgbLights.current[2] = l; }} position={[-0.85, top + 0.45, -0.6]} distance={1.6} intensity={0} />

      {/* RGB strip under the desk's front edge */}
      <mesh position={[0.29, top - 0.05, 0.31]} material={rgbMats[1]}>
        <boxGeometry args={[2.2, 0.008, 0.008]} />
      </mesh>
      <pointLight ref={(l) => { rgbLights.current[1] = l; }} position={[0.29, top - 0.2, 0.5]} distance={1.4} intensity={0} />

      {/* wall shelf with a few collectibles and an RGB strip underneath */}
      <group position={[1.05, 2.08, WALL_Z + 0.14]}>
        <mesh>
          <boxGeometry args={[0.8, 0.025, 0.26]} />
          <meshStandardMaterial color="#c9b89a" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.0125, 0.12]} material={rgbMats[3]}>
          <boxGeometry args={[0.78, 0.008, 0.01]} />
        </mesh>
        {[[-0.25, 0.09, '#222'], [-0.05, 0.06, '#d4a23a'], [0.15, 0.11, '#e9e2d4'], [0.3, 0.05, '#c0392b']].map(([x, sz, c]) => (
          <mesh key={String(x)} position={[x as number, 0.0125 + (sz as number) / 2, 0]}>
            <boxGeometry args={[sz as number, sz as number, sz as number]} />
            <meshStandardMaterial color={c as string} roughness={0.6} />
          </mesh>
        ))}
        <pointLight ref={(l) => { rgbLights.current[3] = l; }} position={[0, -0.1, 0.15]} distance={1.2} intensity={0} />
      </group>

      {/* mug and a mouse on a dark pad, right of the laptop */}
      {mug.map((p, i) => (
        <mesh key={i} geometry={p.geometry} material={p.material} position={[-0.42, top, 0.02]} rotation-y={0.5} />
      ))}
      <mesh position={[0.6, top + 0.002, 0.12]}>
        <boxGeometry args={[0.42, 0.004, 0.3]} />
        <meshStandardMaterial color="#121619" roughness={0.8} />
      </mesh>
      <mesh position={[0.66, top + 0.018, 0.13]} scale={[0.032, 0.018, 0.058]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#e8e6e1" roughness={0.35} />
      </mesh>
    </group>
  );
}

useGLTF.preload(ASSETS.workspace);
useGLTF.preload(ASSETS.mug);
