// AGUA: la cascada translúcida. Solo dibuja.
import * as D from './draw.js';
import { ruido, mezcla, rgb } from './risco.js';
const { rr, rnd, tone, line } = D, { PI, cos, sin, hypot, floor, max, min, round } = Math;
const uno = l => l[floor(rnd() * l.length)];

/** Cascada: un hilo translúcido que brota de una grieta, se aclara al caer y se deshace en la niebla; más abajo
 *  reaparece desviado, roza la ladera en diagonal y vuelve a caer. Sin contorno: la roca se ve a través. */
export function cascada(c, x, y, H, W, createCanvas) {
  D.reseed(61); const e = x > W - 60 ? -1 : 1, L = min(62, (H - y) * .58);
  hilo(c, [[x + .2, y + .4, 4.1], [x + .1, y + 3.4, 3.7], [x, y + 8, 3.05], [x - .5, y + L * .45, 2.7], [x - .9, y + L * .8, 2.9], [x - 1, y + L + 4, 3.5]], [[0, .2], [.03, .95], [.5, .92], [.78, .6], [1, 0]], createCanvas, L);
  for (let v = y + L - 2, d = e, X = x - .6; v < H; v += 68, d = -d) { const q = X + d * rr(7.5, 9.5); hilo(c, [[q + .4 * d, v, 2.6], [q, v + 9, 2.5], [q - d * 1.4, v + 17, 2.1], [q - d * 6, v + 25, 1.7], [X + d * .6, v + 31, 2.3], [X, v + 37, 2.6], [X - d * .4, v + 60, 2.7], [X - d * .4, v + 74, 3]], [[0, 0], [.1, .6], [.36, .84], [.5, .92], [.8, .8], [1, 0]], createCanvas, L); for (let k = 0; k < 9; k++) canto(c, X + d * rr(0, 8), v + rr(21, 31), rr(.5, 1.3)); }
  const boca = [x - 6, y - 4, x + 7, y + 6]; D.sombra(c, boca, .5, 1, c => { D.blob(c, x + .5, y - .9, 3.9, 11, .2, .36); c.fillStyle = 'rgba(9,15,24,.95)'; c.fill(); }); // grieta
  D.sombra(c, boca, .2, 1, c => { for (let i = 0; i < 26; i++) { const u = rr(-1, .8), h = rr(.5, 2.6); c.beginPath(); c.moveTo(x + u * 4.3, y + h + .5 * u * u); c.quadraticCurveTo(x + u * 4 + .8, y + h - .3, x + u * 3.4 + rr(.8, 2), y + h + rr(-.2, .5)); c.lineCap = 'round'; D.ink(c, rr(.2, .55), uno(['rgba(118,152,170,.42)', 'rgba(150,182,194,.36)', 'rgba(78,106,130,.5)'])); } }); // labio: el agua asoma y se vuelca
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
  const velo = (radio, pinta) => D.sombra(g, [izq, y0 - 4, izq + W, y0 - 4 + A], radio, 1, pinta); // una capa difuminada de una vez
  velo(1.1, g => { cinta(g, 1.4, .6); g.fillStyle = 'rgba(20,17,34,.55)'; g.fill(); }); mascara(); pon(); g.clearRect(izq, y0 - 4, W, A); // roca mojada
  const tono = i => { const t = (pts[max(0, min(n - 1, i))][1] - y0) / L; return t < .5 ? mezcla([66, 88, 112], [122, 158, 174], t * 2) : mezcla([122, 158, 174], [166, 180, 208], t * 2 - 1); };
  velo(.5, g => { for (let i = 0; i < n - 1; i++) { const p = en(i, -ori(i, 1)), q = en(i, ori(i, 9)), a = en(i + 2, ori(i + 2, 9)), b = en(i + 2, -ori(i + 2, 1)); D.poly(g, [p, q, a, b]); g.fillStyle = rgb(tono(i), .8); g.fill(); } });
  // velos: manchas alargadas y suaves cuya luz viene de un ruido estirado en el sentido de la caída
  const trazo = (g, i0, m, u, lw, col) => { const P = [], Q = [], d = rr(-.1, .1); for (let j = 0; j <= 8; j++) { const k = i0 + m * j / 8; if (k > n - 1) break; const [a, b] = en(round(k), u + d * j / 8 + (ruido(k * .11, u * 2, 31) - .5) * .3), h = lw * sin(PI * (j + .35) / 8.7); P.push([a - h, b]); Q.unshift([a + h, b]); } if (P.length < 3) return; D.smooth(g, [...P, ...Q], true); g.fillStyle = col; g.fill(); };
  const luz = (i, u) => ruido(u * 2.3 + 7, i * .045, 41) * .75 + ruido(u * 5, i * .12, 42) * .4 - u * .16;
  velo(.2, g => { for (let k = 0; k < n * 2.4; k++) { const i = floor(rr(-6, n)), u = rr(-.95, .95), l = luz(i, u); trazo(g, i, rr(9, 30), u, rr(.18, .62), rgb(l > .6 ? mezcla(tono(i), [206, 226, 232], min(1, (l - .5) * 2)) : mezcla(tono(i), [40, 54, 78], (.66 - l) * 1.5), .42)); } });
  velo(.07, g => { for (let k = 0; k < n * .8; k++) { const i = floor(rr(2, n)), u = rr(-.85, .7), l = luz(i, u); if (l > .55) trazo(g, i, rr(5, 18), u, rr(.07, .2), rgb([228, 240, 244], min(.75, (l - .4) * 1.5))); else if (l < .4) trazo(g, i, rr(5, 14), u, rr(.06, .14), 'rgba(34,46,70,.45)'); } }); // brillos y surcos
  for (let k = 0; k < n / 4; k++) { const [a, b] = en(floor(rr(4, n)), (rnd() < .5 ? -1 : 1) * rr(.9, 1.35)); g.beginPath(); g.ellipse(a, b, rr(.07, .16), rr(.2, .8), 0, 0, 7); g.fillStyle = 'rgba(184,208,218,.42)'; g.fill(); } // gotas
  mascara(); pon();
}
