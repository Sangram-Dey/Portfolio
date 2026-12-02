import { HERO } from '../data/profile';
import { MILESTONES, SKILL_HUBS, SUMMARY } from '../data/story';

/**
 * The room before the ride, as a story on scroll. Room beats run 0..ROOM_BEATS (the dive into the laptop
 * ends at ROOM_BEATS, the portal). The laptop drives it: each command he runs wakes the next screen.
 */
export const ROOM_BEATS = 21;

export type RoomStep = 'greet' | 'dev' | 'whoami' | 'skills' | 'build' | 'ci' | 'success' | 'dive';
export const STEPS: Record<RoomStep, [number, number]> = {
  // roomy steps: each one types out, then holds long enough to read before the camera moves on
  greet: [0, 2.5],
  dev: [2.5, 5],
  whoami: [5, 7.5],
  skills: [7.5, 11],
  build: [11, 13.5],
  ci: [13.5, 16.5],
  success: [16.5, 18.5],
  dive: [18.5, 21],
};
const ORDER = Object.keys(STEPS) as RoomStep[];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0..1 through a step at room beat b; `finishAt` < 1 lets typing end a little before the camera moves on. */
export const stepProgress = (step: RoomStep, b: number, finishAt = 0.7) => {
  const [a, z] = STEPS[step];
  return clamp01((b - a) / ((z - a) * finishAt));
};
export const stepAt = (b: number): RoomStep => ORDER.findLast((s) => b >= STEPS[s][0]) ?? 'greet';

/** The main monitor's about card types out on /portfolio from here (it wakes with `npm run dev`). */
export const CARD_FROM = STEPS.dev[0] + 0.6;
export const CARD_CPB = 260; // characters per room beat
// shortcut: counts unwrapped text, so it can run a few characters past what the wrapped card shows; fine for clicks
const CARD_LEN = ['ABOUT  /  SUMMARY', HERO.name, SUMMARY.headline, ...SUMMARY.lines, ...SUMMARY.stats.flat()].join('').length;
/** Characters of the about card typed at room beat b (stops growing once the CI run replaces the card). */
export const cardTypedAt = (b: number) => Math.min(CARD_LEN, Math.max(0, Math.floor((Math.min(b, STEPS.ci[0]) - CARD_FROM) * CARD_CPB)));

/** What the guide says during each step (shown in the caption bar). */
export const ROOM_LINES: Record<RoomStep, string> = {
  greet: 'Hi, I’m Sangram. I build full stack web apps and add AI to them. Scroll, and I’ll show you.',
  dev: 'Let me start the dev server and wake up the screens.',
  whoami: `That’s me: a ${HERO.role.toLowerCase()} based in ${HERO.location}.`,
  skills: 'Here are the tools I use, and how I got here in three commits.',
  build: 'Time to ship. Build it, then push.',
  ci: 'The pipeline takes over: lint, tests, build, deploy.',
  success: 'All checks passed. It’s live, so let’s look inside.',
  dive: 'All checks passed. It’s live, so let’s look inside.',
};

/** One terminal line. `cmd` lines are typed after a prompt; the rest print whole. */
export type Line = { t: string; k: 'cmd' | 'out' | 'ok' | 'dim' | 'head' };
const cmd = (t: string): Line => ({ t, k: 'cmd' });
const out = (t: string): Line => ({ t, k: 'out' });
const ok = (t: string): Line => ({ t, k: 'ok' });
const dim = (t: string): Line => ({ t, k: 'dim' });
const head = (t: string): Line => ({ t, k: 'head' });

/** Printing a line costs as much as typing this many characters (output appears a line at a time). */
const PRINT_COST = 6;
const cost = (l: Line) => (l.k === 'cmd' ? Math.max(1, l.t.length) : PRINT_COST);

/** What a terminal shows when a script is p (0..1) of the way through: whole lines, then a half-typed command. */
export function typed(lines: Line[], p: number): { lines: Line[]; typing: boolean } {
  const total = lines.reduce((n, l) => n + cost(l), 0);
  let budget = clamp01(p) * total;
  const shown: Line[] = [];
  for (const l of lines) {
    const c = cost(l);
    if (budget >= c) {
      shown.push(l);
      budget -= c;
      continue;
    }
    if (l.k === 'cmd' && budget > 0) {
      shown.push({ t: l.t.slice(0, Math.floor(budget)), k: 'cmd' });
      return { lines: shown, typing: true };
    }
    return { lines: shown, typing: false };
  }
  return { lines: shown, typing: false };
}

