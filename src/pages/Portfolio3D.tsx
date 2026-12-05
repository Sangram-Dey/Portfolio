import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { prefersReducedMotion } from '../lib/capability';
import { playBoot } from '../room/animation/timeline';
import { portfolioData } from '../data/portfolioData';
import { projects } from '../data/projects';
import { fade } from '../portfolio/ui/script';
import { ShowcaseWords } from '../portfolio/ui/Sections';
import { DIVE, film, inStage, sectionOf, sideOf, TEXT, TOTAL, VH_PER_BEAT } from '../portfolio/film';
import { GuideBar } from '../room/components/GuideBar';
import { BRANCHES, HERO, screensOf, STORIES } from '../portfolio/content';
import { nodeOf } from '../portfolio/circuitLayout';
import { finePointer, useInteract } from '../portfolio/interact';
import { Viewer } from '../portfolio/Viewer';
import { Typed, typingOrder } from '../portfolio/Typed';
import { FaDownload, FaEnvelope, FaGithub, FaLinkedinIn } from 'react-icons/fa';
import { SmokeTrail } from '../portfolio/SmokeTrail';
import { GoldPointer, ScrollMarker } from '../portfolio/Pointer';
import { buildFilmTimeline } from '../portfolio/timeline';
import { GlowWipe } from '../portfolio/GlowWipe';
import { CanvasGuard } from '../portfolio/CanvasGuard';
// Audio and narration are temporarily disabled; their implementations remain in portfolio/.
// import { SoundToggle, useSoundDirector } from '../portfolio/SoundControls';
// import { sound } from '../portfolio/sound';
// import { END_SAY } from '../portfolio/narration';
import s from '../portfolio/ui/story.module.css';
import p from '../portfolio/portfolio.module.css';

const PortfolioCanvas = lazy(() => import('../portfolio/PortfolioCanvas'));
const { profile, about, contact } = portfolioData;
type TextId = string;

const CHAPTERS: { id: TextId; label: string }[] = [
  { id: 'intro', label: 'Intro' },
  { id: 'hero', label: 'Hello' },
  { id: 'about', label: 'About' },
  { id: 'branch0', label: 'Skills' },
  { id: 'project0', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
];
/** The glass navbar's links, each to the chapter it opens. */
const NAV: { id: TextId; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'branch0', label: 'Skills' },
  { id: 'project0', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
];
const chapterAt = (b: number): TextId => CHAPTERS.map((c) => c.id).findLast((id) => TEXT[id] && b >= TEXT[id][0] - 1.5) ?? 'intro';

/** Magnetic links: the one under the pointer leans toward it, and lets go when the pointer leaves. */
const magnet = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse') return;
  for (const a of e.currentTarget.querySelectorAll<HTMLElement>('a, button')) {
    const r = a.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    const near = Math.abs(x) < r.width / 2 + 12 && Math.abs(y) < r.height / 2 + 12;
    a.style.transform = near ? `translate(${x * 0.25}px, ${y * 0.35}px)` : '';
  }
};
const unmagnet = (e: React.PointerEvent<HTMLElement>) => e.currentTarget.querySelectorAll<HTMLElement>('a, button').forEach((a) => { a.style.transform = ''; });

/** Typing speed (characters a second) for the page's text; reduced motion shows it all at once. */
const CPS = 75;

/** The panel class for a text window's side (always opposite its visual). */
const sideClass = (id: string) => ({ left: p.left, right: p.right, center: p.center })[sideOf(id)];

function usePoll<T>(read: () => T, ms = 150) {
  const [v, setV] = useState(read);
  useEffect(() => {
    const t = setInterval(() => setV(read), ms);
    return () => clearInterval(t);
  }, [read, ms]);
  return v;
}
const readChapter = () => chapterAt(film.beat);
const readSection = () => sectionOf(film.beat);
// the giant section word only beside the about text (elsewhere text moves side to side, and the word would sit behind it)
const readNoWord = () => !inStage(film.beat) || sectionOf(film.beat) !== 'about';
const readInRoom = () => !inStage(film.beat);

