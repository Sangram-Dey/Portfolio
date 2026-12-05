import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { portfolioData } from '../../data/portfolioData';
import { projects, type Project } from '../../data/projects';
import { education, experiences } from '../../data/experience';
import { screensOf, STORIES } from '../content';
import { SUMMARY } from '../../room/data/story';
import { asset } from '../../lib/asset';
import c from './classic.module.css';

gsap.registerPlugin(ScrollTrigger);

const SECTIONS = [
  { id: 'c-about', label: 'About' },
  { id: 'c-skills', label: 'Skills' },
  { id: 'c-projects', label: 'Projects' },
  { id: 'c-exp', label: 'Experience' },
  { id: 'c-contact', label: 'Contact' },
];
const MOTION = '(prefers-reduced-motion: no-preference)';
const CONTACT_LINE = 'Let’s build something together';

const sentences = (t: string) => t.match(/[^.!?]+[.!?]+\s*/g) ?? [t];
const scrollTo = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: matchMedia(MOTION).matches ? 'smooth' : 'auto' });
};
const COMPANY: Record<Project['company'], string> = { viacon: 'Viacon', bitcanny: 'Bitcanny', personal: 'Personal' };
const fine = () => matchMedia(`(pointer: fine) and ${MOTION}`).matches;

/** The front page (and the no-WebGL fallback): the same content as a plain page, each section with its own entrance. */
export function ClassicView({ onSwitch3d }: { onSwitch3d?: () => void }) {
  const { profile, about, skills, contact } = portfolioData;
  const root = useRef<HTMLDivElement>(null);
  const active = useActiveSection();
  const underline = useUnderline(active);
  const [copied, setCopied] = useState(false);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(root.current!);
    const q = gsap.utils.selector(root);
    mm.add(MOTION, () => {
      const on = (trigger: string, start = 'top 78%') => ({ trigger: q(trigger)[0], start, once: true });

      // intro: letters rise, the title types, the glow settles, the buttons pop
      gsap.from(q(`.${c.letter}`), { yPercent: 110, opacity: 0, duration: 0.7, stagger: 0.035, ease: 'power3.out' });
      const typed = q(`.${c.typed}`)[0];
      const t = { n: 0 };
      if (typed) gsap.to(t, {
        n: profile.title.length, duration: profile.title.length * 0.025, delay: 0.5, ease: 'none',
        onStart: () => { typed.textContent = ''; },
        onUpdate: () => { typed.textContent = profile.title.slice(0, Math.round(t.n)); },
      });
      gsap.to(q(`.${c.caret}`), { opacity: 0, duration: 0.4, delay: 0.6 + profile.title.length * 0.025 + 0.8 });
      gsap.from(q(`.${c.heroBg} > span`), { opacity: 0, duration: 2, stagger: 0.15, ease: 'power2.out' });
      gsap.from(q(`.${c.floor}`), { yPercent: 40, duration: 2.2, ease: 'power3.out' });
      // the profile hologram opens from a gold line, then its code writes in line by line and the tags float in
      const tl = gsap.timeline({ delay: 0.7, defaults: { ease: 'power3.out' } });
      tl.fromTo(q(`.${c.card}`), { clipPath: 'inset(50% -12px 50% -12px)', opacity: 0.4 }, { clipPath: 'inset(-12px -12px -12px -12px)', opacity: 1, duration: 0.9, ease: 'expo.out', clearProps: 'clipPath,opacity' })
        .from(q(`.${c.code} > span`), { x: -10, opacity: 0, duration: 0.35, stagger: 0.12 }, '-=0.3')
        .from(q(`.${c.stat}`), { y: 12, opacity: 0, duration: 0.5, stagger: 0.1 }, '-=0.2')
        .from(q(`.${c.orbit} li`), { scale: 0, opacity: 0, duration: 0.5, stagger: 0.08, ease: 'back.out(2.5)' }, '-=0.4');
      gsap.from(q(`.${c.heroLede}`), { opacity: 0, y: 12, duration: 0.6, delay: 0.9 });
      gsap.from(q(`.${c.heroActions} > *`), { opacity: 0, y: 14, scale: 0.9, duration: 0.5, stagger: 0.07, delay: 1.1, ease: 'back.out(2)' });

      // about: sentences come into focus one by one; the chips start stacked and spread out
      gsap.from(q(`.${c.sentence}`), { opacity: 0, filter: 'blur(6px)', duration: 0.7, stagger: 0.22, scrollTrigger: on('#c-about') });
      const chips = q(`.${c.chips} li`);
      const first = chips[0]?.getBoundingClientRect();
      if (first) gsap.from(chips, {
        x: (i) => first.left - chips[i].getBoundingClientRect().left,
        y: (i) => first.top - chips[i].getBoundingClientRect().top,
        rotation: (i) => (i % 2 ? 1 : -1) * (2 + i),
        opacity: 0, duration: 0.9, stagger: 0.05, ease: 'power3.out', scrollTrigger: on(`.${c.chips}`, 'top 85%'),
      });

      // skills: cards flip up from a tilt, in a wave
      gsap.from(q(`.${c.skill}`), {
        rotationX: -40, y: 50, opacity: 0, transformPerspective: 900, transformOrigin: '50% 100%',
        duration: 0.8, stagger: 0.09, ease: 'power3.out', clearProps: 'transform', scrollTrigger: on(`.${c.skills}`),
      });

      // experience: the line draws with the scroll; each entry lights its dot, its dates slide in from the left,
      // its card from the right, then its points and tools follow one by one
      gsap.from(q(`.${c.line}`), { scaleY: 0, ease: 'none', scrollTrigger: { trigger: q(`.${c.timeline}`)[0], start: 'top 75%', end: 'bottom 70%', scrub: true } });
      gsap.config({ nullTargetWarn: false }); // the education entry has no points or tools; those steps just skip
      for (const item of q(`.${c.item}`)) {
        const tl = gsap.timeline({ scrollTrigger: { trigger: item, start: 'top 78%', once: true }, defaults: { ease: 'power3.out' } });
        tl.from(item.querySelector(`.${c.dot}`), { scale: 0, duration: 0.4, ease: 'back.out(3)' })
          .from(item.querySelector(`.${c.when}`), { x: -24, opacity: 0, duration: 0.6 }, '<0.1')
          .from(item.querySelector(`.${c.job}`), { x: 30, opacity: 0, filter: 'blur(4px)', duration: 0.7 }, '<')
          .from(item.querySelectorAll(`.${c.wins} li`), { y: 10, opacity: 0, duration: 0.45, stagger: 0.07 }, '-=0.35')
          .from(item.querySelectorAll(`.${c.tags} li`), { scale: 0.8, opacity: 0, duration: 0.3, stagger: 0.03 }, '-=0.2');
      }

      // projects: the hologram powers on (a gold line opens into the screen, one scan sweeps down), the beam fades up,
      // then the spec panel types in line by line; the hologram drifts a little with the scroll
      q(`.${c.project}`).forEach((card) => {
        const frame = card.querySelector(`.${c.frame}`);
        const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 80%', once: true }, defaults: { ease: 'power3.out' } });
        tl.from(card.querySelector(`.${c.beam}`), { opacity: 0, scaleY: 0, duration: 0.6 })
          .fromTo(frame, { clipPath: 'inset(50% -12px 50% -12px)', opacity: 0.4 }, { clipPath: 'inset(-12px -12px -12px -12px)', opacity: 1, duration: 0.9, ease: 'expo.out', clearProps: 'clipPath,opacity' }, '<0.1')
          .fromTo(card.querySelector(`.${c.scan}`), { yPercent: -100, opacity: 1 }, { yPercent: 900, opacity: 0, duration: 1.3, ease: 'power1.inOut' }, '-=0.4')
          .from(card.querySelectorAll(`.${c.panel} > *`), { y: 16, opacity: 0, duration: 0.55, stagger: 0.07 }, '<0.1')
          .from(card.querySelectorAll(`.${c.features} li`), { x: -12, opacity: 0, duration: 0.4, stagger: 0.06 }, '-=0.4');
        gsap.fromTo(card.querySelector(`.${c.holo}`), { y: 24 }, { y: -24, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
      });

      // contact: the heading's words rise
      gsap.from(q(`.${c.word}`), { yPercent: 100, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out', scrollTrigger: on('#c-contact') });
      gsap.from(q(`.${c.contactActions} > *`), { opacity: 0, y: 14, duration: 0.5, stagger: 0.08, delay: 0.3, scrollTrigger: on('#c-contact') });
    });

    return () => mm.revert();
  }, [profile.title]);

  /** The intro's soft gold light follows the pointer. */
  const spotlight = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX}px`); // the background spans the viewport width
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  /** The hovered skill card tilts toward the pointer. */
  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (!fine()) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
    e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`);
  };
  const untilt = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty('--rx');
    e.currentTarget.style.removeProperty('--ry');
  };
  /** The email button leans toward the pointer. */
  const pull = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!fine()) return;
    const r = e.currentTarget.getBoundingClientRect();
    gsap.to(e.currentTarget, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4, ease: 'power3.out' });
  };
  const release = (e: React.PointerEvent<HTMLButtonElement>) => gsap.to(e.currentTarget, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
  const copy = () => {
    const mail = () => { location.href = `mailto:${contact.email}`; };
    if (!navigator.clipboard) return mail();
    navigator.clipboard.writeText(contact.email).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }, mail);
  };

  return (
    <div ref={root} className={c.root}>
      <div className={c.motes} aria-hidden="true">
        {MOTES.map((m, i) => (
          <span key={i} style={{ left: m.left, top: m.top, width: m.size, height: m.size, animationDuration: `${m.duration}s`, animationDelay: `${m.delay}s` }} />
        ))}
      </div>
      <nav className={c.nav} aria-label="Sections">
        <div className={c.navInner}>
          <a className={c.brand} href="#c-top" onClick={scrollTo('c-top')}>{profile.name}</a>
          <div className={c.links}>
            <ul>
              {SECTIONS.map((sct) => (
                <li key={sct.id}>
                  <a ref={underline.ref(sct.id)} href={`#${sct.id}`} onClick={scrollTo(sct.id)} aria-current={active === sct.id ? 'true' : undefined}>{sct.label}</a>
                </li>
              ))}
            </ul>
            <span className={c.underline} style={underline.style} aria-hidden="true" />
          </div>
          {onSwitch3d && <button type="button" className={c.back} onClick={onSwitch3d}>Switch to 3D</button>}
        </div>
      </nav>

      <header id="c-top" className={c.hero} onPointerMove={spotlight}>
        <div className={c.heroBg} aria-hidden="true">
          <span className={c.blobGold} />
          <span className={c.blobEmber} />
          <span className={c.stars} />
          <span className={c.floor} />
          <span className={c.horizon} />
          <span className={c.spot} />
        </div>
        <div className={c.heroText}>
          <p className={c.label}>{profile.location}</p>
          <h1 className={c.name} aria-label={profile.name}>
            {profile.name.split(' ').map((w) => (
              <span key={w} className={c.nameWord} aria-hidden="true">
                {[...w].map((ch, i) => <span key={i} className={c.letter}>{ch}</span>)}
              </span>
            ))}
          </h1>
          <p className={c.title}>
            <span className={c.srOnly}>{profile.title}</span>
            <span className={c.typed} aria-hidden="true">{profile.title}</span>
            <span className={c.caret} aria-hidden="true" />
          </p>
          <p className={c.heroLede}>{profile.tagline}</p>
          <div className={c.heroActions}>
            <a className={c.primary} href={`mailto:${contact.email}`}>Email me</a>
            {contact.github && <a href={contact.github} target="_blank" rel="noreferrer">GitHub</a>}
            {contact.linkedin && <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
            {contact.resume && <a href={contact.resume} download>Résumé</a>}
          </div>
        </div>
        <ProfileCard />
      </header>

      <Section n={1} id="c-about" title="About">
        <p className={c.story}>{sentences(about.story).map((t) => <span key={t} className={c.sentence}>{t}</span>)}</p>
        <ul className={c.chips}>{about.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
      </Section>

      <Section n={2} id="c-skills" title="Skills">
        <div className={c.skills}>
          {skills.map((k) => (
            <div key={k.id} className={c.skill}>
              <div className={c.skillInner} style={{ '--c': k.color } as React.CSSProperties} onPointerMove={tilt} onPointerLeave={untilt}>
                <h3>{k.title}</h3>
                <ul className={c.tags}>{k.items.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section n={3} id="c-projects" title="Projects">
        <p className={c.intro}>Seven products: three for clients at Viacon, two live with real customers from Bitcanny, and two I built on my own.</p>
        <div className={c.projects}>
          {projects.map((p, i) => <ProjectCard key={p.id} p={p} i={i} />)}
        </div>
      </Section>

      <Section n={4} id="c-exp" title="Experience & education">
        <div className={c.timeline}>
          <span className={c.line} aria-hidden="true" />
          <ol className={c.items}>
            {experiences.map((x) => (
              <li key={x.id} className={c.item}>
                <span className={c.dot} aria-hidden="true" />
                <div className={c.when}>
                  <p className={c.label}>{x.duration}</p>
                  <p className={c.where}>{x.location}</p>
                </div>
                <div className={c.job}>
                  <div className={c.jobHead}>
                    <h3>{x.role}</h3>
                    {x.current && <span className={c.badge}>Current</span>}
                  </div>
                  <p className={c.org}>{x.company}</p>
                  <ul className={c.wins}>{x.achievements.map((w) => <li key={w}>{w}</li>)}</ul>
                  <ul className={c.tags}>{x.technologies.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              </li>
            ))}
            <li className={`${c.item} ${c.school}`}>
              <span className={c.dot} aria-hidden="true" />
              <div className={c.when}>
                <p className={c.label}>{education.duration}</p>
                <p className={c.where}>Education</p>
              </div>
              <div className={c.job}>
                <h3>{education.degree}</h3>
                <p className={c.org}>{education.school}</p>
              </div>
            </li>
          </ol>
        </div>
      </Section>

      <section id="c-contact" className={c.contact} aria-label="Contact">
        <p className={c.label}>05 — Contact</p>
        <h2 className={c.contactTitle} aria-label={CONTACT_LINE}>
          {CONTACT_LINE.split(' ').map((w) => <span key={w} className={c.wordMask} aria-hidden="true"><span className={c.word}>{w}</span></span>)}
        </h2>
        <p className={c.lede}>Have a product idea or a role in mind? I’d love to hear about it. Email is the quickest way to reach me.</p>
        <div className={c.contactActions}>
          <button type="button" className={c.primary} onClick={copy} onPointerMove={pull} onPointerLeave={release}>
            {copied ? 'Copied ✓' : contact.email}
          </button>
          {contact.github && <a href={contact.github} target="_blank" rel="noreferrer">GitHub</a>}
          {contact.linkedin && <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
          {contact.resume && <a href={contact.resume} download>Résumé</a>}
        </div>
        <p className={c.hint} aria-live="polite">{copied ? 'Email address copied to your clipboard.' : 'Click to copy the address.'}</p>
      </section>

      <footer className={c.footer}>© {new Date().getFullYear()} {profile.name}</footer>
    </div>
  );
}

/** Tokens of the intro hologram's code: [kind, text]; kinds map to colours in the stylesheet. */
type Line = [string, string][];
const str = (t: string): [string, string] => ['s', `'${t}'`];
const prop = (key: string, value: string, indent = '  '): Line => [['p', `${indent}${key}: `], str(value), ['p', ',']];
const list = (key: string, xs: string[], indent = '  '): Line => [
  ['p', `${indent}${key}: [`],
  ...xs.flatMap((x, i): Line => (i ? [['p', ', '], str(x)] : [str(x)])),
  ['p', '],'],
];
const CODE: Line[] = [
  [['k', 'const '], ['v', 'sangram'], ['p', ' = {']],
  prop('name', 'Sangram Dey'),
  prop('role', 'Full Stack Developer'),
  list('frontend', ['React.js', 'Next.js', 'Redux', 'JavaScript', 'TypeScript']),
  list('backend', ['Node.js', 'Express.js', 'Strapi', 'REST APIs']),
  list('databases', ['MongoDB', 'PostgreSQL', 'Redis']),
  list('tools', ['BullMQ']),
  list('ai', ['RAG', 'LLM Integration', 'OpenAI', 'Gemini', 'AI Agents']),
  [['p', '  experience: {']],
  prop('productsShipped', '10+', '    '),
  list('focus', ['Scalable SaaS', 'AI-Powered Applications', 'System Design', 'Background Jobs & Queues'], '    '),
  [['p', '  },']],
  prop('basedIn', 'Kolkata, India'),
  prop('mindset', 'Build. Ship. Scale. Innovate.'),
  [['p', '};']],
];
const ORBIT = ['React.js', 'Node.js', 'Express.js', 'Redis', 'OpenAI', 'BullMQ'];

/** Soft gold motes drifting up behind the whole page; positions come from the index so every render matches. */
const MOTES = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  top: `${(i * 61) % 100}%`,
  size: 2 + (i % 3),
  duration: 14 + ((i * 7) % 12),
  delay: -((i * 3.3) % 20),
}));

/** The intro's right side: a gold hologram of a code card with the headline stats, tech tags floating round it. */
function ProfileCard() {
  return (
    <div className={c.heroSide} aria-hidden="true">
      <ul className={c.orbit}>{ORBIT.map((t) => <li key={t}>{t}</li>)}</ul>
      <div className={c.card}>
        <span className={c.corners} />
        <p className={c.hud}>PROFILE // SANGRAM.TS</p>
        <pre className={c.code}>
          {CODE.map((line, i) => (
            <span key={i}>{line.map(([k, t], j) => <span key={j} className={c[`t${k}`]}>{t}</span>)}{'\n'}</span>
          ))}
        </pre>
        <div className={c.stats}>
          {SUMMARY.stats.map(([big, small]) => (
            <div key={small} className={c.stat}><strong>{big}</strong><span>{small}</span></div>
          ))}
        </div>
      </div>
      <span className={c.beam} />
    </div>
  );
}

/** One project as a gold hologram: a projected screen (pick shots with the dots) beside its spec panel; sides alternate. */
function ProjectCard({ p, i }: { p: Project; i: number }) {
  const shots = screensOf(p);
  const [shot, setShot] = useState(0);
  const story = STORIES[p.id];
  const no = String(i + 1).padStart(2, '0');
  return (
    <article className={c.project}>
      <div className={c.holo}>
        <div className={c.frame}>
          <span className={c.corners} aria-hidden="true" />
          <p className={c.hud} aria-hidden="true">PRJ-{no} // {COMPANY[p.company].toUpperCase()}</p>
          <div className={c.screen}>
            {shots.map((src, k) => (
              <img key={src} src={asset(src)} alt={k === shot ? `${p.name} screenshot ${k + 1} of ${shots.length}` : ''} loading="lazy"
                className={k === shot ? c.on : undefined} aria-hidden={k !== shot} onLoad={k === 0 ? () => ScrollTrigger.refresh() : undefined} />
            ))}
            <span className={c.scan} aria-hidden="true" />
          </div>
          {shots.length > 1 && (
            <div className={c.shots}>
              {shots.map((src, k) => (
                <button key={src} type="button" aria-label={`Show ${p.name} screenshot ${k + 1}`} aria-pressed={k === shot} onClick={() => setShot(k)} />
              ))}
            </div>
          )}
        </div>
        <span className={c.beam} aria-hidden="true" />
      </div>
      <div className={c.panel}>
        <p className={c.label}>{no} · {COMPANY[p.company]}</p>
        <h3>{p.name}</h3>
        <p className={c.tagline}>{p.tagline}</p>
        <p className={c.desc}>{p.description}</p>
        {story && (
          <dl className={c.brief}>
            <div><dt>The problem</dt><dd>{story.problem}</dd></div>
            <div><dt>My part</dt><dd>{story.contribution}</dd></div>
          </dl>
        )}
        <ul className={c.features}>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
        <ul className={c.tags}>{p.techStack.map((t) => <li key={t}>{t}</li>)}</ul>
        {(p.demo || p.github) && (
          <div className={c.projectLinks}>
            {p.demo && <a href={p.demo} target="_blank" rel="noreferrer">Live ↗</a>}
            {p.github && <a href={p.github} target="_blank" rel="noreferrer">GitHub ↗</a>}
          </div>
        )}
      </div>
    </article>
  );
}

function Section({ n, id, title, children }: { n: number; id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className={c.section} aria-labelledby={`${id}-h`}>
      <p className={c.label}>{String(n).padStart(2, '0')} — {title.split(' ')[0]}</p>
      <h2 id={`${id}-h`} className={c.h2}>{title}</h2>
      {children}
    </section>
  );
}

/** Follow the section at the reading line, including the first and last page positions. */
function useActiveSection() {
  const [id, setId] = useState('');
  useEffect(() => {
    const update = () => {
      const sections = SECTIONS.map((section) => document.getElementById(section.id));
      const line = window.innerHeight * 0.4;
      let current = '';
      sections.forEach((el) => { if (el && el.getBoundingClientRect().top <= line) current = el.id; });
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) current = SECTIONS[SECTIONS.length - 1].id;
      setId(current);
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update); };
  }, []);
  return id;
}

/** Position of the gold underline under the active nav link (it slides between links). */
function useUnderline(active: string) {
  const links = useRef(new Map<string, HTMLAnchorElement>());
  const [style, setStyle] = useState<React.CSSProperties>({ opacity: 0 });
  useEffect(() => {
    const place = () => {
      const a = links.current.get(active);
      setStyle(a ? { opacity: 1, width: a.offsetWidth, transform: `translateX(${a.offsetLeft}px)` } : { opacity: 0 });
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [active]);
  return { style, ref: (id: string) => (el: HTMLAnchorElement | null) => { if (el) links.current.set(id, el); else links.current.delete(id); } };
}
