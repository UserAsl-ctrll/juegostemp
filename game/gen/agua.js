// AGUA Y ROCA SUELTA: cascada translúcida y lajas facetadas. Solo dibuja.
import * as D from './draw.js';
const { rr, rnd, tone, line } = D, { PI, cos, sin, hypot, floor, max, min, round } = Math;
const uno = l => l[floor(rnd() * l.length)];

// Piedra facetada: cara de arriba clara, costados en sombra rayados a lápiz
export function laja(c, x, y, r, col = '#8b8488') {
  const n = 6 + floor(rnd() * 3), a0 = rr(0, 6.28), P = Array.from({ length: n }, (_, i) => { const a = a0 + (i + rr(-.25, .25)) / n * 2 * PI, k = r * rr(.82, 1.16); return [x + cos(a) * k, y + sin(a) * k * .84]; }), k = rr(.74, .84), T = P.map(([X, Y]) => [x + (X - x) * k * rr(.95, 1.05) - r * .08, y + (Y - y) * k * rr(.95, 1.05) - r * .1]);
  D.poly(c, P); D.shade(c, min(2.4, r * .5)); c.fillStyle = tone(col, .6); c.fill(); D.noShade(c);
  P.forEach((p, i) => { const j = (i + 1) % n, q = P[j], m = [(p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - y], luz = -(m[0] * .66 + m[1] * .75) / hypot(...m); D.poly(c, [p, q, T[j], T[i]]); c.fillStyle = tone(col, .74 + .22 * luz); c.fill(); D.ink(c, .1, 'rgba(26,18,30,.55)');
    if (luz < .1) for (let t = .08; t < 1; t += .55 / max(1, hypot(q[0] - p[0], q[1] - p[1]))) { const e = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], g = [T[i][0] + (T[j][0] - T[i][0]) * t, T[i][1] + (T[j][1] - T[i][1]) * t], f = rr(.45, .95); line(c, ...e, e[0] + (g[0] - e[0]) * f, e[1] + (g[1] - e[1]) * f, .1, 'rgba(26,18,34,.55)'); } });
  D.poly(c, T); c.fillStyle = tone(col, 1.06); c.fill(); D.ink(c, .12, 'rgba(26,18,30,.6)'); for (let i = 0; i < r * .9; i++) { const X = x - r * .17 + rr(-.4, .4) * r, Y = y - r * .2 + rr(-.3, .3) * r; line(c, X, Y, X + rr(.1, .4) * r, Y + rr(-.1, .22) * r, .09, 'rgba(36,26,40,.45)'); }
  D.poly(c, P); D.ink(c, min(.36, .14 + r * .05));
}

