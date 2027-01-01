// ANIMALES a lápiz, vistos desde arriba: silueta con anatomía, sombreado a rayas y pelaje. Solo dibuja.
// Cada especie es un perfil: [posición a lo largo del lomo, media anchura], de la grupa al hocico.
import * as D from './draw.js';
const { rr, rnd, tone, line, smooth, at } = D, { PI, cos, sin, hypot, floor, max, min } = Math;
const uno = l => l[floor(rnd() * l.length)], LAPIZ = '#231a20';
// trazo de lápiz: una línea firme y otra fina, algo desviada, como al repasar
const trazo = (c, p, w = .3, cerrado = false) => { smooth(c, p, cerrado); D.ink(c, w, LAPIZ); smooth(c, p.map(([x, y]) => [x + rr(-.13, .13), y + rr(-.13, .13)]), cerrado); D.ink(c, w * .4, 'rgba(35,26,32,.55)'); };

const ESPECIES = {
  vaca: { perfil: [[-6.9, .5], [-6.6, 1.7], [-5.6, 2.55], [-4.2, 2.75], [-2.4, 2.45], [-.6, 2.7], [1.2, 2.75], [2.6, 2.35], [3.7, 1.6], [4.7, 1.25], [5.7, 1.2], [6.5, 1.4], [7.5, 1.1], [8.6, .82], [9.3, .8], [9.7, .4]], cuello: 3, patas: [[-5, 2.5], [2.2, 2.4]], cabeza: 11, capas: [['#8a5230', '#f1e6d4'], ['#ece2d2', '#3b3034'], ['#a86a3c', null], ['#4a3a36', '#efe6d8']] },
  caballo: { perfil: [[-7.6, .5], [-7.2, 1.6], [-6, 2.3], [-4.6, 2.3], [-2.6, 1.75], [-.6, 1.8], [1.3, 2], [2.6, 1.75], [3.8, 1.15], [5.2, .85], [6.6, .8], [7.5, 1.02], [8.3, 1], [9.6, .68], [10.7, .68], [11.1, .35]], cuello: 2.6, patas: [[-5.6, 2.1], [1.6, 1.8]], cabeza: 12, capas: [['#c9a378', '#4a3428'], ['#8c5a38', '#2c2022'], ['#e6e0d6', '#8d8684'], ['#6a4630', '#241a1c']] },
  cabra: { perfil: [[-3.9, .3], [-3.5, 1.1], [-2.4, 1.45], [-.8, 1.35], [.8, 1.4], [1.8, 1.05], [2.7, .7], [3.5, .72], [4.3, .66], [5.1, .42], [5.5, .2]], cuello: 1.8, patas: [[-2.5, 1.3], [1, 1.2]], cabeza: 7, capas: [['#d9cdb8', '#7d6450'], ['#8d7460', '#e5dac6'], ['#5a4b46', null]] },
  cerdo: { perfil: [[-4.6, .4], [-4.2, 1.5], [-3, 2.15], [-1, 2.3], [1, 2.2], [2.4, 1.85], [3.4, 1.45], [4.3, 1.05], [5, .72], [5.3, .68], [5.45, .5]], cuello: 2.4, patas: [[-3, 2], [1.4, 2]], cabeza: 8, capas: [['#dba493', null], ['#e0b3a0', '#6d5450'], ['#8a6a62', null]] },
  perro: { perfil: [[-2.9, .25], [-2.6, .8], [-1.7, 1.02], [-.4, .82], [.9, 1.02], [1.7, .78], [2.4, .6], [3, .78], [3.6, .7], [4.3, .4], [4.7, .3]], cuello: 1.4, patas: [[-2, .9], [.9, .95]], cabeza: 6, capas: [['#a98258', '#efe4d0'], ['#4d423f', '#d8c8ae']] },
};

