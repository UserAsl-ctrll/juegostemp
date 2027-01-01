// Ida y vuelta entre el plano del motor (tuplas) y map.json (con nombres). `toPlan` solo lee el documento.
import { DISTRICTS, SCHEMA_VERSION, propType, type Building, type District, type DistrictId, type MapDoc, type Meta, type Point, type Polygon, type Prop, type Stairs } from './schema.ts';
import { corners, outline, r1, toLocal, toWorld } from './geometry.ts';
import type { Plan } from './engine.ts';

const pt = (p: number[]): Point => [r1(p[0]), r1(p[1])], poly = (p: number[][]): Polygon => p.map(pt), deg = (v: number) => r1(((v % 360) + 360) % 360);
const mean = (p: Point[]): Point => pt([p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]);
const CELL = 6;

export function fromPlan(M: Plan, meta: Omit<Meta, 'schema' | 'name' | 'width' | 'height'>): Omit<MapDoc, 'graph' | 'grid'> {
  const { W, H, mapa: X } = M, clampI = (x: number, y: number) => Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x))), tierAt = (x: number, y: number): number => X.cota[clampI(x, y)], top = meta.elevationTiers - 1;
  // --- relieve: escalones de 5 m por cota, y fuera de la muralla la ladera cae con la distancia
  const cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL), height: number[] = [], tier: number[] = [], ph = (meta.attempt * 7 + X.plaza[0]) % 6.28;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = i * CELL + 3, y = j * CELL + 3, k = clampI(x, y), t = X.cota[k], wave = 3 * Math.sin(x * .05 + ph) * Math.cos(y * .043 - ph) + 2 * Math.sin(x * .13 + y * .09); height.push(Math.round(t * 50 + wave - (X.dentro[k] ? 0 : Math.min(260, X.dM[k] * 3.2)))); tier.push(X.dentro[k] ? t : -1); }

  const market: Point = X.mercado, near = (a: Point, b: Point, d: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;
  const buildings: Building[] = M.houses.map((h: any, i: number) => {
    const pos = pt(h.o), t = tierAt(...pos), at = { pos, rot: h.r }, use = h.rooms.map((r: any) => r[4]);
    const district: DistrictId = use.includes('manor') ? 'manor' : t === 0 ? 'entry' : t === 1 && near(pos, market, 105) ? 'commerce' : t === top ? 'manor' : 'residential';
    return { id: `b${i + 1}`, name: h.n, district, tier: t, pos, rot: h.r, large: !!h.big, footprint: outline(h.rooms.map((r: any) => r.slice(0, 4))).map(([x, y]) => pt(toWorld(at, x, y))), rooms: h.rooms.map((r: any) => ({ use: r[4], floor: r[5], rect: r.slice(0, 4) })), doors: h.doors.map((d: any, k: number) => ({ pos: [d[0], d[1]], axis: d[2], width: d[3] ?? null, street: k === 0 })), roofCutaway: true };
  });

  const props: Prop[] = [], add = (p: Omit<Prop, 'id'>) => props.push({ id: `p${props.length + 1}`, ...p });
  for (const t of M.tracks) add({ type: 'cart_rail', kind: 'cart_rail', pos: pt(t[t.length >> 1]), rot: 0, path: poly(t) });
  for (const [kind, x, y, r, o] of M.props) add({ type: propType(kind), kind, pos: [x, y], rot: deg(r ?? 0), ...(o ? { options: o } : {}) });
  for (const [kind, x, y, r] of X.trastos) add({ type: propType(kind), kind, pos: [x, y], rot: deg(r), options: { clutter: true } });
  buildings.forEach((b, i) => { for (const [kind, x, y, r, o, room] of X.muebles[i]) add({ type: propType(kind), kind, pos: toWorld(b, x, y).map(v => Math.round(v * 100) / 100) as Point, rot: deg(r + b.rot), building: b.id, room, ...(o ? { options: o } : {}) }); });
  for (const [x, y, w, h, color, style, r = 0, i = 0] of M.awnings) add({ type: 'awning', kind: 'awning', pos: [x + w / 2, y + h / 2], rot: deg(r), size: [w, h], color, style, options: { cloth: i } });
  for (const [x, y, radius] of M.trees) if (!M.falls || Math.abs(x - M.falls[0]) > radius + 8 || y < M.falls[1] - radius) add({ type: 'tree', kind: 'tree', pos: [x, y], rot: 0, radius });
  for (const [x, y, radius] of M.bushes) add({ type: 'bush', kind: 'bush', pos: [x, y], rot: 0, radius });
  for (const [a, b] of M.garlands) add({ type: 'decor', kind: 'garland', pos: pt(a), rot: 0, path: [pt(a), pt(b)] });

  const center = (x: number, y: number) => X.dM[clampI(x, y)] < 17, stairs: Stairs[] = M.stairs.map(([a, b, w, k]: any, i: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l * 7, (b[1] - a[1]) / l * 7], use: Stairs['use'] = k === 'tarima' ? 'porch' : k ? 'terrace' : center(a[0], a[1]) || center(b[0], b[1]) || M.palisades.filter((p: any) => !p[4]).some((p: any) => p[0].some((q: any) => near(q, a, 40)) && l > 17 && w === 9) ? 'rampart' : 'crossing';
    return { id: `s${i + 1}`, a: pt(a), b: pt(b), width: r1(w), style: k === 'piedra' ? 'stone' : 'wood', use, fromTier: tierAt(a[0] - u[0], a[1] - u[1]), toTier: tierAt(b[0] + u[0], b[1] + u[1]) };
  });

  const nest: Point = pt(M.roost), of = (d: DistrictId) => buildings.filter(b => b.district === d), zone = (tier: number, center: Point, b: Building[]): District => ({ tier, center, buildings: b.map(v => v.id) }), homes = of('residential');
  const districts: Record<DistrictId, District> = { entry: zone(0, pt(M.start), of('entry')), commerce: zone(tierAt(...market), market, of('commerce')), residential: zone(1, homes.length ? mean(homes.map(b => b.pos)) : pt(X.plaza), homes), manor: zone(top, buildings.find(b => b.rooms.some(r => r.use === 'manor'))!.pos, of('manor')), ceremonial: zone(tierAt(...nest), nest, []) };

  return {
    meta: { schema: SCHEMA_VERSION, ...meta, name: M.juego.nombre, width: W, height: H },
    terrain: {
      heightmap: { cell: CELL, cols, rows, height, tier }, cliffs: X.riscos.map((c: any, i: number) => { const q = c.p[c.p.length >> 1], up = tierAt(q[0] - c.bajo[0] * 12, q[1] - c.bajo[1] * 12); return { id: `c${i + 1}`, kind: c.cae < 0 ? 'outer' : 'terrace', upperTier: up, lowerTier: c.cae < 0 ? -1 : tierAt(q[0] + c.bajo[0] * 12, q[1] + c.bajo[1] * 12), path: poly(c.p), low: c.bajo.map((v: number) => Math.round(v * 1000) / 1000) }; }),
      grassPatches: M.grass.map((p: any, i: number) => ({ use: i === M.grass.length - 1 ? 'garden' : 'pasture', center: i === M.grass.length - 1 ? pt([M.crops[0] + 4, M.crops[1] + 6]) : mean(p), polygon: poly(p) })),
      fogMask: M.clouds.map(([x, y, q]: any) => ({ pos: [x, y], radius: Math.round(q * .62) })), moss: M.grassPatches.map(([x, y, radius]: any) => ({ pos: [x, y], radius })),
      sunlit: M.light.map(poly), ledges: M.ledges.map(poly), dirt: M.dirt.map(poly), ridges: M.ridges.map(([p, color, size, style]: any) => ({ path: poly(p), color, size: r1(size), ...(style ? { style } : {}) })), waterfall: M.falls ? pt(M.falls) : null,
    },
    defenses: {
      outerWalls: M.palisades.filter((p: any) => p[4]).map(wall), innerWalls: M.palisades.filter((p: any) => !p[4]).map(wall), gates: M.gates.map((g: any, i: number) => { const inside = pt(i ? [(g.a[0] + g.b[0]) / 2, g.a[1] - 20] : M.start); return { id: g.id, a: pt(g.a), b: pt(g.b), inside, tier: tierAt(...inside) }; }),
      towers: M.towers.map((t: any, i: number) => ({ id: `t${i + 1}`, pos: [t.x, t.y], rot: t.r, aim: t.aim })), walkways: [...M.paving.map((p: any) => ({ kind: 'street' as const, polygon: poly(p) })), ...M.decks.map((d: any) => ({ kind: 'deck' as const, polygon: corners(d.slice(0, 4)) }))], stairs,
      openings: M.openings.map(([a, b, width]: any) => ({ a: pt(a), b: pt(b), width })), gateTurrets: M.turrets.map(([x, y, rot]: any) => ({ pos: [x, y], rot })), fort: M.fort ? { pos: [M.fort[0], M.fort[1]], rot: M.fort[2] } : null,
    },
    districts, buildings, props,
  };
}
const wall = ([p, , width, inner]: any) => ({ path: poly(p), width, inner: pt(inner) });

