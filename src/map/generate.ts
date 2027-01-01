// semilla → map.json. Mismo `seed` y mismas opciones ⇒ mismo documento, byte a byte.
import { SIZE, type AspectRatio, type MapDoc, type Point, type Seed, type Tiers } from './schema.ts';
import { layout, measure, type Plan } from './engine.ts';
import { fromPlan, toPlan } from './document.ts';
import { connect, encode, places } from './graph.ts';
import { inside, rectAround } from './geometry.ts';
import { normalize, tiersFor, toUint32 } from './seed.ts';
import { validate } from './validate.ts';

export interface Options { tiers?: Tiers; aspect?: AspectRatio; onReject?: (attempt: number, why: string[]) => void }
const ATTEMPTS = 16; // ~6 de cada 10 intentos valen; 16 seguidos malos no se ha visto nunca

export async function generate(seed: Seed, { tiers, aspect = '2:3', onReject }: Options = {}): Promise<MapDoc> {
  const n = toUint32(seed), elevationTiers = tiers ?? tiersFor(n), [W, H] = SIZE[aspect];
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const plan = layout(n, attempt, { cotas: elevationTiers, W, H }), draft = fromPlan(plan, { seed: normalize(seed), attempt, elevationTiers, aspectRatio: aspect });
    const { seen, fallos } = await measure(toPlan(draft));
    const g = connect(places(draft, plan.juego.spawn), seen, W, H), doc: MapDoc = { ...draft, graph: { nodes: g.nodes, edges: g.edges }, grid: { cell: 1, cols: W, rows: H, rle: encode(seen) } };
    const why = [...fallos, ...g.lost.map(v => `${v.kind} ${v.ref ?? ''} sin suelo`), ...shortcuts(doc, plan, seen), ...validate(doc)]; if (!why.length) return doc; onReject?.(attempt, why);
  }
  throw new Error(`La semilla ${seed} no da un mapa válido en ${ATTEMPTS} intentos`);
}
/** Ningún paso a pie entre dos cotas fuera de una escalera (el adarve de la muralla no cuenta: va por encima). */
function shortcuts(doc: MapDoc, { mapa: X, W }: Plan, seen: Uint8Array): string[] {
  const ramps = doc.defenses.stairs.filter(s => s.use === 'terrace').map(s => rectAround(s.a, s.b, s.width + 12)).concat(doc.defenses.gates.slice(1).map(g => rectAround(g.a, g.b, 16))), bad: Point[] = [];
  for (let i = 0; i < seen.length - W; i++) for (const j of [i + 1, i + W]) if (seen[i] && seen[j] && X.cota[i] !== X.cota[j] && X.dM[i] > 14 && X.dentro[i]) { const p: Point = [i % W, Math.floor(i / W)]; if (!ramps.some(r => inside(r, ...p))) bad.push(p); }
  return bad.length > 2 ? [`salto de cota sin escalera en ${bad[bad.length >> 1]} (${bad.length})`] : [];
}
