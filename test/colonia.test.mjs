// Reglas de la colonia sin navegador:   node --test test/colonia.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creaMundo, revisa } from '../colonia/js/mundo.js';
import { creaJuego } from '../colonia/js/sim.js';
import { creaRelieve } from '../colonia/js/relieve.js';
import { EDIFICIOS, MENU, PASO, JORNADA } from '../colonia/js/datos.js';
import { bot } from './colonia-bot.mjs';

const corre = (J, s, orden) => { for (let i = 0; i < s / PASO && !J.e.fin; i++) { J.paso(orden?.(J)); J.sucesos.length = 0; } return J; };

test('300 semillas dan un mapa jugable y salen los cinco biomas', () => {
  const biomas = {}; let charcas = 0, estrechos = 0; for (let s = 1; s <= 300; s++) { const m = creaMundo(s), f = revisa(m); assert.ok(!f || f.length === 0, `semilla ${s}: ${f}`); biomas[m.bioma] = (biomas[m.bioma] ?? 0) + 1; charcas += !!m.charca; estrechos += m.pasos.length > 0; }
  console.log(`con charca ${charcas}, con pasos estrechos ${estrechos}`); assert.ok(charcas > 270 && estrechos > 270);
  assert.equal(Object.keys(biomas).length, 5, JSON.stringify(biomas));
});
test('la misma semilla da siempre el mismo JSON', () => { for (const s of [1, 7, 99999]) assert.equal(JSON.stringify(creaMundo(s)), JSON.stringify(creaMundo(s))); assert.notEqual(JSON.stringify(creaMundo(1)), JSON.stringify(creaMundo(2))); });
test('una partida guardada con la versión 1 conserva su mapa', () => { const A = corre(creaJuego(7), 20, bot).e; const v1 = creaMundo(7, 1); assert.equal(v1.charca, null); assert.equal(JSON.stringify(creaJuego(7, { ...JSON.parse(JSON.stringify(A)), version: 1 }).mundo), JSON.stringify(v1)); });
test('ningún edificio pisa a otro, ni agua, ni un desnivel', () => {
  for (const s of [3, 7, 11]) { const J = corre(creaJuego(s), JORNADA * 2, bot), usado = new Map();
    for (const b of J.e.edificios) { const d = EDIFICIOS[b.tipo], niveles = new Set(); for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) { const k = `${x},${y}`; assert.ok(!usado.has(k), `semilla ${s}: ${b.tipo} encima de ${usado.get(k)}`); usado.set(k, b.tipo); assert.notEqual(J.mundo.suelo[y][x], 'a'); niveles.add(J.mundo.nivel[y][x]); } assert.equal(niveles.size, 1, `semilla ${s}: ${b.tipo} sobre un desnivel`); } }
});
test('guardar y seguir da exactamente la misma partida', () => { const A = corre(creaJuego(7), 130, bot), B = creaJuego(7, JSON.parse(JSON.stringify(A.e))); corre(A, 60); corre(B, 60); assert.equal(B.e.peones.length, A.e.peones.length); assert.deepEqual(B.e.recursos, A.e.recursos); });
test('todo lo que se dibuja existe en el atlas', () => {
  const P = JSON.parse(readFileSync(new URL('../colonia/assets/atlas.json', import.meta.url))).piezas, hay = n => assert.ok(P[n], n);
  for (const t of MENU) hay({ casa: 'casa0', granja: 'granja3', muro: 'muro_p0', puerta: 'puerta_h' }[t] ?? t);
  for (const q of ['lenador', 'cantero', 'obrero', 'granjero', 'heroe', 'saqueador', 'lobo']) for (const d of ['e', 'ne', 'n', 'se', 's']) for (const p of ['anda0', 'anda3', 'curra0', 'curra2']) hay(`${q}_${d}_${p}`);
});
test('el relieve no tiene agujeros', () => { const r = creaRelieve(creaMundo(5)); for (const v of r.vertices) assert.ok(Number.isFinite(v)); });
