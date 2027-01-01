// DETALLE FINO de los mapas con riscos: copas, toldos, tarimas, roca, calles, agua y fachadas.
// Solo dibuja: nada de aquí cambia por dónde se puede andar.
import * as D from './draw.js';
const { rr, rnd, tone, line, box, disc, at, poly, INK } = D, { PI, cos, sin, hypot, max, min, round, floor } = Math;
const uno = l => l[floor(rnd() * l.length)], FRUTA = ['#b8402c', '#e0a83a', '#6d9a3c', '#8d5a8a', '#d8ccb0', '#c9692f'];

// Copa de árbol: cúpula de facetas en tres anillos, más clara hacia la luz (arriba a la izquierda) y con borde de hojas
export function copa(c, r, col) {
  const n = max(9, round(r * 1.1)), g0 = rr(0, 6), luz = (a, k) => .74 + .34 * cos(a + 2.2) * k, pt = (a, R, dx = 0, dy = 0) => [cos(a) * R + dx, sin(a) * R + dy];
  const borde = Array.from({ length: n }, (_, i) => pt(g0 + i / n * 2 * PI, r * rr(.9, 1)));
  c.beginPath(); borde.forEach((p, i) => { const q = borde[(i + 1) % n], a = g0 + (i + .5) / n * 2 * PI, m = pt(a, r * 1.16); i || c.moveTo(...p); c.quadraticCurveTo(...m, ...q); }); c.closePath(); c.fillStyle = tone(col, .5); c.fill(); D.ink(c, min(.55, .2 + r * .03)); c.save(); c.clip();
  for (const [R0, R1, m, sub] of [[1.15, .62, n, 1], [.7, .34, max(6, n - 3), 1.16], [.38, 0, 5, 1.3]]) { const d = -(1.15 - R0) * r * .22, g = rr(0, 6); for (let i = 0; i < m; i++) { const a = g + i / m * 2 * PI, b = g + (i + 1) / m * 2 * PI, k = luz((a + b) / 2, 1) * sub * rr(.93, 1.07); poly(c, [pt(a, R1 * r, d, d), pt(a, R0 * r, d, d), pt((a + b) / 2, R0 * r * 1.07, d, d), pt(b, R0 * r, d, d), pt(b, R1 * r, d, d)]); c.fillStyle = tone(col, k); c.fill(); c.lineWidth = .16; c.strokeStyle = tone(col, .3, .55); c.stroke(); } }
  for (let i = 0; i < r * r * 1.5; i++) { const a = rr(0, 6.28), d = Math.sqrt(rnd()) * r * .98, [x, y] = pt(a, d), l = rr(.4, .95), b = a + rr(-.8, .8), claro = (-x - y) / r > rr(-.7, 1); line(c, x, y, x + cos(b) * l, y + sin(b) * l, .2, claro ? tone(col, 1.34, .6) : tone(col, .3, .55)); } // hojas
  c.restore();
}

