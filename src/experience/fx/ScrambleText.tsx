import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { scrambleFor } from '../scramble';
import { shouldTick, tick } from '../audio';
import { prefersReducedMotion } from '../capability';

const REDUCED = prefersReducedMotion();

const DURATION = 0.6;

interface Props {
  text: string;
  position?: [number, number, number];
  size?: number;
  color?: string;
  active: boolean;
  anchorX?: 'left' | 'center' | 'right';
}

/** 3D text that scrambles in from `-=+` noise each time `active` turns on, and hides while inactive. */
export function ScrambleText({ text, position, size = 0.6, color = '#14202e', active, anchorX = 'left' }: Props) {
  const [shown, setShown] = useState(active ? text : '');
  const t0 = useRef<number | null>(null);
  const bucket = useRef(-1);

  useEffect(() => {
    t0.current = active ? -1 : null; // -1: start on the next frame
    if (!active) setShown('');
  }, [active, text]);

  useFrame(({ clock }) => {
    if (t0.current === null) return;
    if (t0.current < 0) t0.current = clock.elapsedTime;
    const t = (clock.elapsedTime - t0.current) / DURATION;
    const b = Math.floor(clock.elapsedTime * 20);
    setShown(scrambleFor(text, t, REDUCED, b));
    if (!REDUCED && shouldTick(bucket.current, b)) tick();
    bucket.current = b;
    if (t >= 1 || REDUCED) t0.current = null;
  });

  return (
    <Text position={position} fontSize={size} color={color} anchorX={anchorX} anchorY="middle" maxWidth={size * 22} letterSpacing={0.02}>
      {shown}
    </Text>
  );
}
