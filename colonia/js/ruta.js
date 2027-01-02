// Búsqueda de caminos sobre la rejilla.

/** Cola de prioridad mínima, sin objetos por medio. */
function monton() {
  const k = [], v = [];
  return {
    get n() { return k.length; },
    mete(c, x) { let i = k.length; k.push(c); v.push(x); while (i) { const p = (i - 1) >> 1; if (k[p] <= c) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = c; v[i] = x; },
    saca() {
      const x = v[0], c = k.pop(), y = v.pop(), n = k.length;
      if (n) { let i = 0; for (;;) { let h = 2 * i + 1; if (h >= n) break; if (h + 1 < n && k[h + 1] < k[h]) h++; if (k[h] >= c) break; k[i] = k[h]; v[i] = v[h]; i = h; } k[i] = c; v[i] = y; }
      return x;
    },
  };
}
const VECINOS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];

/**
 * Camino más barato de `desde` a una casilla que cumpla `llega`. `coste(c, de)` es Infinity si no se pasa.
 * Devuelve las casillas del recorrido (sin la de salida) o null.
 */
export function ruta(W, H, desde, llega, coste, { guia = null, diagonal = true, tope = 9000 } = {}) {
  const g = new Float32Array(W * H).fill(Infinity), de = new Int32Array(W * H).fill(-1), q = monton();
  const est = guia == null ? () => 0 : c => { const dx = Math.abs(c % W - guia % W), dy = Math.abs((c / W | 0) - (guia / W | 0)); return diagonal ? Math.max(dx, dy) + .42 * Math.min(dx, dy) : dx + dy; };
  g[desde] = 0; q.mete(est(desde), desde);
  for (let pasos = 0; q.n && pasos < tope; pasos++) {
    const c = q.saca(), x = c % W, y = c / W | 0;
    if (llega(c)) { const r = []; for (let k = c; k !== desde; k = de[k]) r.push(k); return r.reverse(); }
    for (let i = 0; i < (diagonal ? 8 : 4); i++) {
      const [dx, dy, l] = VECINOS[i], u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= W || v >= H) continue;
      const k = v * W + u, t = coste(k, c); if (t === Infinity) continue;
      if (i > 3 && (coste(y * W + u, c) === Infinity || coste(v * W + x, c) === Infinity)) continue;  // no se corta por las esquinas
      const d = g[c] + l * t; if (d < g[k] - 1e-4) { g[k] = d; de[k] = c; q.mete(d + est(k), k); }
    }
  }
  return null;
}

/** Distancia desde muchas casillas a todas: los enemigos bajan por este campo hacia la colonia. */
export function campo(W, H, origenes, coste) {
  const g = new Float32Array(W * H).fill(Infinity), q = monton(); for (const o of origenes) { g[o] = 0; q.mete(0, o); }
  while (q.n) {
    const c = q.saca(), x = c % W, y = c / W | 0, t = coste(c); if (t === Infinity) continue;
    for (let i = 0; i < 4; i++) { const u = x + VECINOS[i][0], v = y + VECINOS[i][1]; if (u < 0 || v < 0 || u >= W || v >= H) continue; const k = v * W + u, d = g[c] + t; if (coste(k) < Infinity && d < g[k] - 1e-4) { g[k] = d; q.mete(d, k); } }
  }
  return g;
}
