import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { CHAPTERS, type ChapterId } from '../chapters';
import { useJourney } from '../store';

const named = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const SCENES: Record<ChapterId, LazyExoticComponent<ComponentType>> = {
  origin: named(() => import('./Origin'), 'Origin'),
  bitcanny: named(() => import('./Bitcanny'), 'Bitcanny'),
  skills: named(() => import('./SkillsBridge'), 'SkillsBridge'),
  viacon: named(() => import('./Viacon'), 'Viacon'),
  lab: named(() => import('./Lab'), 'Lab'),
  arrival: named(() => import('./Arrival'), 'Arrival'),
};

/** Mounts the active chapter and its neighbours; chapters further away unmount so their assets can be freed. */
export function Chapters() {
  const chapter = useJourney((s) => s.chapter);
  const i = CHAPTERS.findIndex((c) => c.id === chapter);
  return (
    <>
      {CHAPTERS.map((c, j) => {
        if (Math.abs(j - i) > 1) return null;
        const Scene = SCENES[c.id];
        return (
          <Suspense key={c.id} fallback={null}>
            <Scene />
          </Suspense>
        );
      })}
    </>
  );
}