// Toldo de tienda: mostrador con género, tela con pliegues y faldón festoneado, postes y vientos
export function toldo(c, w, h, col, kind) {
  if (kind === 3) return D.awning(c, w, h, col, kind); if (h > w) return at(c, 0, 0, 90, () => toldo(c, h, w, col, kind));
  const X = w / 2, Y = h / 2;
  box(c, -X + 1, Y - 1.4, w - 2, 3.5, '#a87743', { hgt: 1, grain: .7, lw: .26 }); for (let x = -X + 2; x < X - 1.6; x += rr(2, 2.9)) { const f = uno(FRUTA); for (let k = 0; k < 6; k++) disc(c, x + rr(-.8, .8), Y + rr(.3, 1.6), rr(.36, .52), f, { lw: .1 }); } // género a la vista
  const faldon = () => { const n = max(4, round(w / 2.6)), p = w / n; c.beginPath(); c.moveTo(-X, -Y); for (let i = 0; i < n; i++) c.quadraticCurveTo(-X + (i + .5) * p, -Y - .9, -X + (i + 1) * p, -Y); c.lineTo(X, Y); for (let i = n - 1; i >= 0; i--) c.quadraticCurveTo(-X + (i + .5) * p, Y + 1.15, -X + i * p, Y); c.closePath(); };
  faldon(); D.shade(c, 1.6); c.fillStyle = col; c.fill(); D.noShade(c); c.save(); faldon(); c.clip();
  if (kind === 2) { const q = [[-X, -Y - 1], [X, -Y - 1], [X, Y + 1], [-X, Y + 1]], k = [1.22, .96, .62, .84]; q.forEach((p, i) => { const s = q[(i + 1) % 4]; poly(c, [p, s, [0, 0]]); c.fillStyle = tone(col, k[i]); c.fill(); for (let j = 1; j < 5; j++) line(c, p[0] + (s[0] - p[0]) * j / 5, p[1] + (s[1] - p[1]) * j / 5, 0, 0, .13, tone(col, .45, .5)); }); q.forEach(p => { line(c, ...p, 0, 0, .34); line(c, p[0] * .96, p[1] * .96, 0, 0, .13, tone(col, 1.45, .8)); }); }
  else {
    if (kind === 1) { const n = max(3, round(w / 2.6)), p = w / n; for (let i = 0; i < n; i++) { c.fillStyle = '#eee2c8'; c.fillRect(-X + i * p, -Y - 1, p / 2, h + 3); line(c, -X + i * p, -Y - 1, -X + i * p, Y + 1.2, .1, 'rgba(50,25,45,.45)'); line(c, -X + (i + .5) * p, -Y - 1, -X + (i + .5) * p, Y + 1.2, .1, 'rgba(50,25,45,.45)'); } }
    const g = c.createLinearGradient(0, -Y - 1, 0, Y + 1); for (const [t, v] of [[0, 'rgba(255,240,205,.12)'], [.3, 'rgba(255,246,220,.5)'], [.42, 'rgba(255,246,220,.1)'], [.5, 'rgba(40,18,48,.1)'], [.84, 'rgba(40,18,48,.42)'], [.86, 'rgba(30,10,40,.68)'], [.9, 'rgba(40,18,48,.3)'], [1, 'rgba(40,18,48,.45)']]) g.addColorStop(t, v); c.fillStyle = g; c.fillRect(-X, -Y - 1.2, w, h + 2.6); // lomo, caída y pliegue del faldón
    for (let i = 0; i < w / 2.4; i++) { const x = rr(-X + .5, X - .5), l = rr(.3, .9); line(c, x, -Y * .2, x + rr(-.5, .5), Y * l, .16, 'rgba(40,16,48,.34)'); line(c, x + .3, -Y * .2, x + .3 + rr(-.4, .4), Y * l * .8, .1, 'rgba(255,245,215,.34)'); }
  }
  c.restore(); faldon(); D.ink(c, .36); if (kind === 2) disc(c, 0, 0, .7, '#e7c98f', { hgt: .7, lw: .2 });
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { line(c, x * X, y * Y, x * (X + 1.9), y * (Y + 1.6), .16, '#d9c8a4'); disc(c, x * (X - .1), y * (Y - .1), .6, '#ecd6ac', { hgt: .6, lw: .18 }); }
}

// Tarima sobre pilotes: canto visto, tablas desiguales con clavos, largueros y barandilla de postes claros
export function tarima(c, x, y, w, h) {
  const v = h > w, L = v ? h : w, A = v ? w : h; at(c, x + w / 2, y + h / 2, v ? 90 : 0, () => {
    c.beginPath(); c.rect(-L / 2, -A / 2, L, A); D.shade(c, 5); c.fillStyle = '#5b3a24'; c.fill(); D.noShade(c);
    for (let X = -L / 2; X < L / 2 - .2;) { const p = min(rr(1.7, 2.4), L / 2 - X), e = rr(-.45, .35); box(c, X, -A / 2 - e * .4, p, A + e, uno(['#a4713f', '#b07c48', '#966537', '#aa7642', '#8c5d33']), { r: .1, lw: .24, grain: 1.1 }); for (const q of [-.36, .36]) disc(c, X + p / 2, A * q, .14, '#4a3527', { lw: .05 }); if (rnd() < .1) { c.fillStyle = 'rgba(40,22,30,.3)'; c.fillRect(X, -A / 2, p, A); } X += p; }
    for (const q of [-.36, .36]) { c.fillStyle = 'rgba(40,20,30,.16)'; c.fillRect(-L / 2, A * q - .5, L, 1); }
    for (const q of [-A / 2, A / 2]) { line(c, -L / 2, q, L / 2, q, .95); line(c, -L / 2, q, L / 2, q, .5, '#c79660'); for (let X = -L / 2, n = max(1, round(L / 9)), i = 0; i <= n; i++) disc(c, X + L * i / n, q, .78, '#f0dcb4', { hgt: .9, lw: .2 }); }
    for (const q of [-L / 2, L / 2]) { line(c, q, -A / 2, q, A / 2, .7); line(c, q, -A / 2, q, A / 2, .35, '#c79660'); } });
}

