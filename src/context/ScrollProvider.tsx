import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Lenis from 'lenis';

const NAV_OFFSET = -80;

interface ScrollContextValue {
  scrollTo: (target: string | number) => void;
  scrollToTop: () => void;
}

const ScrollContext = createContext<ScrollContextValue | null>(null);

export function ScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenisRef.current = lenis;
    document.documentElement.classList.add('lenis');

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      document.documentElement.classList.remove('lenis');
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollTo = useCallback((target: string | number) => {
    lenisRef.current?.scrollTo(target, { offset: NAV_OFFSET });
  }, []);

  const scrollToTop = useCallback(() => {
    lenisRef.current?.scrollTo(0, { offset: 0 });
  }, []);

  const scrollToHash = useCallback(
    (hash: string) => {
      const id = hash.replace('#', '');
      if (!id) {
        scrollToTop();
        return;
      }

      const element = document.getElementById(id);
      if (element) {
        scrollTo(`#${id}`);
        return;
      }

      if (location.pathname !== '/') {
        navigate(`/#${id}`);
        return;
      }

      scrollTo(`#${id}`);
    },
    [location.pathname, navigate, scrollTo, scrollToTop]
  );

  useEffect(() => {
    if (location.pathname !== '/' || !location.hash) return;

    const id = location.hash.replace('#', '');
    const timer = window.setTimeout(() => {
      scrollTo(`#${id}`);
    }, 100);

    return () => window.clearTimeout(timer);
  }, [location.pathname, location.hash, scrollTo]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const anchor = (event.target as Element).closest('a[href^="#"]');
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (!href) return;

      event.preventDefault();
      scrollToHash(href);
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [scrollToHash]);

  return (
    <ScrollContext.Provider value={{ scrollTo, scrollToTop }}>
      {children}
    </ScrollContext.Provider>
  );
}

export function useScroll() {
  const context = useContext(ScrollContext);
  if (!context) {
    throw new Error('useScroll must be used within ScrollProvider');
  }
  return context;
}
