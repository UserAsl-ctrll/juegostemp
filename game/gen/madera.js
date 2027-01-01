// LA MADERA. Todo lo que es de madera en el mapa sale de aquí: tablas, vigas, postes, troncos, suelos y adarves.
// Cada tabla tiene su edad (de la recién cortada a la gris de intemperie), veta que rodea los nudos, grietas y clavos.
import { INK, at, disc, ink, line, noShade, poly, rnd, rr, shade, tone } from './draw.js';
const { PI, abs, cos, exp, hypot, max, min, round, sin } = Math;
const uno = l => l[Math.floor(rnd() * l.length)], num = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const GRIS = '#8b8177', CORTE = ['#d9bb88', '#cba873', '#bd9a6c', '#c9b08a', '#a98c68']; // madera vieja; corte a la vista
/** Mezcla dos colores #rrggbb: con k = 0 da `a`, con k = 1 da `b`. */
export const mezcla = (a, b, k) => { const p = num(a), q = num(b); return '#' + p.map((v, i) => max(0, min(255, round(v + (q[i] - v) * k))).toString(16).padStart(2, '0')).join(''); };

/** Veta sobre un rectángulo ya recortado: líneas largas que ondulan y se abren al pasar junto a un nudo. `v`: a lo largo del eje y. */
export function veta(c, x, y, w, h, col, { v = h > w, d = 1, nudo = .035 } = {}) {
  if (c.mudo) return;
  const L = v ? h : w, A = v ? w : h, P = (a, b) => v ? [x + b, y + a] : [x + a, y + b], K = []; if (A > .8) for (let n = L * A * nudo; n > 0; n--) if (rnd() < n) K.push([rr(.1, .9) * L, rr(.22, .78) * A, min(A * .2, rr(.2, .42))]);
  const f = rr(.12, .3), g = rr(0, 6), m = A * .05, sube = (a, b) => { let s = sin(a * f + g + b) * m; for (const [ka, kb, kr] of K) s += (b < kb ? -1 : 1) * kr * 1.15 * exp(-(((a - ka) / (kr * 3)) ** 2)) * exp(-abs(b - kb) / (kr * 2)); return b + s; };
  for (let b = rr(.12, .3); b < A - .08; b += rr(.24, .46) / d) { const claro = rnd() < .3, a0 = rnd() < .45 ? 0 : rr(0, L * .7), a1 = min(L, a0 + rr(.35, 1) * L); c.beginPath(); c.moveTo(...P(a0, sube(a0, b))); for (let a = a0 + 1.1; a < a1; a += 1.1) c.lineTo(...P(a, sube(a, b))); c.lineTo(...P(a1, sube(a1, b))); c.lineWidth = rr(.07, claro ? .12 : .17); c.strokeStyle = tone(col, claro ? 1.42 : .42, claro ? .4 : rr(.34, .66)); c.stroke(); }
  for (const [a, b, r] of K) { const q = P(a, b); c.beginPath(); c.ellipse(...q, v ? r * .75 : r * 1.25, v ? r * 1.25 : r * .75, 0, 0, 7); c.fillStyle = tone(col, .42, .9); c.fill(); c.lineWidth = .08; c.strokeStyle = tone(col, .2, .8); c.stroke(); c.beginPath(); c.ellipse(...q, r * .4, r * .4, 0, 0, 7); c.fillStyle = tone(col, .16, .9); c.fill(); }
}

