// Entregable de la historia: etapas pintadas en paralelo, historia.json, visor de un solo archivo y vídeo (si hay ffmpeg).
import { Worker } from 'node:worker_threads';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import type { MapDoc } from './schema.ts';
import { chronicle, YEARS } from './evolve.ts';

const run = promisify(execFile), FONTS = fileURLToPath(new URL('../../game/fonts/', import.meta.url)), TEMPLATE = new URL('./evolution.html', import.meta.url);
/** El mapa se funde de una etapa a otra; los textos cambian de golpe para que siempre se lean. */
const FILTER = '[0]tpad=stop_mode=clone:stop_duration=2.5,framerate=fps=30:interp_start=90:interp_end=255:scene=100,crop=trunc(iw/2)*2:trunc(ih/2)*2[m];[1]tpad=stop_mode=clone:stop_duration=2.5,fps=30[t];[m][t]vstack=shortest=1,format=yuv420p';
const CALLING = { minera: 'Pueblo minero', ganadera: 'Pueblo ganadero', mercantil: 'Pueblo de mercaderes', fronteriza: 'Pueblo de frontera' };

export async function evolution(doc: MapDoc, out: string, { frames = 26, scale = 2, roofs = false, log = (_: string) => {} } = {}): Promise<void> {
  const dir = join(out, 'evolucion'); await mkdir(dir, { recursive: true });
  const story = chronicle(doc), years = Array.from({ length: frames }, (_, i) => Math.round(YEARS * i / (frames - 1))), fire = story.events.find(e => e.text.startsWith('Gran incendio'))?.year, ffmpeg = await run('ffmpeg', ['-version']).then(() => true, () => false), video = ffmpeg ? await mkdtemp(join(tmpdir(), 'evolucion-')) : null;
  if (fire && frames > 4 && !years.includes(fire)) years[years.reduce((b, y, i) => Math.abs(y - fire) < Math.abs(years[b] - fire) ? i : b, 0)] = fire; // el incendio dura poco: que salga siempre
  try {
    await paintAll(years, { doc, scale, dir, video, fonts: FONTS, roofs }, log);
    const stages = years.map(year => ({ year, ...story.stats(year) })), summary = { name: doc.meta.name, seed: doc.meta.seed, calling: CALLING[story.calling], events: story.events, stages }; await writeFile(join(dir, 'historia.json'), JSON.stringify(summary, null, 1)); log('historia.json');
    const b64 = async (f: string) => (await readFile(f)).toString('base64'), images = await Promise.all(years.map(y => b64(join(dir, `etapa_${String(y).padStart(3, '0')}.webp`))));
    const fill: Record<string, string> = { TITLE: escape(doc.meta.name), CALLING: summary.calling, SEED: escape(String(doc.meta.seed)), GRENZE: await b64(join(FONTS, 'grenze-gotisch.woff2')), ALEGREYA: await b64(join(FONTS, 'alegreya-sans-500.woff2')), DATA: JSON.stringify({ ...summary, images }).replaceAll('<', '\\u003c') };
    await writeFile(join(out, 'evolucion.html'), (await readFile(TEMPLATE, 'utf8')).replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k])); log('evolucion.html');
    if (video) { await run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1.6', '-i', join(video, 'mapa_%04d.png'), '-framerate', '1.6', '-i', join(video, 'texto_%04d.png'), '-filter_complex', FILTER, '-c:v', 'libx264', '-crf', '21', '-movflags', '+faststart', join(out, 'evolucion.mp4')]); log('evolucion.mp4'); } else log('Sin ffmpeg no hay vídeo; el visor funciona igual');
  } finally { if (video) await rm(video, { recursive: true, force: true }); }
}
const escape = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** Reparte los años entre hilos; cada hilo pide otro al terminar. */
function paintAll(years: number[], workerData: object, log: (s: string) => void): Promise<void> {
  return new Promise((ok, no) => {
    let next = 0, done = 0; const pool = Array.from({ length: Math.min(years.length, Math.max(1, availableParallelism() - 1)) }, () => new Worker(new URL('./evolve-worker.ts', import.meta.url), { workerData })), stop = () => pool.forEach(w => void w.terminate()), give = (w: Worker) => { if (next < years.length) { w.postMessage({ index: next, year: years[next] }); next++; } };
    for (const w of pool) { w.on('message', m => { log(`año ${m.year}`); if (++done === years.length) { stop(); ok(); } else give(w); }); w.on('error', e => { stop(); no(e); }); give(w); }
  });
}
