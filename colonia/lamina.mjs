#!/usr/bin/env node
// Lámina 4K de una semilla y lo que necesita una IA de imágenes para repintarla sin mover nada (ControlNet: profundidad y normales).
//   node colonia/lamina.mjs SEMILLA [CARPETA] [1:1 | 16:9]
import { createRequire } from 'node:module'; import { mkdir, readFile, writeFile } from 'node:fs/promises'; import { crc32 } from 'node:zlib';
import { sirve, GPU } from '../test/colonia-foto.mjs'; import { aSemilla } from './js/azar.js'; import { creaMundo } from './js/mundo.js';
const FORMAS = { '1:1': [48, 48], '16:9': [48, 27] }, PX = 80, [texto = '7', carpeta = '.', forma = '1:1'] = process.argv.slice(2), semilla = aSemilla(texto); if (!FORMAS[forma]) { console.error('La forma es 1:1 o 16:9'); process.exit(1); }
/** Mete los metadatos dentro del propio PNG (bloques iTXt), para que no se separen de la imagen. */
export function conDatos(png, datos) {
  const trozos = Object.entries(datos).filter(([, v]) => v !== undefined).map(([k, v]) => { const d = Buffer.concat([Buffer.from('iTXt' + k + '\0\0\0\0\0', 'latin1'), Buffer.from(typeof v === 'string' ? v : JSON.stringify(v))]), t = Buffer.alloc(d.length + 8); t.writeUInt32BE(d.length - 4, 0); d.copy(t, 4); t.writeUInt32BE(crc32(d), d.length + 4); return t; });
  return Buffer.concat([png.subarray(0, 33), ...trozos, png.subarray(33)]);   // firma (8) + cabecera (25)
}
const P = JSON.parse(await readFile(new URL('./prompt.json', import.meta.url))), mundo = creaMundo(semilla), rellena = t => t.replaceAll('{SEED}', semilla).replaceAll('{BIOMA}', P.biomes[mundo.bioma]), { chromium } = createRequire(import.meta.url)('playwright');
const s = await sirve(), b = await chromium.launch({ args: GPU });
try {
  const p = await b.newPage(), [ancho, alto] = FORMAS[forma], raiz = `http://localhost:${s.address().port}`, base = `${carpeta}/${semilla}_${mundo.bioma}_${forma.replace(':', 'x')}`; await mkdir(carpeta, { recursive: true });
  await p.goto(raiz + '/fonts/OFL-AlegreyaSans.txt'); await p.evaluate(() => { document.body.innerHTML = '<base href="/">'; });
  const datos = await p.evaluate(async o => { const { lamina } = await import('/js/lamina.js'), c = document.createElement('canvas'), r = await lamina(c, o.semilla, o); window.sale = r.sale; return { ...r.datos, capas: Object.keys(r.sale) }; }, { semilla, ancho, alto, px: PX });
  const { capas, ...meta } = datos; Object.assign(meta, { aspect_ratio: forma, image_width: ancho * PX, image_height: alto * PX, prompt: rellena(P.prompt), negative_prompt: P.negative_prompt, files: {} });
  const ING = { lamina: 'image', profundidad: 'depth', normal: 'normal', profundidad_terreno: 'depth_terrain_only', normal_terreno: 'normal_terrain_only' }; for (const k of capas) meta.files[ING[k]] = `${base.split('/').pop()}_${ING[k]}.png`;
  for (const k of capas) { const png = Buffer.from(await p.evaluate(k => { const d = window.sale[k]; let t = ''; for (let i = 0; i < d.length; i += 32768) t += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(t); }, k), 'base64'); await writeFile(`${base}_${ING[k]}.png`, conDatos(png, { ...meta, files: undefined, layer: ING[k] })); }
  await writeFile(`${base}.json`, JSON.stringify(meta, null, 2)); await writeFile(`${base}_prompt.txt`, `${meta.prompt}\n\nNEGATIVE PROMPT:\n${meta.negative_prompt}\n`); await writeFile(`${base}_map.json`, JSON.stringify(mundo)); console.log(`${base}: ${ancho * PX} × ${alto * PX}, ${PX} px por casilla`);
} finally { await b.close(); s.close(); }
