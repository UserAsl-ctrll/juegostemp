// Plano jugable de una semilla: el mismo pueblo de varias cotas que dibuja `gen-map`, con todo lo que necesita el pintor.
import { aldea, cotasDe } from './aldea.js';
import { pintar } from './pintar.js';
export function plano(semilla, variante = 0) {
  const { mapa: X, ...M } = aldea(semilla, variante, { cotas: cotasDe(semilla) });
  return { ...M, trastos: X.trastos, cliffs: X.riscos.map(r => ({ path: r.p, low: r.bajo, kind: r.cae < 0 ? 'outer' : 'inner' })), houses: M.houses.map((h, i) => ({ ...h, f: X.muebles[i] })), trees: M.trees.filter(([x, y, r]) => !M.falls || Math.abs(x - M.falls[0]) > r + 8 || y < M.falls[1] - r) };
}
/** El primer plano de la semilla en el que se llega a todas partes, con sus reglas ya medidas → { mapa, mundo, fallos }. */
export async function planoValido(semilla, createCanvas, pausa) {
  for (let v = 0; ; v++) { const mapa = plano(semilla, v), { mundo, fallos } = await pintar(mapa, { S: 1, createCanvas, medir: true, terreno() { }, log() { } }); if (!fallos.length || v === 7) return { mapa, mundo, fallos }; await pausa?.(); }
}
