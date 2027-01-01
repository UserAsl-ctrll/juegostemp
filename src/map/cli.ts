#!/usr/bin/env node
// gen-map --seed <id> --out <dir> [--grid] [--render-ref] [--tiers 3|4|5] [--aspect 2:3|3:4] [--scale 4] [--json-only] [--from map.json]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { AspectRatio, MapDoc, Tiers } from './schema.ts';
import { SIZE } from './schema.ts';
import { evolution } from './evolution.ts';
import { generate } from './generate.ts';
import { renderBase, renderGrid, renderHandmade } from './render.ts';
import { imageApiFromEnv, restyle, stylePrompt } from './style.ts';
import { validate } from './validate.ts';

const USAGE = `gen-map --seed <id> --out <carpeta> [opciones]

  --seed <id>       número o texto; la misma semilla da siempre el mismo map.json
  --out <carpeta>   donde se escriben map.json y map_base.png
  --grid            además, map_grid.png (rejilla, coordenadas y nombres sobre una copia)
  --render-ref      además, pase de estilo con una API de imagen: map_styled.png (necesita IMAGE_API_KEY)
                    sin clave deja map_ref.json con el encargo listo para enviar
  --tiers 3|4|5     número de cotas (por defecto lo decide la semilla)
  --aspect 2:3|3:4  proporción (por defecto 2:3)
  --scale 2..10     píxeles por unidad, par (por defecto 4: 2256×3384)
  --roofs           además, otra versión con las casas techadas y humo en las chimeneas (_tejados.png)
  --evolve          además, la historia del pueblo en 100 años: etapas, visor (evolucion.html) y vídeo (evolucion.mp4, con ffmpeg)
  --frames 2..101   etapas de la historia (por defecto 26, una cada 4 años)
  --json-only       solo map.json, sin pintar
  --handmade        pinta el plano hecho a mano del juego (art/map.mjs): lamina.png
  --from <map.json> no genera: vuelve a pintar un map.json existente (también editado a mano)`;

async function main() {
  const { values: o } = parseArgs({ options: { seed: { type: 'string' }, out: { type: 'string' }, grid: { type: 'boolean' }, 'render-ref': { type: 'boolean' }, tiers: { type: 'string' }, aspect: { type: 'string' }, scale: { type: 'string' }, 'json-only': { type: 'boolean' }, from: { type: 'string' }, handmade: { type: 'boolean' }, roofs: { type: 'boolean' }, evolve: { type: 'boolean' }, frames: { type: 'string' }, help: { type: 'boolean', short: 'h' } } });
  if (o.help) return console.log(USAGE);
  if (!o.out || !o.seed && !o.from && !o.handmade) throw new Error('Faltan --seed y --out\n\n' + USAGE);
  if (o.tiers && !/^[345]$/.test(o.tiers)) throw new Error('--tiers admite 3, 4 o 5'); if (o.aspect && !(o.aspect in SIZE)) throw new Error('--aspect admite 2:3 o 3:4');
  const scale = Number(o.scale ?? 4); if (![2, 4, 6, 8, 10].includes(scale)) throw new Error('--scale admite 2, 4, 6, 8 o 10');
  const frames = Number(o.frames ?? 26); if (!Number.isInteger(frames) || frames < 2 || frames > 101) throw new Error('--frames admite de 2 a 101');
  const dir = resolve(o.out), t0 = Date.now(), put = async (name: string, data: string | Buffer) => { await writeFile(join(dir, name), data); console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(5)} s  ${join(dir, name)}`); };
  await mkdir(dir, { recursive: true });
  // @ts-ignore módulo JavaScript sin tipos
  if (o.handmade) { const plan = await import('../../art/map.mjs'); await put('lamina.png', await (await renderHandmade(plan, scale)).encode('png')); if (o.roofs) await put('lamina_tejados.png', await (await renderHandmade(plan, scale, true)).encode('png')); return; }
  let doc: MapDoc; if (o.from) { doc = JSON.parse(await readFile(o.from, 'utf8')); const bad = validate(doc); if (bad.length) console.warn('Aviso, el mapa tiene problemas:\n  ' + bad.join('\n  ')); } else doc = await generate(o.seed!, { tiers: o.tiers ? Number(o.tiers) as Tiers : undefined, aspect: o.aspect as AspectRatio | undefined });
  if (!o.from) await put('map.json', JSON.stringify(doc));
  console.log(`         ${doc.meta.name}: ${doc.meta.elevationTiers} cotas, ${doc.buildings.length} edificios, ${doc.props.length} objetos`);
  if (o['json-only']) return;
  if (o.evolve) await evolution(doc, dir, { frames, scale, roofs: o.roofs, log: s => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(5)} s  ${s}`) });
  const base = await renderBase(doc, scale), png = await base.encode('png'); await put('map_base.png', png);
  if (o.roofs) await put('map_tejados.png', await (await renderBase(doc, scale, true)).encode('png'));
  if (o.grid) await put('map_grid.png', await renderGrid(base, doc).encode('png'));
  if (o['render-ref']) { const api = imageApiFromEnv(); if (api) await put('map_styled.png', await restyle(doc, png, api)); else { await put('map_ref.json', JSON.stringify({ image_ref: 'map_base.png', prompt: stylePrompt(doc) }, null, 2)); console.log('         Sin IMAGE_API_KEY no se llama a ninguna API: queda el encargo preparado.'); } }
}
main().catch(e => { console.error(String(e.message ?? e)); process.exitCode = 1; });
