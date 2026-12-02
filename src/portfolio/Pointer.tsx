import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/capability';
import { film, TOTAL } from './film';
import { finePointer } from './interact';
import p from './portfolio.module.css';

const CLICKABLE = 'a, button, [role="button"], label, [data-hot]';

/**
 * The stage's pointer (mouse only): a gold dot on the exact spot and an ember ring easing after it, which opens
 * up over anything clickable and pulses on click. The system cursor is hidden while it is on.
 */
export function GoldPointer() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!finePointer() || prefersReducedMotion()) return;
    const root = document.documentElement;
    root.classList.add(p.noCursor);
    const aim = { x: innerWidth / 2, y: innerHeight / 2 };
    const at = { ...aim };
    let shown = false;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      aim.x = e.clientX;
      aim.y = e.clientY;
      if (!shown) {
        shown = true;
        Object.assign(at, aim);
        dot.current?.classList.add(p.pointerOn);
        ring.current?.classList.add(p.pointerOn);
      }
      ring.current?.classList.toggle(p.pointerHot, !!(e.target as Element | null)?.closest?.(CLICKABLE));
    };
    const leave = () => {
      shown = false;
      dot.current?.classList.remove(p.pointerOn);
      ring.current?.classList.remove(p.pointerOn);
    };
    const down = () => ring.current?.classList.add(p.pointerDown);
    const up = () => ring.current?.classList.remove(p.pointerDown);
    const tick = () => {
      at.x += (aim.x - at.x) * 0.2;
      at.y += (aim.y - at.y) * 0.2;
      if (dot.current) dot.current.style.translate = `${aim.x}px ${aim.y}px`;
      if (ring.current) ring.current.style.translate = `${at.x}px ${at.y}px`;
      raf = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove(p.noCursor);
      removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
      removeEventListener('pointerdown', down);
      removeEventListener('pointerup', up);
    };
  }, []);
  return (
    <>
      <div ref={ring} className={p.pointerRing} aria-hidden="true" />
      <div ref={dot} className={p.pointerDot} aria-hidden="true" />
    </>
  );
}

/** A scroll marker down the right edge: a gold marker riding a thin track, with how far through the film you are. */
export function ScrollMarker() {
  const mark = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const tick = () => {
      const k = Math.min(1, Math.max(0, film.beat / TOTAL));
      if (Math.abs(k - last) > 1e-4) {
        last = k;
        mark.current?.style.setProperty('--k', k.toFixed(4));
        if (pct.current) pct.current.textContent = `${String(Math.round(k * 100)).padStart(2, '0')}%`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className={p.scrollMarker} aria-hidden="true">
      <div ref={mark} className={p.scrollTrack}>
        <span className={p.scrollThumb}>
          <span ref={pct} className={p.scrollPct}>00%</span>
        </span>
      </div>
    </div>
  );
}
