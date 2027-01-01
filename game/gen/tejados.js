// TEJADOS de paja: la altura de cada punto es la del faldón más alto que lo cubre, así las limahoyas salen solas. Solo dibuja.
import * as D from './draw.js';
const { rr, rnd, line, box, at } = D, { max, min, floor, abs, hypot, cos, sin, PI } = Math, ALERO = 2.6;
const azar = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };

// Cubre la unión de las habitaciones con los rectángulos más grandes posibles (pueden solaparse)
export function cubiertas(rooms) {
  const X = [...new Set(rooms.flatMap(r => [r[0], r[0] + r[2]]))].sort((a, b) => a - b), Y = [...new Set(rooms.flatMap(r => [r[1], r[1] + r[3]]))].sort((a, b) => a - b), C = Y.slice(1).map((_, j) => X.slice(1).map((_, i) => { const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; return rooms.some(r => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3]) ? 1 : 0; })), out = [];
  for (let vuelta = 0; vuelta < 9; vuelta++) { let best = null; for (let a = 0; a < X.length - 1; a++) for (let b = a + 1; b < X.length; b++) for (let d = 0; d < Y.length - 1; d++) for (let e = d + 1; e < Y.length; e++) { let ok = true, nuevo = 0; for (let j = d; j < e && ok; j++) for (let i = a; i < b; i++) { if (!C[j][i]) { ok = false; break; } if (C[j][i] === 1) nuevo += (X[i + 1] - X[i]) * (Y[j + 1] - Y[j]); } const area = (X[b] - X[a]) * (Y[e] - Y[d]), v = nuevo + area * .15; if (ok && nuevo > 90 && (!best || v > best.v)) best = { v, a, b, d, e }; } if (!best) break; for (let j = best.d; j < best.e; j++) for (let i = best.a; i < best.b; i++) C[j][i] = 2; out.push([X[best.a] - ALERO, Y[best.d] - ALERO, X[best.b] - X[best.a] + 2 * ALERO, Y[best.e] - Y[best.d] + 2 * ALERO]); } return out;
}

