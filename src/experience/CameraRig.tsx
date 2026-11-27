import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useScroll } from '@react-three/drei';
import { Color, Vector3, type AmbientLight, type DirectionalLight, type Fog } from 'three';
import { cameraKeyAt, riderPose, skyAt } from './path';
import { useJourney } from './store';
import { setEngineSpeed } from './audio';

const UP = new Vector3(0, 1, 0);
const target = new Vector3();
const want = new Vector3();
const look = new Vector3();

/** Reads scroll into the store, drives the chase camera and the sky. */
export function CameraRig() {
  const scroll = useScroll();
  const { camera, scene } = useThree();
  const setProgress = useJourney((s) => s.setProgress);
  const sun = useRef<DirectionalLight>(null);
  const amb = useRef<AmbientLight>(null);
  const first = useRef(true);

  useFrame((_, dt) => {
    // Read scrollTop ourselves: drei only attaches its scroll listener if the canvas resizes after mount.
    const el = scroll.el;
    const raw = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
    const prev = useJourney.getState().progress;
    const p = first.current ? raw : prev + (raw - prev) * (1 - Math.exp(-dt * 5));
    if (Math.abs(p - prev) > 1e-4) setProgress(p);
    setEngineSpeed(Math.abs(p - prev) / Math.max(dt, 1e-3));

    const { position, tangent } = riderPose(p);
    const { offset, lookAhead } = cameraKeyAt(p);
    const right = tangent.clone().cross(UP).normalize();
    want.copy(position).addScaledVector(right, offset.x).addScaledVector(UP, offset.y).addScaledVector(tangent, -offset.z);
    target.copy(position).addScaledVector(tangent, lookAhead).addScaledVector(UP, 1);

    const k = first.current ? 1 : 1 - Math.exp(-dt * 4);
    camera.position.lerp(want, k);
    look.lerp(target, k);
    camera.lookAt(look);
    first.current = false;

    const sky = skyAt(p);
    if (sun.current) {
      sun.current.color.copy(sky.sun);
      sun.current.intensity = sky.intensity * 2;
      sun.current.position.copy(position).add(new Vector3(30, 40, 20));
      sun.current.target.position.copy(position);
      sun.current.target.updateMatrixWorld();
    }
    if (amb.current) amb.current.intensity = 0.4 + sky.intensity * 0.4;
    (scene.background as Color).copy(sky.ambient);
    (scene.fog as Fog).color.copy(sky.ambient);
  });

  return (
    <>
      <ambientLight ref={amb} />
      <directionalLight ref={sun} castShadow shadow-mapSize={[2048, 2048]} />
    </>
  );
}