/** A branch's skill rows. They own the hover state, so pointing at a row re-renders only these rows, not the whole page. */
function SkillRows({ branch }: { branch: number }) {
  const skill = useInteract((st) => st.skill);
  const setSkill = useInteract((st) => st.setSkill);
  return (
    <dl className={p.skills}>
      {BRANCHES[branch].skills.map((sk, m) => (
        <div key={sk.name} className={skill === nodeOf(branch, m) ? p.on : undefined} onPointerEnter={() => setSkill(nodeOf(branch, m))} onPointerLeave={() => setSkill(-1)}>
          <dt>{sk.name}</dt>
          <dd>{sk.use}</dd>
        </div>
      ))}
    </dl>
  );
}

function Loader({ done, onDone }: { done: boolean; onDone: () => void }) {
  const { progress, active } = useProgress();
  const loaded = !active && progress >= 100;
  useEffect(() => {
    if (loaded && !done) {
      const t = setTimeout(onDone, 400);
      return () => clearTimeout(t);
    }
  }, [loaded, done, onDone]);
  return (
    <div className={`${s.loader} ${done ? s.loaderOut : ''}`} aria-hidden={done}>
      <p className={s.eyebrow}>{profile.name}</p>
      <div className={s.loaderBar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <div style={{ transform: `scaleX(${progress / 100})` }} />
      </div>
      <p className={s.eyebrow}>{loaded ? 'Ready' : `Loading · ${Math.round(progress)}%`}</p>
    </div>
  );
}

/**
 * /portfolio: the coding room; the laptop screen (already showing the hero) glows and wipes into the showcase:
 * about, skills, projects, contact. Each text beat is on screen only while its visual is.
 */
/** Loaded only when the visitor picks "Switch to 3D"; onClassic goes back, onFail falls back when WebGL breaks. */
export default function Portfolio3D({ onClassic, onFail }: { onClassic: () => void; onFail: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [ended, setEnded] = useState(false);
  const endFirst = useRef<HTMLButtonElement>(null);
  const page = useRef<HTMLElement>(null);
  // useSoundDirector(page);
  const track = useRef<HTMLDivElement>(null);
  const cue = useRef<HTMLParagraphElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const heroGlow = useRef<HTMLDivElement>(null);
  const heroName = useRef<HTMLHeadingElement>(null);
  const viewer = useInteract((st) => st.viewer);
  const openViewer = useInteract((st) => st.openViewer);
  const [copied, setCopied] = useState(false);
  const fades = useRef<Partial<Record<TextId, HTMLElement | null>>>({});
  const chapter = usePoll(readChapter);
  const section = usePoll(readSection);
  const noWord = usePoll(readNoWord);
  const inRoom = usePoll(readInRoom);

  const scroll = useRef<ReturnType<typeof buildFilmTimeline> | null>(null);
  useLayoutEffect(() => {
    if (!track.current) return;
    // replay: the room is dark again, exactly as on arrival, and powers on the same way; the end shows the ending card
    const ctl = buildFilmTimeline(track.current, { cue: cue.current, progress: progress.current }, prefersReducedMotion(), () => { /* sound.play('system_awaken'); */ playBoot(prefersReducedMotion(), () => {}); }, setEnded);
    scroll.current = ctl;
    return () => {
      ctl.dispose();
      scroll.current = null;
    };
  }, []);

  // text follows the page beat every frame (the same beat the 3D reads), in either scroll direction
  useEffect(() => {
    let raf = 0;
    // the hero's name leans toward the pointer (mouse only, eased)
    const tiltOn = finePointer() && !prefersReducedMotion();
    const aim = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      aim.x = (e.clientX / innerWidth) * 2 - 1;
      aim.y = (e.clientY / innerHeight) * 2 - 1;
    };
    if (tiltOn) addEventListener('pointermove', onMove, { passive: true });
    // each panel types from the moment it comes on screen, and starts over if it leaves and comes back
    const since: Partial<Record<TextId, number>> = {};
    const instant = prefersReducedMotion();
    // const typedLen: Partial<Record<TextId, number>> = {};
    // const clicked: Partial<Record<TextId, number>> = {};
    const tick = () => {
      if (tiltOn && heroName.current) {
        tilt.x += (aim.x - tilt.x) * 0.08;
        tilt.y += (aim.y - tilt.y) * 0.08;
        const a = Math.hypot(tilt.x, tilt.y);
        heroName.current.style.rotate = a > 1e-3 ? `${-tilt.y / a} ${tilt.x / a} 0 ${(a * 9).toFixed(2)}deg` : '';
      }
      // the room's caption bar (its own story), gone before the dive into the screen
      if (caption.current) {
        const b = film.beat;
        const a = b >= DIVE.peak ? 0 : 1 - Math.min(1, Math.max(0, (b - (DIVE.start - 0.9)) / 0.6));
        caption.current.style.opacity = String(a);
        caption.current.style.visibility = a > 0.01 ? 'visible' : 'hidden';
      }
      // the laptop screen's warm light carries on behind the hero after the bloom, then fades into the dark stage
      if (heroGlow.current) {
        const b = film.beat;
        const g = inStage(b) ? Math.min(1, Math.max(0, (TEXT.hero[1] + 0.6 - b) / 1.6)) : 0;
        heroGlow.current.style.opacity = String(g);
        heroGlow.current.style.visibility = g > 0.01 ? 'visible' : 'hidden';
      }
      for (const [id, el] of Object.entries(fades.current) as [TextId, HTMLElement | null][]) {
        if (!el) continue;
        const { alpha, y } = fade(film.beat, TEXT[id]);
        el.style.opacity = String(Math.min(1, alpha * 1.6));
        el.style.setProperty('--k', alpha.toFixed(3)); // drives the line-by-line mask reveals in the CSS
        el.style.visibility = alpha > 0.01 ? 'visible' : 'hidden';
        el.style.translate = `0 ${y}px`;
        if (alpha > 0.05) since[id] ??= performance.now();
        else if (alpha < 0.01) delete since[id];
        const typedSoFar = instant ? 1e5 : since[id] === undefined ? 0 : ((performance.now() - since[id]!) / 1000) * CPS;
        el.style.setProperty('--tp', typedSoFar.toFixed(1));
        // a key click while this panel is still typing (sound.ts spaces the clicks out)
        // typedLen[id] ??= Math.max(0, ...[...el.querySelectorAll<HTMLElement>(`.${p.typed}`)].map((t) => Number(t.style.getPropertyValue('--o')) + t.childElementCount));
        // if (!instant && alpha > 0.05 && Math.floor(typedSoFar) > (clicked[id] ?? 0) && typedSoFar < typedLen[id]!) sound.play('key');
        // clicked[id] = Math.floor(typedSoFar);
        // the hero lands still a little large from the screen it came through, and settles
        if (id === 'hero') el.style.scale = film.beat < TEXT.hero[0] + 1 ? String(1 + 0.3 * (1 - alpha)) : '';
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', onMove);
    };
  }, []);

  // the room powers on once everything has loaded; only then can you scroll
  const onLoaded = useCallback(() => {
    setLoaded(true);
    // sound.play('system_awaken');
    playBoot(prefersReducedMotion(), () => setReady(true));
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = ready ? '' : 'hidden';
    if (ready && viewer < 0) scroll.current?.start();
    else scroll.current?.stop();
    return () => { document.documentElement.style.overflow = ''; };
  }, [ready, viewer]);

  const jump = useCallback((id: TextId) => scroll.current?.toBeat(id === 'intro' ? 0 : TEXT[id][0] + 0.6), []);
  const replay = useCallback(() => scroll.current?.restart(), []);
  useEffect(() => {
    if (!ended) return;
    endFirst.current?.focus({ preventScroll: true });
    // sound.play('panel_reveal');
    // sound.say(END_SAY);
  }, [ended]); // keyboard users land on the options

  const idx = CHAPTERS.findIndex((c) => c.id === chapter);
  const heroOrder = typingOrder();
  const aboutOrder = typingOrder(0);
  const panel = (id: TextId) => (el: HTMLElement | null) => { fades.current[id] = el; };

  return (
    <main ref={page} className={`${s.page} ${p.theme}`} aria-label={`${profile.name}, portfolio. Scroll to explore.`}>
      <div ref={heroGlow} className={p.heroGlow} aria-hidden="true" />
      <ShowcaseWords section={section} hidden={noWord} />
      <div className={s.stage} aria-hidden="true">
        <CanvasGuard onFail={onFail}>
          <Suspense fallback={null}>
            <PortfolioCanvas />
          </Suspense>
        </CanvasGuard>
      </div>
      <SmokeTrail />
      <GlowWipe />
      <Loader done={loaded} onDone={onLoaded} />

      <header className={`${s.top} ${p.glassTop}`}>
        <button type="button" data-sound="ui_home" className={p.wordmark} onClick={() => jump('intro')} aria-label={`${profile.name}, back to the start`}>
          <i className={p.mark} aria-hidden="true" />
          Sangram Dey
        </button>
        <nav className={p.navLinks} aria-label="Sections">
          {NAV.map((n, i) => (
            <button key={n.id} type="button" data-sound="ui_nav" data-sound-pitch={2 ** ((i * 3) / 12)} onClick={() => jump(n.id)} aria-current={chapter === n.id ? 'location' : undefined}>
              {n.label}
            </button>
          ))}
        </nav>
        <p className={`${s.sceneLabel} ${p.sceneLabelSmall}`} aria-live="polite">
          <span>{String(idx + 1).padStart(2, '0')}</span> {CHAPTERS[idx].label}
        </p>
        <div className={s.topActions}>
          {/* <SoundToggle /> */}
          <button type="button" data-sound="panel_close" onClick={onClassic}>Classic view</button>
        </div>
      </header>

      <nav className={`${s.rail} ${p.rail} ${inRoom ? p.railQuiet : ''}`} aria-label="Chapters">
        <div className={s.railTrack}><div ref={progress} className={s.railFill} /></div>
        <ol>
          {CHAPTERS.map((c, i) => (
            <li key={c.id}>
              <button type="button" onClick={() => jump(c.id)} aria-current={c.id === chapter ? 'step' : undefined} className={i <= idx ? s.dotDone : undefined}>
                <span className={s.dot} aria-hidden="true" />
                <span className={s.dotLabel}>{c.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <p ref={cue} className={`${s.cue} ${ready ? '' : s.hidden}`} style={{ bottom: '7rem' }}>Scroll to start the story ↓</p> {/* above the room's caption bar */}

      {/* the room tells its own story, as on /launch: the caption bar under the scene */}
      <div ref={caption} style={{ position: 'fixed', inset: 'auto 0 0 0', zIndex: 10, pointerEvents: 'none', visibility: ready ? 'visible' : 'hidden' }}>
        <GuideBar />
      </div>

      {/* through the screen: the identity it was already showing */}
      <section ref={panel('hero')} className={`${p.panel} ${p.noScrim} ${p.heroPanel} ${sideClass('hero')}`} aria-label="Hello">
        <p className={p.kicker}>02 · Hello</p>
        <h1 ref={heroName} className={`${p.hero} ${p.heroName} ${p.typeLine}`}><Typed text={HERO.name} at={heroOrder(HERO.name)} /></h1>
        <p className={`${p.role} ${p.typeLine}`}><Typed text={HERO.title} at={heroOrder(HERO.title)} /></p>
        <p className={`${p.body} ${p.typeLine}`}><Typed text={HERO.intro} at={heroOrder(HERO.intro)} /></p>
        <p className={`${p.body} ${p.focus} ${p.typeLine}`}><Typed text={HERO.focus} at={heroOrder(HERO.focus)} /></p>
        <div className={p.actions} onPointerMove={magnet} onPointerLeave={unmagnet}>
          <button type="button" className={`${p.cta} ${p.ctaMain}`} onClick={() => jump('project0')}>See my work</button>
          <button type="button" className={p.cta} onClick={() => jump('contact')}>Get in touch</button>
        </div>
      </section>

      <section ref={panel('about')} className={`${p.panel} ${sideClass('about')}`} aria-label="About">
        <p className={p.kicker}>03 · About me</p>
        <h2 className={`${p.heading} ${p.typeLine}`}>
          <Typed text="I turn ideas into " at={aboutOrder('I turn ideas into ')} />
          <em><Typed text="products that ship." at={aboutOrder('products that ship.')} /></em>
        </h2>
        <p className={`${p.body} ${p.typeLine}`}><Typed text={about.story} at={aboutOrder(about.story)} /></p>
        <ul className={p.list}>{about.highlights.slice(0, 4).map((h, n) => <li key={h} style={{ '--n': n } as React.CSSProperties}>{h}</li>)}</ul>
      </section>

      {/* the skills circuit: one branch at a time, beside its glowing nodes */}
      {BRANCHES.map((br, i) => (
        <section key={br.id} ref={panel(`branch${i}`)} className={`${p.panel} ${sideClass(`branch${i}`)}`} aria-label={`Skills: ${br.title}`}>
          <p className={p.kicker}>04 · Skills · {String(i + 1).padStart(2, '0')} / {String(BRANCHES.length).padStart(2, '0')}</p>
          <h2 className={p.heading}>{br.title}</h2>
          <SkillRows branch={i} />
        </section>
      ))}

      {/* the projects: each forms with its own motion on the right; its story here */}
      {projects.map((pr, j) => (
        <section key={pr.id} ref={panel(`project${j}`)} className={`${p.panel} ${p.projectPanel} ${sideClass(`project${j}`)}`} aria-label={`Project: ${pr.name}`}>
          <p className={p.kicker}>05 · Projects · {String(j + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</p>
          {(() => {
            const order = typingOrder(4);
            const story = STORIES[pr.id];
            return (
              <>
                <h2 className={`${p.heading} ${p.typeLine}`}><Typed text={pr.name} at={order(pr.name)} /></h2>
                <p className={`${p.role} ${p.typeLine}`}><Typed text={pr.tagline} at={order(pr.tagline)} /></p>
                <p className={`${p.body} ${p.typeLine}`}><Typed text={pr.description} at={order(pr.description)} /></p>
                <dl className={p.story}>
                  <div><dt>Problem</dt><dd><Typed text={story.problem} at={order(story.problem)} /></dd></div>
                  <div><dt>My part</dt><dd><Typed text={story.contribution} at={order(story.contribution)} /></dd></div>
                  <div>
                    <dt>Highlights</dt>
                    <dd>
                      <ul className={p.highlights}>
                        {pr.features.slice(0, 3).map((f) => <li key={f}><Typed text={f} at={order(f)} /></li>)}
                      </ul>
                    </dd>
                  </div>
                </dl>
              </>
            );
          })()}
          <div className={p.actions} onPointerMove={magnet} onPointerLeave={unmagnet}>
            {pr.demo && <a href={pr.demo} target="_blank" rel="noreferrer">Live ↗</a>}
            {pr.github && <a href={pr.github} target="_blank" rel="noreferrer">GitHub ↗</a>}
            <button type="button" className={p.view} data-sound="panel_reveal" onClick={() => openViewer(j)}>Screens ({screensOf(pr).length})</button>
          </div>
        </section>
      ))}

      <section ref={panel('contact')} className={`${p.panel} ${p.contactPanel} ${sideClass('contact')}`} aria-label="Contact">
        <p className={p.kicker}>06 · Contact</p>
        <h2 className={`${p.hero} ${p.contactTitle} ${p.typeLine}`}>
          <Typed text="Let’s build " at={0} />
          <em><Typed text="what’s next." at={12} /></em>
        </h2>
        <p className={p.body}>Building a product, or hiring for one? Pick whichever channel suits you. I’d love to hear what you’re working on.</p>
        <ul className={p.cards}>
          <li style={{ '--n': 0 } as React.CSSProperties}>
            <a href={`mailto:${contact.email}`} data-sound="ui_link">
              <span className={p.icon} aria-hidden="true"><FaEnvelope /></span>
              <strong>Email</strong>
              <span className={p.cardValue}>{contact.email}</span>
            </a>
            <button
              type="button"
              data-sound="ui_copy"
              className={p.copy}
              onClick={() => navigator.clipboard?.writeText(contact.email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); })}
            >
              {copied ? 'Copied ✓' : 'Copy address'}
            </button>
          </li>
          {contact.linkedin && (
            <li style={{ '--n': 1 } as React.CSSProperties}>
              <a href={contact.linkedin} target="_blank" rel="noreferrer">
                <span className={p.icon} aria-hidden="true"><FaLinkedinIn /></span>
                <strong>LinkedIn</strong>
                <span className={p.cardValue}>Let’s connect ↗</span>
              </a>
            </li>
          )}
          {contact.github && (
            <li style={{ '--n': 2 } as React.CSSProperties}>
              <a href={contact.github} target="_blank" rel="noreferrer">
                <span className={p.icon} aria-hidden="true"><FaGithub /></span>
                <strong>GitHub</strong>
                <span className={p.cardValue}>See the code ↗</span>
              </a>
            </li>
          )}
          {contact.resume && (
            <li style={{ '--n': 3 } as React.CSSProperties}>
              <a href={contact.resume} download data-sound="ui_download">
                <span className={p.icon} aria-hidden="true"><FaDownload /></span>
                <strong>Résumé</strong>
                <span className={p.cardValue}>Download PDF</span>
              </a>
            </li>
          )}
        </ul>
        <p className={p.signoff}>
          <span>Based in {profile.location}</span>
          <span aria-hidden="true">·</span>
          <button type="button" data-sound="replay" onClick={replay}>Replay from the start ↺</button>
        </p>
      </section>

      {/* the end: the room has powered down; nothing restarts until the visitor chooses */}
      <section className={`${p.endCard} ${ended ? p.endOn : ''}`} aria-label="End of the tour" aria-hidden={!ended} aria-live="polite">
        <p className={p.kicker}>That’s the tour</p>
        <h2 className={p.hero}>Thanks for <em>stopping by.</em></h2>
        <p className={p.body}>
          That’s how I work: {BRANCHES.length} skill areas, {projects.length} projects and 3+ years of building with MERN and AI.
        </p>
        <p className={p.body}>Have a project or a role in mind? Let’s talk.</p>
        <div className={p.endActions} onPointerMove={magnet} onPointerLeave={unmagnet}>
          <button ref={endFirst} type="button" className={`${p.cta} ${p.ctaMain}`} data-sound="replay" onClick={replay} tabIndex={ended ? 0 : -1}>Watch again ↺</button>
          <button type="button" className={p.cta} onClick={() => jump('project0')} tabIndex={ended ? 0 : -1}>Revisit the projects</button>
          <button type="button" className={p.cta} onClick={() => jump('contact')} tabIndex={ended ? 0 : -1}>Get in touch</button>
          {contact.resume && <a className={p.cta} href={contact.resume} download data-sound="ui_download" tabIndex={ended ? 0 : -1}>Download résumé</a>}
        </div>
        <p className={p.endHint}>Or scroll up to look back at any part.</p>
      </section>

      <Viewer />
      <ScrollMarker />
      <GoldPointer />
      <div ref={track} className={s.track} style={{ height: `${TOTAL * VH_PER_BEAT}vh` }} aria-hidden="true" />
    </main>
  );
}
