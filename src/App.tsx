import { lazy, Suspense } from 'react';
import { NotFound } from './pages/NotFound';

// three.js + GSAP load as their own chunk
const Portfolio = lazy(() => import('./pages/Portfolio').then((m) => ({ default: m.Portfolio })));
const fallback = <div style={{ position: 'fixed', inset: 0, background: '#0d0b0a' }} aria-busy="true" />;

const BASE = import.meta.env.BASE_URL; // '/Portfolio/' on GitHub Pages, '/' on Vercel

/** The site has one page, so a router is not needed: the home path shows it, anything else is a 404. */
export function pageOf(pathname: string): 'home' | 'missing' {
  const path = pathname.slice(BASE.length - 1).replace(/\/+$/, '').toLowerCase();
  return ['', '/index.html', '/portfolio'].includes(path) ? 'home' : 'missing';
}

export default function App() {
  if (pageOf(location.pathname) === 'missing') return <NotFound />;
  // the old /portfolio link keeps working, but the address bar shows the real home
  if (location.pathname !== BASE) history.replaceState(null, '', BASE + location.search + location.hash);
  return <Suspense fallback={fallback}><Portfolio /></Suspense>;
}
