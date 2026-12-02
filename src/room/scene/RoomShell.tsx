import { useMemo, useRef, type ComponentProps } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, CanvasTexture, Group, type MeshBasicMaterial, type PointLight, SRGBColorSpace, Vector3 } from 'three';
import { roomLaunch } from './LaptopScene'; // read only inside the frame loop
import { ASSETS } from '../config/assets';

/** Stable pseudo-random 0..1 per index. */
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
import { DESK_HEIGHT } from './DeskSetup';

/** Room bounds (metres): the back wall behind the desk is at z = BACK; the camera never goes past FRONT. */
const BACK = -0.78;
const FRONT = 4.6;
const RIGHT = 2.1;
/** The left wall sits further out: the opening shot stands on that side of the room. */
const LEFT = -3.0;
const WIDTH = RIGHT - LEFT;
const MID_X = (RIGHT + LEFT) / 2;
const CEIL = 3.0;
const DEPTH = FRONT - BACK;
const MID_Z = (FRONT + BACK) / 2;

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** The view out of the window: a night skyline with lit windows. */
const skyline = () =>
  canvasTex(512, 360, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 360);
    sky.addColorStop(0, '#050a1f');
    sky.addColorStop(1, '#2a1640');
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 360);
    for (let i = 0, x = 0; x < 512; i++) {
      const w = 30 + rand(i) * 50;
      const h = 90 + rand(i + 50) * 210;
      g.fillStyle = i % 2 ? '#0a0f1e' : '#0d1428';
      g.fillRect(x, 360 - h, w, h);
      for (let wy = 360 - h + 10; wy < 350; wy += 14)
        for (let wx = x + 5; wx < x + w - 6; wx += 10) {
          if (rand(wx * 7 + wy) > 0.62) {
            g.fillStyle = rand(wx + wy * 3) > 0.7 ? '#ff9ee6' : '#ffd79a';
            g.fillRect(wx, wy, 4, 6);
          }
        }
      x += w + 2;
    }
  });

/** Whiteboard: the kind of system sketch a full stack dev leaves on the wall. */
const whiteboard = () =>
  canvasTex(768, 480, (g) => {
    g.fillStyle = '#f3f4f1';
    g.fillRect(0, 0, 768, 480);
    g.lineWidth = 4;
    g.font = '700 26px "Segoe Print", "Comic Sans MS", cursive';
    const box = (x: number, y: number, label: string, c: string) => {
      g.strokeStyle = c;
      g.strokeRect(x, y, 150, 70);
      g.fillStyle = c;
      g.fillText(label, x + 18, y + 45);
    };
    const arrow = (x1: number, y1: number, x2: number, y2: number) => {
      g.strokeStyle = '#333';
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      const a = Math.atan2(y2 - y1, x2 - x1);
      g.beginPath();
      g.moveTo(x2, y2);
      g.lineTo(x2 - 14 * Math.cos(a - 0.4), y2 - 14 * Math.sin(a - 0.4));
      g.lineTo(x2 - 14 * Math.cos(a + 0.4), y2 - 14 * Math.sin(a + 0.4));
      g.closePath();
      g.fill();
    };
    box(40, 60, 'React', '#1f6feb');
    box(300, 60, 'Node API', '#2ea043');
    box(560, 60, 'MongoDB', '#2ea043');
    box(300, 250, 'LLM + RAG', '#8957e5');
    box(560, 250, 'Stripe', '#d29922');
    arrow(190, 95, 300, 95);
    arrow(450, 95, 560, 95);
    arrow(375, 130, 375, 250);
    arrow(450, 115, 560, 270);
    g.fillStyle = '#c0392b';
    g.fillText('ship it! ✓', 60, 420);
    // sticky notes
    [['#ffe066', 'fix N+1', 600, 360], ['#8ce99a', 'add tests', 470, 380]].forEach(([c, t, x, y]) => {
      g.fillStyle = c as string;
      g.fillRect(x as number, y as number, 120, 80);
      g.fillStyle = '#333';
      g.font = '700 20px "Segoe Print", cursive';
      g.fillText(t as string, (x as number) + 10, (y as number) + 45);
    });
  });

/** A furniture model scaled to a real-world height, standing on y = 0 of its group, centred on x/z. */
export function Prop({ url, height, ...props }: { url: string; height: number } & ComponentProps<'group'>) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const m = scene.clone();
    const box = new Box3().setFromObject(m);
    const size = box.getSize(new Vector3());
    const k = height / size.y;
    const g = new Group();
    m.scale.setScalar(k);
    m.position.set(-((box.min.x + box.max.x) / 2) * k, -box.min.y * k, -((box.min.z + box.max.z) / 2) * k);
    g.add(m);
    return g;
  }, [scene, height]);
  return (
    <group {...props}>
      <primitive object={model} />
    </group>
  );
}

