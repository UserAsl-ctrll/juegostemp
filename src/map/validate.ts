// Comprobaciones geométricas sobre el documento, sin saber cómo se generó. Lista vacía = mapa válido.
import { emptyDistricts } from './document.ts';
import { SCHEMA_VERSION, type MapDoc } from './schema.ts';
import { decode, reachable } from './graph.ts';
import { inside, overlap, roomPolygons, toLocal } from './geometry.ts';

export function validate(doc: MapDoc): string[] {
  const out: string[] = [], { meta: m, buildings: B, districts: D, terrain: { heightmap: hm } } = doc, tier = (x: number, y: number) => hm.tier[Math.floor(y / hm.cell) * hm.cols + Math.floor(x / hm.cell)];
  if (m.schema !== SCHEMA_VERSION) out.push(`esquema ${m.schema}, se esperaba ${SCHEMA_VERSION}`);
  if (hm.height.length !== hm.cols * hm.rows || hm.tier.length !== hm.height.length) out.push('heightmap incompleto');
  const levels = new Set(hm.tier); for (let t = 0; t < m.elevationTiers; t++) if (!levels.has(t)) out.push(`falta la cota ${t}`);
  // edificios: sin solapes, dentro de una sola cota y con salida a la calle
  const rooms = B.map(roomPolygons), walk = decode(doc.grid);
  for (let i = 0; i < B.length; i++) {
    for (let j = i + 1; j < B.length; j++) if (rooms[i].some(a => rooms[j].some(b => overlap(a, b)))) out.push(`${B[i].id} solapa con ${B[j].id}`);
    if (B[i].footprint.some(([x, y]) => tier(x, y) !== B[i].tier)) out.push(`${B[i].id} pisa dos cotas`);
    if (!B[i].doors.some(d => d.street)) out.push(`${B[i].id} sin puerta a la calle`);
  }
  // muebles dentro de su habitación
  const byId = new Map(B.map(b => [b.id, b])); for (const p of doc.props) if (p.building) { const b = byId.get(p.building)!, r = b.rooms[p.room!].rect, [x, y] = toLocal(b, ...p.pos); if (x < r[0] || y < r[1] || x > r[0] + r[2] || y > r[1] + r[3]) out.push(`${p.id} (${p.kind}) fuera de ${b.id}`); }
  for (const p of doc.props) if (!p.building && ['table', 'crate', 'cart', 'seat'].includes(p.type) && rooms.some(r => r.some(q => inside(q, ...p.pos)))) out.push(`${p.id} (${p.kind}) dentro de un edificio ajeno`);
  // grafo: todo se alcanza desde fuera y todas las cotas tienen subida
  const seen = reachable(doc.graph); for (const n of doc.graph.nodes) if (!seen.has(n.id)) out.push(`${n.kind} ${n.ref ?? n.id} incomunicado`); else if (!walk[n.pos[1] * doc.grid.cols + n.pos[0]]) out.push(`${n.id} fuera del suelo`);
  for (const k of ['gate', 'market', 'plaza', 'mine']) if (!doc.graph.nodes.some(n => n.kind === k)) out.push(`falta ${k}`);
  // reparto urbano que pide el encargo
  if (D.commerce.center[0] <= m.width / 2) out.push('el mercado no está al este'); if (D.manor.tier !== m.elevationTiers - 1) out.push('la mansión no está en la cota superior'); if (D.ceremonial.tier !== m.elevationTiers - 1) out.push('la plaza circular no está en la cota superior');
  for (const d of emptyDistricts(doc)) out.push(`barrio ${d} sin edificios`);
  return out;
}