/** Documento → plano del pintor. No hay más fuente que `doc`: si algo no está en map.json, no se pinta. */
export function toPlan(doc: Omit<MapDoc, 'graph' | 'grid'>): Plan {
  const { terrain: T, defenses: D, buildings, props } = doc, is = (k: string) => props.filter(p => p.kind === k), nest = doc.districts.ceremonial.center, garden = T.grassPatches.find(g => g.use === 'garden')!, indoor = new Map<string, Prop[]>();
  for (const p of props) if (p.building) indoor.set(p.building, [...(indoor.get(p.building) ?? []), p]);
  const special = new Set(['cart_rail', 'awning', 'tree', 'bush', 'garland']), loose = props.filter(p => !p.building && !special.has(p.kind)), pair = (w: MapDoc['defenses']['outerWalls'][number]) => [w.path, 1, w.width, w.inner];
  const { tier, cols, cell } = T.heightmap, dentro = tier.flatMap((t, i) => t < 0 ? [] : [i]), cajaCalles = [Math.min(...dentro.map(i => i % cols)) * cell, Math.floor(dentro[0] / cols) * cell, Math.max(...dentro.map(i => i % cols)) * cell + cell, Math.floor(dentro.at(-1)! / cols) * cell + cell];
  return {
    W: doc.meta.width, H: doc.meta.height, cajaCalles, light: T.sunlit, dirt: T.dirt, ledges: T.ledges, grass: T.grassPatches.map(g => g.polygon), grassPatches: T.moss.map(m => [...m.pos, m.radius]), crops: garden.fallow ? null : [garden.center[0] - 4, garden.center[1] - 6], cliffs: T.cliffs, ridges: T.ridges.map(r => [r.path, r.color, r.size, r.style]), falls: T.waterfall, clouds: [],
    palisades: [...D.outerWalls, ...D.innerWalls].map(pair), gates: D.gates, towers: D.towers.map(t => ({ x: t.pos[0], y: t.pos[1], r: t.rot, aim: t.aim })), paving: D.walkways.filter(w => w.kind === 'street').map(w => w.polygon), gatesRoad: [], decks: D.walkways.filter(w => w.kind === 'deck').map(({ polygon: p }) => [...p[0], p[2][0] - p[0][0], p[2][1] - p[0][1], 0, 'v']),
    stairs: D.stairs.map(s => [s.a, s.b, s.width, s.use === 'porch' ? 'tarima' : s.style === 'stone' ? 'piedra' : undefined]), openings: D.openings.map(o => [o.a, o.b, o.width]), turrets: D.gateTurrets.map(t => [...t.pos, t.rot]), fort: D.fort && [...D.fort.pos, D.fort.rot], start: D.gates[0].inside, checks: [], roost: nest,
    houses: buildings.map(b => ({ n: b.name, o: b.pos, r: b.rot, big: b.large ? 1 : undefined, madera: b.timber, rooms: b.rooms.map(r => [...r.rect, r.use, r.floor]), doors: b.doors.map(d => [...d.pos, d.axis, ...(d.width ? [d.width] : [])]), f: (indoor.get(b.id) ?? []).map(p => [p.kind, ...toLocal(b, ...p.pos).map(r1), deg(p.rot - b.rot), p.options]) })),
    tracks: is('cart_rail').map(p => p.path), awnings: is('awning').map(p => [p.pos[0] - p.size![0] / 2, p.pos[1] - p.size![1] / 2, ...p.size!, p.color, p.style, p.rot, p.options!.cloth]), trees: is('tree').map(p => [...p.pos, p.radius]), bushes: is('bush').map(p => [...p.pos, p.radius]), garlands: is('garland').map(p => p.path),
    props: loose.filter(p => !p.options?.clutter).map(p => [p.kind, ...p.pos, p.rot, p.options]), trastos: loose.filter(p => p.options?.clutter).map(p => [p.kind, ...p.pos, p.rot]),
  };
}
export const emptyDistricts = (doc: MapDoc) => DISTRICTS.filter(d => d !== 'ceremonial' && !doc.districts[d].buildings.length);
