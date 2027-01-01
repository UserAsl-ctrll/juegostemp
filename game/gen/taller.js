// EL TALLER: genera y pinta una aldea dentro del móvil. Corre en un hilo aparte; si el navegador no deja, en el principal.
import { aldea } from './aldea.js';
import { pintar } from './pintar.js';
import { filas } from './terrain.js';
const ETAPAS = { terreno: [.3, 'Levantando la montaña'], piedras: [.4, 'Colocando las rocas'], suelos: [.52, 'Empedrando las calles'], tarimas: [.56, 'Clavando las tarimas'], murallas: [.64, 'Levantando la muralla'], casas: [.74, 'Amueblando las casas'], objetos: [.82, 'Abriendo el mercado'] };
const lienzo = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const foto = (c, q) => c.convertToBlob ? c.convertToBlob({ type: 'image/webp', quality: q }) : new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('sin memoria')), 'image/webp', q));
const respiro = () => new Promise(ok => setTimeout(ok));

// el terreno es lo más lento: se reparte en franjas entre varios hilos, y lo que falle se calcula aquí
async function terreno(c, mk, o, avisa) {
  const w = o.W * o.S, h = o.H * o.S, n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)), alto = 180, cola = []; for (let y = 0; y < h; y += alto) cola.push([y, Math.min(h, y + alto)]); const total = cola.length; let hechas = 0;
  const pon = (px, y0) => { c.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, px.length / w / 4), 0, y0); avisa(.03 + .27 * ++hechas / total, 'Levantando la montaña'); };
  const ayudante = () => new Promise(fin => { let hilo, mia; const deja = () => { if (mia) cola.push(mia); hilo?.terminate(); fin(); }; try { hilo = new Worker(import.meta.url, { type: 'module' }); } catch { return fin(); } const sigue = () => { mia = cola.pop(); mia ? hilo.postMessage({ filas: { ...o, W: w, y0: mia[0], y1: mia[1] } }) : deja(); }; hilo.onerror = deja; hilo.onmessage = e => { pon(e.data, mia[0]); sigue(); }; hilo.postMessage({ mk }); sigue(); });
  if (n > 1) await Promise.all(Array.from({ length: n }, ayudante)); while (cola.length) { const [y0, y1] = cola.pop(); pon(filas({ ...o, W: w, mk, y0, y1 }), y0); await respiro(); }
}
// → { mundo, vista, losas: { '0_0': Blob, … } }
export async function construir(semilla, S, avisa, variante = 0) {
  avisa(.01, 'Trazando la aldea'); await respiro(); const plano = aldea(semilla, variante); avisa(.03, 'Levantando la montaña');
  const { cv, vista, mundo, fallos } = await pintar(plano, { S, createCanvas: lienzo, terreno: (c, mk, o) => terreno(c, mk, o, avisa), log: async n => { if (ETAPAS[n]) avisa(...ETAPAS[n]); await respiro(); } }); if (fallos.length) { console.warn('aldea', semilla, fallos.join(' · ')); if (variante < 2) { cv.width = cv.height = 1; return construir(semilla, S, avisa, variante + 1); } } // un sitio inaccesible: se descarta y se prueba otra variante
  const T = Math.round(mundo.tile * S), losas = {}, k = lienzo(T, T), g = k.getContext('2d'); for (let y = 0; y < 12; y++) { for (let x = 0; x < 8; x++) { g.drawImage(cv, -x * T, -y * T); losas[x + '_' + y] = await foto(k, .8); } avisa(.84 + .15 * (y + 1) / 12, 'Secando la tinta'); } cv.width = cv.height = 1;
  return { mundo, vista: await foto(vista, .84), losas };
}
// --- modo hilo
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { let mk; self.onmessage = async ({ data: d }) => { if (d.mk) { mk = d.mk; return; } if (d.filas) { const px = filas({ ...d.filas, mk }); return self.postMessage(px, [px.buffer]); } try { self.postMessage({ lista: await construir(d.semilla, d.S, (v, que) => self.postMessage({ v, que })) }); } catch (e) { self.postMessage({ error: String(e?.stack || e) }); } }; }
