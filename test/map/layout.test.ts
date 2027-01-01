// Conectividad, colisiones y reparto. `validate` es la misma red que usa el generador; aquí además se comprueba que la red pesca.
import test from 'node:test'; import assert from 'node:assert/strict';
import { generate } from '../../src/map/generate.ts'; import { validate } from '../../src/map/validate.ts'; import { decode } from '../../src/map/graph.ts'; import { inside, toWorld } from '../../src/map/geometry.ts'; import { SIZE, type MapDoc, type Tiers } from '../../src/map/schema.ts';
const clone = (d: MapDoc): MapDoc => structuredClone(d);
for (const tiers of [3, 4, 5] as Tiers[]) test(`${tiers} cotas: válido, con subida a todas y sin atajos`, async () => {
  const d = await generate(11, { tiers }); assert.deepEqual(validate(d), []); assert.equal(d.meta.elevationTiers, tiers);
  const climbs = new Set(d.defenses.stairs.filter(s => s.use === 'terrace').flatMap(s => [s.fromTier, s.toTier])); for (let t = 0; t < tiers; t++) assert.ok(climbs.has(t), `sin escalera en la cota ${t}`);
  const hm = d.terrain.heightmap, mean = (t: number) => { const v = hm.height.filter((_, i) => hm.tier[i] === t); return v.reduce((a, b) => a + b, 0) / v.length; }; for (let t = 1; t < tiers; t++) assert.ok(mean(t) > mean(t - 1) + 30, 'cada cota está más alta que la anterior');
});
test('proporción 3:4', async () => { const d = await generate('ancho', { aspect: '3:4' }); assert.deepEqual([d.meta.width, d.meta.height], SIZE['3:4']); assert.equal(d.meta.width / d.meta.height, 3 / 4); assert.deepEqual(validate(d), []); });
test('toda puerta a la calle da a suelo que se pisa', async () => { const d = await generate(21), walk = decode(d.grid); for (const b of d.buildings) { const p = b.doors.find(v => v.street)!, [x, y] = toWorld(b, p.pos[0], p.pos[1] + 6).map(Math.round); let ok = false; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) ok ||= !!walk[(y + j) * d.grid.cols + x + i]; assert.ok(ok, b.name); assert.ok(inside(b.footprint, ...b.pos) || b.rooms.length > 1); } });
test('la red pesca mapas rotos', async () => {
  const d = await generate(21); const bad = (f: (d: MapDoc) => void, re: RegExp) => { const c = clone(d); f(c); assert.match(validate(c).join('\n'), re); };
  bad(c => { c.buildings[1].pos = c.buildings[0].pos; }, /solapa/); bad(c => { c.graph.edges = c.graph.edges.slice(0, 3); }, /incomunicado/); bad(c => { const p = c.props.find(p => p.building)!; p.pos = [5, 5]; }, /fuera de/); bad(c => { c.districts.commerce.center = [50, 400]; }, /mercado no está al este/); bad(c => { c.meta.schema = 99; }, /esquema/);
});