// Puente o escalera de madera: zancas que sobresalen, peldaños, sombra debajo y pasamanos de cuerda
export function puente(c, l, w) {
  c.beginPath(); c.rect(-l / 2, -w / 2, l, w); D.shade(c, 4.2); c.fillStyle = '#4a2f1f'; c.fill(); D.noShade(c);
  for (let x = -l / 2, i = 0; x < l / 2 - .1; x += 1.9, i++) box(c, x + .12, -w / 2 + .2, min(1.62, l / 2 - x), w - .4 + rr(-.3, .3), uno(['#a9743f', '#b98449', '#98673a', '#8e5f36']), { r: .12, lw: .22, grain: 1, hgt: .3 });
  for (const y of [-w / 2, w / 2]) { box(c, -l / 2 - 1.3, y - .55, l + 2.6, 1.1, '#8a5a33', { lw: .26, grain: .7, hgt: .6 }); const n = max(1, round(l / 6)); for (let i = 0; i < n; i++) { const a = -l / 2 + l * i / n, b = -l / 2 + l * (i + 1) / n; c.beginPath(); c.moveTo(a, y); c.quadraticCurveTo((a + b) / 2, y + (y < 0 ? -1 : 1) * 1.1, b, y); D.ink(c, .42); c.lineWidth = .2; c.strokeStyle = '#e3cfa2'; c.stroke(); } for (let i = 0; i <= n; i++) disc(c, -l / 2 + l * i / n, y, .85, '#f0dcb4', { hgt: .9, lw: .22 }); }
}

// Cubierta de paja de las tarimas del nido
export function paja(c, w, h) {
  box(c, -w / 2 - 1, -h / 2 - 1, w + 2, h + 2, '#6b4728', { hgt: 4, r: .3, grain: .5 }); D.rrect(c, -w / 2, -h / 2, w, h, .6); c.fillStyle = '#b98f46'; c.fill(); c.save(); c.clip();
  for (let f = 0, n = max(3, round(h / 3.4)); f < n; f++) { const y = -h / 2 + h * f / n; c.fillStyle = 'rgba(70,40,24,.34)'; c.fillRect(-w / 2, y, w, .7); for (let i = 0; i < w * 3.2; i++) { const x = rr(-w / 2, w / 2); line(c, x, y + rr(0, 1), x + rr(-.6, .6), y + h / n + rr(-.3, 1), rr(.14, .3), uno(['#d9b566', '#c79d4f', '#a57a38', '#e6c77c', '#8a6330'])); } }
  c.restore(); D.rrect(c, -w / 2, -h / 2, w, h, .6); D.ink(c, .36); for (const q of [-.3, .3]) { line(c, -w / 2 - 1, h * q, w / 2 + 1, h * q, .9); line(c, -w / 2 - 1, h * q, w / 2 + 1, h * q, .5, '#9a6f40'); } for (const a of [-1, 1]) for (const b of [-1, 1]) disc(c, a * (w / 2 + .4), b * (h / 2 + .4), .95, '#f0dcb4', { hgt: 1, lw: .22 });
}

