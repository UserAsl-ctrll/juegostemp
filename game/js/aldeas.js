// Las aldeas que conoce este dispositivo. Se pide una semilla y devuelve dónde están su mundo y sus imágenes:
// la original viene pintada en assets/; las demás las pinta el propio móvil una vez y quedan guardadas.
const VERSION = 2, GUARDADAS = 4, base = new URL('../assets/', import.meta.url).href; // sube VERSION si cambia el generador: las guardadas se repintan
const db = () => new Promise((ok, no) => { const r = indexedDB.open('risco-aldeas', 1); r.onupgradeneeded = () => r.result.createObjectStore('aldeas'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const con = async (modo, fn) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('aldeas', modo), r = fn(t.objectStore('aldeas')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const clave = s => VERSION + ':' + s, lee = s => con('readonly', o => o.get(clave(s))).catch(() => null);
async function guarda(s, a) { try { await con('readwrite', o => { o.put({ ...a, fecha: Date.now() }, clave(s)); }); const k = await con('readonly', o => o.getAllKeys()), v = await con('readonly', o => o.getAll()), viejas = k.map((c, i) => [c, v[i].fecha]).sort((a, b) => b[1] - a[1]).filter(([c], i) => i >= GUARDADAS || !c.startsWith(VERSION + ':')); if (viejas.length) await con('readwrite', o => { for (const [c] of viejas) o.delete(c); }); } catch { /* sin sitio en el disco: se vuelve a pintar la próxima vez */ } }

function pinta(semilla, avisa) {
  const m = navigator.deviceMemory || 4, S = m >= 6 ? 8 : 6, aqui = async () => (await import('../gen/taller.js')).construir(semilla, S, avisa); // S = píxeles por unidad de mapa
  return new Promise((ok, no) => { let h; try { h = new Worker(new URL('../gen/taller.js', import.meta.url), { type: 'module' }); } catch { return aqui().then(ok, no); } let vivo = false; h.onmessage = ({ data: d }) => { vivo = true; if (d.que) avisa(d.v, d.que); else { h.terminate(); d.lista ? ok(d.lista) : no(new Error(d.error)); } }; h.onerror = e => { e.preventDefault?.(); h.terminate(); vivo ? no(new Error(e.message || 'hilo detenido')) : aqui().then(ok, no); }; h.postMessage({ semilla, S }); });
}
export async function traeAldea(semilla, avisa) {
  if (semilla == null) return { mundo: await fetch(base + 'world.json').then(r => r.json()), vista: base + 'overview.webp', toldos: base + 'toldos.webp', losa: k => `${base}t_${k}.webp`, suelta() { } };
  let a = await lee(semilla); if (!a) { a = await pinta(semilla, avisa); await guarda(semilla, a); } const urls = new Map(), url = (k, b) => { if (!urls.has(k)) urls.set(k, URL.createObjectURL(b)); return urls.get(k); };
  return { mundo: a.mundo, vista: url('vista', a.vista), toldos: url('toldos', a.toldos), losa: k => url(k, a.losas[k]), suelta() { for (const u of urls.values()) URL.revokeObjectURL(u); } };
}
