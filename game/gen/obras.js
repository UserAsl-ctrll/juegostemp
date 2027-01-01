// LO QUE HAY ANTES (Y DESPUÉS) DE UNA CASA: tienda de campaña, obra, ruina quemada y tocón. Solo dibuja.
// Cada pieza se pinta centrada en (0, 0); `salas` son los rectángulos [x, y, w, h] de la casa que ocupará el solar.
import * as D from './draw.js';
const { rr, rnd, tone, line, box, disc, at, poly } = D, { PI, cos, sin, max, min, round, floor } = Math;
const uno = l => l[floor(rnd() * l.length)];

/** Suelo pisado: manchas irregulares que se funden con lo que haya alrededor. */
function pisado(c, salas, col, borde, a) { for (const [x, y, w, h] of salas) for (let i = 0, n = w * h / 26; i < n; i++) { D.blob(c, rr(x - borde, x + w + borde), rr(y - borde, y + h + borde), rr(2.5, 6), 11, .28, .8); c.fillStyle = tone(col, rr(.85, 1.12), a); c.fill(); } }
const caja = salas => [min(...salas.map(s => s[0])), min(...salas.map(s => s[1])), max(...salas.map(s => s[0] + s[2])), max(...salas.map(s => s[1] + s[3]))];

export function tienda(c, { w = 17, h = 13, color = '#c9b48a' } = {}) {
  const X = w / 2, Y = h / 2; pisado(c, [[-X - 3, -Y - 3, w + 6, h + 9]], '#7d6a52', 2, .2);
  for (const a of [-1, -.33, .33, 1]) for (const b of [-1, 1]) { const q = [a * X * .96, b * Y], e = [a * (X + 2.6), b * (Y + 3.4)]; line(c, ...q, ...e, .18, '#e0d2b0'); box(c, e[0] - .3, e[1] - .3, .7, .7, '#8a6238', { lw: .14 }); } // vientos y estacas
  const onda = (y, s) => Array.from({ length: 9 }, (_, i) => [-X + w * i / 8, y + (i % 2 ? .7 : 0) * s]), falda = [...onda(-Y, -1), ...onda(Y, 1).reverse()];
  poly(c, falda); D.shade(c, 3.4); c.fillStyle = color; c.fill(); D.noShade(c); c.save(); poly(c, falda); c.clip();
  c.fillStyle = tone(color, 1.14); c.fillRect(-X, -Y - 1, w, Y + 1); c.fillStyle = tone(color, .68); c.fillRect(-X, 0, w, Y + 1); // dos aguas: una al sol y otra en sombra
  for (let i = 0; i < w * 3.4; i++) { const x = rr(-X, X), s = rnd() < .5 ? -1 : 1; line(c, x, 0, x + rr(-.7, .7), s * rr(.35, 1) * Y, rr(.08, .2), s < 0 ? 'rgba(90,62,48,.34)' : 'rgba(36,20,44,.4)'); } // pliegues
  for (let i = 1; i < 4; i++) line(c, -X + w * i / 4, -Y, -X + w * i / 4, Y, .16, 'rgba(60,38,44,.55)'); if (rnd() < .6) at(c, rr(-X * .6, X * .6), rr(-Y, Y) * .55, rr(-20, 20), () => box(c, -1.3, -1, 2.6, 2, uno(['#9c5148', '#5f7a88', '#8b7a52']), { lw: .16 }));
  poly(c, [[X + .2, -Y * .62], [X - 3.4, 0], [X + .2, Y * .62]]); c.fillStyle = '#2a1c26'; c.fill(); D.ink(c, .24); c.restore(); // boca
  poly(c, falda); D.ink(c, .38); line(c, -X - 1, 0, X + 1, 0, .75); line(c, -X - 1, 0, X + 1, 0, .36, '#d9c49a'); for (const s of [-1, 1]) disc(c, s * (X + .8), 0, .7, '#e6cf9f', { hgt: .8, lw: .2 });
}

