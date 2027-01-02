// Azar repetible: la misma semilla da siempre lo mismo, en cualquier aparato.

/** Generador propio para cada asunto: añadir tiradas en uno no altera los demás. */
export function azar(semilla, asunto = '') {
  let h = 2166136261 ^ semilla;
  for (const c of asunto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507) ^ semilla;
  const r = () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.entre = (a, b) => a + (b - a) * r();
  r.entero = n => Math.floor(r() * n);
  r.uno = lista => lista[r.entero(lista.length)];
  return r;
}

/** Ruido de Perlin 2D sumado en octavas; devuelve aproximadamente -1..1. */
export function ruido(semilla, asunto) {
  const r = azar(semilla, asunto), P = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = r.entero(i + 1); [P[i], P[j]] = [P[j], P[i]]; }
  const G = P.map(p => [Math.cos(p * .0245437), Math.sin(p * .0245437)]), g = (i, j, x, y) => { const v = G[P[(P[i & 255] + j) & 255]]; return v[0] * x + v[1] * y; };
  const s = t => t * t * t * (t * (t * 6 - 15) + 10);
  const una = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = s(u), b = s(v);
    const n = g(i, j, u, v) * (1 - a) + g(i + 1, j, u - 1, v) * a, m = g(i, j + 1, u, v - 1) * (1 - a) + g(i + 1, j + 1, u - 1, v - 1) * a;
    return (n * (1 - b) + m * b) * 1.5;
  };
  return (x, y, octavas = 4) => { let o = 0, a = 1, t = 0; for (let k = 0; k < octavas; k++) { o += una(x + k * 17.3, y - k * 9.1) * a; t += a; a *= .5; x *= 2; y *= 2; } return o / t * 1.35; };
}

/** Un número cualquiera escrito por el jugador, o una palabra, a semilla. */
export function aSemilla(texto) {
  const t = String(texto).trim();
  if (/^\d{1,9}$/.test(t)) return Number(t);
  let h = 7; for (const c of t) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0;
  return h % 1e9;
}
