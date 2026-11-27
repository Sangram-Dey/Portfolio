import { Canvas } from '@react-three/fiber';
import { ScrollControls } from '@react-three/drei';
import { Color, Fog } from 'three';
import { CameraRig } from './CameraRig';
import { Road } from './Road';
import { Rider } from './Rider';
import { Chapters } from './chapters/Chapters';
import { Transitions } from './fx/Transitions';
import { Effects } from './Effects';

/** The 3D journey. The canvas fills its fixed parent; R3F's ResizeObserver picks up a late size (e.g. a hidden pane). */
export function Experience() {
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        dpr={[1, 2]}
        shadows
        camera={{ fov: 45, near: 0.1, far: 400 }}
        onCreated={({ scene }) => {
          scene.background = new Color('#e6edf5');
          scene.fog = new Fog('#e6edf5', 40, 180);
        }}
      >
        <ScrollControls pages={12} damping={0.2}>
          <CameraRig />
          <Road />
          <Rider />
          <Chapters />
          <Transitions />
        </ScrollControls>
        <Effects />
      </Canvas>
    </div>
  );
}