/** Solar en obras: tierra removida, cimiento, pies derechos y, según avanza, vigas, tablazón y andamio. */
export function obra(c, { salas = [[-12, -10, 24, 20]], avance = .5 } = {}) {
  pisado(c, salas, '#86705a', 3, .34); const [x0, y0, x1, y1] = caja(salas), poste = (x, y) => disc(c, x, y, 1.05, uno(['#e2c592', '#d3b27c']), { hgt: 2.2, lw: .26 });
  for (const [x, y, w, h] of salas) { c.beginPath(); c.rect(x, y, w, h); c.fillStyle = 'rgba(66,48,42,.42)'; c.fill(); for (let i = 0; i < w * h / 9; i++) { const X = rr(x, x + w), Y = rr(y, y + h); line(c, X, Y, X + rr(1, 4), Y + rr(-.5, .5), rr(.1, .24), 'rgba(40,26,30,.45)'); } }
  for (const [x, y, w, h] of salas) for (const [a, b, d, e] of [[x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]]) { const L = Math.hypot(d - a, e - b); for (let t = 1; t < L; t += 2.1) { if (rnd() < .12) continue; const X = a + (d - a) * t / L, Y = b + (e - b) * t / L; D.blob(c, X + rr(-.2, .2), Y + rr(-.2, .2), rr(.95, 1.35), 7, .18, .85); c.fillStyle = tone('#9a9088', rr(.72, 1.08)); c.fill(); D.ink(c, .2); } }
  const [gx, gy, gw, gh] = salas.slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])[0], n = round(gw / 2.1 * avance * .9); for (let i = 0; i < n; i++) box(c, gx + 1 + i * 2.1, gy + 1 + rr(-.5, .5), 1.95, gh - 2 + rr(-1, .6), uno(['#b98a54', '#a97a46', '#c4975f']), { r: .1, lw: .22, grain: 1, hgt: .4 }); // tablazón que avanza
  for (const [x, y, w, h] of salas) { const nx = max(2, round(w / 9)), ny = max(2, round(h / 9)); if (avance > .35) for (let i = 1; i < nx * avance * 1.3 && i < nx; i++) { const X = x + w * i / nx; line(c, X, y, X + rr(-.3, .3), y + h, 1.15); line(c, X, y, X, y + h, .7, '#c89a62'); } for (const s of [y, y + h]) { line(c, x, s, x + w, s, 1.3); line(c, x, s, x + w * min(1, .4 + avance), s, .8, '#b98a55'); for (let i = 0; i <= nx; i++) poste(x + w * i / nx, s); } for (const s of [x, x + w]) for (let i = 1; i < ny; i++) poste(s, y + h * i / ny); }
  at(c, x1 + 3.6, (y0 + y1) / 2, 90, () => { const l = min(26, y1 - y0); for (const s of [-1.5, 1.5]) { line(c, -l / 2, s, l / 2, s, .8); line(c, -l / 2, s, l / 2, s, .45, '#d6b27a'); } for (let x = -l / 2; x < l / 2; x += 2.6) box(c, x, -1.7, 2.2, 3.4, uno(['#b88a54', '#a4763f']), { lw: .2, hgt: 1.4 }); }); // andamio
  at(c, x0 + 3, y1 + 4.5, rr(-8, 8), () => D.P.plankstack(c, {})); at(c, x1 - 4, y1 + 5, rr(0, 30), () => D.P.logs(c, {})); at(c, x0 - 3.5, y0 + 5, 20, () => D.P.sacks(c, {})); if (avance > .5) at(c, x0 - 3, (y0 + y1) / 2 + 3, 0, () => D.P.crate(c, {}));
}

export function ruina(c, { salas = [[-12, -10, 24, 20]] } = {}) {
  c.save(); c.filter = `blur(${1.4 * D.S}px)`; pisado(c, salas, '#1c151b', 4, .5); c.restore(); const viga = (x, y, l, g) => at(c, x, y, g, () => { box(c, -l / 2, -.75, l, 1.5, uno(['#2c2226', '#3a2c2c', '#231b20']), { lw: .26, grain: 1.2, hgt: 1 }); for (let i = 0; i < l / 2; i++) line(c, rr(-l / 2, l / 2), -.6, rr(-l / 2, l / 2), .6, .12, 'rgba(190,176,170,.35)'); });
  for (const [x, y, w, h] of salas) { for (const [a, b, d, e] of [[x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]]) { const L = Math.hypot(d - a, e - b); for (let t = rr(0, 4); t < L;) { const l = rr(1.5, 8), g = Math.atan2(e - b, d - a) * 180 / PI; viga(a + (d - a) * min(1, (t + l / 2) / L), b + (e - b) * min(1, (t + l / 2) / L), l, g); t += l + rr(1, 7); } } for (let i = 0; i < w * h / 90; i++) viga(rr(x + 3, x + w - 3), rr(y + 3, y + h - 3), rr(7, min(w, h) * .8), rr(0, 180)); for (let i = 0; i < w * h / 14; i++) { D.blob(c, rr(x, x + w), rr(y, y + h), rr(.3, 1), 6, .3); c.fillStyle = uno(['#4a4045', '#6b6064', '#2a2025', '#8a7f80']); c.fill(); } for (let i = 0; i < w * h / 60; i++) { const X = rr(x + 2, x + w - 2), Y = rr(y + 2, y + h - 2), g = c.createRadialGradient(X, Y, 0, X, Y, 2.4); g.addColorStop(0, 'rgba(255,170,70,.85)'); g.addColorStop(.35, 'rgba(226,88,30,.4)'); g.addColorStop(1, 'rgba(200,60,20,0)'); c.fillStyle = g; c.fillRect(X - 3, Y - 3, 6, 6); } }
  c.save(); c.filter = `blur(${1.6 * D.S}px)`; const [x0, y0, x1, y1] = caja(salas); for (let k = 0; k < 4; k++) { let X = rr(x0 + 5, x1 - 5), Y = rr(y0 + 5, y1 - 5); for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(X, Y, 1.4 + i * .32, 0, 7); c.fillStyle = `rgba(198,190,200,${.24 * (1 - i / 16)})`; c.fill(); X += 1.5 + sin(i * .8 + k) * 1.2; Y -= 1.5; } } c.restore(); // humo
}

export function tocon(c, { r = 1.7 } = {}) { for (let i = 0; i < 9; i++) { const a = rr(0, 6.28); line(c, cos(a) * r, sin(a) * r, cos(a) * r * 2, sin(a) * r * 1.9, .3, 'rgba(70,46,34,.7)'); } disc(c, 0, 0, r, '#6d4a30', { hgt: 1 }); disc(c, 0, 0, r * .78, '#d8b27a', { lw: .16 }); for (const k of [.5, .25]) { c.beginPath(); c.arc(.1, .1, r * k, 0, 7); D.ink(c, .1, '#8f6237'); } }

export const OBRAS = { tent: tienda, site: obra, ruin: ruina, stump: tocon };
