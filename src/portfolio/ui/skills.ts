import type { SkillBook } from '../../data/portfolioData';
import type { Project } from '../../data/projects';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** A project's tech name and a skill name mean the same thing ("OpenAI" ~ "OpenAI APIs"), never on a 1–2 letter prefix. */
export function matchSkill(tech: string, skill: string) {
  const a = norm(tech);
  const b = norm(skill);
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 3 && long.startsWith(short);
}

export type SkillNode = { id: string; label: string; group: number; color: string; pos: [number, number, number] };

/** One node per skill, clustered by group on a ring; an edge joins two skills whenever a project uses both. */
export function buildConstellation(skills: SkillBook[], projects: Project[]) {
  const nodes: SkillNode[] = skills.flatMap((g, gi) => {
    const a = (gi / skills.length) * Math.PI * 2;
    const cx = Math.cos(a) * 0.2;
    const cy = Math.sin(a) * 0.2;
    return g.items.map((item, i) => {
      const b = (i / g.items.length) * Math.PI * 2;
      return { id: `${g.id}:${item}`, label: item, group: gi, color: g.color, pos: [cx + Math.cos(b) * 0.07, cy + Math.sin(b) * 0.07, ((i % 3) - 1) * 0.03] as [number, number, number] };
    });
  });
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  for (const p of projects) {
    const used = nodes.flatMap((n, i) => (p.techStack.some((t) => matchSkill(t, n.label)) ? [i] : []));
    for (let x = 0; x < used.length; x++)
      for (let y = x + 1; y < used.length; y++) {
        const key = `${used[x]},${used[y]}`;
        if (!seen.has(key)) {
          seen.add(key);
          edges.push([used[x], used[y]]);
        }
      }
  }
  return { nodes, edges };
}
