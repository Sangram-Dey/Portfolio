import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
// import { sfx } from '../audio/sfx'; // Re-enable when sound returns.
import { ROOM_BEATS } from '../story/room';

gsap.registerPlugin(ScrollTrigger);

/** Values the scroll timeline writes and the 3D scene reads every frame (plain object: no React re-renders). */
export const journey = { boot: 0, lid: 0, glow: 0, cam: 0, world: 0, finale: 0, ret: 0, /** current (scrub-smoothed) timeline beat */ beat: 0 };
/** True while the 3D room (desk and laptop) is on screen: before the portal, and again after the return. */
export const inRoom = () => journey.world === 0 || journey.ret > 0;
/** Where the room story is (0..ROOM_BEATS); on the way back out of the world it stays finished. */
export const roomBeat = () => (journey.ret > 0 ? ROOM_BEATS : journey.cam * ROOM_BEATS);

/** The power-on sequence once assets have loaded: not scroll-driven, plays once in real time (sounds only if audio is already awake). */
export function playBoot(reducedMotion: boolean, onDone: () => void) {
  // sfx.click();
  // if (!reducedMotion) gsap.delayedCall(0.25, () => sfx.boot());
  return gsap.to(journey, { boot: 1, duration: reducedMotion ? 0.4 : 3.4, ease: 'none', onComplete: onDone });
}
