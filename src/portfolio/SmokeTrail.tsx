import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/capability';
import { film, TOTAL } from './film';
import { finePointer } from './interact';

type Puff = { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number; hue: number };
const MAX = 140;

/**
 * A soft smoke trail behind the pointer, all through the journey: puffs of gold and ember-red light that drift on with the
 * pointer's motion, curl a little and thin out, so moving the mouse disturbs the air and stillness lets it settle.
 * A half-resolution 2D canvas between the 3D and the text; mouse only, off for reduced motion.
 */
export function SmokeTrail() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !finePointer() || prefersReducedMotion()) return;
    const g = c.getContext('2d')!;
    const SCALE = 0.5;
    const fit = () => {
      c.width = Math.round(innerWidth * SCALE);
      c.height = Math.round(innerHeight * SCALE);
    };
    fit();
    addEventListener('resize', fit);
    const puffs: Puff[] = [];
    let last: { x: number; y: number } | null = null;
    let on = false;
    const move = (e: PointerEvent) => {
      if (!on || e.pointerType !== 'mouse') return;
      const x = e.clientX * SCALE;
      const y = e.clientY * SCALE;
      if (last) {
        const dx = x - last.x;
        const dy = y - last.y;
        const n = Math.min(4, Math.ceil(Math.hypot(dx, dy) / 6)); // fill fast strokes, so the trail stays continuous
        for (let i = 0; i < n && puffs.length < MAX; i++)
          puffs.push({ x: last.x + (dx * (i + 1)) / n, y: last.y + (dy * (i + 1)) / n, vx: dx * 0.04, vy: dy * 0.04 - 0.08, age: 0, life: 1.1 + Math.random() * 0.8, r: 6 + Math.random() * 6, hue: Math.random() });
      }
      last = { x, y };
    };
    addEventListener('pointermove', move, { passive: true });

    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const b = film.beat;
      const was = on;
      on = b < TOTAL - 0.3; // the whole journey: the room, the stage and the ride home (off as the page loops)
      if (!on && was) last = null;
      if (puffs.length || was) {
        g.clearRect(0, 0, c.width, c.height);
        g.globalCompositeOperation = 'lighter';
        for (let i = puffs.length - 1; i >= 0; i--) {
          const p = puffs[i];
          p.age += dt;
          if (p.age >= p.life) {
            puffs.splice(i, 1);
            continue;
          }
          const k = p.age / p.life;
          // drift on, slow down, curl a little, rise like warm air
          const curl = Math.sin(p.y * 0.05 + now * 0.0012 + p.hue * 6) * 0.25;
          p.vx = p.vx * 0.96 + curl * dt * 6;
          p.vy = p.vy * 0.96 - dt * 2;
          p.x += p.vx;
          p.y += p.vy;
          const r = p.r * (1 + k * 3.5);
          const a = 0.16 * (1 - k) * (1 - k);
          const grd = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          const rgb = p.hue < 0.55 ? '242,179,61' : '229,69,43';
          grd.addColorStop(0, `rgba(${rgb},${a})`);
          grd.addColorStop(1, `rgba(${rgb},0)`);
          g.fillStyle = grd;
          g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
      removeEventListener('resize', fit);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 4, pointerEvents: 'none' }} />;
}
