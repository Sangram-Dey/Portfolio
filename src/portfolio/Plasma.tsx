import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { AdditiveBlending, Box3, BufferAttribute, BufferGeometry, DoubleSide, type Group, IcosahedronGeometry, type Material, type Mesh, MeshBasicMaterial, type MeshStandardMaterial, Plane, type Points, type PerspectiveCamera, Raycaster, ShaderMaterial, Vector2, Vector3 } from 'three';
import { ASSETS, LAPTOP_PARTS } from '../room/config/assets';
import { LID_OPEN } from '../room/scene/LaptopScene';
import { planarUV } from '../room/scene/Screens';
import { canvasTex } from './ui/brand';
import { prefersReducedMotion } from '../lib/capability';
import { film, flameLevel, heroPhase, inStage, projectRing, sectionOf, skillDial } from './film';
import { Burst } from './Burst';
import { BURST, flameRim } from './burstLayout';
import { Dial, DIAL, discScale } from './Dial';
import { NOISE } from './noise';
import { FlameBits } from './FlameBits';
import { SphereSmoke } from './SphereSmoke';
import { finePointer } from './interact';


/**
 * The flame: a unit sphere of swirling fire and smoke (domain-warped noise flowing upward), ember red through
 * orange to yellow-white cores, with a golden rim. The pointer (uMouse, in the sphere's own space) pushes the surface out and stirs
 * the smoke while it moves (uStir), which settles back once it stops.
 */
const sphereShader = () =>
  new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uMouse: { value: new Vector3(9, 9, 9) }, uStir: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      ${NOISE}
      uniform float uTime, uStir; uniform vec3 uMouse;
      varying vec3 vObj; varying vec3 vN; varying vec3 vView;
      void main(){
        vec3 p = position;
        float n = snoise(p * 1.8 + vec3(0., uTime * 0.15, 0.));
        float push = smoothstep(0.9, 0., distance(p, uMouse)) * uStir;
        p += normal * (n * 0.05 + push * 0.12);
        vObj = p;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        vN = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform float uTime, uReveal, uStir; uniform vec3 uMouse;
      varying vec3 vObj; varying vec3 vN; varying vec3 vView;
      void main(){
        float t = uTime * 0.08;
        vec3 p = vObj + (vObj - uMouse) * uStir * 0.25 * smoothstep(1.0, 0., distance(vObj, uMouse));
        vec3 rise = vec3(0., -uTime * 0.22, 0.); // the fire flows upward
        vec3 q = vec3(fbm(p * 1.5 + rise + t), fbm(p * 1.5 + vec3(5.2, 1.3, 2.8) + rise - t), fbm(p * 1.5 + vec3(2., 7., 1.) + rise * 1.4));
        float smoke = smoothstep(-0.35, 0.75, fbm(p * 2.1 + q * 1.7 + rise));
        float rim = pow(1. - abs(dot(normalize(vN), normalize(vView))), 2.4);
        vec3 deep = vec3(0.1, 0.01, 0.0), ember = vec3(0.95, 0.24, 0.04), crimson = vec3(0.8, 0.07, 0.06), core = vec3(1.0, 0.86, 0.45);
        vec3 col = mix(deep, ember, smoke);
        col = mix(col, crimson, smoothstep(0.1, 0.9, q.x + 0.5) * smoke * 0.7);
        col += core * pow(smoke, 3.) * 1.1;
        col += vec3(1.0, 0.72, 0.3) * rim * (0.6 + smoke);
        float a = (0.18 + 0.7 * smoke) * (0.45 + 0.7 * rim) * uReveal;
        gl_FragColor = vec4(col * a, a);
      }`,
  });

/** Embers rising round the flame in a loose shell, with a few brighter sparks; the pointer scatters them. */
const dustShader = (px: number) =>
  new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uMouse: { value: new Vector3(9, 9, 9) }, uStir: { value: 0 }, uPx: { value: px }, uBurst: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      ${NOISE}
      uniform float uTime, uStir, uPx, uBurst; uniform vec3 uMouse;
      attribute vec4 aSeed; varying float vSeed; varying float vSpark;
      void main(){
        float r = (1.15 + aSeed.x * 1.3) * (1. + uBurst * (0.6 + aSeed.w)); // the burst flings the embers out
        float ang = aSeed.y * 6.2832 + uTime * (0.05 + 0.1 * (1. - aSeed.x));
        float y = (fract(aSeed.z + uTime * 0.025 * (0.5 + aSeed.x)) - 0.5) * 2.6 * (1.2 - aSeed.x * 0.4); // rising, wrapping round
        vec3 p = vec3(cos(ang) * r, y, sin(ang) * r);
        p += 0.12 * vec3(snoise(p * 0.8 + uTime * 0.1), snoise(p * 0.8 + 11. + uTime * 0.1), snoise(p * 0.8 + 23. - uTime * 0.1));
        vec3 away = p - uMouse;
        p += normalize(away) * uStir * 0.45 * smoothstep(1.2, 0., length(away));
        vSeed = aSeed.w;
        vSpark = step(0.96 - uBurst * 0.1, aSeed.w) * (0.5 + 0.5 * sin(uTime * 3. + aSeed.y * 40.)); // more sparks while it bursts
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = (1.2 + aSeed.w * 2.2 + vSpark * 3.) * uPx / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uReveal; varying float vSeed; varying float vSpark;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0., d) * (0.35 + vSpark) * uReveal;
        vec3 col = mix(vec3(1.0, 0.72, 0.25), vec3(0.95, 0.3, 0.1), vSeed) + vSpark;
        gl_FragColor = vec4(col * a, a);
      }`,
  });

