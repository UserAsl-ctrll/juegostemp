// AGUA: orillas con profundidad por bandas (clara junto a la orilla, oscura en el centro) y cascada con volumen. Solo dibuja.
import * as D from './draw.js';
const { rr, rnd, tone, line, smooth } = D, { PI, cos, sin, hypot, floor, max, min, round } = Math;
const uno = l => l[floor(rnd() * l.length)];

// Piedra facetada: cara de arriba clara, costados en sombra rayados a lápiz
export function laja(c, x, y, r, col = '#8b8488') {
  const n = 6 + floor(rnd() * 3), a0 = rr(0, 6.28), P = Array.from({ length: n }, (_, i) => { const a = a0 + (i + rr(-.25, .25)) / n * 2 * PI, k = r * rr(.82, 1.16); return [x + cos(a) * k, y + sin(a) * k * .84]; }), k = rr(.5, .68), T = P.map(([X, Y]) => [x + (X - x) * k * rr(.9, 1.1) - r * .17, y + (Y - y) * k * rr(.9, 1.1) - r * .2]);
  D.poly(c, P); D.shade(c, min(2.4, r * .5)); c.fillStyle = tone(col, .6); c.fill(); D.noShade(c);
  P.forEach((p, i) => { const j = (i + 1) % n, q = P[j], m = [(p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - y], luz = -(m[0] * .66 + m[1] * .75) / hypot(...m); D.poly(c, [p, q, T[j], T[i]]); c.fillStyle = tone(col, .7 + .34 * luz); c.fill(); D.ink(c, .1, 'rgba(26,18,30,.55)');
    if (luz < .1) for (let t = .08; t < 1; t += .55 / max(1, hypot(q[0] - p[0], q[1] - p[1]))) { const e = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], g = [T[i][0] + (T[j][0] - T[i][0]) * t, T[i][1] + (T[j][1] - T[i][1]) * t], f = rr(.45, .95); line(c, ...e, e[0] + (g[0] - e[0]) * f, e[1] + (g[1] - e[1]) * f, .1, 'rgba(26,18,34,.55)'); } });
  D.poly(c, T); c.fillStyle = tone(col, 1.14); c.fill(); D.ink(c, .12, 'rgba(26,18,30,.6)'); for (let i = 0; i < r * .9; i++) { const X = x - r * .17 + rr(-.4, .4) * r, Y = y - r * .2 + rr(-.3, .3) * r; line(c, X, Y, X + rr(.1, .4) * r, Y + rr(-.1, .22) * r, .09, 'rgba(36,26,40,.45)'); }
  D.poly(c, P); D.ink(c, min(.36, .14 + r * .05));
}

/** Lámina de agua dentro de la orilla `p` (polígono que se suaviza). */
export function lamina(c, p) {
  const forma = (d = 0, j = 0) => smooth(c, j ? p.map(([x, y]) => [x + d + rr(-j, j), y + d + rr(-j, j)]) : p.map(([x, y]) => [x + d, y + d]), true);
  forma(); D.ink(c, 3.4, 'rgba(38,28,40,.55)'); forma(); D.ink(c, 1.7, '#3a3038'); forma(); c.fillStyle = '#24576a'; c.fill(); c.save(); forma(); c.clip();
  for (const [k, col, j] of [[9, '#2f6d7f', 1.2], [6, '#43899a', .9], [3.7, '#63a9b2', .7], [1.9, '#92cbca', .45]]) { forma(0, j); D.ink(c, k * 2, col); }
  forma(1.5); c.save(); c.beginPath(); c.rect(-50, -50, 2000, 2000); const q = p.map(([x, y]) => [x + 1.9, y + 2.3]), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...m(q.at(-1), q[0])); q.forEach((a, i) => c.quadraticCurveTo(...a, ...m(a, q[(i + 1) % q.length]))); c.closePath(); c.fillStyle = 'rgba(18,26,58,.42)'; c.fill('evenodd'); c.restore(); // la orilla alta da sombra al agua
  forma(0, .15); D.ink(c, .85, 'rgba(238,249,248,.9)'); // filo de espuma
  c.restore(); forma(); D.ink(c, .42);
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; for (let d = 0; d < L; d += rr(1.6, 4)) for (const s of [1, -1]) { const x = a[0] + (b[0] - a[0]) * d / L + nx * s * 2.3, y = a[1] + (b[1] - a[1]) * d / L + ny * s * 2.3; if (!dentro(p, x, y)) continue; const l = rr(.8, 2.2); line(c, x, y, x + (b[0] - a[0]) / L * l, y + (b[1] - a[1]) / L * l, .16, rnd() < .5 ? 'rgba(18,50,66,.6)' : 'rgba(240,250,250,.7)'); } }); // rayitas de corriente paralelas a la orilla
}
const dentro = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };

