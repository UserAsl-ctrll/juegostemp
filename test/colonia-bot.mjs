// Juega solo varias semillas y cuenta cómo acaba: sirve para ajustar la dificultad.   node test/colonia-bot.mjs 1 6 [parado]
import { creaJuego } from '../colonia/js/sim.js';
import { JORNADA, PASO } from '../colonia/js/datos.js';
const [a = 1, b = 6, modo = ''] = process.argv.slice(2);
/** Un jugador corriente: de noche persigue al enemigo más cercano al campamento; de día tala y ayuda en las obras. */
export function bot(J) {
  const e = J.e, h = e.heroe, [cx, cy] = J.mundo.inicio, m = e.enemigos.filter(q => Math.hypot(q.x - cx, q.y - cy) < 14).sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[0];
  let meta = m ?? null; if (!meta) { if (J.esNoche()) meta = { x: cx + 1, y: cy + 3 }; else { let d = 1e9; for (const n of e.nodos) if (n.queda > 0 && !J.cerrado(n.y * 56 + n.x)) { const k = Math.hypot(n.x + .5 - h.x, n.y + .5 - h.y); if (k < d) { d = k; meta = { x: n.x + .5, y: n.y + .5 }; } } } }
  const dx = (meta?.x ?? h.x) - h.x, dy = (meta?.y ?? h.y) - h.y, l = Math.hypot(dx, dy) || 1; return { x: l > .9 ? dx / l : 0, y: l > .9 ? dy / l : 0, accion: l < 1.4 };
}
if (import.meta.url === `file://${process.argv[1]}`) for (let s = Number(a); s <= Number(b); s++) {
  const t0 = Date.now(), J = creaJuego(s), dias = []; let d = 1;
  while (!J.e.fin && J.e.t < JORNADA * 9) { J.paso(modo === 'parado' ? undefined : bot(J)); J.sucesos.length = 0; if (J.dia() !== d) { d = J.dia(); const q = t => J.e.edificios.filter(b => b.tipo === t && b.hecho).length, R = J.e.recursos; dias.push(`${J.e.peones.length}p ${q('casa')}c ${q('granja')}g ${q('muro')}m ${q('torre')}t ${Math.round(R.madera)}/${Math.round(R.piedra)}/${Math.round(R.comida)}`); } }
  console.log(`semilla ${s} ${J.mundo.bioma}: ${J.e.fin} noche ${J.e.noche}, caídos ${J.e.caidos}, abatidos ${J.e.abatidos}, ${Date.now() - t0} ms (${((Date.now() - t0) / (J.e.t / PASO) * 1000).toFixed(0)} µs/paso)\n   ${dias.join(' | ')}`);
}
