import type { CSSProperties } from 'react';
import { CHAPTERS, type ChapterId } from './chapters';
import { useJourney } from './store';
import { profile } from '../data/profile';
import { experiences } from '../data/experience';
import { projects } from '../data/projects';
import { skillCategories } from '../data/skills';
import { SOCIAL_LINKS } from '../constants/navigation';

const srOnly: CSSProperties = {
  position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0,
};

const products = (company: 'viacon' | 'bitcanny' | 'personal') => (
  <ul>
    {projects.filter((p) => p.company === company).map((p) => (
      <li key={p.id}><strong>{p.name}</strong>: {p.description}</li>
    ))}
  </ul>
);

const job = (company: string) => {
  const e = experiences.find((x) => x.company.startsWith(company))!;
  return <p>{e.role}, {e.company}, {e.duration}. {e.achievements.join(' ')}</p>;
};

const BODY: Record<ChapterId, React.ReactNode> = {
  origin: <p>{profile.name}, {profile.title}. {profile.education.degree}, {profile.education.university}, {profile.education.duration}, CGPA {profile.education.cgpa}.</p>,
  bitcanny: <>{job('Bitcanny')}{products('bitcanny')}</>,
  skills: <ul>{skillCategories.map((c) => <li key={c.id}>{c.title}: {c.skills.map((s) => s.name).join(', ')}</li>)}</ul>,
  viacon: <>{job('Viacon')}{products('viacon')}</>,
  lab: products('personal'),
  arrival: (
    <ul>
      <li><a tabIndex={-1} href={`mailto:${profile.email}`}>{profile.email}</a></li>
      <li><a tabIndex={-1} href={SOCIAL_LINKS.github}>GitHub</a></li>
      <li><a tabIndex={-1} href={SOCIAL_LINKS.linkedin}>LinkedIn</a></li>
      <li><a tabIndex={-1} href={profile.resumePath}>Resume (PDF)</a></li>
    </ul>
  ),
};

/** Every chapter's content as real HTML, for screen readers, search engines and copying. Visually hidden; the 3D scene shows it. */
export function ContentLayer() {
  const active = useJourney((s) => s.chapter);
  return (
    <div style={srOnly}>
      {CHAPTERS.map((c) => (
        <section key={c.id} id={`chapter-${c.id}`} aria-labelledby={`h-${c.id}`} aria-current={c.id === active ? 'step' : undefined}>
          <h2 id={`h-${c.id}`}>{c.title}</h2>
          {BODY[c.id]}
        </section>
      ))}
    </div>
  );
}
