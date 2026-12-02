import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/capability';
import { film, wipeAmount, wipeOrigin } from './film';

/**
 * A soft bloom from the laptop screen (white at the glass, into gold and ember red) that covers the match cut (room ↔ stage). A pure function
 * of the page beat, so scrolling back plays it in reverse. It sits above the 3D and below the text.
 */
export function GlowWipe() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const flat = prefersReducedMotion();
    let raf = 0;
    const tick = () => {
      const a = wipeAmount(film.beat);
      const d = el.current;
      if (d) {
        d.style.visibility = a > 0.001 ? 'visible' : 'hidden';
        if (a > 0.001) {
          const r = a * 1.6 * Math.hypot(innerWidth, innerHeight);
          d.style.opacity = String(a * 0.85); // a soft bloom over the match cut, never a flat sheet
          d.style.background = flat
            ? '#ffe2b8'
            : `radial-gradient(circle at ${wipeOrigin.x}px ${wipeOrigin.y}px, rgba(255,246,228,0.95) 0, rgba(255,196,110,0.6) ${r * 0.3}px, rgba(229,69,43,0.35) ${r * 0.6}px, rgba(20,6,3,0) ${r}px)`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={el} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 3, pointerEvents: 'none', visibility: 'hidden' }} />;
}
