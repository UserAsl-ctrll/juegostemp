// La imagen sale solo de map.json, sin texto ni rejilla; el pase de estilo es aparte.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createServer } from 'node:http'; import { once } from 'node:events'; import type { AddressInfo } from 'node:net';
import { generate } from '../../src/map/generate.ts'; import { renderBase, renderGrid, renderHandmade } from '../../src/map/render.ts'; import { imageApiFromEnv, restyle, STYLE_LOCK } from '../../src/map/style.ts'; import type { Canvas } from '../../src/map/engine.ts';
const px = (c: Canvas) => Buffer.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer);
test('pintar desde el JSON releído da los mismos píxeles, y la rejilla no toca el pase base', async () => {
  const d = await generate(5), a = await renderBase(d, 2); assert.deepEqual([a.width, a.height], [d.meta.width * 2, d.meta.height * 2]); const before = px(a);
  assert.ok(before.equals(px(await renderBase(JSON.parse(JSON.stringify(d)), 2)))); const g = renderGrid(a, d); assert.ok(before.equals(px(a)), 'map_base sigue limpio'); assert.ok(!before.equals(px(g)));
  // una rejilla quemada dejaría columnas oscuras cada 4 unidades: se compara el brillo medio de esas columnas con el de sus vecinas
  const lum = (b: Buffer, x: number) => { let s = 0; for (let y = 0; y < a.height; y++) { const i = (y * a.width + x) * 4; s += b[i] + b[i + 1] + b[i + 2]; } return s / a.height / 3; }, dip = (b: Buffer) => { let s = 0, n = 0; for (let x = 40; x < a.width - 8; x += 40, n++) s += (lum(b, x - 3) + lum(b, x + 3)) / 2 - lum(b, x); return s / n; };
  assert.ok(Math.abs(dip(before)) < 2, `base: ${dip(before)}`); assert.ok(dip(px(g)) > 6, `rejilla: ${dip(px(g))}`);
});
test('la lámina se pinta desde el plano hecho a mano sin modificarlo', async () => {
  // @ts-ignore módulo JavaScript sin tipos
  const plan = await import('../../art/map.mjs'), antes = JSON.stringify(plan), a = await renderHandmade(plan, 2); assert.deepEqual([a.width, a.height], [plan.W * 2, plan.H * 2]); assert.equal(JSON.stringify(plan), antes); assert.ok(px(a).equals(px(await renderHandmade(plan, 2)))); assert.ok(!px(a).equals(px(await renderHandmade(plan, 2, true))), 'con tejados cambia');
});
test('pase de estilo: envía la referencia y el STYLE_LOCK, y no filtra la clave en los errores', async () => {
  const d = await generate(5); let body = '', auth = '', status = 200; const srv = createServer((q, r) => { const l: Buffer[] = []; auth = q.headers.authorization ?? ''; q.on('data', c => l.push(c)).on('end', () => { body = Buffer.concat(l).toString('latin1'); r.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify({ data: [{ b64_json: Buffer.from('IMAGEN').toString('base64') }] })); }); }); srv.listen(0); await once(srv, 'listening');
  const api = { url: `http://127.0.0.1:${(srv.address() as AddressInfo).port}`, key: 'k-prueba', model: 'm' }; try { assert.equal((await restyle(d, Buffer.from('BASE'), api)).toString(), 'IMAGEN'); assert.equal(auth, 'Bearer k-prueba'); for (const s of ['name="image"', 'map_base.png', 'BASE', STYLE_LOCK]) assert.ok(body.includes(s), s); status = 500; await assert.rejects(restyle(d, Buffer.from('BASE'), api), e => /500/.test(String(e)) && !/k-prueba/.test(String(e))); } finally { srv.close(); }
  assert.equal(imageApiFromEnv({}), null);
});
