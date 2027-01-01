// Un hilo por fotograma: pinta un año de la historia y deja la imagen del visor y, si se pide, la del vídeo.
import { parentPort, workerData } from 'node:worker_threads';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { GlobalFonts } from '@napi-rs/canvas';
import type { MapDoc } from './schema.ts';
import { chronicle } from './evolve.ts';
import { createCanvas, type Canvas } from './engine.ts';
import { renderBase } from './render.ts';

const { doc, scale, dir, video, fonts, roofs } = workerData as { doc: MapDoc; scale: number; dir: string; video: string | null; fonts: string; roofs: boolean };
const story = chronicle(doc); if (video) { GlobalFonts.registerFromPath(join(fonts, 'grenze-gotisch.woff2'), 'Grenze'); GlobalFonts.registerFromPath(join(fonts, 'alegreya-sans-500.woff2'), 'Alegreya'); }

parentPort!.on('message', async ({ index, year }: { index: number; year: number }) => {
  const base = await renderBase(story.at(year), scale, roofs), view = shrink(base, 1128); await writeFile(join(dir, `etapa_${String(year).padStart(3, '0')}.webp`), await view.encode('webp', 64));
  if (video) { const n = String(index).padStart(4, '0'); await writeFile(join(video, `mapa_${n}.png`), await shrink(base, 1080).encode('png')); await writeFile(join(video, `texto_${n}.png`), await caption(year).encode('png')); }
  parentPort!.postMessage({ index, year });
});

function shrink(cv: Canvas, w: number): Canvas { const o = createCanvas(w, Math.round(w * cv.height / cv.width)), c = o.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, o.width, o.height); return o; }
/** Franja del vídeo vertical, bajo el mapa: el año, lo último que ha pasado y cuánta gente vive allí. */
function caption(year: number): Canvas {
  const W = 1080, o = createCanvas(W, 300), c = o.getContext('2d'), s = story.stats(year), last = story.events.findLast(e => e.year <= year)!; c.fillStyle = '#2b2733'; c.fillRect(0, 0, W, 300);
  c.fillStyle = '#4a4455'; c.fillRect(0, 0, W, 10); c.fillStyle = '#7fb845'; c.fillRect(0, 0, W * year / 100, 10); c.textBaseline = 'alphabetic'; c.fillStyle = '#f0dcb4'; c.font = '600 104px Grenze'; c.fillText(`Año ${year}`, 48, 128);
  c.textAlign = 'right'; c.font = '500 42px Alegreya'; c.fillStyle = '#cfc6d6'; c.fillText(`${s.houses} casas, ${s.people} vecinos`, W - 48, 122); c.textAlign = 'left'; c.fillStyle = '#ffffff'; let px = 46; do c.font = `500 ${px}px Alegreya`; while (c.measureText(last.text).width > W - 96 && --px > 24); c.fillText(last.text, 48, 218); return o;
}
