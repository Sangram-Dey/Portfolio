import { useScroll } from '../context/ScrollContext';

/** @deprecated Use useScroll from context/ScrollContext instead */
export function useLenis() {
  return useScroll();
}
