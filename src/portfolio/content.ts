/**
 * /portfolio content: the skill circuit and the project stories.
 *
 * Every line is drawn from the project data (src/data/projects.ts); edit freely, nothing else needs to change.
 * Skills still being learned say so in their name ("Docker (learning)").
 */

import type { Project } from '../data/projects';

/** The hero's words (after the dive). */
export const HERO = {
  name: 'Sangram Dey',
  title: 'Full Stack Developer · MERN + AI',
  intro: 'I turn product ideas into working applications—from responsive interfaces and secure APIs to payments and practical AI features.',
  focus: 'For over 3 years, I’ve built SaaS products and marketplaces with React, Node.js and MongoDB, and more recently AI features grounded in real data.',
};

export type Skill = { name: string; use: string };
export type Branch = { id: string; title: string; skills: Skill[] };

export const BRANCHES: Branch[] = [
  {
    id: 'frontend',
    title: 'Frontend',
    skills: [
      { name: 'React.js', use: 'Dashboards and product UIs for Corda, Semgrades, Howzy and Activity Time.' },
      { name: 'Next.js', use: 'Server-rendered React apps with fast first loads and SEO-friendly pages.' },
      { name: 'JavaScript', use: 'The language under everything I ship, browser and server.' },
      { name: 'TypeScript', use: 'Typed components and APIs, so mistakes surface at build time, not in production.' },
      { name: 'HTML5', use: 'Semantic, accessible markup.' },
      { name: 'CSS3', use: 'Responsive layouts and consistent design-system styling.' },
    ],
  },
  {
    id: 'backend',
    title: 'Backend',
    skills: [
      { name: 'Node.js', use: 'The server side of Semgrades, Howzy, Activity Time and Job Tracker AI.' },
      { name: 'Express.js', use: 'REST APIs for bookings, messaging, payments and AI workflows.' },
      { name: 'NestJS', use: 'Modular services behind Corda’s competitor and authority analysis.' },
      { name: 'Strapi', use: 'Headless CMS backends, so content is edited without code changes.' },
      { name: 'REST APIs', use: 'Secure, well-structured endpoints with auth and role checks.' },
    ],
  },
  {
    id: 'data',
    title: 'Database & Storage',
    skills: [
      { name: 'MongoDB', use: 'Main data store for Semgrades, Howzy, Activity Time and Job Tracker AI.' },
      { name: 'PostgreSQL', use: 'Relational data where structure and joins matter.' },
      { name: 'SQLite', use: 'Lightweight local storage alongside MongoDB in Semgrades.' },
      { name: 'Redis', use: 'Caching to keep responses fast.' },
      { name: 'Supabase', use: 'Hosted database, auth and storage for fast-moving side projects.' },
    ],
  },
  {
    id: 'ai',
    title: 'AI & GenAI',
    skills: [
      { name: 'OpenAI API', use: 'AI-generated SEO recommendations in Corda.' },
      { name: 'LangChain', use: 'The retrieval pipeline behind Sourcework’s document Q&A.' },
      { name: 'RAG', use: 'Answers grounded in your own documents, with the sources cited.' },
      { name: 'Embeddings', use: 'Per-project document embeddings for search and Q&A.' },
      { name: 'Vector Search', use: 'Pinecone similarity search to find the right passage fast.' },
      { name: 'AI Agent Integration', use: 'Job Tracker AI scores jobs and tailors resumes, with you approving every step.' },
    ],
  },
  {
    id: 'devops',
    title: 'DevOps & Tools',
    skills: [
      { name: 'Git', use: 'Branch-based workflow with code review on every change.' },
      { name: 'GitHub Actions', use: 'Pipelines that lint, test and build on every push.' },
      { name: 'CI/CD', use: 'Automated checks and deploys, so shipping is routine.' },
      { name: 'BullMQ', use: 'Background jobs and queues, so slow work never blocks a request.' },
      { name: 'Docker (learning)', use: 'Learning to containerise apps for repeatable builds.' },
      { name: 'AWS (learning)', use: 'Learning cloud deployment and storage.' },
    ],
  },
  {
    id: 'payments',
    title: 'Payments & Integrations',
    skills: [
      { name: 'Stripe', use: 'Pay-in-full or part-now, part-later checkout in Activity Time.' },
      { name: 'PayPal', use: 'Subscription billing with plan-based access in Corda.' },
      { name: 'OpenPix', use: 'Pix (Brazil’s instant payments) checkout integration.' },
      { name: 'Third-party APIs', use: 'Pulling data from outside services into one app, with caching so it stays fast.' },
    ],
  },
];

/**
 * The screens each project window cycles through on /portfolio: the real screenshots (public/shots/hd, made from
 * design/reference/screens by scripts/enhance-shots.mjs). Projects without real shots keep their mockups.
 */
const HD: Partial<Record<Project['id'], number>> = { corda: 4, semgrades: 4, activityTime: 2, jobTracker: 3, sourcework: 4 };
export const screensOf = (p: Project) => {
  const n = HD[p.id];
  return n ? Array.from({ length: n }, (_, i) => `shots/hd/${p.id}-${i + 1}.webp`) : p.screens;
};

export type ProjectStory = { problem: string; contribution: string };

/** One story per project in src/data/projects.ts (keyed by id). */
export const STORIES: Record<string, ProjectStory> = {
  corda: {
    problem: 'Agencies had no single place to spot SEO growth opportunities and run publisher campaigns.',
    contribution: 'Built the NestJS analysis services, the campaign workflows and PayPal subscription billing.',
  },
  semgrades: {
    problem: 'Domain and SEO metrics were spread across several different tools.',
    contribution: 'Built it end to end: role-based access, admin and user dashboards, and caching that keeps lookups fast.',
  },
  visionCompass: {
    problem: 'Raw assessment scores didn’t tell students which careers actually suit them.',
    contribution: 'Built the Gemini-powered analysis that turns test results into a clear career report.',
  },
  howzy: {
    problem: 'Pet and home care is expensive, and hard to trust between strangers.',
    contribution: 'Built bookings, member-to-member messaging and the reviews that build trust.',
  },
  activityTime: {
    problem: 'Activity providers were juggling bookings, part payments and sign-in sheets by hand.',
    contribution: 'Built scheduling with capacity checks, Stripe part payments and reminders. It’s live with real customers.',
  },
  jobTracker: {
    problem: 'Job hunting eats hours: searching, tailoring resumes, filling the same forms again.',
    contribution: 'Designed and built it solo: AI scoring, fact-checked resume tailoring and approval at every step.',
  },
  sourcework: {
    problem: 'Answers buried in PDFs and spreadsheets are slow to find and hard to trust.',
    contribution: 'Built the RAG pipeline with cited answers, field extraction and a one-line embeddable widget.',
  },
};