/** Guitar on a floor stand, built from shapes (no CC0 guitar model in web format was found). */
function Guitar(props: ComponentProps<'group'>) {
  const wood = <meshStandardMaterial color="#8a4b22" roughness={0.45} />;
  return (
    <group {...props}>
      {/* body: two overlapping flattened spheres for the figure-eight shape */}
      <mesh position={[0, 0.3, 0]} scale={[0.2, 0.22, 0.05]}>
        <sphereGeometry args={[1, 24, 16]} />
        {wood}
      </mesh>
      <mesh position={[0, 0.5, 0]} scale={[0.15, 0.16, 0.05]}>
        <sphereGeometry args={[1, 24, 16]} />
        {wood}
      </mesh>
      <mesh position={[0, 0.36, 0.051]}>
        <circleGeometry args={[0.045, 24]} />
        <meshStandardMaterial color="#120a05" />
      </mesh>
      <mesh position={[0, 0.82, 0.01]}>
        <boxGeometry args={[0.045, 0.5, 0.025]} />
        <meshStandardMaterial color="#2a1a10" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.1, 0.008]}>
        <boxGeometry args={[0.07, 0.12, 0.02]} />
        <meshStandardMaterial color="#2a1a10" roughness={0.6} />
      </mesh>
      {/* strings */}
      <mesh position={[0, 0.7, 0.05]}>
        <boxGeometry args={[0.025, 0.78, 0.002]} />
        <meshStandardMaterial color="#d8d8d8" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* stand */}
      <mesh position={[0, 0.06, 0.05]} rotation-x={0.4}>
        <boxGeometry args={[0.3, 0.02, 0.2]} />
        <meshStandardMaterial color="#111" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Over-ear headphones lying on the desk, built from shapes. */
function Headphones(props: ComponentProps<'group'>) {
  const black = <meshStandardMaterial color="#141418" roughness={0.5} />;
  return (
    <group {...props}>
      <mesh position={[0, 0.03, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.085, 0.012, 10, 32, Math.PI]} />
        {black}
      </mesh>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.085, 0.028, 0.01]}>
          <mesh rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.042, 0.042, 0.035, 24]} />
            {black}
          </mesh>
          <mesh position={[sx * 0.019, 0, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.03, 0.03, 0.004, 24]} />
            <meshBasicMaterial color="#49e8ff" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** The things that make it a developer's room, placed round the walls clear of the camera path. */
function RoomProps() {
  return (
    <group>
      {/* bookcase on the left wall, books and a small plant on top */}
      <group position={[LEFT + 0.2, 0, 0.35]} rotation-y={Math.PI / 2}>
        <Prop url={ASSETS.bookcase} height={1.75} />
        <Prop url={ASSETS.books} height={0.2} position={[-0.15, 1.75, 0]} />
        {/* a row of books on each shelf */}
        {[0.03, 0.47, 0.9, 1.32].flatMap((y, i) => [
          <Prop key={`a${i}`} url={ASSETS.books} height={0.22} position={[-0.17, y, 0]} />,
          <Prop key={`b${i}`} url={ASSETS.books} height={0.2} position={[0.16, y, 0]} rotation-y={i % 2 ? 0.2 : Math.PI} />,
        ])}
        <Prop url={ASSETS.plantSmall} height={0.3} position={[0.2, 1.75, 0]} />
      </group>
      {/* tall plant in the back-right corner, speaker beside the desk */}
      <Prop url={ASSETS.plant} height={1.15} position={[RIGHT - 0.3, 0, -0.5]} />
      <Prop url={ASSETS.speaker} height={1.0} position={[1.72, 0, 0.1]} rotation-y={-0.3} />
      {/* lounge chair and floor lamp by the door side, for the look-around */}
      <Prop url={ASSETS.loungeChair} height={0.85} position={[1.2, 0, 3.7]} rotation-y={-2.6} />
      <Prop url={ASSETS.floorLamp} height={1.6} position={[LEFT + 0.35, 0, FRONT - 0.35]} />
      <pointLight position={[LEFT + 0.35, 1.5, FRONT - 0.4]} distance={2.2} intensity={0.45} color="#ffcf8a" />
      {/* guitar on its stand against the right wall, headphones on the desk */}
      <pointLight position={[RIGHT - 0.7, 1.4, 3.0]} distance={1.8} intensity={0.5} color="#ff9ee6" />
      <Guitar position={[RIGHT - 0.25, 0, 3.0]} rotation={[0.12, -Math.PI / 2 + 0.3, 0]} />
      <Headphones position={[1.15, DESK_HEIGHT, -0.05]} rotation-y={0.4} />
    </group>
  );
}

/**
 * The rest of the room, so the drag-to-look-around view never shows a void: side and front walls, ceiling,
 * a window onto a night skyline, a door, a whiteboard and a cricket bat and ball in the corner.
 */
