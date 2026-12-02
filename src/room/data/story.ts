import { skillsOf } from './profile';

/** The summary card on the main monitor. */
export const SUMMARY = {
  headline: 'FULL STACK DEVELOPER · MERN + AI',
  lines: [
    'I build web apps from start to finish: clean React screens, secure APIs, payments and data.',
    'I also add AI to them: reports written by an LLM, and search that answers from your own documents.',
  ],
  stats: [
    ['3+', 'years shipping'],
    ['10+', 'products shipped'],
    ['SaaS + AI', 'my focus'],
  ] as [string, string][],
};

/** The three milestones of the journey overview. */
export const MILESTONES = [
  { title: 'FRONTEND', line: 'Interfaces people use' },
  { title: 'FULL STACK', line: 'Whole products, end to end' },
  { title: 'AI FULL STACK', line: 'Products that think' },
];

/** Skill hubs for the toolkit chapter, from src/data/skills.ts. */
export const SKILL_HUBS = [
  { title: 'FRONTEND', color: '#ff6bd5', skills: skillsOf('frontend') },
  { title: 'BACKEND', color: '#b18cff', skills: skillsOf('backend') },
  { title: 'DATA', color: '#3ecf8e', skills: skillsOf('database').filter((s) => !/design|optimi/i.test(s)) },
  { title: 'AI', color: '#a78bff', skills: skillsOf('ai') },
  { title: 'CLOUD & DEVOPS', color: '#ffb547', skills: skillsOf('cloud') },
  { title: 'PAYMENTS', color: '#7ff3ff', skills: skillsOf('payments').slice(0, 4) },
];
