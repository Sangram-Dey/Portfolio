// Fails the build if the first load or any chapter's assets go over the spec's budgets (8 MB first load, 6 MB per chapter).
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MB = 1024 * 1024;
const dist = 'dist';
const size = (f) => statSync(join(dist, f)).size;
const files = readdirSync(dist, { recursive: true }).map(String).filter((f) => statSync(join(dist, f)).isFile());

// First load: everything the page needs before Start — JS, CSS, HTML (chapter shots load later).
const firstLoad = files.filter((f) => /\.(js|css|html)$/.test(f)).reduce((n, f) => n + size(f), 0);

const CHAPTER_SHOTS = {
  bitcanny: ['howzy', 'activityTime'],
  viacon: ['corda', 'semgrades', 'visionCompass'],
  lab: ['sourcework', 'jobTracker'],
};
const chapters = Object.entries(CHAPTER_SHOTS).map(([id, prefixes]) => [
  id,
  files.filter((f) => /shots[\\/]/.test(f) && prefixes.some((p) => f.split(/[\\/]/).pop().startsWith(`${p}-`))).reduce((n, f) => n + size(f), 0),
]);

const fmt = (b) => `${(b / MB).toFixed(2)} MB`;
let ok = firstLoad <= 8 * MB;
console.log(`first load ${fmt(firstLoad)} / 8 MB ${firstLoad <= 8 * MB ? 'ok' : 'OVER'}`);
for (const [id, b] of chapters) {
  const pass = b <= 6 * MB;
  ok &&= pass;
  console.log(`${id.padEnd(9)} ${fmt(b)} / 6 MB ${pass ? 'ok' : 'OVER'}`);
}
process.exit(ok ? 0 : 1);
