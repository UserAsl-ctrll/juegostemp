// EL CONTRATO. `map.json` es la única fuente de verdad: todo lo que se pinta o se valida sale de aquí.
// Unidades: 1 unidad = 1 px del mapa de referencia (564×846). Ángulos en grados, sentido horario. Origen arriba a la izquierda.
export const SCHEMA_VERSION = 1;

export type Point = [x: number, y: number];
export type Polygon = Point[];
export type Seed = string | number;
export type Tiers = 3 | 4 | 5;
export type AspectRatio = '2:3' | '3:4';
export type DistrictId = 'entry' | 'commerce' | 'residential' | 'manor' | 'ceremonial';
export const DISTRICTS: DistrictId[] = ['entry', 'commerce', 'residential', 'manor', 'ceremonial'];

export interface Meta { schema: number; seed: Seed; attempt: number; name: string; width: number; height: number; elevationTiers: Tiers; aspectRatio: AspectRatio }

export interface Heightmap {
  cell: number; cols: number; rows: number;
  height: number[]; // decímetros, fila a fila
  tier: number[];   // 0 = cota de entrada … elevationTiers-1 = corona; -1 = fuera de la muralla
}
export interface Cliff { id: string; kind: 'terrace' | 'outer'; upperTier: number; lowerTier: number; path: Polygon; low: Point }
/** `fallow`: huerto aún sin labrar. */
export interface Grass { use: 'pasture' | 'garden'; fallow?: true; center: Point; polygon: Polygon }
export interface Terrain {
  heightmap: Heightmap; cliffs: Cliff[]; grassPatches: Grass[];
  fogMask: { pos: Point; radius: number }[];
  moss: { pos: Point; radius: number }[];
  sunlit: Polygon[]; ledges: Polygon[]; dirt: Polygon[];
  ridges: { path: Polygon; color: string; size: number; style?: string }[];
  waterfall: Point | null;
}

export interface Wall { path: Polygon; width: number; inner: Point } // `inner`: punto que queda del lado de dentro
export interface Gate { id: string; a: Point; b: Point; inside: Point; tier: number }
export interface Tower { id: string; pos: Point; rot: number; aim: number }
export interface Walkway { kind: 'street' | 'deck'; polygon: Polygon }
export interface Stairs { id: string; a: Point; b: Point; width: number; style: 'stone' | 'wood'; use: 'terrace' | 'rampart' | 'crossing' | 'porch'; fromTier: number; toTier: number }
export interface Defenses {
  outerWalls: Wall[]; innerWalls: Wall[]; gates: Gate[]; towers: Tower[]; walkways: Walkway[]; stairs: Stairs[];
  openings: { a: Point; b: Point; width: number }[];
  gateTurrets: { pos: Point; rot: number }[]; fort: { pos: Point; rot: number } | null;
}

export interface District { tier: number; center: Point; buildings: string[] }
export interface Room { use: string; floor: string; rect: [x: number, y: number, w: number, h: number] } // en coordenadas del edificio
export interface Door { pos: Point; axis: 'h' | 'v'; width: number | null; street: boolean }             // ídem; `street`: da a la calle
export interface Building {
  id: string; name: string; district: DistrictId; tier: number; pos: Point; rot: number; large: boolean;
  footprint: Polygon; // contorno exterior, en coordenadas del mapa
  rooms: Room[]; doors: Door[]; roofCutaway: true;
  timber?: true; // muros de troncos: la casa de una época temprana (src/map/evolve.ts)
}

export type PropType = 'table' | 'bed' | 'crate' | 'awning' | 'cart' | 'cart_rail' | 'seat' | 'storage' | 'fire' | 'rug' | 'light' | 'plant' | 'tree' | 'bush' | 'animal' | 'landmark' | 'decor';
export interface Prop {
  id: string; type: PropType; kind: string; pos: Point; rot: number; // `kind` es la pieza exacta; `type`, su familia
  building?: string; room?: number; radius?: number; size?: Point; color?: string; style?: number; path?: Polygon; options?: Record<string, unknown>;
}

export interface GraphNode { id: string; kind: 'gate' | 'door' | 'tower' | 'stairs' | 'plaza' | 'market' | 'spawn' | 'green' | 'mine'; pos: Point; tier: number; ref?: string }
export interface GraphEdge { a: string; b: string; length: number }

export interface MapDoc {
  meta: Meta; terrain: Terrain; defenses: Defenses; districts: Record<DistrictId, District>; buildings: Building[]; props: Prop[];
  graph: { nodes: GraphNode[]; edges: GraphEdge[] };
  grid: { cell: 1; cols: number; rows: number; rle: number[] }; // transitable: tramos alternos [no, sí, no, …] fila a fila
}

const KINDS: [PropType, string][] = [
  ['table', 'roundtable squaretable longtable bartable desk mesa counter workbench stall'], ['bed', 'bed bigbed'], ['crate', 'crate barrel sacks keg logs hay woodpile plankstack bucket'],
  ['cart', 'cart'], ['seat', 'bench stool sofa armchair gradas'], ['storage', 'chest baul cabinet wardrobe bookcase shelf rack night trough'], ['fire', 'hearth firepit oven forgefire hearthstone cauldron candle'],
  ['rug', 'rug fur stagerug peldanos tarima'], ['light', 'lamp'], ['plant', 'plant flowerpot seto'], ['animal', 'cow sheep horse goat pig dog hen'], ['landmark', 'fountain well bell digsite statue crane tent site ruin'], ['plant', 'stump'],
];
const TYPE = new Map(KINDS.flatMap(([t, k]) => k.split(' ').map(n => [n, t] as const)));
export const propType = (kind: string): PropType => TYPE.get(kind) ?? 'decor';

export const SIZE: Record<AspectRatio, [w: number, h: number]> = { '2:3': [564, 846], '3:4': [636, 848] };
