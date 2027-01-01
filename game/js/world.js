// Mundo estático: rejilla pisable, muros, rutas. Sin nada de dibujo.
export class World {
  constructor(d) {
    Object.assign(this, d); const n = this.W * this.H; this.grid = new Uint8Array(n); { let i = 0, v = 0; for (const k of d.grid) { if (v) this.grid.fill(1, i, i + k); i += k; v ^= 1; } }
    this.indoor = new Uint8Array(n); this.houses.forEach((h, hi) => h.r.forEach(p => { const xs = [p[0], p[2], p[4], p[6]], ys = [p[1], p[3], p[5], p[7]]; for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) if (inQuad(p, x, y)) this.indoor[y * this.W + x] = hi + 1; }));
    this.cell = 24; this.buckets = new Map(); this.segs.forEach(s => { const c = this.cell; for (let y = Math.floor(Math.min(s[1], s[3]) / c); y <= Math.floor(Math.max(s[1], s[3]) / c); y++) for (let x = Math.floor(Math.min(s[0], s[2]) / c); x <= Math.floor(Math.max(s[0], s[2]) / c); x++) { const k = y * 999 + x; this.buckets.has(k) || this.buckets.set(k, []); this.buckets.get(k).push(s); } });
  }
  free(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H && this.grid[(y | 0) * this.W + (x | 0)] === 1; }
  houseAt(x, y) { const i = this.indoor[(y | 0) * this.W + (x | 0)]; return i ? this.houses[i - 1] : null; }
  nearest(x, y) { if (this.free(x, y)) return [x, y]; for (let r = 1; r < 60; r++) for (let a = 0; a < 24; a++) { const X = x + Math.cos(a * .2618) * r, Y = y + Math.sin(a * .2618) * r; if (this.free(X, Y)) return [X, Y]; } return [x, y]; }
  // mueve deslizando por las paredes; `bar` = función extra que puede bloquear (portones)
  slide(e, dx, dy, bar) {
    const d = Math.hypot(dx, dy); if (d < 1e-5) return 0; const n = Math.ceil(d / .8), ok = (x, y) => this.free(x, y) && !(bar && bar(x, y)); let moved = 0;
    for (let i = 0; i < n; i++) { const a = Math.atan2(dy, dx), s = d / n; for (const o of [0, .45, -.45, .9, -.9, 1.3, -1.3]) { const k = s * Math.max(.3, Math.cos(o)), X = e.x + Math.cos(a + o) * k, Y = e.y + Math.sin(a + o) * k; if (ok(X, Y)) { e.x = X; e.y = Y; moved += k; break; } } } return moved;
  }
  // camino recto despejado (para decidir si se puede ir directo)
  straight(x, y, X, Y, bar) { const n = Math.ceil(Math.hypot(X - x, Y - y)); for (let i = 1; i < n; i++) { const a = x + (X - x) * i / n, b = y + (Y - y) * i / n; if (!this.free(a, b) || bar && bar(a, b)) return false; } return true; }
  // ¿hay un muro de casa entre dos puntos? devuelve fracción [0..1] del impacto o 1
  wall(x, y, X, Y) { let best = 1; const c = this.cell; for (let by = Math.floor(Math.min(y, Y) / c); by <= Math.floor(Math.max(y, Y) / c); by++) for (let bx = Math.floor(Math.min(x, X) / c); bx <= Math.floor(Math.max(x, X) / c); bx++) for (const s of this.buckets.get(by * 999 + bx) || []) { const t = hit(x, y, X, Y, s); if (t < best) best = t; } return best; }
  // campo de distancias (Dijkstra por cubetas 5/7, sin atajar esquinas); dentro de casas cuesta más
  field(goals, max = 65000, out) {
    const W = this.W, D = out || new Uint16Array(W * this.H); D.fill(65535); const B = [[]], put = (i, d) => { (B[d] ||= []).push(i); }; for (const [x, y] of goals) { const i = (y | 0) * W + (x | 0); D[i] = 0; put(i, 0); }
    const N = [[1, 5], [-1, 5], [W, 5], [-W, 5], [W + 1, 7, W, 1], [W - 1, 7, W, -1], [-W + 1, 7, -W, 1], [-W - 1, 7, -W, -1]]; for (let d = 0; d < B.length && d <= max; d++) { const q = B[d]; if (!q) continue; for (const i of q) { if (D[i] !== d) continue; for (const [o, c, p, q] of N) { const j = i + o; if (!this.grid[j] || p && !(this.grid[i + p] && this.grid[i + q])) continue; const e = d + (this.indoor[j] ? c * 3 : c); if (e < D[j]) { D[j] = e; put(j, e); } } } B[d] = null; } return D;
  }
  // dirección cuesta abajo en un campo
  down(D, x, y) { const W = this.W, X = x | 0, Y = y | 0; let bx = 0, by = 0, b = D[Y * W + X]; for (const r of [3, 1]) { for (let a = 0; a < 16; a++) { const dx = Math.cos(a * .3927) * r, dy = Math.sin(a * .3927) * r, d = D[((y + dy) | 0) * W + ((x + dx) | 0)]; if (d < b && (r === 1 || this.straight(x, y, x + dx, y + dy))) { b = d; bx = dx / r; by = dy / r; } } if (bx || by) break; } return [bx, by]; }
}
const inQuad = (p, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, c = (p[j * 2] - p[i * 2]) * (y - p[i * 2 + 1]) - (p[j * 2 + 1] - p[i * 2 + 1]) * (x - p[i * 2]); if (c > 0) s++; else if (c < 0) s--; } return Math.abs(s) >= 4; };
function hit(x, y, X, Y, s) { const rx = X - x, ry = Y - y, sx = s[2] - s[0], sy = s[3] - s[1], k = rx * sy - ry * sx; if (Math.abs(k) < 1e-9) return 1; const t = ((s[0] - x) * sy - (s[1] - y) * sx) / k, u = ((s[0] - x) * ry - (s[1] - y) * rx) / k; return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : 1; }
// polígono de visibilidad desde un punto (rayos a los extremos de cada muro cercano)
export function visibility(world, x, y, R) {
  const c = world.cell, S = new Set(); for (let by = Math.floor((y - R) / c); by <= Math.floor((y + R) / c); by++) for (let bx = Math.floor((x - R) / c); bx <= Math.floor((x + R) / c); bx++) for (const s of world.buckets.get(by * 999 + bx) || []) S.add(s);
  const A = []; for (let i = 0; i < 28; i++) A.push(i / 28 * Math.PI * 2 - Math.PI); for (const s of S) for (const [a, b] of [[s[0], s[1]], [s[2], s[3]]]) if (Math.hypot(a - x, b - y) < R * 1.1) { const t = Math.atan2(b - y, a - x); A.push(t - .0012, t, t + .0012); } A.sort((a, b) => a - b);
  const L = [...S]; return A.map(a => { const X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R; let t = 1; for (const s of L) { const h = hit(x, y, X, Y, s); if (h < t) t = h; } const k = Math.min(1, t + 1.6 / R); return [x + (X - x) * k, y + (Y - y) * k]; });
}
