import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { film, loopReady, snapTarget, TOTAL } from './film';

gsap.registerPlugin(ScrollTrigger);

/**
 * The scroll for /portfolio: Lenis smooth scrolling feeding one scrubbed timeline (the page beat, which drives
 * both worlds, the bloom and the text). Two behaviours ride on it, both checked every frame against the beat
 * itself (not scroll events, which stop firing while the scrub is still catching up):
 *  - settle: when you stop mid-fade, the page eases onto the nearest fully readable frame;
 *  - the end: once the beat has rested on the last frame (the room dark), `onEnd(true)` lets the page show its
 *    ending; scrolling back up calls `onEnd(false)`. Nothing restarts on its own: `restart()` jumps back to the top
 *    and the beat to 0 (the room is dark there, as on arrival), and `onLoop` powers it on.
 */
export function buildFilmTimeline(track: Element, o: { cue: Element | null; progress: Element | null }, reducedMotion: boolean, onLoop?: () => void, onEnd?: (ended: boolean) => void) {
  film.beat = 0;
  // the one smoothing layer: a mouse wheel's notches blend into one continuous glide
  const lenis = reducedMotion ? null : new Lenis({ lerp: 0.075, wheelMultiplier: 0.9 });
  if (import.meta.env.DEV) (window as unknown as { __lenis?: Lenis | null }).__lenis = lenis; // dev only: lets scripted checks scroll like a visitor

  const tl = gsap.timeline({
    defaults: { ease: 'power2.out' },
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true, // Lenis already smooths the scroll; a second (scrub) lag on top restarts on every wheel notch and stutters
      onUpdate: (st) => o.progress && gsap.set(o.progress, { scaleY: st.progress }),
    },
  });
  tl.to(film, { beat: TOTAL, duration: TOTAL, ease: 'none' }, 0).to(o.cue, { autoAlpha: 0, duration: 0.4 }, 0.2);
  tl.set({}, {}, TOTAL); // span the whole track even where nothing else animates
  const st = tl.scrollTrigger!;

  let lastScroll = performance.now();
  let settled = true;
  const onScroll = () => {
    lastScroll = performance.now();
    settled = false;
    if (lenis) ScrollTrigger.update();
  };
  lenis?.on('scroll', onScroll);
  if (!lenis) addEventListener('scroll', onScroll, { passive: true });

  const scrollFor = (beat: number) => st.start + (beat / TOTAL) * (st.end - st.start);
  const jumpTo = (y: number) => (lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo({ top: y, behavior: 'instant' }));

  let endSince = -1;
  let ended = false;
  const restart = () => {
    endSince = -1;
    jumpTo(0);
    st.update();
    tl.progress(0); // land on beat 0 now (scrub: true has no catch-up tween to finish)
    film.beat = 0;
    settled = true;
    if (ended) onEnd?.((ended = false));
    onLoop?.();
  };
  const tick = (time: number) => {
    lenis?.raf(time * 1000);
    const now = performance.now();
    // the end: the beat (not the scroll) has reached the last frame and rested there
    if (film.beat >= TOTAL - 0.02) {
      if (endSince < 0) endSince = now;
      if (!ended && loopReady(film.beat, now - endSince)) onEnd?.((ended = true));
    } else {
      endSince = -1;
      if (ended && film.beat < TOTAL - 0.3) onEnd?.((ended = false)); // they scrolled back up to look again
    }
    // settle: they stopped scrolling mid-fade, so ease onto the readable frame
    // (waits out the gap between slow wheel notches, so it never tugs against someone still scrolling)
    if (!settled && lenis && !lenis.isScrolling && now - lastScroll > 750) {
      settled = true;
      const here = st.progress * TOTAL;
      const target = snapTarget(here);
      if (target !== null && Math.abs(target - here) > 0.05) lenis.scrollTo(scrollFor(target), { duration: 1.2, easing: (t) => 1 - Math.pow(1 - t, 3) });
    }
  };
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  ScrollTrigger.clearScrollMemory('manual');
  window.scrollTo(0, 0);
  return {
    /** Scroll to a beat (smoothly through Lenis when there is one). */
    toBeat: (beat: number) => (lenis ? lenis.scrollTo(scrollFor(beat), { duration: 1.6 }) : window.scrollTo({ top: scrollFor(beat), behavior: 'auto' })),
    /** Back to the top with the room dark, then power it on (the visitor's choice, from the ending). */
    restart,
    stop: () => lenis?.stop(),
    start: () => lenis?.start(),
    dispose: () => {
      gsap.ticker.remove(tick);
      if (!lenis) removeEventListener('scroll', onScroll);
      lenis?.destroy();
      tl.scrollTrigger?.kill();
      tl.kill();
    },
  };
}