// Roca: grupos de rayas casi horizontales (estratos), grietas quebradas y líquenes. `esRoca` dice dónde se puede dibujar
export function estratos(c, W, H, esRoca) {
  D.reseed(4211); for (let i = 0; i < W * H / 34; i++) { const x = rr(0, W), y = rr(0, H), l = rr(3, 11); if (!esRoca(x, y) || !esRoca(x + l, y) || !esRoca(x - 1, y + 2)) continue; const k = rnd();
    if (k < .62) for (let j = 0, n = 2 + floor(rnd() * 3); j < n; j++) { const a = x + rr(-1.5, 1.5), b = y + j * rr(.8, 1.3), m = l * rr(.5, 1), q = rr(-.9, .9); c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + m / 2, b + q, a + m, b + rr(-.5, .5)); c.lineCap = 'round'; c.lineWidth = rr(.16, .42); c.strokeStyle = 'rgba(20,13,28,.6)'; c.stroke(); if (rnd() < .5) { c.translate(0, .34); c.lineWidth = .13; c.strokeStyle = 'rgba(226,214,206,.2)'; c.stroke(); c.translate(0, -.34); } }
    else if (k < .74) grieta(c, x, y, l, .3, 'rgba(18,12,24,.62)'); else if (k < .86) for (let j = 0; j < 6; j++) { D.blob(c, x + rr(-1.6, 1.6), y + rr(-1.2, 1.2), rr(.3, .9), 6, .3); c.fillStyle = uno(['rgba(120,138,84,.3)', 'rgba(160,150,120,.24)', 'rgba(92,118,66,.34)']); c.fill(); } }
}
function grieta(c, x, y, l, w, col) { let a = rr(0, 6.28); c.beginPath(); c.moveTo(x, y); for (let d = 0; d < l; d += 1.1) { a += rr(-.8, .8); x += cos(a) * 1.1; y += sin(a) * 1.1; c.lineTo(x, y); } c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'miter'; c.stroke(); }

// Calles: penumbra en los bordes, losas sueltas más claras u oscuras, grietas, charcos y musgo entre juntas
export function calles(c, paving, S, W, H) {
  D.reseed(977); c.save(); c.beginPath(); for (const p of paving) { p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); } c.clip('evenodd');
  for (const [lw, a] of [[11, .07], [7, .08], [3.6, .12]]) for (const p of paving) { poly(c, p); c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = `rgba(52,34,66,${a})`; c.stroke(); }
  const n = W * H; for (let i = 0; i < n / 46; i++) { const x = rr(0, W), y = round(rr(0, H) / 1.45) * 1.45, w = rr(1.8, 3.4), k = rnd(); D.rrect(c, x, y, w, 1.3, .3); c.fillStyle = k < .5 ? 'rgba(255,246,226,.24)' : k < .85 ? 'rgba(74,54,82,.2)' : 'rgba(150,112,84,.24)'; c.fill(); if (k < .3) D.ink(c, .13, 'rgba(40,28,44,.6)'); }
  for (let i = 0; i < n / 420; i++) grieta(c, rr(0, W), rr(0, H), rr(2.5, 7), .18, 'rgba(44,30,46,.62)');
  for (let i = 0; i < n / 1700; i++) { const x = rr(0, W), y = rr(0, H); for (let j = 0; j < 9; j++) line(c, x + rr(-2, 2), y + rr(-1.5, 1.5), x + rr(-2, 2), y + rr(-1.5, 1.5), .2, uno(['rgba(104,134,64,.6)', 'rgba(82,112,54,.6)'])); }
  for (let i = 0; i < n / 9000; i++) { const x = rr(0, W), y = rr(0, H), r = rr(1.6, 3.4); D.blob(c, x, y, r, 9, .3, .6); c.fillStyle = 'rgba(74,92,112,.42)'; c.fill(); D.ink(c, .14, 'rgba(40,40,60,.5)'); c.beginPath(); c.ellipse(x - r * .25, y - r * .18, r * .42, r * .13, -.2, 0, 7); c.fillStyle = 'rgba(232,240,246,.5)'; c.fill(); }
  c.restore();
}

