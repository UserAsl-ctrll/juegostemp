// La historia de un pueblo: misma semilla ⇒ misma historia, empieza vacía, acaba en el mapa original y no pierde casas salvo por un incendio.
import test from 'node:test'; import assert from 'node:assert/strict';
import { generate } from '../../src/map/generate.ts'; import { chronicle, YEARS } from '../../src/map/evolve.ts';
for (const seed of ['mirador', 'lobo', 'cuervo', 11]) test(`historia de la semilla ${seed}`, async () => {
  const doc = await generate(seed), before = JSON.stringify(doc), a = chronicle(doc), b = chronicle(doc), { graph: _g, grid: _r, ...final } = doc;
  assert.deepEqual(a.events, b.events); assert.equal(JSON.stringify(a.at(37)), JSON.stringify(b.at(37)), 'mismo año, mismo mapa');
  assert.deepEqual(a.at(YEARS), final, 'el último año es el mapa original'); assert.equal(a.at(0).buildings.length, 0, 'empieza sin casas');
  const fire = a.events.find(e => e.text.startsWith('Gran incendio'))?.year, ids = new Set(doc.buildings.map(x => x.id)); let prev = new Set<string>(), walls = 0;
  for (let y = 0; y <= YEARS; y += 2) {
    const d = a.at(y), now = new Set([...d.buildings.map(x => x.id), ...d.props.filter(p => p.kind === 'site' || p.kind === 'ruin').map(p => p.id.split('-')[0])]);
    for (const id of prev) assert.ok(now.has(id), `año ${y}: desaparece ${id}`); for (const x of d.buildings) { assert.ok(ids.has(x.id)); assert.ok(x.rooms.length > 0 && x.doors.some(v => v.street), `año ${y}: ${x.id} sin puerta a la calle`); }
    const unique = new Set(d.props.map(p => p.id)); assert.equal(unique.size, d.props.length, `año ${y}: objetos repetidos`);
    const len = d.defenses.outerWalls.reduce((s, w) => s + w.path.length, 0); assert.ok(len >= walls - 1, `año ${y}: la muralla encoge`); walls = len; prev = now;
  }
  if (fire) assert.ok(a.at(fire).props.some(p => p.kind === 'ruin'), 'el incendio deja ruinas'); assert.equal(a.stats(YEARS).houses, doc.buildings.length); assert.equal(a.events[0].year, 0);
});
