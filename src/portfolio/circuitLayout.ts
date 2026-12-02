import { Vector3 } from 'three';
import { projects } from '../data/projects';
import { matchSkill } from './ui/skills';
import { BRANCHES } from './content';

/**
 * The skills circuit, laid out once (pure maths, flat in the stage's XY plane): a central node, six branches
 * routed like PCB traces (straight, then 45°) to their hubs, each skill a node fanned out beyond its hub, and
 * neural links between skills used together in a project.
 */
export const CENTER = new Vector3(0, 0, 0);
const HUB_R = 0.34;
const NODE_R = 0.12;

export type Trace = { branch: number; /** -1 for the main trace from the centre to the hub */ node: number; points: Vector3[] };
export type Node = { branch: number; name: string; /** what I use it for (shown on hover) */ use: string; pos: Vector3 };

const angle = (i: number) => Math.PI / 2 + Math.PI / 6 + (i * Math.PI * 2) / BRANCHES.length;

function build() {
  const hubs = BRANCHES.map((_, i) => new Vector3(Math.cos(angle(i)) * HUB_R, Math.sin(angle(i)) * HUB_R, 0));
  const nodes: Node[] = [];
  const traces: Trace[] = [];
  BRANCHES.forEach((br, i) => {
    const h = hubs[i];
    // PCB-style: along the dominant axis first, then a 45° run into the hub
    const kink = Math.abs(h.x) >= Math.abs(h.y) ? new Vector3(h.x - Math.sign(h.x) * Math.abs(h.y), 0, 0) : new Vector3(0, h.y - Math.sign(h.y) * Math.abs(h.x), 0);
    traces.push({ branch: i, node: -1, points: [CENTER.clone(), kink, h.clone()] });
    br.skills.forEach((sk, j) => {
      const a = angle(i) + (j - (br.skills.length - 1) / 2) * 0.42;
      const pos = new Vector3(h.x + Math.cos(a) * NODE_R, h.y + Math.sin(a) * NODE_R, 0);
      traces.push({ branch: i, node: nodes.length, points: [h.clone(), pos.clone()] });
      nodes.push({ branch: i, name: sk.name, use: sk.use, pos });
    });
  });
  const seen = new Set<string>();
  const links: [number, number][] = [];
  for (const p of projects) {
    const used = nodes.flatMap((n, k) => (p.techStack.some((t) => matchSkill(t, n.name)) ? [k] : []));
    for (const a of used)
      for (const b of used) {
        if (a >= b || nodes[a].branch === nodes[b].branch || seen.has(`${a},${b}`)) continue;
        seen.add(`${a},${b}`);
        links.push([a, b]);
      }
  }
  return { hubs, nodes, traces, links };
}

export const circuit = build();

/** The circuit node for skill m of branch i. */
export const nodeOf = (i: number, m: number) => circuit.nodes.findIndex((n) => n.branch === i && n.name === BRANCHES[i].skills[m].name);

/** The middle of branch i's cluster (its hub and nodes), where the camera looks when it zooms in. */
export function clusterCenter(i: number) {
  const pts = [circuit.hubs[i], ...circuit.nodes.filter((n) => n.branch === i).map((n) => n.pos)];
  return pts.reduce((s, p) => s.add(p), new Vector3()).divideScalar(pts.length);
}
