import { profile } from '../../data/profile';
import { skillCategories } from '../../data/skills';
import { SOCIAL_LINKS } from '../../data/navigation';

/** Skill names of one category in src/data/skills.ts (the same list the classic site shows). */
export const skillsOf = (id: string) => skillCategories.find((c) => c.id === id)?.skills.map((s) => s.name) ?? [];

/** Everything the frontier says about you comes from the site's shared profile data. */
export const HERO = {
  name: profile.name,
  role: profile.title,
  tagline: `${profile.title} | Exploring AI`,
  stack: ['React', 'Node.js', 'MongoDB', 'Express'],
  exploring: ['LLMs', 'RAG', 'AI Agents'],
  email: profile.email,
  location: profile.location,
  social: SOCIAL_LINKS,
  education: profile.education,
} as const;

/** Hobbies shown in the "Beyond code" segment. Not in your site data yet — add yours here (each becomes a 3D callout). */
export const HOBBIES: string[] = [];