const ruido = (x, y, k) => { const h = (a, b) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + k * 974634777 | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, X = floor(x), Y = floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h(X, Y), b = h(X + 1, Y), c = h(X, Y + 1), d = h(X + 1, Y + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * max(0, min(1, t))), rgb = (v, a = 1) => `rgba(${v.map(round).join()},${a})`;

/** Pared del risco alrededor de la cascada: piedras encajadas (celdas de Voronoi achatadas), grandes y oscuras
 *  arriba, menudas y más claras hacia abajo. `esRoca(x, y)` dice dónde se puede pintar. */
export function pared(c, x, y, H, esRoca) {
  D.reseed(919); const cy = y + 42, RX = 132, RY = 88, ACH = 1.45, borde = (X, Y) => hypot((X - x) / RX, (Y - cy) / RY) + (ruido(X * .07, Y * .07, 3) - .5) * .4;
  const libre = (X, Y) => esRoca(X, max(0, min(H - 1, Y))), talla = (X, Y) => { const g = ruido(X * .028, Y * .05, 7); return max(.95, (Y < y + 10 ? 4.2 : 3) * (.2 + g * 1.35) * (rnd() < .3 ? .62 : 1)); };
  const celdas = new Map(), G = 6, vecinas = (X, V, n) => { const r = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) r.push(...celdas.get(`${floor(X / G) + i},${floor(V / G) + j}`) || []); return r; }, puntos = [];
  for (let k = 0; k < 15000; k++) { const X = x + rr(-RX, RX) * 1.1, V = rr(cy - RY * 1.1, min(H + 6, cy + RY * 1.1)) * ACH, r = talla(X, V / ACH); if (vecinas(X, V, 1).some(q => hypot(q[0] - X, q[1] - V) < (q[2] + r) * .86)) continue; const q = [X, V, r], id = `${floor(X / G)},${floor(V / G)}`; celdas.set(id, [...celdas.get(id) || [], q]); puntos.push(q); }
  puntos.sort((a, b) => a[1] - b[1]);
  for (const [X, V, r] of puntos) {
    const Y = V / ACH; if (borde(X, Y) > 1 || ![[0, 0], [r, 0], [-r, 0], [0, -r], [0, r]].every(([a, b]) => libre(X + a, Y + b))) continue;
    let P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [X + a * r * 2, V + b * r * 2]); // recorta la celda con la mediatriz de cada vecina
    for (const [a, b, s] of vecinas(X, V, 2)) { const dx = a - X, dy = b - V, l = hypot(dx, dy); if (!l || l > r * 2 + s * 2 + 2) continue; const lado = p => ((p[0] - X) * dx + (p[1] - V) * dy) / l - l * r / (r + s), Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = lado(p), w = lado(q); if (u <= 0) Q.push(p); if (u * w < 0) { const t = u / (u - w); Q.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); P = Q; if (P.length < 3) break; }
    if (P.length < 3) continue; P = P.map(([a, b]) => [a, b / ACH]); piedra(c, P, X, Y, r);
  }
  for (let Y0 = y - 16, n = 0; Y0 < H + 10; Y0 += rr(13, 21), n++) for (let X0 = x - RX + rr(0, 40); X0 < x + RX - 20;) { // cornisas: cada escalón del risco sombrea lo que tiene debajo
    const largo = rr(34, 90), h = rr(3.5, 7), C = []; for (let d = 0; d <= largo; d += 2.5) { const X = X0 + d, Y = Y0 + 20 * (ruido(X * .022, n * 3.1, 13) - .5) + 3.4 * (ruido(X * .16, n * 5.3, 14) - .5); if (borde(X, Y) < .97 && libre(X, Y - 2) && libre(X, Y + h)) C.push([X, Y, sin(PI * d / largo) ** .6]); else if (C.length < 5) C.length = 0; else break; } X0 += largo + rr(4, 34); if (C.length < 5) continue;
    c.save(); c.beginPath(); C.forEach(([a, b]) => c.lineTo(a, b)); for (let i = C.length - 1; i >= 0; i--) c.lineTo(C[i][0] + 2, C[i][1] + h * 2.2); c.closePath(); c.clip(); c.filter = `blur(${h * .42 * D.S}px)`; c.beginPath(); C.forEach(([a, b]) => c.lineTo(a, b - h * .5)); for (let i = C.length - 1; i >= 0; i--) c.lineTo(C[i][0] + 1, C[i][1] + h * C[i][2]); c.closePath(); c.fillStyle = 'rgba(15,10,26,.62)'; c.fill(); c.restore();
    for (let i = 1; i < C.length; i++) { const [a, b, q] = C[i - 1], [d, e] = C[i]; line(c, a, b, d, e, .15 + .4 * q, 'rgba(14,10,22,.75)'); if (rnd() < .45) line(c, a, b - .7, d, e - .7, .1 + .2 * q, 'rgba(178,164,166,.2)'); if (rnd() < .6) line(c, a, b + .6, a + rr(.3, 1.1), b + rr(1.5, h), rr(.1, .24), 'rgba(14,10,22,.5)'); }
  }
  for (let k = 0; k < 1100; k++) { const X = x + rr(-RX, RX), Y = y + rr(-34, H - y); if (ruido(X * .03, Y * .07, 11) < .56 || borde(X, Y) > .95 || !libre(X, Y)) continue; const l = rr(2, 8); c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + l / 2, Y + rr(-.6, .6), X + l, Y + rr(-.5, .5)); c.lineCap = 'round'; D.ink(c, rr(.1, .3), 'rgba(18,13,24,.5)'); } // estratos a lápiz
  for (let k = 0; k < 26; k++) { const X = x + rr(-110, 110), Y = y + rr(6, H - y), R = rr(2, 6); if (Math.abs(X - x) < 11 || borde(X, Y) > .9 || !libre(X, Y)) continue; for (let i = 0; i < R * 11; i++) { const a = rr(0, 6.28), d = Math.sqrt(rnd()) * R, A = X + cos(a) * d * 1.5, B = Y + sin(a) * d * .7; line(c, A, B, A + rr(-.5, .5), B - rr(.3, 1), rr(.14, .3), uno(['rgba(88,108,56,.5)', 'rgba(62,86,46,.55)', 'rgba(116,128,72,.4)'])); } } // musgo
}
function piedra(c, P, X, Y, r) {
  const esc = (k, dx = 0, dy = 0) => P.map(([a, b]) => [X + (a - X) * k + dx, Y + (b - Y) * k + dy]), romo = Q => { c.beginPath(); Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], z = Q[(i + Q.length - 1) % Q.length], m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; c[i ? 'lineTo' : 'moveTo'](...m(a, z, .24)); c.quadraticCurveTo(...a, ...m(a, b, .24)); }); c.closePath(); }; // esquinas apenas romas
  const t = ruido(X * .02, Y * .035, 5) * 1.3 - .25 + (r < 2 ? .2 : 0), g = rr(-13, 13), k = mezcla([54, 49, 61], [116, 104, 106], t).map((v, i) => v + g + (i ? 0 : 3));
  c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.fillStyle = '#1e1826'; c.fill(); c.lineWidth = .4; c.strokeStyle = '#1e1826'; c.stroke(); // junta
  romo(esc(.95)); c.fillStyle = rgb(mezcla(k, [26, 20, 36], .34)); c.fill(); c.save(); c.clip(); romo(esc(.88, -r * .1, -r * .1)); c.fillStyle = rgb(k); c.fill(); romo(esc(.5, -r * .2, -r * .18)); c.fillStyle = rgb(mezcla(k, [190, 178, 178], .1), .8); c.fill();
  const luz = c.createLinearGradient(X - r, Y - r * .8, X + r, Y + r * .8); luz.addColorStop(0, 'rgba(206,194,194,.24)'); luz.addColorStop(.45, 'rgba(206,194,194,0)'); luz.addColorStop(.6, 'rgba(14,10,24,0)'); luz.addColorStop(1, 'rgba(14,10,24,.5)'); c.fillStyle = luz; c.fillRect(X - 2 * r, Y - 2 * r, 4 * r, 4 * r); // luz de arriba a la izquierda
  for (let i = 0; i < r * 2.4; i++) { const a = X + rr(-1, .6) * r, b = Y + rr(-.6, .7) * r; line(c, a, b, a + rr(.3, 1) * r, b + rr(-.14, .22) * r, rr(.07, .17), rnd() < .75 ? 'rgba(18,13,26,.5)' : 'rgba(204,194,198,.2)'); } c.restore();
}