/** Una tabla tumbada a lo largo de x, desde (x, y) con largo L y ancho A. `rota`: puntas astilladas. `vieja`: 0 nueva … 1 gris. */
export function tabla(c, x, y, L, A, col, { rota = .3, vieja = rr(0, .5), clavos = true, lw = .17, d = 1 } = {}) {
  if (c.mudo) return;
  const k = mezcla(mezcla(col, GRIS, vieja), rnd() < .5 ? '#2c1c20' : '#f0dcb4', rr(0, .17)), e = (X, s) => { const q = []; for (let i = 0; i < 4; i++) q.push([X + s * rr(0, rota), y + A * (i + (i && i < 3 ? rr(-.25, .25) : 0)) / 3]); return q; }, p = [...e(x, 1), ...e(x + L, -1).reverse()];
  poly(c, p); c.fillStyle = k; c.fill(); c.save(); c.clip();
  c.fillStyle = tone(k, 1.3, .5); c.fillRect(x, y, L, A * .16); c.fillStyle = tone(k, .5, .34); c.fillRect(x, y + A * .7, L, A * .3); c.fillStyle = tone(k, .3, .4); c.fillRect(x, y + A * .88, L, A * .12); // canto a la luz y canto en sombra
  if (rnd() < .3) { const a = rr(0, L * .6); c.fillStyle = tone(k, rnd() < .6 ? .5 : 1.3, .2); c.fillRect(x + a, y, rr(.2, .5) * L, A); } // mancha de humedad o de sol
  veta(c, x, y, L, A, k, { v: false, d });
  for (const [X, s] of [[x, 1], [x + L, -1]]) if (rnd() < .5) { const Y = y + A * rr(.25, .75), l = min(L * .35, rr(.8, 3)); poly(c, [[X, Y - .1], [X + s * l, Y + rr(-.12, .12)], [X, Y + .1]]); c.fillStyle = tone(k, .14, .9); c.fill(); } // grieta de testa
  if (clavos && L > 2.2) for (const X of [x + .62, x + L - .62]) for (const t of A > 1.3 ? [.26, .74] : [.5]) { const Y = y + A * t; if (rnd() < .5) { c.fillStyle = 'rgba(92,44,24,.28)'; c.fillRect(X - .1, Y, .2, rr(.3, .9)); } c.beginPath(); c.arc(X, Y, .13, 0, 7); c.fillStyle = '#2a2228'; c.fill(); }
  c.restore(); poly(c, p); ink(c, lw);
}

/** Viga o larguero escuadrado entre dos puntos, con su sombra. */
export function viga(c, x1, y1, x2, y2, w, col = '#a67c50', hgt = .7) {
  if (c.mudo) return;
  const l = hypot(x2 - x1, y2 - y1); at(c, x1, y1, Math.atan2(y2 - y1, x2 - x1) * 180 / PI, () => { c.beginPath(); c.rect(0, -w / 2, l, w); if (hgt) shade(c, hgt); c.fillStyle = INK; c.fill(); noShade(c); for (let a = 0; a < l - .05;) { const q = l - a < 15 ? l - a : rr(9, 13); tabla(c, a, -w / 2, q, w, col, { rota: .05, vieja: rr(.05, .4), clavos: false, lw: .2, d: 1.2 }); a += q; } });
}
/** Poste escuadrado visto desde arriba: capuchón a cuatro aguas. */
export function poste(c, x, y, r = .85, col = '#d8bd90', hgt = 1) {
  if (c.mudo) return;
  at(c, x, y, rr(-5, 5), () => { const q = [[-r, -r], [r, -r], [r, r], [-r, r]], k = mezcla(col, GRIS, rr(0, .45)); poly(c, q); shade(c, hgt); c.fillStyle = k; c.fill(); noShade(c); q.forEach((p, i) => { poly(c, [p, q[(i + 1) % 4], [0, 0]]); c.fillStyle = tone(k, [1.3, .82, .6, 1.06][i]); c.fill(); }); for (const p of q) line(c, ...p, 0, 0, .09, tone(k, .3, .7)); poly(c, q); ink(c, .24); });
}
/** Testa de un tronco: corteza, anillos descentrados y grietas de secado. */
export function tronco(c, x, y, r, { hgt = 1.1, col = uno(CORTE) } = {}) {
  if (c.mudo) return;
  const k = mezcla(col, GRIS, rr(0, .5)), g = rr(0, 6), R = a => r * (1 + .055 * sin(a * 3 + g) + .035 * sin(a * 5 + g * 2)), aro = (t, dx = 0, dy = 0) => { c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 2 * PI, q = R(a) * t; c.lineTo(x + dx + cos(a) * q, y + dy + sin(a) * q); } c.closePath(); };
  aro(1); if (hgt) shade(c, hgt); c.fillStyle = mezcla('#5b3f2c', GRIS, rr(0, .35)); c.fill(); noShade(c); ink(c, .3);
  aro(.8); const q = c.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); q.addColorStop(0, tone(k, 1.3)); q.addColorStop(.65, k); q.addColorStop(1, tone(k, .68)); c.fillStyle = q; c.fill(); c.lineWidth = .1; c.strokeStyle = tone(k, .3, .8); c.stroke();
  const ox = rr(-.14, .14) * r, oy = rr(-.14, .14) * r; for (const t of r > 1 ? [.58, .38, .18] : [.46, .2]) { aro(t, ox * (1 - t), oy * (1 - t)); c.lineWidth = .1; c.strokeStyle = tone(k, .45, .62); c.stroke(); }
  for (let i = rnd() < .7 ? 1 : 2, a = rr(0, 6); i > 0; i--, a += rr(1.6, 3)) line(c, x + ox, y + oy, x + cos(a) * r * .76, y + sin(a) * r * .76, rr(.1, .18), tone(k, .18, .85));
}
/** Hilera de troncos clavados, ninguno igual a otro. */
export const estacada = (c, x, y, r = 1.65) => tronco(c, x + rr(-.14, .14), y + rr(-.14, .14), r * rr(.88, 1.1));

