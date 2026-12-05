import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Color, Fog, type Material, type Mesh, Object3D, Vector3, type Group, type PerspectiveCamera, Texture, WebGLRenderTarget } from 'three';
import { journey } from '../room/animation/timeline';
import { CameraRig, type ShoulderShots } from '../room/camera/CameraRig';
import { LaptopScene, roomLaunch, screenAnchor } from '../room/scene/LaptopScene';
import { branchPhase, cameraFor, film, inStage, roomState, sectionOf, STAGE_AT, visualSide, wipeOrigin } from './film';
import { ProjectShow } from './ProjectShow';
import { HeroFlame } from './Plasma';
import { endScreen, heroScreen } from './glow';

/** Integrated / mobile GPUs (Intel UHD and Iris, Mali, Adreno, PowerVR): the glow pass costs them too much. */
function weakGpu() {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    return /intel|mali|adreno|powervr|swiftshader|llvmpipe/i.test(name);
  } catch {
    return false;
  }
}

const IDLE_FPS = 30;
/** How long after the last scroll or drag the scene keeps drawing at full rate (covers the scroll scrub's lag). */
const ACTIVE_MS = 2500;

/**
 * Frame pacing: full frame rate while you scroll, drag, or the boot plays; ~30 fps when nothing is moving but
 * the ambient loops (RGB, clocks, breathing), so an idle page doesn't keep the laptop fan at full speed.
 */
function Pacer() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let lastInput = performance.now();
    let lastFrame = 0;
    let raf = 0;
    const poke = () => { lastInput = performance.now(); };
    const tick = (now: number) => {
      const active = now - lastInput < ACTIVE_MS || journey.boot < 1;
      if (active || now - lastFrame >= 1000 / IDLE_FPS - 2) {
        lastFrame = now;
        invalidate();
      }
      raf = requestAnimationFrame(tick);
    };
    const events = ['scroll', 'wheel', 'pointermove', 'pointerdown', 'keydown', 'touchmove'] as const;
    events.forEach((e) => addEventListener(e, poke, { passive: true }));
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      events.forEach((e) => removeEventListener(e, poke));
    };
  }, [invalidate]);
  return null;
}

const screens: { hero: Texture | null; end: Texture | null } = { hero: null, end: null };
/**
 * Once everything has loaded, compile every material and upload every texture in the scene, the hidden parts too
 * (the skills dial, its plates, the project windows), so the first time each appears doesn't stall a frame
 * mid-scroll. The room and the stage are warmed one at a time with the other hidden: shader variants depend on the
 * lights in view and the fog, and only one of the two is ever shown. Everything is put back as it was in the same call.
 */
function Warmup() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const textures = new Set<Texture>();
    const offscreen = new WebGLRenderTarget(1, 1);
    const fog = scene.fog;
    const modes = scene.children.slice();
    const was = new Map(modes.map((o) => [o, o.visible]));
    for (const mode of modes) {
      const hidden: Object3D[] = [];
      modes.forEach((o) => { o.visible = o === mode; });
      mode.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
        const mats = (o as Mesh).material;
        for (const m of (Array.isArray(mats) ? mats : mats ? [mats] : []) as (Material & Record<string, unknown>)[]) {
          for (const v of Object.values(m)) if (v instanceof Texture) textures.add(v);
          const uniforms = m.uniforms as Record<string, { value: unknown }> | undefined;
          if (uniforms) for (const u of Object.values(uniforms)) if (u.value instanceof Texture) textures.add(u.value);
        }
      });
      try {
        // as it will draw: with the room's fog in the room, none on the stage (Atmosphere), and both straight to the
        // screen and into the effects' off-screen buffer (linear colour, no tone mapping); each is its own variant
        scene.fog = mode.position.equals(STAGE_AT) ? null : ROOM.fog;
        const before = gl.getRenderTarget();
        for (const target of [null, offscreen]) {
          gl.setRenderTarget(target);
          gl.compile(scene, camera);
        }
        gl.setRenderTarget(before);
      } finally {
        hidden.forEach((o) => { o.visible = false; });
        scene.fog = fog;
      }
    }
    modes.forEach((o) => { o.visible = was.get(o)!; });
    textures.forEach((t) => gl.initTexture(t));
    offscreen.dispose();
  }, [gl, scene, camera]);
  return null;
}

/** Writes the page beat into the room's own journey values (as /launch's timeline would), before anything reads them. */
function Driver() {
  useEffect(() => {
    // the room as /launch has it: warm RGB; after BUILD SUCCESS the laptop shows the hero we dive into
    roomLaunch.warm = true;
    roomLaunch.typeCard = true;
    roomLaunch.dark = true;
    screens.hero = heroScreen();
    screens.end = endScreen();
    return () => {
      screens.hero?.dispose();
      screens.end?.dispose();
      screens.hero = screens.end = null;
      roomLaunch.screen = null;
      roomLaunch.power = null;
      roomLaunch.warm = false;
      roomLaunch.typeCard = false;
      roomLaunch.dark = false;
      roomLaunch.ambience = 1;
    };
  }, []);
  useFrame(() => {
    const r = roomState(film.beat);
    journey.world = r.world;
    journey.ret = r.ret;
    journey.cam = r.cam;
    journey.lid = r.lid;
    journey.glow = r.glow;
    roomLaunch.power = r.power;
    roomLaunch.screen = r.ret > 0 ? screens.end : screens.hero; // swapped behind the bloom on the way out
    if (r.boot !== null) journey.boot = r.boot; // otherwise the boot is the page's (it plays on load and on loop)
  }, -2);
  return null;
}