// Cascada: poza en el borde, cortina que se ensancha, espuma en los saltos y bruma al pie
export function cascada(c, x, y, H) {
  D.reseed(61); const y1 = min(H - 22, y + 96), an = v => 2.1 + 3.4 * ((v - y) / (y1 - y)), cx = v => x + sin(v * .06) * 1.5, L = [], R = []; for (let v = y; v <= y1; v += 3) { L.push([cx(v) - an(v) + rr(-.3, .3), v]); R.push([cx(v) + an(v) + rr(-.3, .3), v]); }
  const poza = (X, Y, r) => { D.blob(c, X, Y, r, 15, .16, .66); c.fillStyle = '#2f586e'; D.shade(c, .6); c.fill(); D.noShade(c); D.ink(c, .5); for (const [k, col] of [[.84, '#3f7890'], [.62, '#5b9ab0'], [.36, '#8cc0d0']]) { D.blob(c, X, Y - r * .05, r * k, 13, .14, .62); c.fillStyle = col; c.fill(); } for (let i = 0; i < 9; i++) { const k = rr(.35, .85), a = rr(0, 6.28); c.beginPath(); c.ellipse(X, Y, r * k, r * k * .62, 0, a, a + rr(.4, 1.2)); c.lineWidth = .22; c.strokeStyle = 'rgba(232,246,250,.7)'; c.stroke(); } for (let i = 0, n = round(r * 1.7); i < n; i++) { const a = i / n * 6.283 + rr(-.1, .1), q = r * rr(1, 1.12); D.blob(c, X + cos(a) * q, Y + sin(a) * q * .68, rr(.9, 2.1), 7, .2, .85); D.shade(c, .8); c.fillStyle = tone('#857c78', rr(.7, 1.1)); c.fill(); D.noShade(c); D.ink(c, .24); } };
  poza(cx(y1), y1 + 2, 15); D.blob(c, x, y - 2, 6.5, 12, .16, .62); c.fillStyle = '#3c6a80'; c.fill(); D.ink(c, .4); D.blob(c, x - .6, y - 2.4, 4.3, 10, .2, .5); c.fillStyle = '#6fa6ba'; c.fill();
  const forma = [...L, ...R.reverse()]; poly(c, forma); c.fillStyle = 'rgba(20,20,40,.5)'; c.save(); c.translate(1.4, 1); c.fill(); c.restore(); const g = c.createLinearGradient(0, y, 0, y1); g.addColorStop(0, '#4d8ba3'); g.addColorStop(.5, '#79b1c5'); g.addColorStop(1, 'rgba(190,222,232,.55)'); poly(c, forma); c.fillStyle = g; c.fill(); c.save(); c.clip();
  for (let i = 0; i < 260; i++) { const v = rr(y, y1), u = rr(-1, 1), l = rr(3, 12); line(c, cx(v) + u * an(v), v, cx(v + l) + u * an(v + l), v + l, rr(.14, .55), uno(['#e9f6fa', '#b9dce7', '#8fc2d3', '#3f7890', '#ffffff'])); } c.restore();
  for (const t of [.3, .62, 1]) { const v = y + (y1 - y) * t; for (let i = 0; i < 14 + t * 34; i++) { const e = rr(-1, 1); c.beginPath(); c.arc(cx(v) + e * an(v) * 1.2, v + rr(-1.6, 1.6) + (1 - e * e) * (1 + 3 * t), rr(.2, .5 + t * .75), 0, 7); c.fillStyle = `rgba(244,251,253,${rr(.25, .7)})`; c.fill(); } }
  const b = c.createRadialGradient(x, y1, 1, x, y1, 26); b.addColorStop(0, 'rgba(236,244,250,.75)'); b.addColorStop(1, 'rgba(236,244,250,0)'); c.fillStyle = b; c.fillRect(x - 26, y1 - 26, 52, 52);
}

