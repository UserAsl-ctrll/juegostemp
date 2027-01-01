// Grafo navegable: se inunda el suelo transitable desde todos los lugares a la vez; donde se tocan dos manchas hay una conexión.
import type { GraphEdge, GraphNode, MapDoc, Point } from './schema.ts';
import { toWorld } from './geometry.ts';

type Draft = Omit<MapDoc, 'graph' | 'grid'>;
export function places(doc: Draft, spawn: Point): GraphNode[] {
  const D = doc.defenses, out: GraphNode[] = [], add = (kind: GraphNode['kind'], pos: Point, tier: number, ref?: string) => out.push({ id: `n${out.length + 1}`, kind, pos, tier, ...(ref ? { ref } : {}) });
  add('spawn', spawn, -1); for (const g of D.gates) add('gate', g.inside, g.tier, g.id);
  for (const b of doc.buildings) { const d = b.doors.find(d => d.street)!; add('door', toWorld(b, d.pos[0], d.pos[1] + 8), b.tier, b.id); }
  for (const t of D.towers) add('tower', t.pos, -1, t.id);
  for (const s of D.stairs) if (s.use === 'terrace') { add('stairs', s.a, s.fromTier, s.id); add('stairs', s.b, s.toTier, s.id); }
  const C = doc.districts; add('market', C.commerce.center, C.commerce.tier); add('plaza', [C.ceremonial.center[0], C.ceremonial.center[1] + 18], C.ceremonial.tier);
  const hearth = doc.props.find(p => p.kind === 'hearthstone'); if (hearth) add('plaza', [hearth.pos[0] + 13, hearth.pos[1]], 1, hearth.id);
  for (const g of doc.terrain.grassPatches) add('green', g.center, doc.terrain.heightmap.tier[Math.floor(g.center[1] / 6) * doc.terrain.heightmap.cols + Math.floor(g.center[0] / 6)]);
  const deck = D.walkways.filter(w => w.kind === 'deck').at(-1)!.polygon; add('mine', [(deck[0][0] + deck[2][0]) / 2, (deck[0][1] + deck[2][1]) / 2], 1);
  return out;
}
/** Ajusta cada lugar al suelo más cercano y los conecta. Devuelve también los que no se pueden pisar. */
export function connect(nodes: GraphNode[], walk: Uint8Array, W: number, H: number): { nodes: GraphNode[]; edges: GraphEdge[]; lost: GraphNode[] } {
  const lost: GraphNode[] = [], placed: GraphNode[] = [], owner = new Int32Array(W * H).fill(-1), dist = new Uint16Array(W * H), queue: number[] = [];
  for (const n of nodes) { let best = -1, bd = 17 * 17; const X = Math.round(n.pos[0]), Y = Math.round(n.pos[1]); for (let y = Math.max(0, Y - 16); y <= Math.min(H - 1, Y + 16); y++) for (let x = Math.max(0, X - 16); x <= Math.min(W - 1, X + 16); x++) { const d = (x - X) ** 2 + (y - Y) ** 2, i = y * W + x; if (d < bd && walk[i] && owner[i] < 0) { bd = d; best = i; } } if (best < 0) { lost.push(n); continue; } owner[best] = placed.length; queue.push(best); placed.push({ ...n, pos: [best % W, Math.floor(best / W)] }); }
  const best = new Map<number, number>();
  for (let q = 0; q < queue.length; q++) { const i = queue[q]; for (const d of [1, -1, W, -W]) { const j = i + d; if (!walk[j]) continue; if (owner[j] < 0) { owner[j] = owner[i]; dist[j] = dist[i] + 1; queue.push(j); } } }
  for (const i of queue) for (const d of [1, W]) { const j = i + d; if (!walk[j] || owner[i] === owner[j]) continue; const a = Math.min(owner[i], owner[j]), b = Math.max(owner[i], owner[j]), k = a * 4096 + b, l = dist[i] + dist[j] + 1; if (l < (best.get(k) ?? 1e9)) best.set(k, l); }
  return { nodes: placed, edges: [...best].sort((a, b) => a[0] - b[0]).map(([k, length]) => ({ a: placed[Math.floor(k / 4096)].id, b: placed[k % 4096].id, length })), lost };
}
export const reachable = (g: MapDoc['graph'], from = g.nodes[0]?.id): Set<string> => { const near = new Map<string, string[]>(); for (const { a, b } of g.edges) { near.set(a, [...(near.get(a) ?? []), b]); near.set(b, [...(near.get(b) ?? []), a]); } const seen = new Set([from]); for (const n of seen) for (const m of near.get(n) ?? []) seen.add(m); return seen; };
export const encode = (walk: Uint8Array): number[] => { const rle: number[] = []; let v = 0, n = 0; for (const s of walk) { if (s === v) n++; else { rle.push(n); v = s; n = 1; } } rle.push(n); return rle; };
export const decode = (g: MapDoc['grid']): Uint8Array => { const out = new Uint8Array(g.cols * g.rows); let i = 0, v = 0; for (const n of g.rle) { if (v) out.fill(1, i, i + n); i += n; v ^= 1; } return out; };
