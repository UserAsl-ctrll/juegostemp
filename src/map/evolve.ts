// LA HISTORIA. De un mapa terminado deduce cómo se construyó: cada pieza recibe el año en que aparece (y, a veces, en que desaparece).
// `at(año)` devuelve otro mapa con el mismo contrato, así que se pinta con el mismo pintor. El año 100 es el mapa original, sin tocar.
// Solo lee el documento y su semilla: misma semilla ⇒ misma historia.
import type { Building, MapDoc, Point, Polygon, Prop, Room, Wall } from './schema.ts';
import { raster } from './engine.ts';
import { decode } from './graph.ts';
import { corners, inside, toWorld } from './geometry.ts';
import { toUint32 } from './seed.ts';

export const YEARS = 100;
export type Draft = Omit<MapDoc, 'graph' | 'grid'>;
export type Calling = 'minera' | 'ganadera' | 'mercantil' | 'fronteriza';
export interface Event { year: number; text: string }
export interface Stats { houses: number; people: number; works: number }
export interface Chronicle { calling: Calling; events: Event[]; at(year: number): Draft; stats(year: number): Stats }

type Phase = { from: number; kind: 'tent' | 'site' | 'timber' | 'ruin' | 'stone'; rooms: number };
// Lo que cambia según el carácter del pueblo: años de inicio y fin de cada gran obra, y el empujón a sus edificios.
const PLAN: Record<Calling, { wall: [number, number]; inner: [number, number]; rail: [number, number]; market: number; herd: number; tavern: number; smith: number }> = {
  minera: { wall: [36, 64], inner: [62, 80], rail: [9, 36], market: 46, herd: 24, tavern: -.2, smith: -.5 },
  ganadera: { wall: [34, 62], inner: [60, 78], rail: [46, 76], market: 40, herd: 4, tavern: -.2, smith: 0 },
  mercantil: { wall: [32, 60], inner: [60, 78], rail: [42, 72], market: 20, herd: 20, tavern: -.55, smith: -.1 },
  fronteriza: { wall: [14, 42], inner: [44, 62], rail: [44, 74], market: 52, herd: 18, tavern: 0, smith: -.4 },
};
const CANVAS = ['#c9b48a', '#b9a382', '#c2a06c', '#a9a08c'];
const random = (s: number) => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function chronicle(doc: MapDoc): Chronicle {
  const { width: W, height: H } = doc.meta, D = doc.defenses, rnd = random(toUint32(doc.meta.seed) ^ 0x5eed), between = (a: number, b: number) => a + (b - a) * rnd();
  const calling = (['minera', 'ganadera', 'mercantil', 'fronteriza'] as const)[Math.floor(rnd() * 4)], plan = PLAN[calling], tools = raster(W, H), gate = D.gates[0].inside;

  // --- distancias a pie desde el portón: marcan el orden en que se coloniza la ladera
  const walk = decode(doc.grid), dist = new Int32Array(W * H).fill(-1), prev = new Int32Array(W * H).fill(-1), near = (p: Point, ok: (i: number) => boolean, r = 18) => { let best = -1, bd = r * r; for (let y = Math.max(1, Math.round(p[1]) - r); y < Math.min(H - 1, p[1] + r); y++) for (let x = Math.max(1, Math.round(p[0]) - r); x < Math.min(W - 1, p[0] + r); x++) { const d = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (d < bd && ok(y * W + x)) { bd = d; best = y * W + x; } } return best; };
  { const queue = [near(gate, i => !!walk[i])]; dist[queue[0]] = 0; for (let q = 0; q < queue.length; q++) for (const d of [1, -1, W, -W]) { const i = queue[q], j = i + d; if (walk[j] && dist[j] < 0) { dist[j] = dist[i] + 1; prev[j] = i; queue.push(j); } } }
  const reach = (p: Point, r = 18) => near(p, i => dist[i] >= 0, r), farthest = dist.reduce((a, b) => Math.max(a, b), 1);

  // --- edificios: tienda o solar → cabaña de una sala → más salas → casa de piedra
  const is = (b: Building, use: string) => b.rooms.some(r => r.use === use), doorstep = (b: Building) => { const d = b.doors.find(v => v.street)!; return reach(toWorld(b, d.pos[0], d.pos[1] + 8)); };
  const order = doc.buildings.map(b => ({ b, cell: doorstep(b), score: dist[doorstep(b)] / farthest + (rnd() - .5) * .3 + (is(b, 'tavern') ? plan.tavern : is(b, 'smith') ? plan.smith : 0) })).sort((a, b) => a.score - b.score);
  const life = new Map<string, { b: Building; cell: number; start: number; phases: Phase[]; order: number[] }>();
  order.forEach(({ b, cell }, i) => {
    const start = Math.round(1 + 75 * (i / Math.max(1, order.length - 1)) ** 1.1 + (i > 2 ? rnd() * 3 : 0)), span = Math.min(38, 97 - start) * between(.8, 1), settler = i < 5, phases: Phase[] = [], growth = grow(b), n = growth.length, big = b.large;
    let t = start; const add = (kind: Phase['kind'], rooms: number, years: number) => { phases.push({ from: Math.round(t), kind, rooms }); t += years; };
    if (settler) add('tent', 0, between(3, 7)); add('site', 1, Math.max(2, span * .1)); const steps = [...new Set(big ? [1, 2, Math.ceil(n * .6)] : [1, Math.min(n, 2)])].filter(k => k < n || n === 1);
    for (const k of steps) add('timber', k, span * .62 / steps.length); add('site', n, Math.max(2, span * .09)); add('stone', n, 0); life.set(b.id, { b, cell, start, phases, order: growth });
  });
  const events: Event[] = [{ year: 0, text: 'Ladera virgen: solo el bosque y el nido del águila' }], tell = (year: number, text: string) => events.push({ year: Math.round(year), text });

  // --- a veces, un incendio se lleva las casas de madera vecinas, que renacen en piedra
  if (rnd() < .6) {
    const year = Math.round(between(38, 56)), wooden = [...life.values()].filter(l => !l.b.large && phaseAt(l.phases, year)?.kind === 'timber' && l.phases.at(-1)!.from > year + 8);
    if (wooden.length > 1) { const first = wooden[Math.floor(rnd() * wooden.length)], burnt = wooden.sort((a, b) => gap(a.b.pos, first.b.pos) - gap(b.b.pos, first.b.pos)).slice(0, 3); for (const l of burnt) { const k = phaseAt(l.phases, year)!.rooms; l.phases = [...l.phases.filter(p => p.from < year), { from: year, kind: 'ruin', rooms: k }, { from: year + 5, kind: 'site', rooms: l.order.length }, { from: year + 9, kind: 'stone', rooms: l.order.length }]; } tell(year, `Gran incendio: arden ${burnt.length} casas de madera y se decide construir en piedra`); }
  }
  for (const { b, phases } of life.values()) { const first = phases.find(p => p.kind === 'timber')!; tell(first.from, `Se levanta la ${b.name}`); if (b.large) tell(phases.at(-1)!.from, `La ${b.name} se termina en piedra`); }

  // --- suelo: por dónde se pasa, la hierba se vuelve tierra y la tierra, adoquín
  const paving = new Uint8Array(W * H), plots = new Uint8Array(W * H), fill = (mask: Uint8Array, p: Polygon) => tools.rellenar(p, i => { if (i >= 0 && i < mask.length) mask[i] = 1; });
  const streets = D.walkways.filter(w => w.kind === 'street'), decks = D.walkways.filter(w => w.kind === 'deck'); for (const s of streets) fill(paving, s.polygon);
  for (const b of doc.buildings) for (const r of b.rooms) fill(plots, corners(r.rect).map(([x, y]) => toWorld(b, x, y))); for (const d of decks) fill(plots, d.polygon);
  const market = doc.districts.commerce.center, stallYears = doc.props.filter(p => p.kind === 'awning').map(p => ({ p, d: gap(p.pos, market) + rnd() * 30 })).sort((a, b) => a.d - b.d).map(({ p }, i, all) => ({ p, year: plan.market + (90 - plan.market) * (i / all.length) ** .9 }));
  const hearth = doc.props.find(p => p.kind === 'hearthstone')?.pos, pasture = doc.terrain.grassPatches.filter(g => g.use === 'pasture'), trod = new Float32Array(W * H).fill(999);
  const stamp = (i: number, year: number, r: number) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const j = i + y * W + x; if (x * x + y * y <= r * r && (paving[j] || !x && !y) && year < trod[j]) trod[j] = year; } }, path = (to: number, year: number) => { for (let i = to; i >= 0; i = prev[i]) stamp(i, year, 4); }; stamp(near(gate, i => !!walk[i]), 1, 15); for (const l of life.values()) path(l.cell, l.start);
  path(reach(market), plan.market - 1); if (hearth) path(reach([hearth[0] + 13, hearth[1]]), 8); for (const g of pasture) path(reach(g.center), plan.herd); for (const r of doc.props.filter(p => p.kind === 'cart_rail')) path(reach(r.path![0], 30), plan.rail[0]); path(reach(doc.districts.ceremonial.center, 40), 16);
  for (const { p, year } of stallYears) stamp(Math.round(p.pos[1]) * W + Math.round(p.pos[0]), year, 9);
  { const steps = 10, buckets: number[][] = Array.from({ length: YEARS * steps + steps * 8 }, () => []); trod.forEach((y, i) => { if (y < YEARS) buckets[Math.round(y * steps)].push(i); }); // la huella se ensancha ~1,2 unidades al año
    for (let k = 0; k < YEARS * steps; k++) for (const i of buckets[k]) { if (trod[i] * steps < k - 1) continue; for (const [d, c] of [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, 1.41], [W - 1, 1.41], [-W - 1, 1.41], [1 - W, 1.41]]) { const j = i + d, y = trod[i] + c * .8; if (paving[j] && y < trod[j] - .01) { trod[j] = y; buckets[Math.round(y * steps)]?.push(j); } } } }
  const rough = (i: number) => { const x = i % W, y = i / W | 0; return 2.6 * Math.sin(x * .11 + 2 * Math.sin(y * .07)) + 2.2 * Math.cos(y * .12 + 1.7 * Math.sin(x * .09)); }, dirtYear = (i: number) => Math.min(86, trod[i]) + (trod[i] > 4 ? rough(i) * .8 : 0), paveYear = (i: number) => Math.min(97, 33 + Math.min(86, trod[i]) * .74 + rough(i) * .5);
  const trodAt = (p: Point, r = 12) => { const i = near(p, j => trod[j] < 900 && (!!paving[j] || !!walk[j]), r); if (i < 0) return 70; let best = trod[i]; for (let y = -r; y <= r; y += 3) for (let x = -r; x <= r; x += 3) { const j = i + y * W + x; if (trod[j] < best) best = trod[j]; } return Math.min(88, best); };

  // --- murallas, torres, vías: crecen tramo a tramo
  const towards = (w: Wall, p: Point): Wall => gap(w.path[0], p) <= gap(w.path.at(-1)!, p) ? w : { ...w, path: w.path.slice().reverse() }, [y0, y1] = plan.wall, walls = [...D.outerWalls.map(w => ({ w, grown: towards(w, D.gates[0].a), from: y0, to: y1, outer: true })), ...D.innerWalls.map(w => ({ w, grown: towards(w, D.gates[1]?.a ?? gate), from: plan.inner[0], to: plan.inner[1], outer: false }))];
  const wallYear = (p: Point, outer?: boolean) => { let best = 1e9, year = y1; for (const q of walls) { if (outer !== undefined && q.outer !== outer) continue; const L = length(q.grown.path); let run = 0; for (let i = 1; i < q.grown.path.length; i++) { const a = q.grown.path[i - 1], b = q.grown.path[i], l = gap(a, b), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l || 1))), d = gap(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); if (d < best) { best = d; year = q.from + (q.to - q.from) * (run + l * t) / L; } run += l; } } return { year, away: best }; };
  const rails = doc.props.filter(p => p.kind === 'cart_rail').map((p, i, all) => { const k = (plan.rail[1] - plan.rail[0]) / all.length; return { p, from: plan.rail[0] + k * i, to: plan.rail[0] + k * (i + 1) }; }), railYear = (q: Point) => { let best = 24, y = -1; for (const r of rails) r.p.path!.forEach((v, i) => { const d = gap(v, q); if (d < best) { best = d; y = r.from + (r.to - r.from) * i / r.p.path!.length; } }); return y; };
  tell(y0, 'Se clavan los primeros troncos de la empalizada'); tell(y1, 'Se cierra la muralla'); if (D.innerWalls.length) tell(plan.inner[1], 'La corona queda protegida por su propia muralla'); if (rails.length) { tell(plan.rail[0], 'Llega la vía de la mina'); tell(plan.rail[1], 'La vía rodea todo el pueblo'); }
  const towers = D.towers.map(t => ({ t, year: Math.min(94, wallYear(t.pos, true).year + 3) })), stairs = D.stairs.map(s => { const m: Point = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], rail = railYear(m); return { s, year: s.use === 'rampart' ? wallYear(m).year + 1 : Math.max(s.use === 'porch' ? trodAt(m) + 14 : trodAt(m), s.use === 'crossing' ? rail : 0) }; });
  if (towers.length) tell(Math.min(...towers.map(t => t.year)), 'Primera torre de vigilancia');

  // --- mercado, animales y trastos
  const stalls = stallYears; const deckYear = decks.map(d => { const c: Point = [(d.polygon[0][0] + d.polygon[2][0]) / 2, (d.polygon[0][1] + d.polygon[2][1]) / 2], over = stalls.filter(s => inside(d.polygon, ...s.p.pos)).map(s => s.year), rail = railYear(c); return Math.min(94, over.length ? Math.min(...over) + 9 : rail > 0 ? rail + 2 : trodAt(c, 20) + 10); });
  tell(plan.market, 'Primeros puestos del mercado'); tell(plan.herd, 'Suben los primeros rebaños al prado');
  const owner = (p: Point) => [...life.values()].reduce((a, b) => gap(a.b.pos, p) < gap(b.b.pos, p) ? a : b), homeOf = new Map(doc.buildings.map(b => [b.id, b])), birth = new Map<string, number>(), gardenYear = Math.round(plan.herd + 12);
  for (const p of doc.props) { if (p.building || p.kind === 'cart_rail' || p.kind === 'awning' || p.type === 'tree' && p.kind === 'tree' || p.type === 'bush') continue; const l = owner(p.pos); birth.set(p.id, Math.min(96, p.type === 'animal' ? plan.herd + rnd() * 34 : p.kind === 'garland' ? 86 : p.kind === 'hearthstone' ? trodAt(p.pos, 20) + 1 : p.kind === 'lamp' ? Math.max(trodAt(p.pos) + 8, between(46, 88)) : p.options?.clutter ? Math.max(l.phases.find(q => q.kind === 'timber')!.from + 1, trodAt(p.pos)) + rnd() * 14 : trodAt(p.pos) + between(5, 20))); }
  tell(gardenYear, 'Primera cosecha del huerto');

  // --- bosque que el pueblo va talando; quien sobrevive al hacha es porque ya estaba en el mapa final
  const hm = doc.terrain.heightmap, forest: { pos: Point; radius: number; cut: number; id: string }[] = [], solid = doc.props.filter(p => p.kind === 'tree'), nest = doc.districts.ceremonial.center;
  for (let i = 0; i < 2600 && forest.length < 150; i++) {
    const pos: Point = [Math.round(between(14, W - 14)), Math.round(between(14, H - 14))], radius = Math.round(between(6, 11)), k = pos[1] * W + pos[0]; if (hm.tier[Math.floor(pos[1] / hm.cell) * hm.cols + Math.floor(pos[0] / hm.cell)] < 0 || gap(pos, nest) < 52 || gap(pos, gate) < 26 || pasture.some(g => inside(g.polygon, ...pos)) && rnd() < .8) continue;
    if (solid.some(t => gap(t.pos, pos) < t.radius! + radius * .8) || forest.some(t => gap(t.pos, pos) < (t.radius + radius) * .8)) continue;
    let cut = between(40, 90); for (let y = -radius; y <= radius; y += 2) for (let x = -radius; x <= radius; x += 2) { const j = k + y * W + x; if (trod[j] < cut) cut = trod[j]; } for (const l of life.values()) for (const r of l.b.rooms) { const q = corners([r.rect[0] - radius, r.rect[1] - radius, r.rect[2] + 2 * radius, r.rect[3] + 2 * radius]).map(([x, y]) => toWorld(l.b, x, y)); if (inside(q, ...pos)) cut = Math.min(cut, l.start); }
    const w = wallYear(pos); if (w.away < radius + 15) cut = Math.min(cut, w.year - 1); decks.forEach((d, n) => { if (inside(d.polygon, ...pos)) cut = Math.min(cut, deckYear[n]); }); for (const s of stalls) if (gap(s.p.pos, pos) < radius + 8) cut = Math.min(cut, s.year); const r = railYear(pos); if (r >= 0) cut = Math.min(cut, r);
    forest.push({ pos, radius, cut: Math.max(1, cut), id: `f${forest.length + 1}` });
  }

  const outcrop = (i: number) => { const x = i % W, y = i / W | 0; return Math.sin(x * .047 + 2.1 * Math.sin(y * .031 + 1)) * Math.cos(y * .053 + 1.8 * Math.sin(x * .027)) + .22 * Math.sin(x * .19 + y * .23); }; // dónde aflora la roca en el prado
  const ground = (test: (i: number) => boolean) => { const M = new Uint8Array(W * H); for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (test(i)) M[i] = 1; } return tools.contornos(M) as Polygon[]; };
  const camp = Math.min(...[...life.values()].map(l => l.phases[0]).filter(p => p.kind === 'tent').map(p => p.from)); if (camp < YEARS) tell(camp, 'Llegan los primeros colonos y montan sus tiendas');
  const big = (e: Event) => Number(e.text.startsWith('Gran incendio')); events.sort((a, b) => a.year - b.year || big(a) - big(b)); // si coinciden, el incendio es la noticia que queda
  const stats = (year: number): Stats => { let houses = 0, beds = 0, works = 0, tents = 0; for (const l of life.values()) { const p = phaseAt(l.phases, year); if (!p) continue; if (p.kind === 'tent') tents++; else if (p.kind === 'site') works++; else if (p.kind !== 'ruin') { houses++; const open = new Set(l.order.slice(0, p.rooms)); beds += doc.props.filter(q => q.building === l.b.id && /bed$/.test(q.kind) && open.has(q.room!)).length + (open.size < l.order.length ? 1 : 0); } } return { houses, people: tents * 4 + beds * 3, works }; };

  const at = (year: number): Draft => {
    const { graph: _g, grid: _c, ...base } = doc; if (year >= YEARS) return base;
    const buildings: Building[] = [], props: Prop[] = [], built = new Uint8Array(W * H) /* solares con obra o casa: tierra removida */, rect = (l: { b: Building }, rooms: number[]) => rooms.map(i => l.b.rooms[i].rect);
    for (const l of life.values()) {
      const p = phaseAt(l.phases, year), { b } = l; if (!p) continue; const open = l.order.slice(0, p.rooms), next = l.phases[l.phases.indexOf(p) + 1]?.from ?? YEARS; if (p.kind !== 'tent') for (const r of rect(l, open).map(([x, y, w, h]) => [x - 3, y - 3, w + 6, h + 6] as Room['rect'])) fill(built, corners(r).map(([x, y]) => toWorld(b, x, y)));
      if (p.kind === 'tent') { const k = Number(b.id.slice(1)); props.push({ id: `${b.id}-tienda`, type: 'landmark', kind: 'tent', pos: b.pos, rot: b.rot, options: { color: CANVAS[k % 4], w: 18 + k % 3 * 2 } }, { id: `${b.id}-tienda2`, type: 'landmark', kind: 'tent', pos: toWorld(b, 4, -20), rot: b.rot + 24, options: { color: CANVAS[(k + 1) % 4], w: 15, h: 11 } }, { id: `${b.id}-fuego`, type: 'fire', kind: 'firepit', pos: toWorld(b, 14, 15), rot: 0 }, { id: `${b.id}-lena`, type: 'crate', kind: 'logs', pos: toWorld(b, -10, 14), rot: b.rot }); continue; }
      if (p.kind === 'site' || p.kind === 'ruin') { props.push({ id: `${b.id}-${p.kind}`, type: 'landmark', kind: p.kind, pos: b.pos, rot: b.rot, options: { salas: rect(l, open), ...(p.kind === 'site' ? { avance: Math.round(Math.min(1, .3 + .7 * (year - p.from) / Math.max(1, next - p.from)) * 100) / 100 } : {}) } }); continue; }
      if (p.kind === 'stone') { buildings.push(b); props.push(...doc.props.filter(q => q.building === b.id)); continue; }
      const on = new Set(open), touches = (d: Building['doors'][number], r: Room) => { const [x, y, w, h] = r.rect, [a, c] = d.pos; return d.axis === 'h' ? a > x && a < x + w && (Math.abs(c - y) < .6 || Math.abs(c - y - h) < .6) : c > y && c < y + h && (Math.abs(a - x) < .6 || Math.abs(a - x - w) < .6); };
      const doors = b.doors.map(d => ({ d, rooms: b.rooms.flatMap((r, i) => touches(d, r) ? [i] : []) })).filter(v => v.rooms.some(i => on.has(i))), street = doors.find(v => v.d.street) ?? doors.find(v => v.rooms.some(i => !on.has(i))) ?? doors[0];
      buildings.push({ ...b, timber: true, rooms: open.slice().sort((x, y) => x - y).map(i => b.rooms[i]), doors: doors.filter(v => v === street || v.rooms.length > 1 && v.rooms.every(i => on.has(i))).map(v => ({ ...v.d, street: v === street })) }); const index = [...on].sort((x, y) => x - y); props.push(...doc.props.filter(q => q.building === b.id && on.has(q.room!)).map(q => ({ ...q, room: index.indexOf(q.room!) })));
    }
    for (const r of rails) if (year >= r.from) { const n = r.p.path!.length, k = Math.min(n, Math.max(4, Math.ceil(n * (year - r.from) / (r.to - r.from)))); props.push(k === n ? r.p : { ...r.p, path: r.p.path!.slice(0, k) }); }
    for (const s of stalls) if (year >= s.year) props.push(s.p);
    const tents = props.filter(p => p.kind === 'tent'); for (const p of doc.props) if (p.type === 'bush' && tents.some(t => gap(t.pos, p.pos) < 15)) continue; else if (p.kind === 'tree' || p.type === 'bush' && !plots[Math.round(p.pos[1]) * W + Math.round(p.pos[0])]) props.push(p); else if (year >= (birth.get(p.id) ?? YEARS)) props.push(p);
    for (const t of forest) { const k = t.pos[1] * W + t.pos[0]; if (year < t.cut) props.push({ id: t.id, type: 'tree', kind: 'tree', pos: t.pos, rot: 0, radius: t.radius }); else if (year < t.cut + 7 && !built[k]) props.push({ id: t.id, type: 'plant', kind: 'stump', pos: t.pos, rot: 0, options: { r: 1.2 + t.radius * .09 } }); }
    const grown = walls.flatMap(q => { const k = (year - q.from) / (q.to - q.from); if (k <= .04) return []; return [{ outer: q.outer, wall: k >= 1 ? q.w : { ...q.grown, path: cut(q.grown.path, k) } }]; }), fortYear = D.fort ? wallYear(D.fort.pos, true).year + 3 : 0;
    const paved = ground(i => !!paving[i] && paveYear(i) <= year), bare = ground(i => !!built[i] || !!paving[i] && dirtYear(i) <= year), meadow = ground(i => (!!paving[i] || !!plots[i]) && !built[i] && !(dirtYear(i) <= year && paving[i]) && outcrop(i) > -.52);
    return {
      ...base, buildings, props,
      terrain: { ...doc.terrain, dirt: [...doc.terrain.dirt, ...bare], grassPatches: [...meadow.map(polygon => ({ use: 'pasture' as const, center: polygon[0], polygon })), ...doc.terrain.grassPatches.map(g => g.use === 'garden' && year < gardenYear ? { ...g, fallow: true as const } : g)] },
      defenses: { ...D, outerWalls: grown.filter(g => g.outer).map(g => g.wall), innerWalls: grown.filter(g => !g.outer).map(g => g.wall), towers: towers.filter(t => year >= t.year).map(t => t.t), stairs: stairs.filter(s => year >= s.year).map(s => s.s), openings: D.openings.filter(o => year >= wallYear(o.a).year + 1), gateTurrets: year >= y0 + 3 ? D.gateTurrets : [], fort: D.fort && year >= fortYear ? D.fort : null,
        walkways: [...paved.map(polygon => ({ kind: 'street' as const, polygon })), ...decks.filter((_, i) => year >= deckYear[i])] },
    };
  };
  return { calling, events, at, stats };
}