// Lomo curvado: devuelve cada punto del perfil con su rumbo, girando el cuello poco a poco
function lomo({ perfil, cuello }, giro) {
  const fin = perfil.at(-1)[0], arco = giro * .16, out = []; let x = perfil[0][0], y = 0, a = -arco, px = x; for (const [X, h] of perfil) { const k = max(0, (X - cuello) / (fin - cuello)); a = -arco + arco * 2 * (X - perfil[0][0]) / (cuello - perfil[0][0]) * (X < cuello ? 1 : 0) + (X >= cuello ? arco + giro * min(1, k * 1.5) : 0); x += cos(a) * (X - px); y += sin(a) * (X - px); px = X; out.push({ X, h, x, y, a }); } return out;
}
const punto = (L, X, lado = 0) => { let i = 1; while (i < L.length - 1 && L[i].X < X) i++; const p = L[i - 1], q = L[i], t = max(0, min(1, (X - p.X) / (q.X - p.X))), a = p.a + (q.a - p.a) * t, h = p.h + (q.h - p.h) * t; return { x: p.x + (q.x - p.x) * t - sin(a) * h * lado, y: p.y + (q.y - p.y) * t + cos(a) * h * lado, a, h }; };
// rayado del lado en sombra: trazos cortos que siguen la curva del cuerpo
function rayado(c, L, desde, hasta, paso, lado, fondo = .62) { for (let X = desde; X < hasta; X += paso * rr(.7, 1.3)) { const q = punto(L, X, lado * 1), p = punto(L, X + rr(.1, .7), lado * (1 - fondo * rr(.5, 1.1))); c.beginPath(); c.moveTo(q.x, q.y); c.quadraticCurveTo((q.x + p.x) / 2 + rr(.1, .3), (q.y + p.y) / 2, p.x, p.y); D.ink(c, rr(.09, .17), 'rgba(35,24,34,.62)'); } }

