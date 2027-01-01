// EL RISCO: piedras encajadas, cornisas con sombra, estratos a lápiz y lajas sueltas. Solo dibuja.
import * as D from './draw.js';
const { rr, rnd, tone, line } = D, { PI, cos, sin, hypot, floor, max, min, round } = Math;
const uno = l => l[floor(rnd() * l.length)];
export const ruido = (x, y, k) => { const h = (a, b) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + k * 974634777 | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, X = floor(x), Y = floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h(X, Y), b = h(X + 1, Y), c = h(X, Y + 1), d = h(X + 1, Y + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * max(0, min(1, t))), rgb = (v, a = 1) => `rgba(${v.map(round).join()},${a})`;

/** Cubre de piedras encajadas (celdas de Voronoi achatadas) todo lo que `esRoca(x, y)` deja libre.
 *  `luz(x, y)` de 0 a 1 aclara la ladera soleada. Las piedras no dependen de `esRoca`: si el pueblo crece, las que quedan no cambian. */
export function risco(c, W, H, esRoca, luz) {
  D.reseed(919); const ACH = 1.45, G = 9, AN = floor(W / G) + 6, celdas = new Map(), id = (i, j) => (j + 3) * AN + i + 3, dentro = (x, y) => esRoca(max(0, min(W - 1, x)), max(0, min(H - 1, y)));
  const vecinas = (X, V, n) => { const r = [], i0 = floor(X / G), j0 = floor(V / G); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const q = celdas.get(id(i0 + i, j0 + j)); if (q) r.push(...q); } return r; }, talla = (X, Y) => max(1.15, 5.3 * (.16 + ruido(X * .024, Y * .042, 7) * 1.05) * (rnd() < .3 ? .6 : 1)), puntos = [];
  for (let k = 0, n = W * H / 9; k < n; k++) { const X = rr(-8, W + 8), V = rr(-8, H + 8) * ACH, r = talla(X, V / ACH); if (vecinas(X, V, 1).some(q => hypot(q[0] - X, q[1] - V) < (q[2] + r) * .84)) continue; const q = [X, V, r, puntos.length], i = id(floor(X / G), floor(V / G)); celdas.has(i) ? celdas.get(i).push(q) : celdas.set(i, [q]); puntos.push(q); }
  puntos.sort((a, b) => a[1] - b[1]);
  for (const [X, V, r, n] of puntos) {
    const Y = V / ACH, h = r * .6; if (!dentro(X, Y) || !dentro(X + h, Y) || !dentro(X - h, Y) || !dentro(X, Y - h) || !dentro(X, Y + h)) continue;
    let P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [X + a * r * 1.9, V + b * r * 1.9]); // recorta la celda con la mediatriz de cada vecina
    for (const [a, b, s] of vecinas(X, V, 2)) { const dx = a - X, dy = b - V, l = hypot(dx, dy); if (!l || l > r * 2 + s * 2 + 2) continue; const lado = p => ((p[0] - X) * dx + (p[1] - V) * dy) / l - l * r / (r + s), Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = lado(p), w = lado(q); if (u <= 0) Q.push(p); if (u * w < 0) { const t = u / (u - w); Q.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); P = Q; if (P.length < 3) break; }
    if (P.length > 2) { D.reseed(n * 7919 + 5); piedra(c, P.map(([a, b]) => [a, b / ACH]), X, Y, r, luz(X, Y)); }
  }
}
function piedra(c, P, X, Y, r, L) {
  const romo = (k, d) => { const Q = P.map(([a, b]) => [X + (a - X) * k - d, Y + (b - Y) * k - d]), m = (p, q) => [p[0] + (q[0] - p[0]) * .24, p[1] + (q[1] - p[1]) * .24]; c.beginPath(); Q.forEach((a, i) => { c[i ? 'lineTo' : 'moveTo'](...m(a, Q[(i + Q.length - 1) % Q.length])); c.quadraticCurveTo(...a, ...m(a, Q[(i + 1) % Q.length])); }); c.closePath(); }; // esquinas apenas romas
  const t = ruido(X * .02, Y * .035, 5) * 1.1 - .3 + (r < 2 ? .15 : 0) + L * .85, g = rr(-12, 12), k = mezcla([64, 58, 69], [140, 128, 121], t).map((v, i) => v + g + (i ? 0 : 3));
  D.poly(c, P); c.fillStyle = c.strokeStyle = '#1e1826'; c.fill(); c.lineWidth = .4; c.stroke(); // junta
  romo(.95, 0); c.fillStyle = rgb(mezcla(k, [26, 20, 36], .34)); c.fill(); romo(.88, r * .07); c.fillStyle = rgb(k); c.fill(); romo(.5, r * .19); c.fillStyle = rgb(mezcla(k, [200, 188, 182], .1), .8); c.fill();
  const luz = c.createLinearGradient(X - r, Y - r * .8, X + r, Y + r * .8); luz.addColorStop(0, 'rgba(214,202,196,.24)'); luz.addColorStop(.45, 'rgba(206,194,194,0)'); luz.addColorStop(.6, 'rgba(14,10,24,0)'); luz.addColorStop(1, 'rgba(14,10,24,.5)'); romo(.94, 0); c.fillStyle = luz; c.fill(); // luz de arriba a la izquierda
  for (let i = 0; i < r * 2; i++) { const a = X + rr(-.8, .3) * r, b = Y + rr(-.5, .5) * r; line(c, a, b, a + rr(.3, .7) * r, b + rr(-.1, .16) * r, rr(.07, .17), rnd() < .75 ? 'rgba(18,13,26,.5)' : 'rgba(214,204,202,.22)'); }
}

