// npm run art                → pinta el plano hecho a mano (art/map.mjs) en game/assets
// npm run art -- --semilla 7 → pinta en su lugar la aldea de la semilla 7
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import { pintar } from '../game/gen/pintar.js';
import { planoValido } from '../game/gen/plano.js';
import { losa } from '../game/gen/revelado.js';
import { buildAtlas } from './atlas.mjs';
import { completo } from './lamina.mjs';
import { terreno } from './terreno.mjs';
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, S = +process.argv[2] || 10, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const OUT = arg('--salida') || new URL('../game/assets/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const semilla = arg('--semilla'), MAP = semilla ? (await planoValido(+semilla, createCanvas)).mapa : completo(await import('./map.mjs'));
const { cv, vista, toldos, mundo, fallos, seen, grid } = await pintar(MAP, { S, createCanvas, terreno, log }); for (const f of fallos) console.log('!!', f);
fs.writeFileSync(OUT + 'world.json', JSON.stringify(mundo)); fs.writeFileSync(OUT + 'overview.webp', await vista.encode('webp', 84)); fs.writeFileSync(OUT + 'toldos.webp', await toldos.encode('webp', 88)); await buildAtlas(OUT, fs);
if (process.argv.includes('--mascara')) { const w = mundo.W, h = mundo.H, k = vista.getContext('2d'), id = k.getImageData(0, 0, w * 2, h * 2); for (let i = 0; i < w * h * 4; i++) { const g = (Math.floor(i / (w * 2)) >> 1) * w + (i % (w * 2) >> 1); if (seen[g]) id.data[i * 4 + 1] = 255; else if (grid[g]) id.data[i * 4] = 255; } k.putImageData(id, 0, 0); fs.writeFileSync(OUT + 'mascara.png', await vista.encode('png')); }
if (process.argv.includes('--full')) fs.writeFileSync(OUT + 'completo.png', await cv.encode('png'));
const T = Math.round(70.5 * S); let by = 0; for (let y = 0; y < 12; y++) for (let x = 0; x < 8; x++) { const b = await losa(cv, x, y, T, S, createCanvas).encode('webp', 80); fs.writeFileSync(`${OUT}t_${x}_${y}.webp`, b); by += b.length; } log('96 losas', (by / 1e6).toFixed(1) + ' MB');
