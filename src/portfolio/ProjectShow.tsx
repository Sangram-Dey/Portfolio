import { useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { PresentationControls, useTexture } from '@react-three/drei';
import { AdditiveBlending, CircleGeometry, CylinderGeometry, DoubleSide, type Group, LoadingManager, type Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, type ShaderMaterial, SRGBColorSpace, type Texture, TextureLoader } from 'three';
import { projects } from '../data/projects';
import { asset } from '../lib/asset';
import { prefersReducedMotion } from '../lib/capability';
import { film, inStage, projectPhase, screenAt, SPOTS, visualSide } from './film';
import { screensOf } from './content';
import { finePointer, useInteract } from './interact';
import { beamMat, GOLD, holoBar, holoFrame, holoMat, ringTex } from './hologram';

const BAR = 0.034;
const COLS = 4;
const ROWS = 3;
const SCREENS = projects.map(screensOf);

const prep = (t: Texture) => {
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

/** One piece of a project window: where it rests, and its material (each fades on its own); screen tiles are holograms. */
type Piece = { mesh: Mesh | null; rest: [number, number]; mat: MeshBasicMaterial | ShaderMaterial; geo: PlaneGeometry; screen: boolean };
const setOpacity = (m: MeshBasicMaterial | ShaderMaterial, o: number) => {
  if ('uniforms' in m && m.uniforms.opacity) m.uniforms.opacity.value = o;
  else m.opacity = o;
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const EMIT = 0.11; // how far below the window the projector stands

/**
 * The projects, as holograms: each one is a projected window cut into tiles, beamed up from a projector with HUD
 * rings turning behind it. Every project arrives the same way: the projector lights, then a scan line climbs
 * the window and projects it up out of the beam; it holds while its story is told, then collapses back down into
 * the projector as the next one arrives. A pure function of the page beat.
 * While it holds, scrolling flips through the project's real screens; on a mouse it tilts toward the pointer, can be
 * dragged round (springing back), and a click opens the screenshots full size.
 */
export function ProjectShow({ narrow }: { narrow: boolean }) {
  const W = narrow ? 0.42 : 0.5; // window width (m): as big as fits between the text column and the screen edge
  // the first screen of each project loads with the page; the rest load quietly afterwards (off the loading bar)
  const first = useTexture(SCREENS.map((s) => asset(s[0]))) as Texture[];
  const [more, setMore] = useState<Texture[][]>(() => SCREENS.map(() => []));
  useEffect(() => {
    first.forEach(prep);
    const loader = new TextureLoader(new LoadingManager());
    let live = true;
    const loaded: Texture[] = [];
    SCREENS.forEach((s, j) =>
      s.slice(1).forEach((url, i) =>
        loader.load(asset(url), (t) => {
          loaded.push(prep(t));
          if (live) setMore((m) => m.map((row, k) => (k === j ? Object.assign([...row], { [i]: t }) : row)));
          else t.dispose();
        }),
      ),
    );
    return () => {
      live = false;
      loaded.forEach((t) => t.dispose());
    };
  }, [first]);
  const tex = (j: number, i: number) => (i === 0 ? first[j] : more[j][i - 1]) ?? first[j];

  const groups = useRef<(Group | null)[]>([]);
  const tilts = useRef<(Group | null)[]>([]);
  const hovered = useRef(-1);
  const interactive = useMemo(() => finePointer() && !prefersReducedMotion(), []);

  const time = useMemo(() => ({ value: 0 }), []); // one clock for every hologram shader
  const rig = useMemo(() => {
    const beam = beamMat();
    beam.uniforms.uTime = time;
    const ring = ringTex();
    const add = (o: Partial<MeshBasicMaterial> = {}) => Object.assign(new MeshBasicMaterial({ color: GOLD, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, toneMapped: false }), o);
    return { beam, ring, ringMat: add({ map: ring }), ringMat2: add({ map: ring }), emitter: add(), emitterRing: add() };
  }, [time]);

  const sets = useMemo(
    () =>
      projects.map((p, j) => {
        const holo = (map: Texture) => {
          const m = holoMat(map);
          m.uniforms.uTime = time;
          return m;
        };
        const img = first[j].image as { width?: number; height?: number } | undefined;
        const H = W * ((img?.height ?? 10) / (img?.width ?? 16));
        const tw = W / COLS;
        const th = H / ROWS;
        const pieces: Piece[] = [];
        // the frame and the title bar travel as pieces too
        pieces.push({ mesh: null, rest: [0, BAR / 2], mat: new MeshBasicMaterial({ color: '#2a1206', transparent: true, side: DoubleSide, depthWrite: false }), geo: new PlaneGeometry(W + 0.012, H + BAR + 0.012), screen: false });
        pieces.push({ mesh: null, rest: [0, H / 2 + BAR / 2], mat: new MeshBasicMaterial({ map: holoBar(p.name, `${String(j + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`), transparent: true, toneMapped: false, side: DoubleSide, depthWrite: false }), geo: new PlaneGeometry(W, BAR), screen: false });
        for (let r = 0; r < ROWS; r++)
          for (let c = 0; c < COLS; c++) {
            const geo = new PlaneGeometry(tw, th);
            const uv = geo.attributes.uv;
            for (let k = 0; k < uv.count; k++) uv.setXY(k, (c + uv.getX(k)) / COLS, (ROWS - 1 - r + uv.getY(k)) / ROWS);
            pieces.push({ mesh: null, rest: [-W / 2 + tw * (c + 0.5), H / 2 - th * (r + 0.5)], mat: holo(first[j]), geo, screen: true }); // tiles flip and fold: both faces show
          }
        // the next screen fades in over the whole window while it holds
        const fade = { mesh: null as Mesh | null, mat: holo(first[j]), geo: new PlaneGeometry(W, H) };
        fade.mat.uniforms.uDown.value = 1;
        // the HUD: corner brackets and the stack readout over the window; below it, the projector's beam
        const hud = { frame: new MeshBasicMaterial({ map: holoFrame(p.techStack), transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, opacity: 0 }), frameGeo: new PlaneGeometry(W * 1.08, (H + BAR) * 1.1) };
        const beamGeo = new CylinderGeometry(W * 0.48, 0.022, EMIT, 40, 1, true);
        beamGeo.translate(0, EMIT / 2, 0);
        return { pieces, fade, hud, beamGeo, H };
      }),
    [first, time, W],
  );
  const parts = useMemo(() => ({ ring: new PlaneGeometry(1, 1), disc: new CircleGeometry(0.028, 40), discRing: new RingGeometry(0.04, 0.046, 48) }), []);
  useEffect(() => () => {
    Object.values(parts).forEach((g) => g.dispose());
    rig.ring.dispose();
    [rig.beam, rig.ringMat, rig.ringMat2, rig.emitter, rig.emitterRing].forEach((m) => m.dispose());
  }, [parts, rig]);
  useEffect(() => () => sets.forEach(({ pieces, fade, hud, beamGeo }) => {
    pieces.forEach((pc, k) => {
      if (k === 1) (pc.mat as MeshBasicMaterial).map?.dispose(); // the title bar's own texture (the screenshots belong to the loader cache)
      pc.mat.dispose();
      pc.geo.dispose();
    });
    fade.mat.dispose();
    fade.geo.dispose();
    hud.frame.map?.dispose();
    hud.frame.dispose();
    hud.frameGeo.dispose();
    beamGeo.dispose();
  }), [sets]);
  const rings = useRef<(Group | null)[]>([]);

  useFrame(({ pointer, clock }, dt) => {
    const b = film.beat;
    const live = inStage(b);
    time.value = clock.elapsedTime;
    let show = 0; // the strongest projector this frame (they share materials; one project is up at a time)
    projects.forEach((_, j) => {
      const g = groups.current[j];
      if (!g) return;
      const u = live ? projectPhase(j, b) : 1;
      g.visible = u < 0.999;
      if (!g.visible) return;
      const { cur, next, mix } = screenAt(j, b, SCREENS[j].length);
      const { pieces, fade } = sets[j];
      // one entrance for every project: projected up out of the beam, a scan line climbing the window; it
      // collapses back down into the projector on the way out. A soft eased build, so it never snaps.
      const lit = 1 - u;
      const build = lit * lit * (3 - 2 * lit);
      pieces.forEach((pc, k) => {
        if (!pc.mesh) return;
        pc.mesh.position.set(pc.rest[0], pc.rest[1], k === 0 ? -0.002 : 0);
        if (pc.screen) {
          const m = (pc.mat as ShaderMaterial).uniforms;
          m.map.value = tex(j, cur);
          m.uBuild.value = build;
          m.opacity.value = Math.min(1, lit * 3);
        } else setOpacity(pc.mat, k === 0 ? build * 0.4 : clamp01((build - 0.85) * 6.7)); // smoked-glass backing; the title bar once it is whole
      });
      // the next screen scans in from the top over the current one (when it completes, it becomes the current one)
      if (fade.mesh) {
        fade.mesh.visible = u < 0.01 && mix > 0.001;
        fade.mat.uniforms.map.value = tex(j, next);
        fade.mat.uniforms.uBuild.value = mix;
      }
      // the projector switches on first, the beam follows, the HUD locks on once the window is whole
      show = Math.max(show, clamp01(lit * 1.6));
      sets[j].hud.frame.opacity = clamp01((lit - 0.75) * 4) * (0.9 + 0.1 * Math.sin(time.value * 3));
      const ring = rings.current[j];
      if (ring) {
        ring.visible = lit > 0.05;
        ring.children[0].rotation.z = time.value * 0.15;
        ring.children[1].rotation.z = -time.value * 0.22;
        ring.scale.setScalar(0.7 + 0.3 * clamp01(lit * 1.4));
      }
      // a gentle lean toward the pointer while it is over the window
      const t = tilts.current[j];
      if (t) {
        const on = interactive && hovered.current === j && u < 0.05;
        const k = 1 - Math.exp(-dt * 6);
        t.rotation.x += ((on ? -pointer.y * 0.12 : 0) - t.rotation.x) * k;
        t.rotation.y += ((on ? pointer.x * 0.2 : 0) - t.rotation.y) * k;
      }
    });
    rig.emitter.opacity = show * 0.9;
    rig.emitterRing.opacity = show * 0.7;
    rig.beam.uniforms.opacity.value = clamp01(show * 1.3 - 0.3);
    rig.ringMat.opacity = rig.ringMat2.opacity = clamp01(show * 1.2 - 0.2) * 0.55;
  });

  // only a whole, settled window answers the pointer (the tiles of one that is forming or leaving don't)
  const ready = (j: number) => inStage(film.beat) && projectPhase(j, film.beat) < 0.05;
  const over = (j: number) => (e: ThreeEvent<PointerEvent>) => {
    if (!ready(j)) return;
    e.stopPropagation();
    hovered.current = j;
    if (!interactive) document.body.style.cursor = 'pointer';
  };
  const out = () => {
    hovered.current = -1;
    document.body.style.cursor = '';
  };
  const open = (j: number) => (e: ThreeEvent<MouseEvent>) => {
    if (!ready(j) || e.delta > 6) return; // a drag that ends on the window is not a click
    e.stopPropagation();
    useInteract.getState().openViewer(j);
  };

  // layers are drawn back to front by renderOrder (they are all see-through, so sorting by distance would let the
  // smoked backing land on top of some tiles): rings, backing, screen tiles, the next screen, the HUD
  return (
    <group>
      {projects.map((p, j) => (
        <group key={p.id} ref={(g) => { groups.current[j] = g; }} visible={false} position={[narrow ? 0 : visualSide(`project${j}`) * SPOTS.windowX, SPOTS.windowY + (narrow ? 0.12 : 0), 0]}>
          <PresentationControls enabled={interactive} snap speed={1.2} polar={[-0.25, 0.25]} azimuth={[-0.6, 0.6]}>
            <group ref={(g) => { tilts.current[j] = g; }} onPointerOver={over(j)} onPointerOut={out} onClick={open(j)}>
              {sets[j].pieces.map((pc, k) => (
                <mesh key={k} ref={(m) => { pc.mesh = m; }} geometry={pc.geo} material={pc.mat} position={[pc.rest[0], pc.rest[1], 0]} renderOrder={k === 0 ? 1 : 2} />
              ))}
              <mesh ref={(m) => { sets[j].fade.mesh = m; }} geometry={sets[j].fade.geo} material={sets[j].fade.mat} position={[0, 0, 0.001]} visible={false} renderOrder={3} />
              <mesh geometry={sets[j].hud.frameGeo} material={sets[j].hud.frame} position={[0, BAR / 2, 0.004]} renderOrder={4} />
              <group ref={(g) => { rings.current[j] = g; }} position={[0, BAR / 2, -0.04]} visible={false}>
                <mesh geometry={parts.ring} material={rig.ringMat} scale={W * 1.45} renderOrder={0} />
                <mesh geometry={parts.ring} material={rig.ringMat2} scale={W * 1.12} renderOrder={0} />
              </group>
            </group>
          </PresentationControls>
          {/* the projector at the foot of the shot, beaming the window up */}
          <group position={[0, -sets[j].H / 2 - EMIT, 0]}>
            <mesh geometry={parts.disc} material={rig.emitter} rotation-x={-Math.PI / 2} />
            <mesh geometry={parts.discRing} material={rig.emitterRing} rotation-x={-Math.PI / 2} />
            <mesh geometry={sets[j].beamGeo} material={rig.beam} />
          </group>
        </group>
      ))}
    </group>
  );
}