// Un salto: cuerpo abombado (oscuro en los lados, claro hacia la luz) hecho de cordones de agua que se ensanchan al caer
function salto(c, [x0, y0, w0], [x1, y1, w1]) {
  const H = y1 - y0, eje = (u, t) => [x0 + (x1 - x0) * t + u * (w0 + (w1 - w0) * t ** .7) + sin(t * 5 + u * 3) * .35, y0 + H * t - (1 - u * u) * 1.1 * (1 - t)], lado = u => Array.from({ length: 9 }, (_, i) => { const [x, y] = eje(u, i / 8); return [x + rr(-.35, .35), y]; }), cuerpo = [...lado(-1), ...lado(1).reverse()];
  c.save(); c.globalAlpha = .55; c.filter = `blur(${.9 * D.S}px)`; D.poly(c, cuerpo.map(([x, y]) => [x + 3.4, y + 2.6])); c.fillStyle = '#140d22'; c.fill(); c.restore(); // sombra sobre el risco
  D.poly(c, cuerpo); c.fillStyle = '#2b6175'; c.fill(); D.ink(c, .5); c.save(); D.poly(c, cuerpo); c.clip();
  const g = c.createLinearGradient(x0 - w1, 0, x0 + w1, 0); for (const [t, a] of [[0, 'rgba(20,48,68,.7)'], [.3, 'rgba(150,208,214,.55)'], [.45, 'rgba(214,240,240,.6)'], [.7, 'rgba(70,138,156,.35)'], [1, 'rgba(14,34,58,.8)']]) g.addColorStop(t, a); c.fillStyle = g; c.fillRect(x0 - w1 * 2, y0 - 3, w1 * 4, H + 6);
  const cord = []; for (let i = 0; i < w1 * 9; i++) { const u = rr(-1, 1), luz = max(0, cos((u + .22) * 1.5)); cord.push([u, luz * rr(.45, 1.15)]); } cord.sort((a, b) => a[1] - b[1]);
  for (const [u, l] of cord) { const t0 = rr(-.1, .7), t1 = min(1.02, t0 + rr(.2, .8)), g = rr(.16, .5) * (.7 + w1 * .05), A = [], B = [], dv = rr(-.05, .05); for (let i = 0; i <= 6; i++) { const t = t0 + (t1 - t0) * i / 6, [x, y] = eje(u + dv * i / 6, max(0, t)), k = g * sin(PI * (i + .6) / 7.2) ** .6; A.push([x - k, y]); B.unshift([x + k, y]); } D.poly(c, [...A, ...B]); c.fillStyle = l > .86 ? 'rgba(248,253,252,.9)' : l > .62 ? 'rgba(198,230,232,.8)' : l > .38 ? 'rgba(118,182,194,.75)' : 'rgba(34,82,104,.75)'; c.fill(); if (rnd() < .22) { smooth(c, A); D.ink(c, .1, 'rgba(18,40,60,.6)'); } }
  c.restore(); for (const u of [-1, 1]) { smooth(c, lado(u)); D.ink(c, .3); }
}
// Espuma: nubes redondeadas con contorno a lápiz, sombra azul abajo
function espuma(c, x, y, w, h, n) { for (let i = 0; i < n; i++) { const a = rr(0, 2 * PI), d = Math.sqrt(rnd()), X = x + cos(a) * d * w, Y = y + sin(a) * d * h, r = rr(.5, 1.7) * (1.15 - d * .5); D.blob(c, X + .18, Y + .32, r, 9, .16); c.fillStyle = 'rgba(64,118,140,.6)'; c.fill(); D.blob(c, X, Y, r, 9, .16); c.fillStyle = `rgba(${uno(['250,254,253', '232,245,246', '214,236,240'])},.94)`; c.fill(); c.beginPath(); c.arc(X, Y, r * .92, .2, 1.9); D.ink(c, .12, 'rgba(34,70,92,.6)'); } for (let i = 0; i < n * 1.5; i++) { const a = rr(0, 2 * PI), d = rr(1, 1.7); c.beginPath(); c.arc(x + cos(a) * w * d, y + sin(a) * h * d, rr(.12, .42), 0, 7); c.fillStyle = `rgba(245,252,252,${rr(.4, .9)})`; c.fill(); } }

