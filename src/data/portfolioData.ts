import { asset } from '../lib/asset';
import { SOCIAL_LINKS } from './navigation';

/**
 * Profile, about, skills and contact links, in one place. The 3D page and the classic view both read this
 * file (projects live in projects.ts, experience in experience.ts). Leave a link undefined and its button is simply not shown;
 * never put a made-up URL or a skill percentage here.
 */
export type Link = { label: string; href: string };

export type SkillBook = { id: string; title: string; color: string; items: string[] };

export const portfolioData = {
  profile: {
    name: 'Sangram Dey',
    title: 'Full Stack Developer · AI Engineer in Progress',
    tagline: 'I turn product ideas into working applications—from responsive interfaces and secure APIs to payments and practical AI features.',
    location: 'Kolkata, West Bengal',
  },
  about: {
    story:
      'I’m Sangram, a full stack developer based in Kolkata. For over 3 years, I’ve built SaaS products and marketplaces, from React interfaces to APIs, payments and integrations. I enjoy understanding the problem behind a feature and carrying it through to a useful, maintainable solution. More recently, I’ve been building AI features that help people work with their own data.',
    highlights: [
      '3+ years building production SaaS and marketplaces',
      'React, Node.js and MongoDB',
      'Secure APIs and role-based access',
      'Stripe, PayPal and OpenPix integrations',
      'AI features and document-based search',
      'Growing toward full-stack AI engineering',
    ],
  },
  skills: [
    { id: 'frontend', title: 'Frontend', color: '#c8553d', items: ['JavaScript', 'React', 'Next.js', 'HTML5', 'CSS3', 'TypeScript', 'Redux', 'Responsive UI'] },
    { id: 'backend', title: 'Backend', color: '#2f6f73', items: ['Node.js', 'Express.js', 'NestJS', 'Strapi', 'REST APIs', 'Authentication', 'Modular Architecture'] },
    { id: 'database', title: 'Database', color: '#3f6e3a', items: ['MongoDB', 'SQLite', 'Supabase', 'Redis', 'Database Design'] },
    { id: 'ai', title: 'AI Engineering', color: '#5b4b8a', items: ['OpenAI APIs', 'LLM Integration', 'Embeddings', 'Vector Databases', 'RAG', 'AI-Powered Applications'] },
    { id: 'infra', title: 'Infrastructure', color: '#b8862b', items: ['Git', 'GitHub Actions', 'CI/CD', 'BullMQ', 'Docker (learning)', 'AWS (learning)'] },
  ] as SkillBook[],
  contact: {
    email: SOCIAL_LINKS.email.replace('mailto:', ''),
    github: SOCIAL_LINKS.github as string | undefined,
    linkedin: SOCIAL_LINKS.linkedin as string | undefined,
    resume: asset('resume.pdf') as string | undefined,
  },
};

export type PortfolioData = typeof portfolioData;
