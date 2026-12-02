import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { useProgress } from '@react-three/drei';
import { prefersReducedMotion } from '../../lib/capability';
import { portfolioData } from '../../data/portfolioData';
import { projects } from '../../data/projects';
import { groupAt, projectAt, SECTION_VH, sectionAt, TEXT_SIDE, type SectionId } from './scene';
import { show } from './state';
import s from './showcase.module.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const { profile, about, contact, skills } = portfolioData;
const first = profile.name.split(' ')[0];

/** The giant word behind the device, per section (the "HOW?" behind the watch). */
export const WORDS: Record<SectionId, string> = { hero: first.toUpperCase(), about: 'BUILD', stack: 'STACK', work: 'WORK', contact: 'HELLO' };
export const NAV: { id: SectionId; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'stack', label: 'Stack' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' },
];
const ORDER = Object.keys(SECTION_VH) as SectionId[];

/**
 * Smooth scroll (Lenis) driving ScrollTrigger and the showcase progress; plain scroll under reduced motion.
 * `regionTop` is where the showcase starts on the page (px): 0 on /showcase, after the room on /launch.
 */
export function useSmoothScroll(enabled: boolean, regionTop: () => number = () => 0) {
  const lenis = useRef<Lenis | null>(null);
  const top = useRef(regionTop);
  top.current = regionTop;
  useEffect(() => {
    if (!enabled) return;
    const read = () => {
      const t = top.current();
      const max = document.documentElement.scrollHeight - innerHeight - t;
      show.p = max > 0 ? Math.min(1, Math.max(0, (scrollY - t) / max)) : 0;
      show.section = sectionAt(show.p);
    };
    if (prefersReducedMotion()) {
      addEventListener('scroll', read, { passive: true });
      read();
      return () => removeEventListener('scroll', read);
    }
    const l = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.current = l;
    if (import.meta.env.DEV) (window as unknown as { __lenis?: Lenis }).__lenis = l; // dev only: lets scripted checks scroll like a visitor
    l.on('scroll', () => {
      ScrollTrigger.update();
      read();
    });
    // jumps that bypass Lenis (keyboard, scrollbar drag, find-in-page) still update the scene
    addEventListener('scroll', read, { passive: true });
    const tick = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    read();
    return () => {
      removeEventListener('scroll', read);
      gsap.ticker.remove(tick);
      l.destroy();
      lenis.current = null;
    };
  }, [enabled]);
  return lenis;
}

/** Headlines and paragraphs marked data-reveal rise in line by line as they enter, and back out as you scroll up. */
export function useReveals(root: React.RefObject<HTMLElement | null>, ready: boolean) {
  useEffect(() => {
    if (!ready || !root.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      root.current!.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: s.line });
        gsap.from(split.lines, {
          yPercent: 110,
          opacity: 0,
          duration: 1,
          ease: 'expo.out',
          stagger: 0.08,
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
        });
      });
    }, root);
    return () => ctx.revert();
  }, [root, ready]);
}

/** Poll the shared scroll state for the HUD (a few times a second; the 3D reads it every frame). */
export function useScrollState() {
  const [state, setState] = useState({ section: 'hero' as SectionId, project: 0, p: 0 });
  useEffect(() => {
    const t = setInterval(() => {
      const next = { section: show.section, project: projectAt(show.p, projects.length), p: show.p };
      setState((prev) => (prev.section === next.section && prev.project === next.project && Math.abs(prev.p - next.p) < 0.004 ? prev : next));
    }, 100);
    return () => clearInterval(t);
  }, []);
  return state;
}

export function Curtain({ done, onDone }: { done: boolean; onDone: () => void }) {
  const { progress, active } = useProgress();
  const loaded = !active && progress >= 100;
  useEffect(() => {
    if (!loaded || done) return;
    const t = setTimeout(onDone, 500);
    return () => clearTimeout(t);
  }, [loaded, done, onDone]);
  return (
    <div className={`${s.curtain} ${done ? s.curtainUp : ''}`} aria-hidden={done}>
      <div className={s.monogram}>SD</div>
      <div className={s.count} role="status">{loaded ? 'READY' : `${String(Math.round(progress)).padStart(3, '0')} %`}</div>
    </div>
  );
}

/**
 * The giant section word behind the 3D (hidden while `hidden`, e.g. in the room before the dive). In a section with
 * a text column it moves to the visual's half and dims, so it never sits behind the text.
 */
export function ShowcaseWords({ section, hidden = false }: { section: SectionId; hidden?: boolean }) {
  const side = section in TEXT_SIDE ? (TEXT_SIDE[section as keyof typeof TEXT_SIDE] === 'left' ? s.wordsRight : s.wordsLeft) : '';
  return (
    <div className={`${s.words} ${side}`} aria-hidden="true" style={{ opacity: hidden ? 0 : 1, transition: 'opacity 0.8s' }}>
      {ORDER.map((id) => (
        <span key={id} className={`${s.word} ${!hidden && id === section ? s.on : ORDER.indexOf(id) < ORDER.indexOf(section) ? s.out : ''}`}>
          {WORDS[id]}
        </span>
      ))}
    </div>
  );
}