// Camino de tierra: rodadas de carro, manchas, guijarros y matas en el borde
export function tierra(c, dirt) {
  D.reseed(313); for (const p of dirt) { const xs = p.map(q => q[0]), ys = p.map(q => q[1]), [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)], A = (x1 - x0) * (y1 - y0), largo = y1 - y0 > x1 - x0;
    for (let i = 0; i < p.length * 2; i++) { const j = floor(rnd() * p.length), [a, b] = [p[j], p[(j + 1) % p.length]], u = rnd(), x = a[0] + (b[0] - a[0]) * u + rr(-2, 2), y = a[1] + (b[1] - a[1]) * u + rr(-2, 2); if (rnd() < .5) { D.blob(c, x, y, rr(.7, 1.9), 7, .2, .85); D.shade(c, .7); c.fillStyle = tone('#8f8279', rr(.7, 1.1)); c.fill(); D.noShade(c); D.ink(c, .22); } else for (let k = 0; k < 7; k++) line(c, x + rr(-1, 1), y, x + rr(-1.8, 1.8), y - rr(.6, 2.2), .2, tone('#6b8f3c', rr(.7, 1.15))); }
    c.save(); poly(c, p); c.clip(); for (let i = 0; i < A / 60; i++) { D.blob(c, rr(x0, x1), rr(y0, y1), rr(1.5, 5), 9, .3, .7); c.fillStyle = rnd() < .5 ? 'rgba(70,50,46,.14)' : 'rgba(226,206,170,.13)'; c.fill(); }
    for (let i = 0; i < A / 26; i++) { const x = rr(x0, x1), y = rr(y0, y1), l = rr(2, 7); largo ? line(c, x, y, x + rr(-.6, .6), y + l, rr(.14, .34), 'rgba(58,40,40,.34)') : line(c, x, y, x + l, y + rr(-.6, .6), rr(.14, .34), 'rgba(58,40,40,.34)'); } for (let i = 0; i < A / 90; i++) { D.blob(c, rr(x0, x1), rr(y0, y1), rr(.3, .8), 6, .2); c.fillStyle = tone('#9c8f84', rr(.75, 1.15)); c.fill(); D.ink(c, .14); } c.restore(); }
}

// Fachadas (en el marco local de la casa). `zocalo` va debajo del suelo; `ventanas`, encima de los muros
export function zocalo(c, walls, T) { c.save(); c.translate(.55, .75); c.beginPath(); for (const { ext, l } of walls) if (ext) { c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); } c.lineCap = 'square'; c.lineJoin = 'miter'; for (const [lw, col] of [[T + 2.9, INK], [T + 2.3, '#6f6468'], [T + 1.5, '#554a52']]) { c.lineWidth = lw; c.strokeStyle = col; c.stroke(); } c.restore(); }
export function ventanas(c, walls, doors, dentro, T) {
  const esquinas = new Map(); for (const { ext, l } of walls) { if (!ext) continue; const v = l[0] === l[2], largo = hypot(l[2] - l[0], l[3] - l[1]); for (const q of [[l[0], l[1]], [l[2], l[3]]]) if (doors.every(d => hypot(d[0] - q[0], d[1] - q[1]) > (d[3] || 7) / 2 + 1)) esquinas.set(q.join(), q); if (largo < 11) continue;
    const n = max(1, floor(largo / 17)); for (let i = 0; i < n; i++) { const t = largo * (i + .5) / n, x = v ? l[0] : l[0] + t, y = v ? l[1] + t : l[1], s = v ? (dentro(x + 2, y) ? 1 : -1) : dentro(x, y + 2) ? 1 : -1; at(c, x, y, v ? (s > 0 ? -90 : 90) : s > 0 ? 0 : 180, () => { // +y mira adentro
      const g = c.createLinearGradient(0, 1, 0, 12); g.addColorStop(0, 'rgba(255,240,196,.3)'); g.addColorStop(1, 'rgba(255,240,196,0)'); poly(c, [[-2, T / 2], [2, T / 2], [4.4, 12], [-4.4, 12]]); c.fillStyle = g; c.fill(); // claridad que entra
      box(c, -2.9, -T / 2 - .45, 5.8, T + .7, '#7c5433', { lw: .24, r: .15 }); c.fillStyle = '#a9cbd6'; c.fillRect(-2.2, -T / 2 + .1, 4.4, T - .4); c.fillStyle = 'rgba(255,255,255,.55)'; poly(c, [[-1.9, T / 2 - .4], [-1, -T / 2 + .2], [-.3, -T / 2 + .2], [-1.2, T / 2 - .4]]); c.fill(); line(c, 0, -T / 2 - .1, 0, T / 2, .3, '#7c5433'); for (const q of [-1, 1]) box(c, q * 3.9 - .9, -T / 2 - 1.1, 1.8, 1, '#5f7a5a', { lw: .18, r: .1, hgt: .4 }); }); } } // contraventanas abiertas hacia fuera
  for (const [x, y] of esquinas.values()) box(c, x - T * .62, y - T * .62, T * 1.24, T * 1.24, '#dcc79c', { lw: .3, r: .2, hgt: .5 });
}