/** Suelo de tarima: hiladas de tablas largas con las juntas contrapeadas. */
export function entablado(c, x, y, w, h, col, dir = 'h', pw = 2.3) {
  if (c.mudo) return;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = tone(col, .2); c.fillRect(x, y, w, h); const v = dir === 'v'; c.translate(x, y); if (v) { c.rotate(PI / 2); c.scale(1, -1); } const L = v ? h : w, N = v ? w : h;
  for (let b = 0; b < N; b += pw) for (let a = -rr(0, 9); a < L;) { const l = rr(9, 19); tabla(c, a, b, l - .08, pw - .07, col, { rota: .04, vieja: rr(0, .3), lw: .11 }); a += l; }
  c.restore();
}
/** Adarve o pasarela: tablas de lado a lado (a lo largo de y), con huecos por los que se ve el suelo y alguna más corta o repuesta. */
export function pasarela(c, x, y, w, h, col, pw = 1.9) {
  for (let a = x; a < x + w - .1;) { const p = min(pw * rr(.82, 1.2), x + w - a), hueco = rnd() < .1 ? rr(.3, .55) : rr(.1, .24), nueva = rnd() < .07, t = rnd() < .1 ? rr(.6, 1.6) : rr(0, .4), f = rnd() < .1 ? rr(.6, 1.6) : rr(0, .4);
    c.save(); c.translate(a + p - hueco, y + t); c.rotate(PI / 2); tabla(c, 0, 0, h - t - f, p - hueco, nueva ? '#b98d58' : col, { rota: .5, vieja: nueva ? 0 : rr(.1, .75) }); c.restore(); a += p; }
}
/** Plataforma sobre pilotes: sombra en el suelo, tablas, largueros y barandilla. `baranda`: false para dejarla abierta. */
export function plataforma(c, x, y, w, h, col = '#936a43', { baranda = true, hgt = 5 } = {}) {
  const v = h > w, L = v ? h : w, A = v ? w : h; at(c, x + w / 2, y + h / 2, v ? 90 : 0, () => {
    c.beginPath(); c.rect(-L / 2, -A / 2, L, A); shade(c, hgt); c.fillStyle = 'rgba(26,15,30,.84)'; c.fill(); noShade(c); pasarela(c, -L / 2, -A / 2 - .2, L, A + .4, col, 2.1);
    for (const q of [-.3, .3]) { c.fillStyle = 'rgba(30,14,30,.17)'; c.fillRect(-L / 2, A * q - .5, L, 1); } // las vigas de debajo comban las tablas
    for (const q of [-A / 2, A / 2]) viga(c, -L / 2, q, L / 2, q, 1); if (!baranda) return; for (const q of [-L / 2, L / 2]) viga(c, q, -A / 2, q, A / 2, .75, '#98704a', .4);
    for (const q of [-A / 2, A / 2]) for (let n = max(1, round(L / 9)), i = 0; i <= n; i++) poste(c, -L / 2 + L * i / n, q, .86);
  });
}
/** Escalera o puente de madera centrado en el origen: zancas que sobresalen, peldaños con canto y pasamanos. */
export function escalera(c, l, w, { paso = 1.95, cuerda = true } = {}) {
  c.beginPath(); c.rect(-l / 2, -w / 2, l, w); shade(c, 4.2); c.fillStyle = 'rgba(26,15,30,.84)'; c.fill(); noShade(c);
  for (let x = -l / 2; x < l / 2 - .3; x += paso) { const p = min(paso - .28, l / 2 - x); c.fillStyle = 'rgba(16,8,22,.5)'; c.fillRect(x + p * .8, -w / 2, .7, w); at(c, x + p, 0, 90 + rr(-1.2, 1.2), () => tabla(c, -w / 2 + rr(0, .3), 0, w - rr(.1, .5), p, '#9a6f45', { rota: .22, vieja: rr(.05, .6) })); }
  for (const y of [-w / 2, w / 2]) { viga(c, -l / 2 - 1.2, y, l / 2 + 1.2, y, 1.05, '#8f673f'); const n = max(1, round(l / 6.5)); if (cuerda) for (let i = 0; i < n; i++) { const a = -l / 2 + l * i / n, b = -l / 2 + l * (i + 1) / n; c.beginPath(); c.moveTo(a, y); c.quadraticCurveTo((a + b) / 2, y + (y < 0 ? -1.1 : 1.1), b, y); ink(c, .42); c.lineWidth = .2; c.strokeStyle = '#d8c394'; c.stroke(); c.setLineDash([.25, .35]); c.lineWidth = .2; c.strokeStyle = 'rgba(80,50,30,.6)'; c.stroke(); c.setLineDash([]); } for (let i = 0; i <= n; i++) poste(c, -l / 2 + l * i / n, y, .84); }
}
/** Tronco tumbado a lo largo de x: corteza con surcos y las dos testas. */
export function rollizo(c, x, y, L, r, hgt = .7) {
  if (c.mudo) return;
  const k = mezcla(uno(['#7d5636', '#6d4a30', '#8a6340']), GRIS, rr(0, .4)); c.beginPath(); c.roundRect(x, y - r, L, r * 2, r * .5); if (hgt) shade(c, hgt); c.fillStyle = k; c.fill(); noShade(c); c.save(); c.clip(); for (const [t, a, b] of [[-1, .55, 1.3], [.1, .5, .55], [.55, .5, .32]]) { c.fillStyle = tone(k, b, a); c.fillRect(x, y + r * t, L, r * (t < 0 ? .5 : 1)); } veta(c, x, y - r, L, r * 2, k, { v: false, d: 1.5, nudo: .05 }); c.restore(); c.beginPath(); c.roundRect(x, y - r, L, r * 2, r * .5); ink(c, .24); tronco(c, x + L - r * .3, y, r * .95, { hgt: 0 });
}
/** Tonel visto desde arriba: duelas, aro de hierro y tapa de tablas. */
export function tonel(c, r, col = '#8f5f35') {
  if (c.mudo) return;
  const k = mezcla(col, GRIS, rr(0, .35)), n = 14; disc(c, 0, 0, r, k, { hgt: 1.3 }); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; line(c, cos(a) * r * .8, sin(a) * r * .8, cos(a) * r * .97, sin(a) * r * .97, .1, tone(k, .2, .9)); }
  c.beginPath(); c.arc(0, 0, r * .8, 0, 7); ink(c, .34, '#3b3740'); c.lineWidth = .1; c.strokeStyle = 'rgba(190,190,205,.7)'; c.stroke(); c.save(); c.beginPath(); c.arc(0, 0, r * .74, 0, 7); c.clip(); for (let y = -r * .74, w = r * .37; y < r * .74; y += w) tabla(c, -r, y, r * 2, w, mezcla(k, '#d9b27c', .22), { rota: 0, clavos: false, lw: .09 }); c.restore();
}
/** Muros de cabaña: troncos tumbados que se cruzan y asoman en las esquinas. */
export function cabana(c, muros, T) {
  if (c.mudo) return;
  for (const { ext, l } of muros) if (ext) { viga(c, ...l, T + .1, '#85603c', 0); line(c, l[0], l[1], l[2], l[3], .22, 'rgba(26,12,20,.6)'); } else viga(c, ...l, .95, '#8a6f52', 0);
  for (const { ext, l } of muros) if (ext) for (const p of [[l[0], l[1]], [l[2], l[3]]]) tronco(c, ...p, T * .62, { hgt: .5 });
}