/** Escalón del risco a lo largo de `p`: borde quebrado, canto iluminado y sombra hacia el lado `baja(x, y)` → vector unitario. */
export function cornisa(c, p, alto, baja) {
  if (p.length < 4) return; const n = p.length - 1, C = p.map(([x, y], i) => { const [u, v] = baja(x, y), q = max(0, sin(PI * i / n)) ** .6, t = 2.6 * (ruido(x * .19, y * .19, 14) - .5); return [x + u * t, y + v * t, q, u, v]; }), orilla = (k, f) => C.map(([x, y, q, u, v]) => [x + u * k * (f ? q : 1) + (k > 0 ? 1.5 : 0), y + v * k * (f ? q : 1)]);
  c.save(); D.poly(c, [...orilla(0), ...orilla(alto * 2.3).reverse()]); c.clip(); const pie = [...orilla(-alto * .5), ...orilla(alto, 1).reverse()]; D.sombra(c, D.caja(pie), alto * .42, .64, z => { D.poly(z, pie); z.fillStyle = '#0f0a1a'; z.fill(); }); c.restore();
  for (let i = 1; i <= n; i++) { const [a, b, q, u, v] = C[i - 1], [d, e] = C[i]; line(c, a, b, d, e, .15 + .42 * q, 'rgba(14,10,22,.78)'); if (rnd() < .45) line(c, a - u * .7, b - v * .7, d - u * .7, e - v * .7, .1 + .2 * q, 'rgba(188,174,170,.24)'); if (rnd() < .6) { const l = rr(1.5, alto); line(c, a + u * .6, b + v * .6, a + u * l + rr(-.4, .4), b + v * l + rr(-.4, .4), rr(.1, .24), 'rgba(14,10,22,.5)'); } }
}
/** Cornisas repartidas por la ladera: cada una sigue la curva de nivel alrededor de (cx, cy). */
export function cornisas(c, W, H, [cx, cy], esRoca) {
  const baja = (x, y) => { const u = (x - cx) / cx, v = (y - cy) / cy * .8, l = hypot(u, v) || 1; return [u / l, v / l]; }, puestas = [];
  for (let k = 0; k < 520; k++) { D.reseed(k * 613 + 11); let x = rr(0, W), y = rr(0, H); if (puestas.some(q => hypot(q[0] - x, q[1] - y) < 13)) continue; const largo = rr(26, 84), alto = rr(3, 6.5), p = []; for (let d = 0; d < largo; d += 2.5) { const [u, v] = baja(x, y), g = (ruido(x * .03, y * .03, 12) - .5) * 2.2; if (!esRoca(x, y) || !esRoca(x + u * alto, y + v * alto)) { if (p.length < 7) p.length = 0; else break; } else p.push([x, y]); x += (-v * cos(g) - u * sin(g)) * 2.5; y += (u * cos(g) - v * sin(g)) * 2.5; } if (p.length < 7) continue; puestas.push(...p); cornisa(c, p, alto, baja); }
}

// Piedra facetada: cara de arriba clara, costados en sombra rayados a lápiz
export function laja(c, x, y, r, col = '#8b8488') {
  const n = 6 + floor(rnd() * 3), a0 = rr(0, 6.28), P = Array.from({ length: n }, (_, i) => { const a = a0 + (i + rr(-.25, .25)) / n * 2 * PI, k = r * rr(.82, 1.16); return [x + cos(a) * k, y + sin(a) * k * .84]; }), k = rr(.74, .84), T = P.map(([X, Y]) => [x + (X - x) * k * rr(.95, 1.05) - r * .08, y + (Y - y) * k * rr(.95, 1.05) - r * .1]);
  D.poly(c, P); D.shade(c, min(2.4, r * .5)); c.fillStyle = tone(col, .6); c.fill(); D.noShade(c);
  P.forEach((p, i) => { const j = (i + 1) % n, q = P[j], m = [(p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - y], luz = -(m[0] * .66 + m[1] * .75) / hypot(...m); D.poly(c, [p, q, T[j], T[i]]); c.fillStyle = tone(col, .74 + .22 * luz); c.fill(); D.ink(c, .1, 'rgba(26,18,30,.55)');
    if (luz < .1) for (let t = .08; t < 1; t += .55 / max(1, hypot(q[0] - p[0], q[1] - p[1]))) { const e = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], g = [T[i][0] + (T[j][0] - T[i][0]) * t, T[i][1] + (T[j][1] - T[i][1]) * t], f = rr(.45, .95); line(c, ...e, e[0] + (g[0] - e[0]) * f, e[1] + (g[1] - e[1]) * f, .1, 'rgba(26,18,34,.55)'); } });
  D.poly(c, T); c.fillStyle = tone(col, 1.06); c.fill(); D.ink(c, .12, 'rgba(26,18,30,.6)'); for (let i = 0; i < r * .9; i++) { const X = x - r * .17 + rr(-.4, .4) * r, Y = y - r * .2 + rr(-.3, .3) * r; line(c, X, Y, X + rr(.1, .4) * r, Y + rr(-.1, .22) * r, .09, 'rgba(36,26,40,.45)'); }
  D.poly(c, P); D.ink(c, min(.36, .14 + r * .05));
}