function cuadrupedo(c, tipo, { giro = rr(-.55, .55), rumbo = 0, k = 1, capa } = {}) {
  const E = ESPECIES[tipo], L = lomo(E, giro), [col, mancha] = capa || uno(E.capas), sol = -(PI * .75) - rumbo * PI / 180, sombra = cos(sol - PI / 2) > 0 ? -1 : 1, izq = L.map(p => [p.x + sin(p.a) * p.h, p.y - cos(p.a) * p.h]), der = L.map(p => [p.x - sin(p.a) * p.h, p.y + cos(p.a) * p.h]), cuerpo = [...izq, ...der.reverse()], fin = L.at(-1).X, nuca = E.cabeza * .58, P = (X, l) => punto(L, X, l);
  c.save(); c.scale(k, k);
  for (const [X, h] of E.patas) for (const l of [-1, 1]) { const p = P(X + rr(-.5, .5), 0), X0 = p.x - sin(p.a) * h * l, Y0 = p.y + cos(p.a) * h * l; at(c, X0, Y0, p.a * 57.3 + rr(-14, 14), () => { c.beginPath(); c.ellipse(.35, l * .12, h * .42, h * .2, 0, 0, 7); c.fillStyle = tone(col, .5); c.fill(); D.ink(c, .18, LAPIZ); }); } // patas asomando
  { const p = P(E.perfil[0][0], 0), r = E.cabeza * (tipo === 'caballo' ? .36 : tipo === 'vaca' ? .4 : .22), d = rr(-1, 1), pts = [[p.x + .5, p.y], [p.x - r * .4, p.y + d * r * .25], [p.x - r * .8, p.y + d * r * .6], [p.x - r, p.y + d * r * .5]]; // cola
    if (tipo === 'caballo') for (let i = 0; i < 16; i++) { const q = rr(-.5, .5); smooth(c, pts.map(([x, y], j) => [x, y + q * j * .5])); D.ink(c, .26, i % 3 ? mancha : tone(mancha, 1.3)); }
    else if (tipo === 'cerdo') { c.beginPath(); c.arc(p.x - .5, p.y, .5, 0, 5); D.ink(c, .25, LAPIZ); } else { smooth(c, pts); D.ink(c, tipo === 'perro' ? .7 : .5, LAPIZ); smooth(c, pts); D.ink(c, tipo === 'perro' ? .42 : .24, col); if (tipo === 'vaca') for (let i = 0; i < 7; i++) line(c, ...pts[3], pts[3][0] - rr(.4, 1.3), pts[3][1] + rr(-.5, .5), .16, LAPIZ); } }
  const orejas = () => { for (const l of [-1, 1]) { const p = P(nuca - .1, l * .8), lon = { vaca: 1.7, caballo: 1.15, cabra: 1.35, cerdo: 1.3, perro: 1 }[tipo], ab = { vaca: 1.5, caballo: .5, cabra: 1.75, cerdo: .75, perro: 1.9 }[tipo]; at(c, p.x, p.y, p.a * 57.3 + l * ab * 57.3, () => { c.beginPath(); c.moveTo(-.1, -.3); c.quadraticCurveTo(lon * .55, -.62, lon, 0); c.quadraticCurveTo(lon * .55, .55, -.1, .3); c.closePath(); c.fillStyle = tone(col, .74); c.fill(); D.ink(c, .17, LAPIZ); line(c, .25, 0, lon * .75, 0, .12, 'rgba(226,170,150,.75)'); }); } }; if (tipo !== 'caballo') orejas();
  smooth(c, cuerpo, true); D.shade(c, 2.1); c.fillStyle = col; c.fill(); D.noShade(c);
  c.save(); smooth(c, cuerpo, true); c.clip();
  if (mancha && tipo !== 'caballo') for (let i = 0; i < (tipo === 'vaca' ? 5 : 3); i++) { const p = P(rr(E.perfil[1][0], E.cuello + 1.5), rr(-.9, .9)); D.blob(c, p.x, p.y, E.cabeza * rr(.09, .2), 9, .42); c.fillStyle = mancha; c.fill(); D.ink(c, .08, 'rgba(35,24,34,.4)'); }
  if (mancha && tipo === 'vaca') { const p = P(8, 0); at(c, p.x, p.y, p.a * 57.3, () => { c.beginPath(); c.ellipse(-.3, 0, 1.9, .42, 0, 0, 7); c.fillStyle = mancha; c.fill(); }); }
  // volumen: luz suave a un lado del lomo, sombra al otro, hundido tras las costillas
  for (const p of L) { const R = p.h * 1.5 + .2, s = (u, col0) => { const X = p.x - sin(p.a) * p.h * u, Y = p.y + cos(p.a) * p.h * u, g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, col0); g.addColorStop(1, col0.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(X - R, Y - R, 2 * R, 2 * R); }; s(sombra * 1.15, 'rgba(36,20,44,.34)'); s(-sombra * .45, 'rgba(255,244,216,.2)'); }
  for (let i = 0; i < E.cabeza * 16; i++) { const X = rr(E.perfil[0][0], fin), u = rr(-.95, .95), p = P(X, u), l = rr(.3, .8), a = p.a + PI + rr(-.35, .35) + u * .3; line(c, p.x, p.y, p.x + cos(a) * l, p.y + sin(a) * l, .08, rnd() < .62 ? 'rgba(40,26,34,.34)' : 'rgba(255,244,222,.34)'); } // pelo
  rayado(c, L, E.perfil[1][0], E.cuello + 1, .34, sombra); rayado(c, L, E.cuello, fin - .6, .32, sombra, .5); rayado(c, L, E.perfil[1][0], E.perfil[1][0] + 2.4, .4, -sombra, .3);
  if (tipo !== 'perro') { const e = E.patas[0][0], h = E.patas[1][0]; for (const l of [-1, 1]) { const q = [P(e - .6, l * .25), P(e + .5, l * .62), P(e + 1.5, l * .78)], o = [P(h + 1, l * .3), P(h + .1, l * .62), P(h - 1, l * .72)]; for (const t of [q, o]) { smooth(c, t.map(p => [p.x, p.y])); D.ink(c, .15, 'rgba(35,24,34,.6)'); } } for (let i = 0; i < 3; i++) { const X = h - 1.6 - i * .8, a = P(X, sombra * .85), m = P(X + .25, sombra * .45); line(c, a.x, a.y, m.x, m.y, .11, 'rgba(35,24,34,.45)'); } } // cadera, paletilla y costillas
  { const e = []; for (let X = E.perfil[1][0] + .4; X < nuca - .4; X += .9) { const p = P(X, rr(-.05, .05)); e.push([p.x, p.y]); } smooth(c, e); D.ink(c, .13, 'rgba(35,24,34,.5)'); } // línea del lomo
  c.restore(); trazo(c, cuerpo, tipo === 'perro' || tipo === 'cabra' ? .24 : .32, true);
  if (tipo === 'caballo') { for (let X = 2; X < nuca + .6; X += .16) { const p = P(X, 0), l = rr(.9, 1.7), s = -sombra; line(c, p.x, p.y, p.x - cos(p.a) * l * .5 - sin(p.a) * l * s * .6, p.y - sin(p.a) * l * .5 + cos(p.a) * l * s * .6, .2, rnd() < .7 ? mancha : tone(mancha, 1.3)); } const f = P(8.7, 0), g = P(10, 0); line(c, f.x, f.y, g.x, g.y, .32, 'rgba(244,236,222,.85)'); orejas(); } // crin y lucero
  if (tipo === 'vaca' || tipo === 'cabra') for (const l of [-1, 1]) { const p = P(nuca + .1, l * .5); at(c, p.x, p.y, p.a * 57.3, () => { const q = tipo === 'vaca' ? [[0, 0], [0, l * .6], [.35, l * 1.1], [1, l * 1.25]] : [[0, 0], [-.8, l * .35], [-1.7, l * .8], [-2.1, l * 1.4]]; smooth(c, q); D.ink(c, tipo === 'vaca' ? .5 : .42, LAPIZ); smooth(c, q); D.ink(c, tipo === 'vaca' ? .28 : .22, '#e9dec6'); }); } // cuernos
  const oj = nuca + E.cabeza * (tipo === 'caballo' ? .13 : .11); for (const l of [-1, 1]) { const p = P(oj, l * .8), n = P(fin - E.cabeza * .035, l * .45); D.disc(c, p.x, p.y, E.cabeza * .017 + .04, LAPIZ, { lw: .03 }); line(c, n.x, n.y, n.x + .08, n.y, E.cabeza * .018 + .03, LAPIZ); }
  if (tipo === 'vaca' || tipo === 'cerdo') { const p = P(fin - .45, 0); at(c, p.x, p.y, p.a * 57.3, () => { c.beginPath(); c.ellipse(0, 0, tipo === 'vaca' ? .55 : .32, tipo === 'vaca' ? .74 : .6, 0, 0, 7); c.fillStyle = '#d9a795'; c.fill(); D.ink(c, .15, LAPIZ); for (const l of [-1, 1]) line(c, .12, l * .27, .18, l * .27, .17, LAPIZ); }); }
  c.restore();
}