/** Brand and section links. */
export function ShowcaseNav({ section, onGo, hidden = false }: { section: SectionId; onGo: (id: SectionId) => void; hidden?: boolean }) {
  return (
    <header className={s.nav} style={{ opacity: hidden ? 0 : 1, pointerEvents: hidden ? 'none' : undefined, transition: 'opacity 0.6s' }}>
      <a className={s.brand} href="#top" onClick={(e) => { e.preventDefault(); onGo('hero'); }}>
        <i aria-hidden="true" /> {profile.name}
      </a>
      <nav className={s.navLinks} aria-label="Sections">
        {NAV.map((n) => (
          <button key={n.id} type="button" onClick={() => onGo(n.id)} aria-current={section === n.id}>
            {n.label}
          </button>
        ))}
      </nav>
    </header>
  );
}

/** The five showcase sections, in normal page flow (their heights match SECTION_VH, which the 3D keyframes use). */
export function ShowcaseSections({ section, project, p }: { section: SectionId; project: number; p: number }) {
  const proj = projects[project];
  const litGroup = groupAt(p, skills.length);
  return (
    <div className={s.content}>
      <section id="top" className={s.section} style={{ height: `${SECTION_VH.hero}vh` }} aria-label="Intro">
        <div className={s.heroInner}>
          <div>
            <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              {profile.name}, {profile.title}
            </h1>
            <p className={s.heroTag}>
              {profile.title}
              <b />
            </p>
          </div>
          <span className={s.scroll}>Scroll</span>
        </div>
        <p className={s.heroSide}>{profile.tagline}</p>
      </section>

      <section className={s.section} style={{ height: `${SECTION_VH.about}vh` }} aria-labelledby="sc-about">
        <div className={s.sticky}>
          <div className={s.col}>
            <p className={s.kicker}>01 · About</p>
            <h2 id="sc-about" className={s.h2} data-reveal>
              I turn ideas into <em>products that ship.</em>
            </h2>
            <p className={s.body} data-reveal>{about.story}</p>
            <div className={s.stats}>
              <div><strong>3+</strong><span>years shipping</span></div>
              <div><strong>MERN</strong><span>+ AI</span></div>
              <div><strong>{projects.length}</strong><span>products</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className={s.section} style={{ height: `${SECTION_VH.stack}vh` }} aria-labelledby="sc-stack">
        <div className={s.sticky}>
          <div className={`${s.col} ${s.right}`}>
            <p className={s.kicker}>02 · The stack</p>
            <h2 id="sc-stack" className={s.h2} data-reveal>
              What I build <em>with.</em>
            </h2>
            <ol className={s.groups}>
              {skills.map((g, i) => (
                <li key={g.id} className={section === 'stack' && i === litGroup ? s.lit : undefined}>
                  <h3>{g.title}</h3>
                  <ul className={s.chips}>{g.items.map((item) => <li key={item}>{item}</li>)}</ul>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className={s.section} style={{ height: `${SECTION_VH.work}vh` }} aria-labelledby="sc-work">
        <div className={s.sticky}>
          <div className={s.workInfo}>
            <p className={s.kicker} id="sc-work">03 · Selected work</p>
            <div className={s.counter}>
              <span>{String(project + 1).padStart(2, '0')}</span>
              <i style={{ ['--w' as string]: `${((project + 1) / projects.length) * 100}%` }} />
              <span>{String(projects.length).padStart(2, '0')}</span>
            </div>
            <div key={proj.id} className={s.swap}>
              <h3 className={s.projName}>{proj.name}</h3>
              <p className={s.body}>{proj.description}</p>
              <ul className={s.features}>{proj.features.slice(0, 3).map((f) => <li key={f}>{f}</li>)}</ul>
              <ul className={s.tags}>{proj.techStack.map((t) => <li key={t}>{t}</li>)}</ul>
              <div className={s.actions} style={{ justifyContent: 'flex-start' }}>
                {proj.demo && <a href={proj.demo} target="_blank" rel="noreferrer">Live ↗</a>}
                {proj.github && <a href={proj.github} target="_blank" rel="noreferrer">Code ↗</a>}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={s.section} style={{ height: `${SECTION_VH.contact}vh` }} aria-labelledby="sc-contact">
        <div className={s.contactInner}>
          <p className={s.kicker}>04 · Contact</p>
          <h2 id="sc-contact" className={s.h2} data-reveal>
            Let’s build <em>what’s next.</em>
          </h2>
          <a className={s.mail} href={`mailto:${contact.email}`}>{contact.email}</a>
          <div className={s.actions}>
            {contact.resume && <a href={contact.resume} download>Résumé</a>}
            {contact.linkedin && <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
            {contact.github && <a href={contact.github} target="_blank" rel="noreferrer">GitHub</a>}
          </div>
        </div>
      </section>
    </div>
  );
}
