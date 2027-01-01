// Mismo seed ⇒ mismo map.json, byte a byte, incluso en procesos distintos.
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFile } from 'node:child_process'; import { mkdtemp, readFile } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { promisify } from 'node:util';
import { generate } from '../../src/map/generate.ts'; import { tiersFor } from '../../src/map/engine.ts'; import { normalize, toUint32 } from '../../src/map/seed.ts';
const run = promisify(execFile), CLI = new URL('../../src/map/cli.ts', import.meta.url).pathname;
test('dos procesos distintos escriben el mismo archivo', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mapa-')), once = async (n: string) => { await run(process.execPath, [CLI, '--seed', 'risco-norte', '--out', join(dir, n), '--json-only']); return readFile(join(dir, n, 'map.json'), 'utf8'); };
  const [a, b] = await Promise.all([once('a'), once('b')]); assert.ok(a.length > 50_000); assert.equal(a, b);
  assert.equal(JSON.stringify(await generate('risco-norte')), a, 'la CLI y la librería dan lo mismo');
});
test('el orden no influye: generar otra semilla por medio no cambia nada', async () => { const a = JSON.stringify(await generate(3)); await generate(8); assert.equal(JSON.stringify(await generate('3')), a); });
test('semillas: "42" es 42, el texto se respeta y cada una es distinta', () => { assert.equal(normalize('42'), 42); assert.equal(toUint32('42'), 42); assert.notEqual(toUint32('aldea'), toUint32('Aldea')); assert.throws(() => normalize('  ')); assert.deepEqual([...new Set(Array.from({ length: 60 }, (_, i) => tiersFor(i)))].sort(), [3, 4, 5]); });