// Oveja: vellón de rizos apretados, cabeza y patas oscuras
function oveja(c, { giro = rr(-.5, .5), rumbo = 0 } = {}) {
  const lana = uno(['#efe7d8', '#e6dccb', '#f3ede1', '#7a6a60']), cara = uno(['#3f3338', '#54433f', '#d8c7ae']), b = rumbo * PI / 180, lx = cos(-2.35 - b), ly = sin(-2.35 - b);
  for (const [x, y] of [[-2.3, -1.9], [-2.3, 1.9], [1.5, -1.9], [1.5, 1.9]]) { c.beginPath(); c.ellipse(x, y, .55, .26, rr(-.3, .3), 0, 7); c.fillStyle = tone(cara, .8); c.fill(); D.ink(c, .15, LAPIZ); }
  const n = 17, orilla = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, k = rr(.94, 1.06); return [cos(a) * 3.7 * k - .3, sin(a) * (2.15 - .18 * cos(a)) * k]; }), vellon = () => { c.beginPath(); orilla.forEach((p, i) => { const q = orilla[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = 1 + .55 / hypot(...m); i || c.moveTo(...p); c.quadraticCurveTo(m[0] * k * 1.06, m[1] * k * 1.06, ...q); }); c.closePath(); };
  vellon(); D.shade(c, 1.7); c.fillStyle = lana; c.fill(); D.noShade(c); c.save(); vellon(); c.clip(); const g = c.createLinearGradient(lx * 3, ly * 3, -lx * 3, -ly * 3); g.addColorStop(0, 'rgba(255,250,236,.35)'); g.addColorStop(.5, 'rgba(120,96,104,.06)'); g.addColorStop(1, 'rgba(50,34,58,.52)'); c.fillStyle = g; c.fillRect(-5, -4, 10, 8);
  for (let i = 0; i < 74; i++) { const a = rr(0, 6.28), d = Math.sqrt(rnd()), x = cos(a) * d * 3.6 - .3, y = sin(a) * d * 2.1, s = -(x * lx + y * ly) / 3.4, r = rr(.24, .5), t = rr(0, 6.28); c.beginPath(); c.arc(x, y, r, t, t + rr(2.4, 4.4)); D.ink(c, rr(.08, .15), `rgba(44,32,40,${max(.14, .34 + s * .34)})`); } c.restore(); vellon(); D.ink(c, .27, LAPIZ);
  at(c, 3.1, 0, giro * 57.3, () => { for (const l of [-1, 1]) at(c, .5, l * .5, l * 74, () => { c.beginPath(); c.ellipse(.75, 0, .8, .3, 0, 0, 7); c.fillStyle = tone(cara, 1.12); c.fill(); D.ink(c, .15, LAPIZ); }); smooth(c, [[-.5, -.72], [.5, -.85], [1.5, -.58], [2.35, -.32], [2.55, 0], [2.35, .32], [1.5, .58], [.5, .85], [-.5, .72]], true); D.shade(c, .7); c.fillStyle = cara; c.fill(); D.noShade(c); D.ink(c, .22, LAPIZ); for (let i = 0; i < 6; i++) line(c, rr(.3, 1.9), rr(.05, .4), rr(.6, 2.1), rr(.05, .5), .08, 'rgba(20,12,18,.6)'); for (const l of [-1, 1]) D.disc(c, 1.15, l * .52, .12, '#f0e2b8', { lw: .07 }); for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(rr(-.6, .35), rr(-.55, .55), rr(.2, .36), rr(0, 3), rr(4, 6)); c.fillStyle = lana; c.fill(); D.ink(c, .12, LAPIZ); } });
}