/** Cascada: un hilo translúcido que brota de una grieta, se aclara al caer y se deshace en la niebla; más abajo
 *  reaparece desviado, roza la ladera en diagonal y vuelve a caer. Sin contorno: la roca se ve a través. */
export function cascada(c, x, y, H, W, createCanvas) {
  D.reseed(61); const e = x > W - 60 ? -1 : 1, L = min(62, (H - y) * .58), K = D.S;
  hilo(c, [[x + .2, y + .4, 4.1], [x + .1, y + 3.4, 3.7], [x, y + 8, 3.05], [x - .5, y + L * .45, 2.7], [x - .9, y + L * .8, 2.9], [x - 1, y + L + 4, 3.5]], [[0, .2], [.03, .95], [.5, .92], [.78, .6], [1, 0]], createCanvas, L);
  for (let v = y + L - 2, d = e, X = x - .6; v < H; v += 68, d = -d) { const q = X + d * rr(7.5, 9.5); hilo(c, [[q + .4 * d, v, 2.6], [q, v + 9, 2.5], [q - d * 1.4, v + 17, 2.1], [q - d * 6, v + 25, 1.7], [X + d * .6, v + 31, 2.3], [X, v + 37, 2.6], [X - d * .4, v + 60, 2.7], [X - d * .4, v + 74, 3]], [[0, 0], [.1, .6], [.36, .84], [.5, .92], [.8, .8], [1, 0]], createCanvas, L); for (let k = 0; k < 9; k++) canto(c, X + d * rr(0, 8), v + rr(21, 31), rr(.5, 1.3)); }
  c.save(); c.filter = `blur(${.5 * K}px)`; D.blob(c, x + .5, y - .9, 3.9, 11, .2, .36); c.fillStyle = 'rgba(9,15,24,.95)'; c.fill(); c.restore(); // grieta
  c.save(); c.filter = `blur(${.2 * K}px)`; for (let i = 0; i < 26; i++) { const u = rr(-1, .8), h = rr(.5, 2.6); c.beginPath(); c.moveTo(x + u * 4.3, y + h + .5 * u * u); c.quadraticCurveTo(x + u * 4 + .8, y + h - .3, x + u * 3.4 + rr(.8, 2), y + h + rr(-.2, .5)); c.lineCap = 'round'; D.ink(c, rr(.2, .55), uno(['rgba(118,152,170,.42)', 'rgba(150,182,194,.36)', 'rgba(78,106,130,.5)'])); } c.restore(); // labio: el agua asoma y se vuelca
}
const canto = (c, x, y, r) => D.roca(c, x, y, r, uno(['#5f5762', '#6b626b', '#756b70']), .3);