const phaseAt = (phases: Phase[], year: number): Phase | undefined => phases.findLast(p => p.from <= year);
const length = (p: Polygon) => p.reduce((s, q, i) => i ? s + gap(p[i - 1], q) : 0, 0);
/** Primer trozo de una línea, hasta la fracción `k` de su longitud. */
function cut(p: Polygon, k: number): Polygon { let left = length(p) * k; const out: Polygon = [p[0]]; for (let i = 1; i < p.length; i++) { const l = gap(p[i - 1], p[i]); if (l >= left) { const t = left / l; out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]); break; } out.push(p[i]); left -= l; } return out; }
/** Orden en que crecen las salas: la mayor primero y, desde ella, las que comparten pared. */
function grow(b: Building): number[] {
  const area = (r: Room) => r.use === 'porch' ? 0 : r.rect[2] * r.rect[3], left = b.rooms.map((_, i) => i).sort((i, j) => area(b.rooms[j]) - area(b.rooms[i])), out = [left.shift()!];
  const joined = (a: Room, c: Room) => { const [x, y, w, h] = a.rect, [X, Y, w2, h2] = c.rect, ox = Math.min(x + w, X + w2) - Math.max(x, X), oy = Math.min(y + h, Y + h2) - Math.max(y, Y); return ox >= -.1 && oy >= -.1 && Math.max(ox, oy) > 5; };
  while (left.length) { const k = Math.max(0, left.findIndex(i => out.some(j => joined(b.rooms[i], b.rooms[j])))); out.push(...left.splice(k, 1)); } return out;
}