/** Tejado de la casa `h`, con cumbreras de madera, chimenea y humo. `n` cambia la paja de una casa a otra. */
export function tejado(c, h, n, createCanvas) {
  const R = cubiertas(h.rooms), K = D.S, x0 = min(...R.map(r => r[0])) - 1, y0 = min(...R.map(r => r[1])) - 1, W = Math.ceil((max(...R.map(r => r[0] + r[2])) + 1 - x0) * K), H = Math.ceil((max(...R.map(r => r[1] + r[3])) + 1 - y0) * K), cv = createCanvas(W, H), k = cv.getContext('2d'), I = k.createImageData(W, H), cara = new Int16Array(W * H).fill(-1), a = h.r * PI / 180, L = [-.62 * cos(a) - .78 * sin(a), .62 * sin(a) - .78 * cos(a)];
  const altura = (x, y) => { let m = -1, id = -1, s = 0; for (let i = 0; i < R.length; i++) { const [X, Y, w, hh] = R[i], d = [x - X, X + w - x, y - Y, Y + hh - y]; let q = 0; for (let e = 1; e < 4; e++) if (d[e] < d[q]) q = e; if (d[q] > m && d[q] > 0) { m = d[q]; id = i * 4 + q; s = q < 2 ? y : x; } } return [m, id, s]; };
  const tono = azar(n, 5) * .16 - .08, N = [[-1, 0], [1, 0], [0, -1], [0, 1]], borde = s => .35 * azar(floor(s * 2.2), n);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + i / K, y = y0 + j / K, [d, id, s] = altura(x, y); if (id < 0 || d < borde(s)) continue; cara[j * W + i] = id; const e = id % 4, luz = N[e][0] * L[0] + N[e][1] * L[1], t = (luz + 1) / 2, hebra = azar(floor(s * 4.6), floor(d / 2.3 + azar(floor(s * 4.6), 3) * 2) + id * 31), capa = (d + .7 * azar(floor(s * 1.7), 9 + id)) % 4.2, v = (.86 + .25 * hebra + tono) * (capa < .45 ? .66 : capa < 1 ? .88 : 1) * (d < .7 ? .72 : 1) * (hebra > .93 ? .68 : 1), o = (j * W + i) * 4;
    I.data[o] = (104 + 124 * t) * v; I.data[o + 1] = (74 + 99 * t) * v; I.data[o + 2] = (52 + 28 * t) * v; I.data[o + 3] = 255; }
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i, f = cara[q]; if (f < 0) continue; if ((cara[q + 1] !== f && cara[q + 1] >= 0) || (cara[q + W] !== f && cara[q + W] >= 0)) for (let u = 0; u < 3; u++) I.data[q * 4 + u] *= .5; } // aristas
  k.putImageData(I, 0, 0);
  c.save(); c.shadowColor = 'rgba(24,14,46,.72)'; c.shadowBlur = .9 * K; c.shadowOffsetX = 2.6 * K; c.shadowOffsetY = 2.2 * K; c.drawImage(cv, x0, y0, W / K, H / K); D.noShade(c); c.restore();
  // contorno a tinta siguiendo el borde real del tejado
  c.fillStyle = D.INK; for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i; if (cara[q] >= 0 && (cara[q - 1] < 0 || cara[q + 1] < 0 || cara[q - W] < 0 || cara[q + W] < 0)) c.fillRect(x0 + (i - .4) / K, y0 + (j - .4) / K, 1.5 / K, 1.5 / K); }
  D.reseed(900 + n); let humo = null;
  R.forEach(([X, Y, w, hh], i) => { const v = hh > w, A = min(w, hh) / 2, l0 = (v ? Y : X) + A, l1 = (v ? Y + hh : X + w) - A, eje = v ? X + w / 2 : Y + hh / 2, P = (s, d) => v ? [eje + d, s] : [s, eje + d], alta = s => abs(altura(...P(s, 0))[0] - A) < .4; if (l1 - l0 < 1) return;
    let a0 = null; const tramos = []; for (let s = l0; s <= l1 + .01; s += .5) { if (alta(s)) a0 ??= s; else if (a0 !== null) { tramos.push([a0, s - .5]); a0 = null; } } if (a0 !== null) tramos.push([a0, l1]);
    for (const [s0, s1] of tramos) { if (s1 - s0 < 3) continue; const vara = (p, q, g) => { line(c, ...p, ...q, g + .34); line(c, ...p, ...q, g, '#8a5f36'); line(c, p[0] - .1, p[1] - .12, q[0] - .1, q[1] - .12, g * .3, 'rgba(240,206,150,.6)'); }; for (const d of [-A * .36, A * .36]) if (altura(...P((s0 + s1) / 2, d))[1] >> 2 === i) vara(P(s0 - .6, d), P(s1 + .6, d), .5); for (let s = s0; s <= s1 + .1; s += (s1 - s0) / max(1, Math.round((s1 - s0) / 4.2))) if ([-1, 1].every(l => altura(...P(s, l * (A * .36 + 1)))[1] >> 2 === i)) vara(P(s, -A * .36 - 1.2), P(s, A * .36 + 1.2), .45); vara(P(s0 - 1, 0), P(s1 + 1, 0), .8); if (!humo) humo = P(s0 + (s1 - s0) * .24, A * .55); } });
  return humo;
}
/** Chimenea y humo, por encima de todo: en coordenadas del mapa, para que el humo suba siempre hacia el mismo lado. */
export function chimenea(c, x, y, n) {
  D.reseed(70 + n); box(c, x - 1.7, y - 1.7, 3.4, 3.4, '#8f8a8e', { hgt: 2, lw: .28 }); box(c, x - .9, y - .9, 1.8, 1.8, '#1c151c', { lw: .18 });
  let X = x, Y = y; for (let i = 0; i < 30; i++) { const t = i / 29, r = .9 + t * 2.6 + rr(-.3, .7); X += .34 + sin(i * .55 + n) * .75 + rr(-.3, .3); Y -= rr(.35, .85); const g = c.createRadialGradient(X - r * .3, Y - r * .3, 0, X, Y, r); g.addColorStop(0, `rgba(252,251,250,${.58 * (1 - t) + .05})`); g.addColorStop(.6, `rgba(232,230,236,${.3 * (1 - t) + .03})`); g.addColorStop(1, 'rgba(226,224,234,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); }
}
