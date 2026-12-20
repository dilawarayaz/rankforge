export interface NodeT { id: string; label: string; x: number; y: number; }
export interface EdgeT { from: string; to: string; }

export function outLinks(nodes: NodeT[], edges: EdgeT[]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  nodes.forEach(n => m.set(n.id, []));
  edges.forEach(e => { if (m.has(e.from) && m.has(e.to) && e.from !== e.to && !m.get(e.from)!.includes(e.to)) m.get(e.from)!.push(e.to); });
  return m;
}

/** One power-iteration step. Dangling nodes distribute their rank evenly (standard PageRank). */
export function iterate(nodes: NodeT[], edges: EdgeT[], rank: Record<string, number>, damping: number): Record<string, number> {
  const n = nodes.length; if (!n) return {};
  const out = outLinks(nodes, edges);
  let dangling = 0;
  nodes.forEach(node => { if ((out.get(node.id) || []).length === 0) dangling += rank[node.id] || 0; });
  const next: Record<string, number> = {};
  nodes.forEach(node => { next[node.id] = (1 - damping) / n + damping * dangling / n; });
  nodes.forEach(node => {
    const outs = out.get(node.id) || [];
    if (!outs.length) return;
    const share = damping * (rank[node.id] || 0) / outs.length;
    outs.forEach(t => { next[t] += share; });
  });
  return next;
}

export function initialRank(nodes: NodeT[]): Record<string, number> {
  const r: Record<string, number> = {};
  nodes.forEach(n => { r[n.id] = 1 / Math.max(1, nodes.length); });
  return r;
}

export function converge(nodes: NodeT[], edges: EdgeT[], damping: number, maxIter = 200, tol = 1e-6) {
  let rank = initialRank(nodes); let iterations = 0; let delta = Infinity;
  while (iterations < maxIter && delta > tol) {
    const next = iterate(nodes, edges, rank, damping);
    delta = nodes.reduce((s, n) => s + Math.abs((next[n.id] || 0) - (rank[n.id] || 0)), 0);
    rank = next; iterations++;
  }
  return { rank, iterations, delta };
}

/** Seeded RNG so a surfer walk is reproducible. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Simulate the random surfer: follow a random out-link with prob=damping, else teleport anywhere. */
export function surferWalk(nodes: NodeT[], edges: EdgeT[], damping: number, steps: number, seed = 42) {
  const out = outLinks(nodes, edges); const rand = mulberry32(seed);
  const visits: Record<string, number> = {}; nodes.forEach(n => visits[n.id] = 0);
  if (!nodes.length) return { visits, path: [] as string[] };
  let cur = nodes[Math.floor(rand() * nodes.length)].id;
  const path: string[] = [];
  for (let i = 0; i < steps; i++) {
    visits[cur]++; if (path.length < 60) path.push(cur);
    const outs = out.get(cur) || [];
    if (!outs.length || rand() > damping) cur = nodes[Math.floor(rand() * nodes.length)].id;
    else cur = outs[Math.floor(rand() * outs.length)];
  }
  return { visits, path };
}

export function inDegree(nodes: NodeT[], edges: EdgeT[]): Record<string, number> {
  const d: Record<string, number> = {}; nodes.forEach(n => d[n.id] = 0);
  edges.forEach(e => { if (d[e.to] !== undefined && e.from !== e.to) d[e.to]++; });
  return d;
}