function gallina(c) {
  const col = uno(['#e9ddc8', '#a8653a', '#6a4334', '#d8b070']), ala = l => { smooth(c, [[.9, l * .3], [.3, l * 1.02], [-.9, l * .95], [-1.7, l * .4], [-.5, l * .25]], true); c.fillStyle = tone(col, .84); c.fill(); D.ink(c, .13, LAPIZ); for (let i = 0; i < 3; i++) line(c, .2 - i * .35, l * (.85 - i * .05), -.9 - i * .2, l * (.7 - i * .13), .08, LAPIZ); };
  for (let i = -3; i < 4; i++) at(c, -1.2, 0, 180 + i * 13, () => { c.beginPath(); c.ellipse(.95, 0, 1, .24, 0, 0, 7); c.fillStyle = tone(col, .62 + .05 * i); c.fill(); D.ink(c, .1, LAPIZ); });
  smooth(c, [[-1.7, 0], [-1.1, -.9], [.3, -1.05], [1.2, -.6], [1.7, -.3], [1.9, 0], [1.7, .3], [1.2, .6], [.3, 1.05], [-1.1, .9]], true); D.shade(c, .9); c.fillStyle = col; c.fill(); D.noShade(c); D.ink(c, .2, LAPIZ); ala(-1); ala(1); D.disc(c, 1.85, 0, .46, tone2(col, 1.08), { lw: .15 }); line(c, 1.45, 0, 2.15, 0, .26, '#b8352c'); c.beginPath(); c.moveTo(2.2, -.17); c.lineTo(2.7, 0); c.lineTo(2.2, .17); c.closePath(); c.fillStyle = '#d99a3a'; c.fill(); D.ink(c, .08, LAPIZ);
}