export function RoomShell() {
  const sky = useMemo(skyline, []);
  const board = useMemo(whiteboard, []);
  const wall = <meshStandardMaterial color="#85776a" roughness={0.95} />;
  // every light in here dims with the room's background light (roomLaunch.ambience); the night outside stays faint
  const root = useRef<Group>(null);
  const nightMat = useRef<MeshBasicMaterial>(null);
  const lights = useRef<{ l: PointLight; base: number }[] | null>(null);
  useFrame(() => {
    if (!root.current) return;
    lights.current ??= (() => {
      const found: { l: PointLight; base: number }[] = [];
      root.current!.traverse((o) => { if ((o as PointLight).isPointLight) found.push({ l: o as PointLight, base: (o as PointLight).intensity }); });
      return found;
    })();
    const a = roomLaunch.ambience;
    lights.current.forEach(({ l, base }) => { l.intensity = base * a; });
    nightMat.current?.color.setScalar(0.18 + 0.82 * a);
  });
  return (
    <group ref={root}>
      {/* left and right walls, front wall (behind the camera at the start), ceiling */}
      <mesh position={[LEFT, CEIL / 2, MID_Z]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[DEPTH, CEIL]} />
        {wall}
      </mesh>
      <mesh position={[RIGHT, CEIL / 2, MID_Z]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[DEPTH, CEIL]} />
        {wall}
      </mesh>
      <mesh position={[MID_X, CEIL / 2, FRONT]} rotation-y={Math.PI}>
        <planeGeometry args={[WIDTH, CEIL]} />
        {wall}
      </mesh>
      <mesh position={[MID_X, CEIL, MID_Z]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[WIDTH, DEPTH]} />
        <meshStandardMaterial color="#2a2622" roughness={1} />
      </mesh>
      {/* soft ceiling light over the back half, so the door side isn't pitch black when you look round */}
      <pointLight position={[-0.4, CEIL - 0.3, 3.2]} distance={5} intensity={0.6} color="#ffd2a1" />
      {/* rug under the chair */}
      <mesh position={[0.1, 0.003, 1.1]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[1.1, 48]} />
        <meshStandardMaterial color="#2b2340" roughness={1} />
      </mesh>

      {/* window on the left wall: the city at night, which is where the ride is headed */}
      <group position={[LEFT + 0.01, 1.65, 1.6]} rotation-y={Math.PI / 2}>
        <mesh>
          <planeGeometry args={[1.5, 1.05]} />
          <meshBasicMaterial ref={nightMat} map={sky} toneMapped={false} />
        </mesh>
        {[[0, 0.55, 1.6, 0.06], [0, -0.55, 1.6, 0.06], [-0.78, 0, 0.06, 1.16], [0.78, 0, 0.06, 1.16], [0, 0, 0.04, 1.05]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.02]}>
            <boxGeometry args={[w, h, 0.05]} />
            <meshStandardMaterial color="#1b1b20" roughness={0.6} />
          </mesh>
        ))}
        <pointLight position={[0, 0, 0.6]} distance={2.6} intensity={0.6} color="#7a6bff" />
      </group>

      {/* door on the front wall */}
      <group position={[-0.6, 0, FRONT - 0.01]} rotation-y={Math.PI}>
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[0.92, 2.1, 0.04]} />
          <meshStandardMaterial color="#3b2a1e" roughness={0.7} />
        </mesh>
        <mesh position={[0.36, 1.02, 0.04]}>
          <sphereGeometry args={[0.03, 12, 8]} />
          <meshStandardMaterial color="#c9b37a" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* whiteboard on the right wall */}
      <group position={[RIGHT - 0.02, 1.6, 1.4]} rotation-y={-Math.PI / 2}>
        <mesh position={[0, 0, -0.005]}>
          <boxGeometry args={[1.32, 0.86, 0.02]} />
          <meshStandardMaterial color="#b9bcc2" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.007]}>
          <planeGeometry args={[1.26, 0.8]} />
          <meshStandardMaterial map={board} roughness={0.35} />
        </mesh>
        <pointLight position={[0, 0.5, 0.7]} distance={2} intensity={0.5} color="#ffe2c0" />
      </group>

      {/* cricket bat leaning in the back-left corner, ball at its foot */}
      <group position={[LEFT + 0.15, 0, -0.62]} rotation={[0.18, 0.6, -0.12]}>
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[0.108, 0.56, 0.045]} />
          <meshStandardMaterial color="#e8d3a6" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.74, 0]}>
          <cylinderGeometry args={[0.017, 0.017, 0.32, 12]} />
          <meshStandardMaterial color="#1d1d1d" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.25, 0.024]}>
          <planeGeometry args={[0.08, 0.12]} />
          <meshStandardMaterial color="#c0392b" />
        </mesh>
      </group>
      <mesh position={[LEFT + 0.38, 0.036, -0.4]}>
        <sphereGeometry args={[0.036, 16, 12]} />
        <meshStandardMaterial color="#9e1b1b" roughness={0.4} />
      </mesh>
      <RoomProps />
    </group>
  );
}

for (const url of [ASSETS.bookcase, ASSETS.books, ASSETS.plant, ASSETS.plantSmall, ASSETS.loungeChair, ASSETS.speaker, ASSETS.floorLamp]) useGLTF.preload(url);
