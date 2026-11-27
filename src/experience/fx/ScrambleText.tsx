import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { scramble } from '../scramble';
import { tick } from '../audio';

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

  useEffect(() => {
    t0.current = active ? -1 : null; // -1: start on the next frame
    if (!active) setShown('');
  }, [active, text]);

  useFrame(({ clock }) => {
    if (t0.current === null) return;
    if (t0.current < 0) t0.current = clock.elapsedTime;
    const t = (clock.elapsedTime - t0.current) / DURATION;
    setShown(scramble(text, t, Math.floor(clock.elapsedTime * 20)));
    if (Math.floor(clock.elapsedTime * 20) % 3 === 0) tick();
    if (t >= 1) t0.current = null;
  });

  return (
    <Text position={position} fontSize={size} color={color} anchorX={anchorX} anchorY="middle" maxWidth={size * 22} letterSpacing={0.02}>
      {shown}
    </Text>
  );
}