/** Cascada de dos saltos con repisa, poza honda y río que sale del mapa. Nace en (x, y); H es el alto del mapa. */
export function cascada(c, x, y, H, W = 1e4) {
  D.reseed(61); const y1 = min(H - 46, y + 54), ym = y + (y1 - y) * .46, px = x + 1, py = y1 + 9, roca = (X, Y, r) => laja(c, X, Y, r, uno(['#857d84', '#7a747c', '#948b8c'])), e = x > W - 60 ? -1 : 1;
  const izq = [], der = []; for (let v = py + 8; v < H + 14; v += 6) { const t = (v - py - 8) / (H - py), X = px + e * (sin(t * 4.4) * 9 + t * 12), w = 8.4 + t * 3.8; izq.push([X - w + rr(-1, 1), v]); der.push([X + w + rr(-1, 1), v]); }
  const poza = (a, b) => Array.from({ length: 11 }, (_, i) => { const t = a + (b - a) * i / 10; return [px + cos(t) * 23 * rr(.94, 1.07), py + sin(t) * 12.5 * rr(.93, 1.07)]; }), orilla = [...poza(2.05, 2 * PI + 1.08), ...der, ...izq.reverse()];
  lamina(c, orilla);
  for (let i = 0; i < 15; i++) { const a = rr(.1, 3.05), d = rr(.42, .9), t = rr(.18, .5); c.beginPath(); c.ellipse(px, py - 2, 19 * d, 10.5 * d, 0, a - t, a + t); D.ink(c, rr(.14, .34), uno(['rgba(232,247,247,.75)', 'rgba(20,58,78,.5)', 'rgba(168,214,218,.7)'])); } // ondas concéntricas
  for (let i = 0; i < 46; i++) { const k = floor(rr(0, der.length - 1)), u = rr(.2, .8), I = izq[izq.length - 1 - k], J = izq[izq.length - 2 - k] || I, f = (A, B) => A + (B - A) * u, X0 = f(I[0], der[k][0]), X1 = f(J[0], der[k + 1][0]), t = rr(.3, .9); c.beginPath(); c.moveTo(X0, der[k][1]); c.quadraticCurveTo(X0 + rr(-.5, .5), der[k][1] + 3 * t, X0 + (X1 - X0) * t, der[k][1] + 6 * t); D.ink(c, rr(.14, .34), uno(['rgba(226,244,246,.8)', 'rgba(146,202,210,.8)', 'rgba(18,52,72,.5)'])); } // corriente
  for (let i = 2; i < der.length; i += 4) { const X = (der[i][0] + izq[izq.length - 1 - i][0]) / 2 + rr(-3, 3), Y = der[i][1]; roca(X, Y, rr(1.5, 2.5)); c.beginPath(); c.ellipse(X, Y, 3.1, 2.5, 0, .1, 3); D.ink(c, .5, 'rgba(244,252,252,.85)'); } // piedras en la corriente con su estela
  // risco a los lados: la cascada cae encajada entre lajas
  for (let v = y - 4; v < y1 + 3; v += rr(1.1, 2.6)) for (const l of [-1, 1]) { const t = (v - y) / (y1 - y), lejos = rnd() ** 1.6; roca(x + l * (10.2 + 3.6 * t + lejos * 15), v + rr(-2, 2), rnd() < .16 ? rr(4.4, 6.4) : rr(1.1, 3.8)); }
  c.save(); D.blob(c, x, y - 1, 9, 12, .1, .5); c.fillStyle = '#171020'; c.fill(); c.restore(); for (const [u, v, r] of [[-8, -2.6, 3.4], [7.8, -2.4, 3.6], [-2.6, -4.4, 2.8], [2.5, -4.6, 3]]) roca(x + u, y + v, r);
  salto(c, [x, y, 6], [x - .6, ym, 7.8]);   salto(c, [x - .6, ym + 1.4, 7.2], [x + .6, y1 + 3, 10.4]); roca(x - 9.2, ym + 1.6, 3.4); roca(x + 9.2, ym + .8, 3.6); espuma(c, x - .6, ym + 1.5, 8, 1.8, 56); roca(x + 2.4, ym + 2.6, 1.8); roca(x - 3.2, ym + 2.2, 1.3); espuma(c, x - .4, ym + .7, 4.4, .6, 9); // repisa que parte el agua
  roca(x - 11.6, y1 + 2, 3.5); roca(x + 12.2, y1 + 2.6, 3.3);
  espuma(c, x + .5, y1 + 4.4, 10.6, 2.9, 78); for (const d of [1.45, 1.95]) { c.beginPath(); c.ellipse(x + .5, y1 + 4.6, 9.4 * d, 3.3 * d, 0, .25, 2.9); D.ink(c, .42, 'rgba(240,250,250,.75)'); }
  orilla.forEach(([X, Y], i) => { if (Y < H && Y > y1 + 5 && rnd() < .8) roca(X + rr(-1, 1), Y + rr(-.6, .6), rr(1.1, 2.9)); });
  const b = c.createRadialGradient(x, y1 + 2, 2, x, y1 + 2, 24); b.addColorStop(0, 'rgba(232,242,246,.5)'); b.addColorStop(.5, 'rgba(226,238,244,.16)'); b.addColorStop(1, 'rgba(226,236,242,0)'); c.fillStyle = b; c.fillRect(x - 26, y1 - 24, 52, 52); // vapor
}