// Un tramo de agua: nudos [x, y, media anchura] y opacidad a lo largo [posición 0-1, alfa]
function hilo(c, nudos, alfa, createCanvas, L) {
  const K = D.S, pts = []; for (let i = 0; i < nudos.length - 1; i++) { const p = nudos[max(0, i - 1)], a = nudos[i], b = nudos[i + 1], q = nudos[min(nudos.length - 1, i + 2)], n = max(2, round((b[1] - a[1]) * 2)); for (let j = 0; j < n; j++) { const t = j / n; pts.push([0, 1, 2].map(k => .5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t ** 3))); } } // Catmull-Rom, un punto cada media unidad
  const n = pts.length, y0 = pts[0][1], y1 = pts[n - 1][1], izq = min(...pts.map(p => p[0])) - 9, W = max(...pts.map(p => p[0])) + 9 - izq, A = y1 - y0 + 8, capa = createCanvas(Math.ceil(W * K), Math.ceil(A * K)), g = capa.getContext('2d'); g.scale(K, K); g.translate(-izq, -(y0 - 4));
  const en = (k, u) => { const i = max(0, min(n - 1, k)), p = pts[i], a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * p[2] * u, p[1] - (b[0] - a[0]) / l * p[2] * u]; }, cinta = (k, f, j) => { k.beginPath(); for (let i = 0; i < n; i++) k.lineTo(...en(i, -f * (1 + j * (ruido(i * .16, 1, 21) - .5)))); for (let i = n - 1; i >= 0; i--) k.lineTo(...en(i, f * (1 + j * (ruido(i * .16, 9, 22) - .5)))); k.closePath(); };
  const ori = (i, k) => .66 + .42 * ruido(i * .14, k, 23) + .14 * ruido(i * .6, k, 24); // orilla irregular
  const mascara = () => { g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, y0, 0, y1); for (const [t, a] of alfa) v.addColorStop(t, `rgba(0,0,0,${a})`); g.fillStyle = v; g.fillRect(izq, y0 - 4, W, A); g.globalCompositeOperation = 'source-over'; };
  const pon = () => c.drawImage(capa, izq, y0 - 4, capa.width / K, capa.height / K);
  g.save(); g.filter = `blur(${1.1 * K}px)`; cinta(g, 1.4, .6); g.fillStyle = 'rgba(20,17,34,.55)'; g.fill(); g.restore(); mascara(); pon(); g.clearRect(izq, y0 - 4, W, A); // roca mojada
  const tono = i => { const t = (pts[max(0, min(n - 1, i))][1] - y0) / L; return t < .5 ? mezcla([66, 88, 112], [122, 158, 174], t * 2) : mezcla([122, 158, 174], [166, 180, 208], t * 2 - 1); };
  g.save(); g.filter = `blur(${.5 * K}px)`; for (let i = 0; i < n - 1; i++) { const p = en(i, -ori(i, 1)), q = en(i, ori(i, 9)), a = en(i + 2, ori(i + 2, 9)), b = en(i + 2, -ori(i + 2, 1)); D.poly(g, [p, q, a, b]); g.fillStyle = rgb(tono(i), .8); g.fill(); } g.restore();
  // velos: manchas alargadas y suaves cuya luz viene de un ruido estirado en el sentido de la caída
  const trazo = (i0, m, u, lw, col) => { const P = [], Q = [], d = rr(-.1, .1); for (let j = 0; j <= 8; j++) { const k = i0 + m * j / 8; if (k > n - 1) break; const [a, b] = en(round(k), u + d * j / 8 + (ruido(k * .11, u * 2, 31) - .5) * .3), h = lw * sin(PI * (j + .35) / 8.7); P.push([a - h, b]); Q.unshift([a + h, b]); } if (P.length < 3) return; D.smooth(g, [...P, ...Q], true); g.fillStyle = col; g.fill(); };
  const luz = (i, u) => ruido(u * 2.3 + 7, i * .045, 41) * .75 + ruido(u * 5, i * .12, 42) * .4 - u * .16;
  g.save(); g.filter = `blur(${.2 * K}px)`; for (let k = 0; k < n * 2.4; k++) { const i = floor(rr(-6, n)), u = rr(-.95, .95), l = luz(i, u); trazo(i, rr(9, 30), u, rr(.18, .62), rgb(l > .6 ? mezcla(tono(i), [206, 226, 232], min(1, (l - .5) * 2)) : mezcla(tono(i), [40, 54, 78], (.66 - l) * 1.5), .42)); } g.restore();
  g.save(); g.filter = `blur(${.07 * K}px)`; for (let k = 0; k < n * .8; k++) { const i = floor(rr(2, n)), u = rr(-.85, .7), l = luz(i, u); if (l > .55) trazo(i, rr(5, 18), u, rr(.07, .2), rgb([228, 240, 244], min(.75, (l - .4) * 1.5))); else if (l < .4) trazo(i, rr(5, 14), u, rr(.06, .14), 'rgba(34,46,70,.45)'); } g.restore(); // brillos y surcos
  for (let k = 0; k < n / 4; k++) { const [a, b] = en(floor(rr(4, n)), (rnd() < .5 ? -1 : 1) * rr(.9, 1.35)); g.beginPath(); g.ellipse(a, b, rr(.07, .16), rr(.2, .8), 0, 0, 7); g.fillStyle = 'rgba(184,208,218,.42)'; g.fill(); } // gotas
  mascara(); pon();
}