const pos = new Vector3();
const look = new Vector3();
const smoothLook = new Vector3();
const ndc = new Vector3();

/** The stage camera (the room's camera is /launch's CameraRig). In the room it tracks the laptop screen for the bloom. */
function StageCamera() {
  useFrame(({ camera, pointer, size }, dt) => {
    if (!inStage(film.beat)) {
      if (screenAnchor.ready) {
        ndc.copy(screenAnchor.center).project(camera);
        wipeOrigin.x = ((ndc.x + 1) / 2) * size.width;
        wipeOrigin.y = ((1 - ndc.y) / 2) * size.height;
      }
      return;
    }
    cameraFor(film.beat, pos, look);
    // portrait screens: a skill branch sits centred in the top half (the text panel takes the bottom), not on a third
    const { active } = branchPhase(film.beat);
    if (size.width < size.height && sectionOf(film.beat) === 'stack' && active >= 0) {
      const back = 0.12 * visualSide(`branch${active}`);
      pos.x += back;
      look.x += back;
      pos.y -= 0.1;
      look.y -= 0.1;
      pos.z += 0.3;
    }
    pos.add(STAGE_AT);
    look.add(STAGE_AT);
    pos.x += pointer.x * 0.02;
    pos.y += pointer.y * 0.01;
    const snap = camera.position.distanceTo(pos) > 30; // the swap behind the bloom
    const k = snap ? 1 : 1 - Math.exp(-dt * 5);
    camera.position.lerp(pos, k);
    if (snap) smoothLook.copy(look);
    else smoothLook.lerp(look, k);
    camera.lookAt(smoothLook);
  }, -1);
  return null;
}

/** /launch's over-the-shoulder shots, a little higher and further right so the guide's head clears the laptop screen. */
const SHOTS: ShoulderShots = { shoulder: [0.62, 0.45, 1.15], shoulderClose: [0.42, 0.32, 0.82] };

const ROOM = { bg: new Color('#0a0705'), fog: new Fog('#0a0705', 4, 14) };
/** The room keeps /launch's warm dark sky and fog; the stage is transparent, so the page's giant word can show behind. */
function Atmosphere() {
  useFrame(({ scene }) => {
    const room = !inStage(film.beat);
    scene.background = room ? ROOM.bg : null;
    scene.fog = room ? ROOM.fog : null;
  });
  return null;
}

/** /launch's room lens, then the showcase's tighter product lens; wider on portrait screens. */
function Lens() {
  useFrame(({ camera, size }) => {
    const cam = camera as PerspectiveCamera;
    const aspect = size.width / size.height;
    const fov = inStage(film.beat) ? (aspect < 0.8 ? 50 : aspect < 1.2 ? 40 : 32) : aspect < 0.8 ? 66 : aspect < 1.2 ? 52 : 40;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  });
  return null;
}

/** The stage: each project window on the side opposite its text (the flame, bursting open, carries the skills). */
function Stage() {
  const root = useRef<Group>(null);
  const narrow = useThree((s) => s.size.width / s.size.height < 1);
  const target = useMemo(() => new Object3D(), []);
  useFrame(() => {
    if (root.current) root.current.visible = inStage(film.beat);
  });
  return (
    <group ref={root} position={STAGE_AT} visible={false}>
      <primitive object={target} />
      <ambientLight intensity={0.15} />
      <directionalLight position={[-1.5, 2.2, 1.6]} intensity={2.4} color="#ffe2c2" target={target} />
      <pointLight position={[1.2, 0.8, -0.9]} intensity={5} distance={4} color="#f0a830" />
      <ProjectShow narrow={narrow} />
      <HeroFlame narrow={narrow} />
    </group>
  );
}

/** /portfolio's 3D: /launch's coding room at the origin and the showcase stage far away, one shown at a time. */
function PortfolioCanvas() {
  const mobile = typeof innerWidth !== 'undefined' && innerWidth < 768;
  const max = Math.min(mobile ? 1.25 : 1.75, typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1);
  const [dpr, setDpr] = useState(max);
  const [effects, setEffects] = useState(() => !mobile && !weakGpu());
  return (
    <Canvas frameloop="demand" dpr={dpr} gl={{ alpha: true, antialias: !mobile, powerPreference: 'high-performance' }} camera={{ fov: 40, near: 0.01, far: 600, position: [1.2, 1.9, 2.4] }}>
      <Pacer />
      {/* steps down once and stays there: every resolution change clears the canvas for a frame, which flickers */}
      <PerformanceMonitor bounds={() => [24, 55]} onDecline={() => { setDpr(1); setEffects(false); }} />
      <Driver />
      <Lens />
      <Atmosphere />
      <CameraRig shots={SHOTS} />
      <StageCamera />
      <Suspense fallback={null}>
        <LaptopScene />
        <Stage />
        <Warmup />
      </Suspense>
      {effects && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.1} intensity={0.6} />
          <Vignette offset={0.32} darkness={0.5} />
        </EffectComposer>
      )}
    </Canvas>
  );
}

// memo: no props; the page re-renders as you scroll between sections, and the whole 3D tree must not re-render with it
export default memo(PortfolioCanvas);
