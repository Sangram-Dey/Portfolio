import { describe, expect, it } from 'vitest';
import { portfolioData } from '../../data/portfolioData';
import { projects } from '../../data/projects';
import { buildConstellation, matchSkill } from './skills';

describe('skills constellation', () => {
  it('matches loosely but not on tiny prefixes', () => {
    expect(matchSkill('OpenAI', 'OpenAI APIs')).toBe(true);
    expect(matchSkill('Express', 'Express.js')).toBe(true);
    expect(matchSkill('Node.js', 'NodeJS')).toBe(true);
    expect(matchSkill('React', 'Redux')).toBe(false);
    expect(matchSkill('AI', 'AI-Powered Applications')).toBe(false);
  });

  it('builds one node per skill with valid, unique edges', () => {
    const { nodes, edges } = buildConstellation(portfolioData.skills, projects);
    expect(nodes.length).toBe(portfolioData.skills.reduce((n, g) => n + g.items.length, 0));
    expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
    expect(new Set(edges.map((e) => e.join())).size).toBe(edges.length);
    expect(edges.every(([a, b]) => a < b && b < nodes.length)).toBe(true);
    const idx = (label: string) => nodes.findIndex((n) => n.label === label);
    expect(edges).toContainEqual([idx('React'), idx('NestJS')].sort((a, b) => a - b)); // Corda
  });
});