const repo = (HERO.social.github.match(/github\.com\/([^/?#]+)/i)?.[1] ?? 'sangram') + '/frontier';

/** Laptop terminal, in three acts. */
export const LAPTOP = {
  dev: [
    cmd('npm run dev'),
    dim('> frontier@1.0.0 dev'),
    dim('> vite'),
    out(''),
    ok('  VITE v5.4.2  ready in 412 ms'),
    out('  ➜  Local:   http://localhost:5173/'),
    dim('  ➜  Network: use --host to expose'),
    dim('  ➜  waking up the monitors...'),
  ],
  build: [
    cmd('npm run build'),
    dim('> tsc -b && vite build'),
    out('vite v5.4.2 building for production...'),
    ok('✓ 1284 modules transformed.'),
    out('dist/index.html                  1.21 kB'),
    out('dist/assets/index-3f9a2c.css    18.40 kB'),
    out('dist/assets/index-b71e0d.js    412.62 kB'),
    ok('✓ built in 3.21s'),
    cmd('git push origin main'),
    dim(`To github.com:${repo}.git`),
    out('   5325a56..9f1c2e4  main -> main'),
    dim('CI: deploy-frontier.yml queued'),
  ],
  success: [
    ok('✓ CI passed · deployed to production'),
    cmd('npm run preview'),
    dim('loading: about · skills'),
    dim('         projects · contact'),
    ok('➜ BUILD SUCCESS · opening portfolio...'),
  ],
} satisfies Record<string, Line[]>;

/** Left portrait screen: a green log of who he is. */
export const LOG = {
  whoami: [
    cmd('whoami'),
    ok(HERO.name.toLowerCase().replace(/\s+/g, '-')),
    cmd('cat profile.json'),
    out('{'),
    out(`  "name": "${HERO.name}",`),
    out(`  "role": "${HERO.role}",`),
    out(`  "location": "${HERO.location}",`),
    out(`  "focus": "MERN + AI"`),
    out('}'),
  ],
  skills: [
    cmd('cat skills.json | jq'),
    ...SKILL_HUBS.flatMap((h) => [head(`▸ ${h.title}`), out(`  ${h.skills.join(' · ')}`)]),
    cmd('git log --oneline'),
    ...[...MILESTONES].reverse().map((m, i) => out(`${['a1c9e02', '7be41d3', '3f02c8a'][i] ?? '0f0f0f0'} feat: ${m.line.toLowerCase()}`)),
    dim('0000001 init: hello world'),
  ],
} satisfies Record<string, Line[]>;

/** Middle monitor: the CI/CD run triggered by the push. */
export const CI = {
  workflow: 'deploy-frontier.yml',
  run: '#128',
  commit: '9f1c2e4',
  jobs: [
    { name: 'Checkout', log: ['Fetching main@9f1c2e4', 'Checked out 214 files'] },
    { name: 'Install deps', log: ['npm ci', 'added 812 packages in 9s'] },
    { name: 'Lint', log: ['eslint . --max-warnings 0', '0 problems'] },
    { name: 'Unit tests', log: ['vitest run', 'Tests  48 passed (48)'] },
    { name: 'Build', log: ['vite build', '✓ built in 3.21s'] },
    { name: 'Deploy to production', log: ['Uploading dist/ to CDN', 'Live at frontier.dev'] },
  ],
};

/** Status of each CI job at run progress p (0..1), and the job whose log is streaming. */
export function ciState(p: number) {
  const n = CI.jobs.length;
  const x = clamp01(p) * n;
  const status = CI.jobs.map((_, i) => (x >= i + 1 ? 'done' : x > i ? 'running' : 'queued') as 'done' | 'running' | 'queued');
  const active = Math.min(n - 1, Math.floor(x));
  return { status, active, done: x >= n, jobProgress: x - Math.floor(x) };
}