/** Piezas para el pintor: (c, opciones, rumbo en grados). El rumbo sirve para que la sombra caiga siempre al mismo lado. */
export const FAUNA = {
  cow: (c, o, r) => cuadrupedo(c, 'vaca', { ...o, rumbo: r }), sheep: (c, o, r) => oveja(c, { ...o, rumbo: r }), horse: (c, o, r) => cuadrupedo(c, 'caballo', { ...o, rumbo: r }),
  goat: (c, o, r) => cuadrupedo(c, 'cabra', { ...o, rumbo: r }), pig: (c, o, r) => cuadrupedo(c, 'cerdo', { ...o, rumbo: r }), dog: (c, o, r) => cuadrupedo(c, 'perro', { ...o, rumbo: r }), hen: c => gallina(c),
};

// Águila posada con las alas abiertas: plumas una a una, de la punta al hombro, y coberteras escamadas
const pluma = (c, x, y, a, l, w, col) => at(c, x, y, a * 57.3, () => { c.beginPath(); c.moveTo(0, -w * .3); c.bezierCurveTo(l * .35, -w * .62, l * .8, -w * .6, l, -w * .05); c.bezierCurveTo(l * .9, w * .5, l * .4, w * .6, 0, w * .3); c.closePath(); const g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, tone(col, 1.1)); g.addColorStop(.6, col); g.addColorStop(1, tone(col, .55)); c.fillStyle = g; c.fill(); D.ink(c, .16, LAPIZ); line(c, l * .05, 0, l * .94, -w * .03, .1, 'rgba(240,222,190,.5)'); for (let i = 1; i < l * .95; i++) { const X = i / 1.1; line(c, X, 0, X + w * .25, (i % 2 ? 1 : -1) * w * .3, .05, 'rgba(25,14,18,.55)'); } });
/** Ala abierta: s = 1 o -1 según el costado. */
export function ala(c, s) {
  const H = [3.4, s * 2.2], M = [7, s * 11];
  for (let i = 8; i >= 0; i--) { const t = i / 8; pluma(c, M[0] - t * 2.2, M[1] + s * (1.2 - t * 2.4), s * (1.3 + t * 1.15), 13.5 - t * 1.7 - (i === 0 ? 2.2 : 0), 1.75, i % 2 ? '#4a3026' : '#553729'); } // primarias: dedos del ala
  for (let i = 0; i < 9; i++) { const t = i / 8; pluma(c, M[0] - 1.6 + (H[0] - M[0] - 1) * t, M[1] + (H[1] - M[1]) * t, s * (2.5 + t * .38), 9.6 - t * 1.3, 1.9, i % 2 ? '#5e3e2c' : '#6a4731'); } // secundarias
  for (const [n, l, d, col] of [[11, 5.4, .1, '#7d5638'], [10, 3.8, .9, '#8f6543'], [9, 2.5, 1.7, '#a37750']]) for (let i = 0; i < n; i++) { const t = i / (n - 1); pluma(c, M[0] - .5 + d * .7 + (H[0] - M[0]) * t, M[1] + s * 1.4 * (1 - t) + (H[1] - M[1]) * t, s * (2.2 + t * .62) + rr(-.05, .05), l * rr(.92, 1.08), 1.6, tone2(col, rr(.9, 1.1))); } // coberteras
  const borde = [[H[0] + 1, H[1] - s * 1.4], [5.6, s * 4.4], [7.4, s * 8], [M[0] + 1.5, M[1] + s * .4], [M[0] + .3, M[1] + s * 3], [M[0] - 1.6, M[1] + s * 1.4], [4.4, s * 7], [H[0] - 1.6, H[1] + s * .4]]; smooth(c, borde, true); c.fillStyle = '#9a6e49'; c.fill(); D.ink(c, .2, LAPIZ); c.save(); smooth(c, borde, true); c.clip();
  for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { const t = i / 11; pluma(c, M[0] + 1.4 - k * .9 + (H[0] - M[0]) * t, M[1] + s * 2.4 + (H[1] - M[1] - s * 2.4) * t, s * 2.5, 1.5, 1.1, tone2('#a87d55', rr(.86, 1.14))); } c.restore(); smooth(c, borde, true); D.ink(c, .2, LAPIZ); // borde de ataque
}
/** Cola, lomo y cabeza, mirando a +x. */
export function torso(c) {
  const cuerpo = [[-7, 0], [-5.4, -2.1], [-1, -3.1], [3.2, -2.9], [6, -1.9], [7.2, 0], [6, 1.9], [3.2, 2.9], [-1, 3.1], [-5.4, 2.1]]; smooth(c, cuerpo, true); D.shade(c, 1.6); c.fillStyle = '#6d4830'; c.fill(); D.noShade(c); c.save(); smooth(c, cuerpo, true); c.clip();
  for (let X = 6; X > -7.5; X -= 1.05) for (let Y = -3; Y <= 3; Y += .95) at(c, X + rr(-.2, .2), Y + rr(-.2, .2), 180 + Y * 3, () => { c.beginPath(); c.moveTo(0, -.55); c.quadraticCurveTo(1.7, -.45, 1.9, 0); c.quadraticCurveTo(1.7, .45, 0, .55); c.closePath(); c.fillStyle = tone('#7d5538', rr(.82, 1.14) - Y * -.03); c.fill(); D.ink(c, .1, LAPIZ); line(c, .2, 0, 1.5, 0, .06, 'rgba(240,220,190,.45)'); }); c.restore(); trazo(c, cuerpo, .26, true);
  for (let i = 0; i < 26; i++) { const a = rr(-1, 1); pluma(c, 8.6 - rr(0, 1.5), a * 1.4, PI + a * .5, rr(1.8, 2.9), .8, uno(['#efe7d8', '#e2d6c0', '#f6f0e4'])); } // golilla blanca
  smooth(c, [[7.2, -1.5], [9, -1.75], [10.6, -1.3], [11.3, 0], [10.6, 1.3], [9, 1.75], [7.2, 1.5]], true); c.fillStyle = '#f3ecdf'; c.fill(); D.ink(c, .22, LAPIZ); for (let i = 0; i < 12; i++) { const Y = rr(-1.2, 1.2); line(c, rr(7.4, 9.6), Y, rr(7.2, 8.6), Y * 1.1, .08, 'rgba(60,44,50,.5)'); }
  smooth(c, [[10.7, -.85], [12.4, -.72], [13.6, -.2], [14, .5], [13.3, .42], [12.3, .75], [10.7, .85]], true); c.fillStyle = '#e8ab35'; c.fill(); D.ink(c, .2, LAPIZ); line(c, 11, 0, 13.2, .05, .1, '#8a5a18'); for (const s of [-1, 1]) { D.disc(c, 10.1, s * .98, .27, '#f0c33c', { lw: .1 }); D.disc(c, 10.16, s * .98, .13, LAPIZ, { lw: .03 }); line(c, 9.4, s * 1.42, 10.8, s * .95, .16); }
}
export const cola = c => { for (let i = -4; i <= 4; i++) pluma(c, -5.5, i * .28, PI + i * .13, 10.5 - Math.abs(i) * .35, 2.1, i % 2 ? '#d8cbb4' : '#e9dec9'); };
export function aguila(c, [x, y]) {
  D.reseed(8); at(c, x - 4, y - 5, 200, () => {
    c.save(); c.globalAlpha = .34; c.filter = 'blur(6px)'; c.fillStyle = '#170d28'; at(c, -1.5, -5, 0, () => { for (const s of [-1, 1]) { smooth(c, [[5, s * 1], [8, s * 12], [4, s * 23], [-5, s * 20], [-7, s * 8], [-8, 0]], true); c.fill(); } }); c.restore();
    cola(c); ala(c, -1); ala(c, 1); torso(c);
  });
}
function tone2(h, k) { const v = [1, 3, 5].map(i => max(0, min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k)))); return '#' + v.map(q => q.toString(16).padStart(2, '0')).join(''); }
