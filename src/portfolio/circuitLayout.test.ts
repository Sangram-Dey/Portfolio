import { describe, expect, it } from 'vitest';
import { BRANCHES } from './content';
import { CENTER, circuit, clusterCenter } from './circuitLayout';

describe('skills circuit layout', () => {
  it('has one hub per branch and one node per skill, all within reach of the centre', () => {
    expect(circuit.hubs.length).toBe(BRANCHES.length);
    expect(circuit.nodes.length).toBe(BRANCHES.reduce((n, b) => n + b.skills.length, 0));
    for (const n of circuit.nodes) expect(n.pos.distanceTo(CENTER)).toBeLessThan(0.6);
  });
  it('every node is wired: a trace from the centre to each hub, and from its hub to the node', () => {
    for (let i = 0; i < BRANCHES.length; i++) {
      const main = circuit.traces.find((t) => t.branch === i && t.node < 0)!;
      expect(main.points[0].distanceTo(CENTER)).toBe(0);
      expect(main.points.at(-1)!.distanceTo(circuit.hubs[i])).toBe(0);
    }
    circuit.nodes.forEach((n, k) => {
      const t = circuit.traces.find((x) => x.node === k)!;
      expect(t.points[0].distanceTo(circuit.hubs[n.branch])).toBe(0);
      expect(t.points.at(-1)!.distanceTo(n.pos)).toBe(0);
    });
  });
  it('links related skills across branches (used together in a project), each pair once', () => {
    expect(circuit.links.length).toBeGreaterThan(0);
    expect(circuit.links.every(([a, b]) => circuit.nodes[a].branch !== circuit.nodes[b].branch)).toBe(true);
    expect(new Set(circuit.links.map((l) => l.join())).size).toBe(circuit.links.length);
  });
  it('each branch cluster sits away from the centre, in its own direction', () => {
    const c = BRANCHES.map((_, i) => clusterCenter(i));
    c.forEach((p, i) => c.forEach((q, j) => i < j && expect(p.distanceTo(q)).toBeGreaterThan(0.15)));
  });
});