/** Layered radial light behind the flame: gold, then ember red, falling off to the dark. */
const haloTex = () =>
  canvasTex(512, 512, (g) => {
    const r = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    r.addColorStop(0, 'rgba(255,170,60,0.5)');
    r.addColorStop(0.35, 'rgba(229,69,43,0.22)');
    r.addColorStop(1, 'rgba(20,6,3,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 512, 512);
  });

/** The laptop's screen on the stage: a stylised editor in the stage palette. */
const editorTex = () =>
  canvasTex(1024, 640, (g) => {
    g.fillStyle = '#0d0705';
    g.fillRect(0, 0, 1024, 640);
    g.fillStyle = '#1a0e08';
    g.fillRect(0, 0, 1024, 44);
    g.fillRect(0, 44, 190, 596);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(26 + i * 24, 22, 7, 0, Math.PI * 2);
      g.fill();
    });
    g.font = '500 20px "JetBrains Mono", Consolas, monospace';
    ['src/', '  app.ts', '  rag.ts', '  api/', '    routes.ts', '  ui/'].forEach((t, i) => {
      g.fillStyle = i === 2 ? '#f2b33d' : '#948670';
      g.fillText(t, 18, 84 + i * 30);
    });
    const code: [string, string][] = [
      ['#e5452b', 'export async function answer(q: string) {'],
      ['#d3c3a8', '  const docs = await vectors.search(q, 5);'],
      ['#d3c3a8', '  const ctx = docs.map((d) => d.text).join("\\n");'],
      ['#f2b33d', '  return llm.generate({ q, ctx, cite: true });'],
      ['#e5452b', '}'],
      ['#6b5a48', ''],
      ['#6b5a48', '// ship it'],
      ['#e5452b', 'app.post("/ask", async (req, res) => {'],
      ['#d3c3a8', '  res.json(await answer(req.body.q));'],
      ['#e5452b', '});'],
    ];
    code.forEach(([c, t], i) => {
      g.fillStyle = '#5a4434';
      g.fillText(String(i + 1).padStart(2, ' '), 214, 96 + i * 38);
      g.fillStyle = c;
      g.fillText(t, 262, 96 + i * 38);
    });
  });

/** The flame sits this far down the camera's view (behind every stage piece) at this radius. */
const FLAME = { dist: 3.4, r: 0.62, rNarrow: 0.5 };

/**
 * The flame in the middle of the background, all through the stage (with its halo and embers), and the laptop
 * that emerges from its smoke on the hero. Levels follow the page beat (flameLevel, heroPhase); the fire itself
 * runs on the clock, so the scene is alive while you read. The pointer leans it a little (parallax) and stirs
 * the fire and embers as it moves.
 */
