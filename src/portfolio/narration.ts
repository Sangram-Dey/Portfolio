import { projects } from '../data/projects';
import { portfolioData } from '../data/portfolioData';
import { cardTypedAt, LAPTOP, LOG, stepAt, stepProgress, typed, type Line, type RoomStep } from '../room/story/room';
import { BRANCHES, HERO } from './content';
import { DIVE, TEXT } from './film';
/**
 * What the character says aloud (when sound is on), and the typing the room's screens do. The room's caption bar
 * keeps its short lines; the voice tells the fuller story. Every line is drawn from the portfolio's own data.
 */
const ROOM_SAY: Partial<Record<RoomStep, string>> = {
  greet: 'Hi, I’m Sangram Dey, a full stack developer from Kolkata. Scroll along, and I’ll show you how I build.',
  dev: 'Let me start the dev server and wake up the screens.',
  whoami:
    'For over three years I’ve built production SaaS and marketplace apps on React, Node.js and MongoDB, and lately I add AI features that answer from real data.',
  skills:
    'My toolkit: React and TypeScript up front, Node, Express and NestJS behind it, MongoDB for data, and RAG with LangChain and Gemini on the AI side. Right now I’m learning Docker and AWS.',
  build: 'When it’s ready, I build it, check it, and push.',
  ci: 'Then the pipeline takes over: lint, tests, build, deploy.',
  success: 'All green. Let’s dive in and see what I’ve built.',
};

/** One stretch of the film the voice can speak over: an id, and its line. */
export type Spoken = { id: string; text: string };

const STAGE_SAY: Record<string, string> = {
  hero: `${HERO.intro} ${HERO.focus}`,
  about: portfolioData.about.story,
  ...Object.fromEntries(BRANCHES.map((br, i) => [`branch${i}`, `${br.title}: ${br.skills.map((s) => s.name.replace(' (learning)', ', which I’m learning')).join(', ')}.`])),
  ...Object.fromEntries(projects.map((p, j) => [`project${j}`, `${p.name}. ${p.tagline}. ${p.description}`])),
  contact: 'If something here fits what you’re building, or you’re hiring, I’d love to hear from you. Pick any channel.',
};
export const END_SAY = 'Thanks for stopping by. You can watch it again, look at the projects, or get in touch.';

/** The line for page beat b, or null where he stays quiet (between panels, the dive, the ride home). */
export function spokenAt(b: number): Spoken | null {
  if (b < DIVE.start) {
    const step = stepAt(b);
    const text = ROOM_SAY[step];
    return text ? { id: `room:${step}`, text } : null;
  }
  for (const [id, [from, to]] of Object.entries(TEXT)) if (b >= from && b <= to && STAGE_SAY[id]) return { id, text: STAGE_SAY[id] };
  return null;
}

/** The room's screens and the steps that type them (as LaptopScene draws them). */
const SCRIPTS: [RoomStep, Line[]][] = [
  ['dev', LAPTOP.dev],
  ['whoami', LOG.whoami],
  ['skills', LOG.skills],
  ['build', LAPTOP.build],
  ['success', LAPTOP.success],
];

/** How much the room's screens have typed at room beat b: command characters, and output lines printed. */
export function typedAt(b: number) {
  let keys = 0;
  let lines = 0;
  for (const [step, script] of SCRIPTS) {
    for (const l of typed(script, stepProgress(step, b)).lines) {
      if (l.k === 'cmd') keys += l.t.length;
      else lines++;
    }
  }
  return { keys: keys + cardTypedAt(b), lines }; // + the about card the main monitor types
}