export function HeroFlame({ narrow }: { narrow: boolean }) {
  const root = useRef<Group>(null);
  const sphere = useRef<Mesh>(null);
  const disc = useRef<Group>(null);
  const halo = useRef<Mesh>(null);
  const laptopRoot = useRef<Group>(null);
  const dust = useRef<Points>(null);
  const camera = useThree((s) => s.camera);
  const still = useMemo(prefersReducedMotion, []);
  const fine = useMemo(finePointer, []);
  const count = narrow || !fine ? 500 : 1500;

  // point size in pixels at 1 m: a few pixels per dot at the hero's distance, sharper screens draw them a little bigger
  const px = useThree((st) => st.size.height * st.viewport.dpr * 0.0028);
  const mats = useMemo(() => ({ sphere: sphereShader(), dust: dustShader(1), halo: new MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }) }), []);
  useEffect(() => { mats.dust.uniforms.uPx.value = px; }, [mats, px]);
  const geos = useMemo(() => {
    const dust = new BufferGeometry();
    const seed = new Float32Array(count * 4).map(() => Math.random());
    dust.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    dust.setAttribute('aSeed', new BufferAttribute(seed, 4));
    return { sphere: new IcosahedronGeometry(1, narrow ? 24 : 48), dust };
  }, [count, narrow]);
  useEffect(() => () => {
    Object.values(mats).forEach((m) => { (m as MeshBasicMaterial).map?.dispose(); m.dispose(); });
  }, [mats]);
  useEffect(() => () => { Object.values(geos).forEach((g) => g.dispose()); }, [geos]);

  // the laptop: the room's model, lid open, an editor on its screen; every material fades on its own
  const { scene: laptopModel } = useGLTF(ASSETS.laptop);
  const laptop = useMemo(() => {
    const s = laptopModel.clone();
    const fades: Material[] = [];
    const screen = new MeshBasicMaterial({ map: editorTex(), toneMapped: false, transparent: true });
    s.traverse((o) => {
      if (o.name === LAPTOP_PARTS.lid) o.rotation.x = LID_OPEN;
      const m = o as Mesh;
      if (!m.isMesh || Array.isArray(m.material)) return;
      if (m.material.name === LAPTOP_PARTS.screenMaterial) {
        m.geometry = m.geometry.clone();
        planarUV(m.geometry);
        m.material = screen;
      } else {
        m.material = (m.material as MeshStandardMaterial).clone();
        m.material.transparent = true;
      }
      fades.push(m.material);
    });
    // centred on its footprint, resting on y = 0
    const box = new Box3().setFromObject(s);
    s.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    return { s, fades, screen };
  }, [laptopModel]);
  useEffect(() => () => { laptop.screen.map?.dispose(); laptop.fades.forEach((m) => m.dispose()); }, [laptop]);

  // the pointer, on the plane through the sphere facing the camera, in the sphere's own space; its speed stirs the smoke
  const tools = useMemo(() => ({ ray: new Raycaster(), plane: new Plane(), hit: new Vector3(), lastNdc: new Vector2(), local: new Vector3(), ndc: new Vector2(), dir: new Vector3(), up: new Vector3(), right: new Vector3(), stir: 0, t: 0, spin: 0, level: 0, grow: 1, burst: 0, hover: 0 }), []);

  useFrame(({ pointer }, dt) => {
    const b = film.beat;
    const { laptop: lap } = inStage(b) ? heroPhase(b) : { laptop: 0 };
    // the flame eases between section levels (dimmer behind text and the circuit, full for hero and contact)
    tools.level += (flameLevel(b) - tools.level) * (1 - Math.exp(-dt * 3));
    if (!inStage(b)) tools.level = 0;
    const on = tools.level;
    const g = root.current;
    if (!g || !sphere.current) return;
    g.visible = on > 0.002;
    if (laptopRoot.current) laptopRoot.current.visible = lap > 0.002;
    tools.t += still ? dt * 0.15 : dt; // reduced motion: barely drifting
    const px = fine && !still ? pointer.x : 0;
    const py = fine && !still ? pointer.y : 0;

    if (g.visible) {
      // always in the middle of the background: a fixed distance down the camera's view, whatever the shot
      // (phones: raised into the top half, above the text panel), leaning a little with the pointer (parallax)
      camera.getWorldDirection(tools.dir);
      tools.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      tools.right.crossVectors(tools.dir, tools.up);
      // the project ring: the flame grows a little while it is out
      tools.burst += (projectRing(b).on * 0.45 - tools.burst) * (1 - Math.exp(-dt * 2.5));
      tools.hit.copy(camera.position).addScaledVector(tools.dir, FLAME.dist).addScaledVector(tools.up, (narrow ? 0.55 : 0) + py * 0.06).addScaledVector(tools.right, px * 0.1);
      g.parent?.worldToLocal(g.position.copy(tools.hit));
      tools.grow += ((sectionOf(b) === 'contact' ? 1.18 : 1) - tools.grow) * (1 - Math.exp(-dt * 2)); // the finale burns bigger
      const r = (narrow ? FLAME.rNarrow : FLAME.r) * (0.88 + 0.12 * Math.min(1, on)) * tools.grow * (1 + BURST.grow * tools.burst) * (1 + 0.07 * tools.hover); // grows with the burst, leans in under the pointer
      flameRim.r = r;
      sphere.current.scale.setScalar(r);
      // the skills: the flame tips back and flattens into a disc that spins faster (straight from the scroll)
      const flat = skillDial(b).flat;
      disc.current?.rotation.set(DIAL.tilt * flat, 0, 0);
      disc.current?.scale.set(discScale(flat), discScale(flat) * (1 - DIAL.squash * flat), discScale(flat));
      tools.spin += (still ? dt * 0.15 : dt) * (0.2 + DIAL.spin * flat);
      sphere.current.rotation.y = tools.spin;
      sphere.current.rotation.x = Math.sin(tools.t * 0.07) * 0.15 * (1 - flat);
      dust.current?.scale.setScalar(r);
      // Pointer intersections must use this frame's position, scale and rotation.
      g.updateWorldMatrix(true, true);
      if (halo.current) {
        halo.current.position.copy(tools.dir).multiplyScalar(r * 1.3); // just behind the flame, facing the camera
        halo.current.lookAt(camera.position);
        halo.current.scale.setScalar(r * 6);
      }
      mats.halo.opacity = on * 0.9;

      // the pointer on the plane through the flame facing the camera, in its own space; its speed stirs the fire
      if (fine && !still) {
        tools.plane.setFromNormalAndCoplanarPoint(tools.dir, tools.hit);
        tools.ray.setFromCamera(tools.ndc.set(pointer.x, pointer.y), camera);
        if (tools.ray.ray.intersectPlane(tools.plane, tools.hit)) {
          // speed from the pointer's own motion on screen (in metres at the flame's distance), not from where it lands
          // in the world: the camera moves as you scroll, and that must not read as the pointer moving
          const speed = (tools.ndc.distanceTo(tools.lastNdc) * FLAME.dist * Math.tan(((camera as PerspectiveCamera).fov * Math.PI) / 360)) / Math.max(dt, 1e-3);
          tools.lastNdc.copy(tools.ndc);
          tools.stir = Math.min(1, tools.stir * Math.exp(-dt * 1.2) + speed * dt * 1.2); // settles back over a second or two
          mats.sphere.uniforms.uMouse.value.copy(sphere.current.worldToLocal(tools.local.copy(tools.hit)));
          mats.dust.uniforms.uMouse.value.copy(g.worldToLocal(tools.local.copy(tools.hit)).divideScalar(r)); // the ember shell doesn't spin
          tools.hover += ((tools.local.length() < 1.05 ? 1 : 0) - tools.hover) * (1 - Math.exp(-dt * 4)); // the pointer over the flame: it leans in
        }
      }
      for (const m of [mats.sphere, mats.dust]) {
        m.uniforms.uTime.value = tools.t;
        m.uniforms.uReveal.value = on;
        m.uniforms.uStir.value = tools.stir;
      }
      mats.dust.uniforms.uBurst.value = tools.burst;
    }

    // the laptop rises out of the smoke on the hero's right, scaling up a touch as it fades in
    const L = laptopRoot.current;
    if (L && L.visible) {
      L.position.set(narrow ? 0 : 0.36 + px * 0.015, (narrow ? 0.06 : -0.2) - (1 - lap) * 0.05 + py * 0.01, 0);
      L.scale.setScalar((narrow ? 0.4 : 0.52) * (0.92 + 0.08 * lap));
      laptop.fades.forEach((m) => { m.opacity = lap; });
    }
  });

  return (
    <>
      <group ref={root} visible={false}>
        <mesh ref={halo} material={mats.halo} position={[0, 0, -0.35]}>
          <planeGeometry args={[1, 1]} />
        </mesh>
        <group ref={disc}>
          <mesh ref={sphere} geometry={geos.sphere} material={mats.sphere} />
          <FlameBits narrow={narrow} />
        </group>
        <points ref={dust} geometry={geos.dust} material={mats.dust} frustumCulled={false} />
        <pointLight color="#ffb347" intensity={0.8} distance={1.2} position={[0, 0, 0.05]} />
        <SphereSmoke narrow={narrow} />
        <Burst />
        <Dial />
      </group>
      <group ref={laptopRoot} rotation-y={narrow ? 0 : -0.35} visible={false}>
        <primitive object={laptop.s} />
      </group>
    </>
  );
}
