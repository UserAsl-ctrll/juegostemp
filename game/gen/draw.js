// Pinceles: cada objeto se dibuja en código, con línea de tinta y luz desde arriba-izquierda.
export const INK = '#1b1318';
let seed = 7;
export const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const reseed = s => { seed = s; };
export const rr = (a, b) => a + (b - a) * rnd();
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// tono: k>1 aclara hacia crema cálido, k<1 oscurece hacia violeta
export const tone = (h, k, a = 1) => { const c = hex(h), t = k > 1 ? [255, 240, 205] : [30, 16, 40], m = k > 1 ? Math.min(1, k - 1) : 1 - k; return `rgba(${c.map((v, i) => Math.round(v + (t[i] - v) * m)).join()},${a})`; };
const hx = (h, k) => '#' + hex(h).map((v, i) => Math.max(0, Math.min(255, Math.round(v + ((k > 1 ? [255, 240, 205] : [30, 16, 40])[i] - v) * Math.abs(k - 1)))).toString(16).padStart(2, '0')).join('');
export let S = 10; export const setScale = s => { S = s; };
export const LW = .32;

export function rrect(c, x, y, w, h, r = .3) { c.beginPath(); w = Math.max(.02, w); h = Math.max(.02, h); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }
export function ink(c, lw = LW, col = INK) { c.lineWidth = lw; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
export function shade(c, h) { c.shadowColor = 'rgba(28,16,48,.62)'; c.shadowBlur = .55 * S; c.shadowOffsetX = h * .8 * S; c.shadowOffsetY = h * .65 * S; }
export function noShade(c) { c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0; }
export const line = (c, x1, y1, x2, y2, lw = .15, col = INK) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); };
// caja con volumen: sombra proyectada, canto iluminado y canto oscuro
export function box(c, x, y, w, h, col, { r = .35, hgt = 0, lw = LW, grain = 0 } = {}) {
  rrect(c, x, y, w, h, r); if (hgt) shade(c, hgt); c.fillStyle = col; c.fill(); noShade(c);
  c.save(); rrect(c, x, y, w, h, r); c.clip();
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, tone(col, 1.16)); g.addColorStop(.55, col); g.addColorStop(1, tone(col, .78)); c.fillStyle = g; c.fillRect(x, y, w, h);
  if (grain) { const v = h > w; for (let i = 0; i < (w * h) * grain; i++) { const a = rr(0, v ? w : h), b = rr(0, v ? h : w), l = rr(.6, 2.6); v ? line(c, x + a, y + b, x + a + rr(-.1, .1), y + b + l, .09, tone(col, rnd() < .6 ? .6 : 1.3, .55)) : line(c, x + b, y + a, x + b + l, y + a + rr(-.1, .1), .09, tone(col, rnd() < .6 ? .6 : 1.3, .55)); } }
  c.restore(); rrect(c, x, y, w, h, r); ink(c, lw);
  rrect(c, x + lw * .9, y + lw * .9, w - lw * 1.8, h - lw * 1.8, r * .7); c.lineWidth = .12; c.strokeStyle = tone(col, 1.35, .5); c.stroke();
}
export function disc(c, x, y, r, col, { hgt = 0, lw = LW } = {}) {
  c.beginPath(); c.arc(x, y, r, 0, 7); if (hgt) shade(c, hgt); c.fillStyle = col; c.fill(); noShade(c);
  const g = c.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r); g.addColorStop(0, tone(col, 1.25)); g.addColorStop(.6, col); g.addColorStop(1, tone(col, .7)); c.fillStyle = g; c.fill(); ink(c, lw);
}
export function blob(c, x, y, r, n = 9, j = .18, sy = 1) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = r * rr(1 - j, 1 + j); p.push([x + Math.cos(a) * k, y + Math.sin(a) * k * sy]); } smooth(c, p, true); }
export function smooth(c, p, closed) { c.beginPath(); const n = p.length; if (closed) { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let s = m(p[n - 1], p[0]); c.moveTo(...s); for (let i = 0; i < n; i++) c.quadraticCurveTo(...p[i], ...m(p[i], p[(i + 1) % n])); c.closePath(); } else { c.moveTo(...p[0]); for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[n - 1]); } }
export const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); };
export const at = (c, x, y, deg, f) => { c.save(); c.translate(x, y); c.rotate(deg * Math.PI / 180); f(); c.restore(); };

// --- Suelos ---------------------------------------------------------------------
export function planks(c, x, y, w, h, col, dir = 'h', pw = 2.3) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = col; c.fillRect(x, y, w, h);
  const v = dir === 'v', L = v ? h : w, N = v ? w : h, R = (a, b, la, lb) => v ? c.fillRect(x + b, y + a, lb, la) : c.fillRect(x + a, y + b, la, lb);
  for (let b = 0; b < N; b += pw) {
    let a = -rr(0, 8);
    while (a < L) { const l = rr(9, 19); c.fillStyle = tone(col, rr(.82, 1.14)); R(a, b, l, pw);
      for (let i = 0; i < l * .7; i++) { c.fillStyle = tone(col, rnd() < .65 ? .62 : 1.28, .38); R(a + rr(0, l), b + rr(.15, pw - .2), rr(.8, 3.4), .1); }
      if (rnd() < .2) { c.fillStyle = tone(col, .5, .5); R(a + rr(1, l - 1), b + pw * .45, .55, .35); }
      c.fillStyle = tone(col, .28, .9); R(a + l - .1, b, .2, pw); c.fillStyle = tone(col, .2, .8); R(a + .35, b + .35, .22, .22); R(a + .35, b + pw - .65, .22, .22); R(a + l - .7, b + .35, .22, .22); R(a + l - .7, b + pw - .65, .22, .22); a += l; }
    c.fillStyle = tone(col, .25, .85); R(0, b + pw - .12, L, .2); c.fillStyle = tone(col, 1.3, .22); R(0, b + .08, L, .14);
  } c.restore();
}
// tarima de adarve: cada tabla cruza de lado a lado, con huecos negros y puntas desiguales
export function boards(c, x, y, w, h, col, pw = 1.9) { // las tablas van en vertical (eje y)
  c.fillStyle = tone(col, .2); c.fillRect(x, y, w, h);
  for (let a = x; a < x + w; a += pw) { const k = rr(.7, 1.16), t = rr(0, .35), b = rr(0, .35), v = pw - .24; c.fillStyle = tone(col, k); c.fillRect(a, y + t, v, h - t - b); c.fillStyle = tone(col, k * 1.22, .5); c.fillRect(a, y + t, .2, h - t - b); c.fillStyle = tone(col, .4, .5); c.fillRect(a + v - .25, y + t, .25, h - t - b);
    for (let i = 0; i < h * .55; i++) { c.fillStyle = tone(col, rnd() < .7 ? .5 : 1.35, .4); c.fillRect(a + rr(.15, v - .2), y + rr(0, h - 2), .1, rr(.8, 3.2)); }
    c.fillStyle = tone(col, .15, .8); for (const n of [y + .9, y + h - 1.15]) { c.fillRect(a + .35, n, .24, .24); c.fillRect(a + v - .6, n, .24, .24); } }
}
export function bricks(c, x0, y0, x1, y1, col, { rh = 2, wmin = 2.2, wmax = 4, jit = .1, gap = .22, junta = .68 } = {}) { // pinta adoquines en el rectángulo (usar con clip)
  c.fillStyle = tone(col, junta); c.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let y = y0; y < y1; y += rh) { let x = x0 - rr(0, wmax); while (x < x1) { const w = rr(wmin, wmax), k = rr(.9 - jit, 1.06 + jit); rrect(c, x, y, w - gap, rh - gap, .35); c.fillStyle = tone(col, k); c.fill(); if (rnd() < .5) { c.fillStyle = tone(col, 1.3, .3); c.fillRect(x + .3, y + .15, w - 1, .16); } if (rnd() < .12) line(c, x + rr(.3, w - .6), y + .3, x + rr(.3, w - .6), y + rh - .5, .09, tone(col, .45, .7)); x += w; } }
}
// --- Objetos: dibujados mirando "hacia abajo" (la espalda, -y, contra la pared) ------------
const WOOD = '#8f5f35', DWOOD = '#68412a', LWOOD = '#b98650', IRON = '#70707c', STONE = '#a39a92', CREAM = '#eadcc0';
const pick = a => a[Math.floor(rnd() * a.length)];
const chair = (c, a, d) => { c.save(); c.rotate(a); disc(c, d, 0, 1.25, WOOD, { hgt: .6 }); box(c, d + .8, -1.1, .55, 2.2, DWOOD, { r: .2 }); c.restore(); };
const mug = (c, x, y) => { disc(c, x, y, .42, '#caa05a', { lw: .15 }); disc(c, x, y, .22, '#f3ead8', { lw: .05 }); };
const plate = (c, x, y) => { disc(c, x, y, .75, CREAM, { lw: .14 }); disc(c, x, y, .36, pick(['#a8532b', '#c98b3a', '#6d8f3a']), { lw: .08 }); };
const book = (c, x, y, w, h) => { c.fillStyle = pick(['#8d2f2f', '#2f5c6d', '#4b6a33', '#a47a33', '#5a3d6b', '#b9a684']); c.fillRect(x, y, w, h); c.lineWidth = .1; c.strokeStyle = INK; c.strokeRect(x, y, w, h); };
export const size = { fur: [9, 6.5], armchair: [4.4, 4.4], baul: [6.4, 4], firepit: [13, 13], cabinet: [9, 3], squaretable: [9, 9], bed: [9, 14], bigbed: [14, 15], roundtable: [11, 11], hearth: [13, 6], tub: [7, 11], barrel: [3.6, 3.6], crate: [4.4, 4.4], chest: [5.4, 3.4], shelf: [10, 2.8], bookcase: [11, 3], counter: [14, 3.6], wardrobe: [7, 3.6], night: [3, 3], sacks: [6, 4], desk: [11, 6], longtable: [9, 30], bartable: [5, 20], sofa: [11, 4.4], plant: [4, 4], rug: [12, 9], forgefire: [16, 7], anvil: [6, 4], rack: [9, 2.6], oven: [11, 6], keg: [5, 6], workbench: [12, 4.5], stagerug: [26, 20], candle: [2, 2], harp: [6, 4], bucket: [2.4, 2.4], cauldron: [5, 5], grind: [4, 5], logs: [13, 6], statue: [9, 9], armor: [3.4, 3.4], flowerpot: [3, 3], peldanos: [15, 9], tarima: [31, 21], seto: [12, 3.4], mesa: [11, 9], piano: [11, 5] };
export const flat = new Set(['rug', 'stagerug', 'fur', 'peldanos', 'tarima']); // no bloquean el paso
export const P = {
  bed(c, o = {}) { const k = o.col || pick(['#8a3a34', '#6f8a55', '#7d9aa0', '#b5a684', '#4f8288', '#9c7a4a', '#6f7f4e', '#8f9aa0']);
    box(c, -4.4, -6.9, 8.8, 13.8, DWOOD, { hgt: 1.3 }); box(c, -3.9, -6.2, 7.8, 12.6, '#e9dcc2', { r: .8 }); box(c, -3.1, -5.8, 6.2, 3, '#fbf3e0', { r: 1.1, lw: .2 }); line(c, -1.6, -5, 1.4, -4.6, .12, '#c9b896');
    c.save(); rrect(c, -4, -2.1, 8, 8.4, .7); shade(c, .3); c.fillStyle = k; c.fill(); noShade(c); c.clip(); const g = c.createLinearGradient(-4, -2, 4, 6); g.addColorStop(0, tone(k, 1.22)); g.addColorStop(1, tone(k, .72)); c.fillStyle = g; c.fillRect(-4, -3, 8, 10);
    c.fillStyle = tone(k, 1.4, .8); c.fillRect(-4, -2.1, 8, 1.3); for (let i = 0; i < 6; i++) { const x = rr(-3.4, 3); c.beginPath(); c.moveTo(x, rr(-.5, 1)); c.quadraticCurveTo(x + rr(-1, 1), 3, x + rr(-.8, .8), 6); ink(c, .14, tone(k, .5, .8)); } if (rnd() < .4) for (let y = .6; y < 6; y += 1.9) { c.fillStyle = tone(k, 1.35, .35); c.fillRect(-4, y, 8, .5); }
    c.restore(); rrect(c, -4, -2.1, 8, 8.4, .7); ink(c, .24); },
  bigbed(c) { const k = pick(['#8f9094', '#8a3a34']); box(c, -6.9, -7.3, 13.8, 14.6, DWOOD, { hgt: 1.5 }); box(c, -6.2, -6.5, 12.4, 13.2, '#efe3ca', { r: .8 }); box(c, -5.6, -6, 5.2, 3, '#fff6e2', { r: 1, lw: .2 }); box(c, .4, -6, 5.2, 3, '#fff6e2', { r: 1, lw: .2 }); box(c, -6.3, -2.2, 12.6, 9, k, { r: .7 }); c.fillStyle = tone(k, 1.4, .8); c.fillRect(-6, -2, 12, 1.5); for (let i = 0; i < 8; i++) { const x = rr(-5.5, 5); line(c, x, 0, x + rr(-1, 1), 6.2, .13, tone(k, .5, .7)); } },
  roundtable(c) { const a = rr(0, 6.28), n = pick([3, 4, 4, 5]); for (let i = 0; i < n; i++) chair(c, a + i / n * 6.283 + rr(-.15, .15), 4.3); disc(c, 0, 0, 3.1, LWOOD, { hgt: 1.1 }); c.save(); c.beginPath(); c.arc(0, 0, 2.9, 0, 7); c.clip(); for (let y = -2.6; y < 3; y += 1.15) line(c, -3, y, 3, y, .13, tone(LWOOD, .55, .8)); c.restore(); for (let i = 0; i < 4; i++) { const b = rr(0, 6.28), d = rr(.9, 2); rnd() < .5 ? mug(c, Math.cos(b) * d, Math.sin(b) * d) : plate(c, Math.cos(b) * d, Math.sin(b) * d); } disc(c, 0, 0, .35, '#ffd873', { lw: .12 }); },
  hearth(c) { // media luna de piedra con fuego
    c.beginPath(); c.arc(0, -2.6, 5.8, 0, Math.PI); c.closePath(); c.fillStyle = '#cbbda8'; c.fill(); ink(c, .22); for (let i = 1; i < 7; i++) { const a = i / 7 * Math.PI; line(c, Math.cos(a) * 3.2, -2.6 + Math.sin(a) * 3.2, Math.cos(a) * 5.7, -2.6 + Math.sin(a) * 5.7, .18, '#75685c'); } c.beginPath(); c.arc(0, -2.6, 3.3, 0, Math.PI); ink(c, .2, '#75685c');
    box(c, -5.6, -3.4, 11.2, 2.6, STONE, { hgt: 1.2 }); for (let x = -4; x < 5; x += 2) line(c, x, -3.2, x, -1, .16, '#5d5560'); box(c, -3, -3.2, 6, 3, '#2a1a18', { r: .4 }); fire(c, 0, -1.7, 1.9); },
  oven(c) { box(c, -5.2, -3, 10.4, 5.2, STONE, { hgt: 1.3 }); for (let i = 0; i < 9; i++) box(c, rr(-5, 3.5), rr(-2.9, 1), 1.5, 1, hx(STONE, rr(.8, 1.12)), { lw: .12 }); box(c, -2.2, -1.5, 4.4, 3.6, '#2a1a18', { r: 1 }); fire(c, 0, .2, 1.5); disc(c, 3.7, -.8, 1.1, IRON); },
  forgefire(c) { box(c, -7.8, -3.3, 15.6, 6.4, '#7d736f', { hgt: 1.5 }); for (let i = 0; i < 16; i++) { c.save(); c.translate(rr(-7, 6), rr(-3, 2)); box(c, 0, 0, 1.6, 1, '#8d8480', { lw: .12 }); c.restore(); } box(c, -5.5, -2.1, 11, 4, '#2b1715', { r: .8 }); fire(c, -2.6, 0, 1.8); fire(c, .4, .2, 2.1); fire(c, 3.2, 0, 1.6); },
  tub(c) { box(c, -3.2, -5, 6.4, 10, '#8a6a4a', { hgt: 1.3, r: 2.6 }); box(c, -2.5, -4.2, 5, 8.4, '#4f9db0', { r: 2.1, lw: .2 }); c.beginPath(); c.ellipse(-.6, -1.4, 1.1, .7, .4, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); blob(c, .8, 1.8, .9, 7); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); },
  barrel(c) { disc(c, 0, 0, 1.75, WOOD, { hgt: 1.3 }); c.beginPath(); c.arc(0, 0, 1.4, 0, 7); ink(c, .25, '#4b4650'); for (let x = -1; x < 1.2; x += .6) line(c, x, -1.1, x, 1.1, .1, '#3d2416'); },
  keg(c) { box(c, -2.3, -2.8, 4.6, 5.6, WOOD, { hgt: 1.4, r: 1.1, grain: 1 }); for (const y of [-1.9, 1.5]) { c.fillStyle = '#4b4650'; c.fillRect(-2.25, y, 4.5, .5); } disc(c, 0, 2.7, .35, '#c9a24a', { lw: .1 }); },
  crate(c, o) { const k = pick([WOOD, LWOOD, '#a0754a']); box(c, -2, -2, 4, 4, k, { hgt: 1.2, r: .15 }); for (let i = -1; i < 2; i++) line(c, -1.8, i, 1.8, i, .12, tone(k, .4)); box(c, -2, -2, .8, 4, k, { r: .1, lw: .15 }); box(c, 1.2, -2, .8, 4, k, { r: .1, lw: .15 }); if (rnd() < .4) { for (let i = 0; i < 6; i++) disc(c, rr(-1, 1), rr(-1.2, 1.2), .55, pick(['#b8402c', '#d8a53a', '#6d9a3c']), { lw: .1 }); } },
  chest(c) { box(c, -2.6, -1.6, 5.2, 3.2, '#9a6230', { hgt: 1, r: .4, grain: .7 }); c.fillStyle = '#d8b04a'; c.fillRect(-1.9, -1.55, .5, 3.1); c.fillRect(1.4, -1.55, .5, 3.1); box(c, -.5, .7, 1, 1, '#f0c95a', { lw: .14 }); },
  shelf(c) { box(c, -4.9, -1.3, 9.8, 2.5, DWOOD, { hgt: 1 }); for (let x = -4.3; x < 4; x += rr(1.1, 1.6)) rnd() < .6 ? disc(c, x + .4, 0, rr(.35, .6), pick(['#3f8f93', '#c98b3a', '#a8432b', '#d8ccb0', '#6d8f3a']), { lw: .12 }) : box(c, x, -.6, .9, 1.1, pick([LWOOD, '#b0a090', '#8d2f2f']), { lw: .12 }); },
  bookcase(c) { box(c, -5.4, -1.4, 10.8, 2.7, DWOOD, { hgt: 1.3 }); for (let x = -4.9; x < 4.7;) { const w = rr(.35, .7); book(c, x, -.9, w, rr(1.3, 1.8)); x += w + .04; } },
  counter(c) { box(c, -6.9, -1.7, 13.8, 3.3, LWOOD, { hgt: 1.1, grain: .9 }); plate(c, rr(-5, -3), 0); mug(c, rr(-1, 1), .3); plate(c, rr(3, 5), -.1); if (rnd() < .6) { c.beginPath(); c.ellipse(rr(1.4, 2.4), 0, .9, .55, .3, 0, 7); c.fillStyle = '#d29a4c'; c.fill(); ink(c, .15); } },
  workbench(c) { box(c, -5.9, -2.1, 11.8, 4.1, WOOD, { hgt: 1.2, grain: 1 }); line(c, -4.5, -.5, -1, .4, .5, '#8f8f9b'); line(c, -4.9, -.7, -4, -.3, .9, '#5b3a22'); line(c, 1, 1, 4, -.8, .35, '#a8a8b4'); disc(c, 4.5, .7, .6, IRON, { lw: .14 }); },
  wardrobe(c) { box(c, -3.4, -1.7, 6.8, 3.3, '#74492b', { hgt: 1.5, grain: 1 }); line(c, 0, -1.6, 0, 1.5, .2); disc(c, -.5, .9, .2, '#d8b04a', { lw: .08 }); disc(c, .5, .9, .2, '#d8b04a', { lw: .08 }); },
  night(c) { box(c, -1.4, -1.4, 2.8, 2.8, WOOD, { hgt: .8 }); disc(c, 0, 0, .55, '#ffdf8a', { lw: .12 }); },
  candle(c) { disc(c, 0, 0, .8, '#c9a24a', { hgt: .5 }); disc(c, 0, 0, .35, '#fff0b0', { lw: .08 }); },
  sacks(c) { for (const [x, y, r] of [[-1.5, .2, 1.6], [1.4, .5, 1.5], [.1, -.9, 1.5]]) { blob(c, x, y, r, 8, .1); shade(c, .8); c.fillStyle = '#c3a271'; c.fill(); noShade(c); ink(c, .24); line(c, x - .4, y - .5, x + .3, y - .1, .2, '#7d5c34'); } },
  desk(c) { box(c, -5.3, -2.3, 10.6, 4.3, '#7d4a2a', { hgt: 1.2, grain: .8 }); for (let i = 0; i < 3; i++) { c.save(); c.translate(rr(-3.5, 3), rr(-.9, .7)); c.rotate(rr(-.5, .5)); c.fillStyle = '#f3e8cc'; c.fillRect(-.9, -.6, 1.8, 1.3); c.lineWidth = .12; c.strokeStyle = INK; c.strokeRect(-.9, -.6, 1.8, 1.3); for (let k = 0; k < 3; k++) line(c, -.6, -.3 + k * .3, .5, -.3 + k * .3, .07, '#6b5a48'); c.restore(); } disc(c, 4.3, -1.3, .5, '#ffdf8a', { lw: .12 }); disc(c, 0, 3.4, 1.35, '#8d2f2f', { hgt: .6 }); },
  longtable(c) { for (let y = -11; y < 13; y += 4.4) { c.save(); c.translate(0, y); chair(c, 0, 4.6); chair(c, Math.PI, 4.6); c.restore(); } box(c, -3, -14, 6, 28, WOOD, { hgt: 1.2, r: 1, grain: .8 }); c.fillStyle = '#7f8a8a'; c.fillRect(-1, -13.5, 2, 27); c.lineWidth = .15; c.strokeStyle = INK; c.strokeRect(-1, -13.5, 2, 27); for (let y = -11; y < 13; y += 4.4) { plate(c, -2, y); plate(c, 2, y); mug(c, -1.9, y + 1.5); mug(c, 1.9, y - 1.5); } for (const y of [-7, 0, 7]) disc(c, 0, y, .55, '#ffdf8a', { lw: .14 }); },
  bartable(c) { box(c, -2, -9.8, 4, 19.6, '#7a4a28', { hgt: 1.3, grain: 1 }); for (let y = -8; y < 9; y += 2.6) rnd() < .6 ? mug(c, rr(-1, 1), y) : plate(c, rr(-.7, .7), y); for (let y = -8; y < 9; y += 4) disc(c, -4, y, 1.1, WOOD, { hgt: .6 }); },
  sofa(c) { box(c, -5.3, -2, 10.6, 4, '#d9cba8', { hgt: 1, r: 1.1 }); box(c, -5.3, -2, 10.6, 1.2, '#b9a67c', { r: .6, lw: .2 }); line(c, 0, -.8, 0, 1.8, .16); disc(c, -3.6, .5, .8, '#a8342f', { lw: .15 }); disc(c, 3.6, .5, .8, '#3f8f93', { lw: .15 }); },
  plant(c) { disc(c, 0, 0, 1.3, '#a8623c', { hgt: .8 }); for (let i = 0; i < 9; i++) { const a = i * .7 + rr(0, .3); c.beginPath(); c.ellipse(Math.cos(a) * 1.1, Math.sin(a) * 1.1, 1.05, .45, a, 0, 7); c.fillStyle = tone('#4d8f3a', rr(.8, 1.25)); c.fill(); ink(c, .13); } },
  rug(c, o = {}) { const w = o.w || 11, h = o.h || 8, k = o.col || pick(['#7c6841', '#6c6c48', '#87693f', '#66705e', '#7d5542', '#596c70']); c.save(); rrect(c, -w / 2, -h / 2, w, h, .3); c.fillStyle = k; c.fill(); ink(c, .2); c.clip(); for (let i = 0; i < 2; i++) { rrect(c, -w / 2 + .7 + i * 1.1, -h / 2 + .7 + i * 1.1, w - 1.4 - i * 2.2, h - 1.4 - i * 2.2, .2); ink(c, .3, tone(k, i ? 1.35 : .6, .7)); } for (let x = -w / 2 + 2.6; x < w / 2 - 2; x += 1.8) { at(c, x, 0, 45, () => { c.fillStyle = tone(k, 1.35, .6); c.fillRect(-.45, -.45, .9, .9); }); } for (let i = 0; i < w * 3; i++) { c.fillStyle = tone(k, rnd() < .5 ? .6 : 1.3, .25); c.fillRect(rr(-w / 2, w / 2), rr(-h / 2, h / 2), rr(.4, 1.4), .12); } c.restore(); for (let y = -h / 2 + .2; y < h / 2; y += .5) { line(c, -w / 2, y, -w / 2 - .5, y, .12, '#d8c8a0'); line(c, w / 2, y, w / 2 + .5, y, .12, '#d8c8a0'); } },
  anvil(c) { disc(c, 0, 0, 2.1, DWOOD, { hgt: .9 }); c.beginPath(); c.moveTo(-2.8, 0); c.lineTo(-1, -.9); c.lineTo(2, -.9); c.lineTo(2, .9); c.lineTo(-1, .9); c.closePath(); shade(c, .6); c.fillStyle = '#5d5f6c'; c.fill(); noShade(c); ink(c); line(c, -1, -.5, 1.7, -.5, .25, '#a9abb8'); },
  rack(c) { box(c, -4.4, -1, 8.8, 1.8, DWOOD, { hgt: 1 }); for (let x = -3.6; x < 4; x += 1.45) { line(c, x, -.9, x + .2, 1.7, .55, INK); line(c, x, -.9, x + .2, 1.7, .32, '#c3c6d2'); line(c, x - .5, -.5, x + .5, -.5, .35, '#c9a24a'); } },
  armor(c) { disc(c, 0, 0, 1.5, '#8d909e', { hgt: 1.2 }); disc(c, 0, .1, .8, '#b6b9c6', { lw: .2 }); line(c, -.5, .5, .5, .5, .2); },
  cauldron(c) { disc(c, 0, 0, 2.2, '#3b3942', { hgt: 1.2 }); disc(c, 0, 0, 1.6, '#9a6a2c', { lw: .2 }); for (let i = 0; i < 6; i++) disc(c, rr(-1, 1), rr(-1, 1), .28, pick(['#d8803a', '#6d9a3c', '#e8d8a0']), { lw: .06 }); },
  bucket(c) { disc(c, 0, 0, 1.1, LWOOD, { hgt: .7 }); disc(c, 0, 0, .75, '#4aa3b8', { lw: .15 }); },
  grind(c) { box(c, -1.8, -2.2, 3.6, 4.4, WOOD, { hgt: 1 }); box(c, -.7, -1.9, 1.4, 3.8, '#a8a2a0', { r: .4 }); },
  statue(c) { box(c, -4.2, -4.2, 8.4, 8.4, '#8f8a94', { hgt: 1, r: .8 }); box(c, -3.1, -3.1, 6.2, 6.2, '#b9b2b2', { r: .6 }); c.beginPath(); c.ellipse(0, 0, 2.4, 1, .5, 0, 7); c.fillStyle = '#6f95a8'; c.fill(); ink(c, .2); disc(c, .2, -.3, .9, '#d8d0c8', { lw: .2 }); },
  piano(c) { box(c, -5.3, -2.3, 10.6, 3, DWOOD, { hgt: 1.4, grain: 1 }); c.fillStyle = '#f5ecd8'; c.fillRect(-4.6, .1, 9.2, 1); for (let x = -4.4; x < 4.5; x += .55) { c.fillStyle = INK; c.fillRect(x, .1, .2, .6); } rrect(c, -4.6, .1, 9.2, 1, .1); ink(c, .18); box(c, -2.5, 2.2, 5, 1.6, '#8d2f2f', { hgt: .5, r: .5 }); },
  logs(c) { for (let i = 0; i < 4; i++) { const y = -2.2 + i * 1.5; box(c, -6 + rr(0, 1), y, 11, 1.5, hx(WOOD, rr(.85, 1.15)), { hgt: .6, r: .7, grain: .8 }); disc(c, 5.4, y + .75, .75, '#dcb37a', { lw: .2 }); } },
  woodpile(c) { for (let i = 0; i < 6; i++) { box(c, -6 + rr(-.6, .8), -4 + i * 1.35, 10, 1.3, i % 2 ? '#b0773d' : '#96602f', { hgt: .5, r: .6, grain: .8 }); } },
  plankstack(c) { for (let i = 0; i < 4; i++) at(c, 0, i - 1.5, rr(-4, 4), () => box(c, -6, -.6, 12, 1.2, pick([LWOOD, WOOD]), { hgt: .5, r: .1, grain: .8 })); },
  flowerpot(c) { disc(c, 0, 0, 1.5, '#9a5a38', { hgt: .7 }); disc(c, 0, 0, 1.1, '#3f7a32', { lw: .15 }); for (let i = 0; i < 5; i++) disc(c, rr(-.8, .8), rr(-.8, .8), .4, pick(['#e0575a', '#f0c24a', '#f3e8e0', '#b070c0']), { lw: .1 }); },
  bench(c) { box(c, -5, -1, 10, 2, LWOOD, { hgt: .8, grain: 1 }); },
  trough(c) { box(c, -4.5, -1.4, 9, 2.8, DWOOD, { hgt: .8 }); box(c, -3.9, -.8, 7.8, 1.6, '#58a6b5', { lw: .2 }); },
  cart(c) { for (const y of [-3.6, 2.9]) { box(c, -2.8, y, 5.4, .8, DWOOD, { hgt: .8 }); } line(c, 5, -1.6, 10, -1.2, .8); line(c, 5, -1.6, 10, -1.2, .45, LWOOD); line(c, 5, 1.6, 10, 1.2, .8); line(c, 5, 1.6, 10, 1.2, .45, LWOOD); box(c, -5.6, -2.9, 11, 5.8, WOOD, { hgt: 1.3 }); planks(c, -5, -2.3, 9.8, 4.6, LWOOD, 'h', 1.2); rrect(c, -5, -2.3, 9.8, 4.6, .2); ink(c, .2); const k = rnd(); if (k < .35) for (let i = 0; i < 10; i++) disc(c, rr(-4, 4), rr(-1.6, 1.6), .9, pick(['#c98b3a', '#8f9a3a', '#b0532c']), { lw: .14 }); else if (k < .7) for (const x of [-3, 0, 3]) at(c, x, 0, 0, () => P.barrel(c)); },
  hearthstone(c, o) { const s = o.s; disc(c, 0, 0, s, '#8f8884', { hgt: .6 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; at(c, Math.cos(a) * (s - 1.1), Math.sin(a) * (s - 1.1), a * 57.3, () => box(c, -.9, -1.3, 1.8, 2.5, hx('#a9a09a', rr(.85, 1.1)), { lw: .18 })); } disc(c, 0, 0, s - 2.5, '#2b1a1a'); for (let i = 0; i < 5; i++) at(c, 0, 0, i * 72, () => box(c, .2, -.5, 3.6, 1, DWOOD, { lw: .16 })); fire(c, 0, 0, 2.6); },
  well(c) { disc(c, 0, 0, 7.2, '#9a928c', { hgt: 1.3 }); for (let i = 0; i < 15; i++) at(c, Math.cos(i / 15 * 6.283) * 6, Math.sin(i / 15 * 6.283) * 6, i * 24, () => box(c, -1, -1.2, 2, 2.3, '#aaa29a', { lw: .18 })); disc(c, 0, 0, 4.8, '#1d2a3a'); c.beginPath(); c.ellipse(-1, -1, 2, 1.1, .5, 0, 7); c.fillStyle = 'rgba(120,180,210,.35)'; c.fill(); for (const y of [-2.4, 0, 2.4]) box(c, -5.5, y - .6, 11, 1.2, WOOD, { hgt: .8, grain: .8 }); },
  fountain(c) { disc(c, 0, 0, 9, '#9f968e', { hgt: .7 }); for (let i = 0; i < 20; i++) at(c, Math.cos(i / 20 * 6.283) * 8, Math.sin(i / 20 * 6.283) * 8, i * 18, () => box(c, -.9, -1.2, 1.8, 2.4, '#bcb2a6', { lw: .16 })); disc(c, 0, 0, 6.5, '#7a7278'); disc(c, 0, 0, 3.3, '#b5adab', { hgt: 1.8 }); disc(c, 0, 0, 2.1, '#6b707d', { hgt: 1 }); disc(c, -.2, -.2, 1, '#a5acbb', { lw: .2 }); for (let i = 0; i < 7; i++) { const a = i * .9; P0(c, Math.cos(a) * 5, Math.sin(a) * 5); } },
  lamp(c) { disc(c, 0, 0, 1.3, '#5b5560', { hgt: 2.2 }); disc(c, 0, 0, .8, '#ffcf6a', { lw: .2 }); disc(c, 0, 0, .35, '#fff6d0', { lw: .01 }); },
  hay(c) { disc(c, 0, 0, 3.1, '#d3a748', { hgt: 1.2 }); for (let i = 0; i < 46; i++) { const a = rr(0, 6.28), d = rr(0, 2.8); line(c, Math.cos(a) * d, Math.sin(a) * d, Math.cos(a + .4) * d, Math.sin(a + .4) * d, .13, pick(['#8f6a22', '#f0cf7a', '#b58a35'])); } },
  boulder(c, o) { const s = o.s; blob(c, 0, 0, s, 8, .16, .8); shade(c, 1); c.fillStyle = '#9a8f88'; c.fill(); noShade(c); ink(c, .34); c.save(); c.clip(); blob(c, -s * .25, -s * .25, s * .62, 7, .2, .7); c.fillStyle = '#bdb2a8'; c.fill(); line(c, -s * .1, -s * .6, s * .3, s * .5, .16, '#5b5058'); c.restore(); },
  cow(c) { animal(c, 5.4, '#a5622f', '#f0e4d0', 1); }, sheep(c) { animal(c, 3, '#ece4d6', '#ffffff', 0); },
  dummy(c) { line(c, -2.2, 0, 2.2, 0, 1.1); line(c, -2.2, 0, 2.2, 0, .7, WOOD); disc(c, 0, 0, 1.2, '#d3a748', { hgt: 1.5 }); },
  tablegoods(c) { box(c, -6, -3, 12, 6, LWOOD, { hgt: 1.1, grain: .8 }); for (let i = 0; i < 24; i++) disc(c, -5 + (i % 8) * 1.4, -1.8 + Math.floor(i / 8) * 1.7, .6, ['#b8402c', '#e0a83a', '#6d9a3c'][Math.floor(i / 8)], { lw: .12 }); },
  crane(c) { box(c, -24, -4, 46, 2, DWOOD, { hgt: 2.2, grain: .8 }); box(c, -24, 2, 46, 2, DWOOD, { hgt: 2.2, grain: .8 }); for (let x = -20; x < 21; x += 6) box(c, x, -4.6, 1.6, 9.2, WOOD, { hgt: .5, grain: .8 }); disc(c, 2, 0, 2.3, IRON, { hgt: 1 }); disc(c, 2, 0, 1, '#a9abb8'); line(c, 2, 0, 18, 0, .3, '#d8c08a'); },
  digsite(c) { box(c, -6, -4, 5, 9, '#8f6a45', { hgt: .6 }); P.logs(c); },
  ballista(c) { disc(c, 0, 0, 6.4, '#85808a', { hgt: .9 }); for (let i = 0; i < 12; i++) line(c, Math.cos(i * .5236) * 4.4, Math.sin(i * .5236) * 4.4, Math.cos(i * .5236) * 6.2, Math.sin(i * .5236) * 6.2, .2, '#4d4852'); disc(c, 0, 0, 4.4, '#a09aa2', { lw: .24 }); },
  bell(c) { box(c, -4, -4, 8, 8, '#a39a92', { hgt: .6, r: .6 }); for (const y of [-3, 3]) disc(c, 0, y, .9, DWOOD, { hgt: 2 }); box(c, -.7, -3.6, 1.4, 7.2, WOOD, { hgt: 2, grain: .8 }); disc(c, 0, 0, 2.3, '#d8a53a', { hgt: 1.6 }); disc(c, 0, 0, 1.3, '#f0c95a', { lw: .2 }); disc(c, 0, 0, .5, '#7a5418', { lw: .14 }); },
  firepit(c) { // hogar redondo en el centro de la casa: anillo de piedra clara y brasas
    disc(c, 0, 0, 5.6, '#b9ab94', { hgt: .5 }); for (let i = 0; i < 14; i++) at(c, 0, 0, i * 25.7, () => box(c, 3.7, -1, 1.8, 2, hx('#cabda6', rr(.8, 1.08)), { lw: .17, r: .5 })); disc(c, 0, 0, 3.5, '#33201c'); for (let i = 0; i < 4; i++) at(c, 0, 0, i * 90 + 20, () => box(c, .2, -.5, 2.9, 1, DWOOD, { lw: .16 })); fire(c, 0, 0, 2.5); },
  cabinet(c) { box(c, -4.4, -1.4, 8.8, 2.7, '#5a3a28', { hgt: 1.4, grain: .8 }); line(c, -1.4, -1.3, -1.4, 1.2, .18); line(c, 1.5, -1.3, 1.5, 1.2, .18); mug(c, -3, -.1); disc(c, .1, -.1, .6, '#7d8a6a', { lw: .13 }); box(c, 2.2, -.7, 1.3, 1.1, LWOOD, { lw: .13 }); },
  squaretable(c) { for (const a of [0, 1.57, 3.14, 4.71]) if (rnd() < .8) chair(c, a, 3.7); box(c, -2.7, -2.5, 5.4, 5, LWOOD, { hgt: 1, r: .3, grain: 1 }); plate(c, -1.2, .7); plate(c, 1.3, -.8); mug(c, 1.3, 1.2); disc(c, 0, 0, .35, '#ffd873', { lw: .1 }); },
  fur(c) { blob(c, 0, 0, 4.6, 9, .22, .7); c.fillStyle = pick(['#cbb894', '#9a7b58', '#b9a88c', '#7a6a5c']); c.fill(); ink(c, .2); for (let i = 0; i < 30; i++) { const a = rr(0, 6.28), d = rr(.5, 3.6); line(c, Math.cos(a) * d, Math.sin(a) * d * .7, Math.cos(a) * (d + .7), Math.sin(a) * (d + .7) * .7, .12, 'rgba(60,40,30,.45)'); } },
  armchair(c) { box(c, -2, -2, 4, 4, pick(['#7a3b34', '#5d6b48', '#86683f', '#4f6a72']), { hgt: 1, r: .9 }); box(c, -1.2, -1, 2.4, 2.6, '#cdbb96', { r: .6, lw: .16 }); },
  baul(c) { box(c, -3, -1.8, 6, 3.6, '#6d4630', { hgt: 1, r: .3, grain: 1 }); for (const x of [-2.1, 1.5]) { c.fillStyle = '#3f3038'; c.fillRect(x, -1.75, .55, 3.5); } },
  peldanos(c) { for (let i = 0; i < 6; i++) box(c, -7.5 + i * 2.5, -4.5, 2.5, 9, hx('#8a623e', 1.12 - i * .1), { lw: .26, r: .1, grain: .6 }); for (const y of [-4.5, 4.5]) { line(c, -7.5, y, 7.5, y, .9); line(c, -7.5, y, 7.5, y, .5, '#a97c50'); } },
  tarima(c) { box(c, -15.5, -10.5, 31, 21, '#6d482c', { hgt: 1.4, r: .2 }); planks(c, -14.6, -9.6, 29.2, 19.2, '#b58448', 'h', 2); rrect(c, -14.6, -9.6, 29.2, 19.2, .1); ink(c, .25); },
  seto(c) { box(c, -6, -1.7, 12, 3.4, '#6d482c', { hgt: .9, r: .2 }); for (let x = -4.6; x < 5; x += 1.8) at(c, x, 0, 0, () => foliage(c, 1.7, '#5f9338')); },
  mesa(c) { box(c, -5.5, -3.2, 11, 6.4, '#94643a', { hgt: 1.3, grain: 1, r: .3 }); rrect(c, -4.2, -2.5, 8.4, 5, .2); c.fillStyle = pick(['#a8443a', '#7f8a5c', '#c9b48a']); c.fill(); ink(c, .16); plate(c, -2.6, .6); plate(c, 2.4, -.7); mug(c, 0, 1.2); mug(c, .7, -1.3); for (const y of [-4.4, 4.4]) for (const x of [-3, 0, 3]) if (rnd() < .75) disc(c, x, y, 1.05, WOOD, { hgt: .5, lw: .24 }); },
  gradas(c) { for (let i = 0; i < 4; i++) { box(c, -10, -4 + i * 2, 20, 1.9, ['#b9ada0', '#a89c92', '#978b84', '#877c78'][i], { lw: .26, r: .1 }); } },
  stool(c) { disc(c, 0, 0, 1.2, WOOD, { hgt: .6 }); },
};
const P0 = (c, x, y) => disc(c, x, y, .45, '#9ecfe0', { lw: .1 });
function animal(c, L, col, spot, horns) { for (const [x, y] of [[-L * .5, -L * .36], [-L * .5, L * .36], [L * .45, -L * .36], [L * .45, L * .36]]) disc(c, x, y, L * .12, '#4a342a', { lw: .2 }); c.beginPath(); c.ellipse(0, 0, L * .85, L * .42, 0, 0, 7); shade(c, 1.3); c.fillStyle = col; c.fill(); noShade(c); const g = c.createLinearGradient(-L * .5, -L * .5, L * .5, L * .5); g.addColorStop(0, tone(col, 1.25)); g.addColorStop(1, tone(col, .72)); c.fillStyle = g; c.fill(); ink(c); c.save(); c.clip(); for (let i = 0; i < 4; i++) { blob(c, rr(-L * .7, L * .6), rr(-L * .3, L * .3), L * .2, 7, .3); c.fillStyle = spot; c.globalAlpha = .85; c.fill(); } c.restore(); c.beginPath(); c.ellipse(L * 1.02, 0, L * .3, L * .2, 0, 0, 7); c.fillStyle = tone(col, .85); c.fill(); ink(c); if (horns) { line(c, L * .9, -L * .2, L * 1.05, -L * .42, .5, '#efe6d0'); line(c, L * .9, L * .2, L * 1.05, L * .42, .5, '#efe6d0'); } }
export function fire(c, x, y, r) { const g = c.createRadialGradient(x, y, 0, x, y, r * 2); g.addColorStop(0, 'rgba(255,170,70,.55)'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2, 0, 7); c.fill(); for (const [k, col] of [[1, '#a8481e'], [.74, '#d9772a'], [.46, '#f2ae48'], [.2, '#ffe9ae']]) { blob(c, x, y, r * k, 9, .28); c.fillStyle = col; c.fill(); } }

export function foliage(c, r, col = '#3f7d2e') { // copa vista desde arriba: masa oscura, racimos y hojas; la luz siempre arriba a la izquierda
  const borde = (x, y, R, n, j) => { c.beginPath(); let p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rr(-.08, .08), k = R * rr(1 - j, 1 + j); p.push([a, k]); } p.forEach(([a, k], i) => { const [b, q] = p[(i + 1) % n], m = a + ((b - a + 6.283) % 6.283) / 2; if (!i) c.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); c.quadraticCurveTo(x + Math.cos(m) * R * 1.13, y + Math.sin(m) * R * 1.13, x + Math.cos(b) * q, y + Math.sin(b) * q); }); c.closePath(); };
  const g = (x, y, R, k0, k1) => { const q = c.createRadialGradient(x - R * .5, y - R * .55, R * .1, x, y, R * 1.15); q.addColorStop(0, tone(col, k0)); q.addColorStop(1, tone(col, k1)); return q; };
  const n = Math.max(9, Math.round(r * 1.5)); borde(0, 0, r * .9, n, .06); c.fillStyle = g(0, 0, r, .9, .36); c.fill(); ink(c, Math.min(.38, r * .07)); c.save(); c.clip();
  for (let i = 0; i < 12; i++) { const a = rr(0, 6.28), d = r * rr(.15, .78), x = Math.cos(a) * d - r * .05, y = Math.sin(a) * d - r * .07, luz = .5 - (x + y) / r * .5, R = r * rr(.2, .36); borde(x, y, R, 8, .1); c.fillStyle = g(x, y, R, .66 + luz * .42, .44 + luz * .38); c.fill(); }
  borde(-r * .24, -r * .28, r * .42, 9, .14); c.fillStyle = g(-r * .24, -r * .28, r * .46, 1.13, .9); c.fill();
  for (let i = 0; i < r * r * 3.6; i++) { const a = rr(0, 6.28), d = Math.sqrt(rnd()) * r * .95, x = Math.cos(a) * d, y = Math.sin(a) * d, luz = (-x - y) / r, l = rr(.5, 1.2), b = a + rr(-.7, .7); line(c, x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, .22, luz > rr(-.5, .9) ? tone(col, 1.26, .5) : tone(col, .26, .5)); }
  c.restore();
}
// bloque de roca: cantos romos, caras casi planas, filo claro arriba-izquierda y sombra estrecha abajo-derecha
export function roca(c, x, y, r, col, L = .5) {
  const a0 = rr(0, 6.28), n = 5 + Math.floor(rnd() * 3), sy = rr(.72, .95), P = []; for (let i = 0; i < n; i++) { const a = a0 + (i + rr(-.26, .26)) / n * 6.283, k = r * rr(.94, 1.2); P.push([x + Math.cos(a) * k, y + Math.sin(a) * k * sy]); }
  const forma = (d, k) => { const q = P.map(([X, Y]) => [x + (X - x) * k + d, y + (Y - y) * k + d]), R = r * .42; c.beginPath(); q.forEach((p, i) => { const b = q[(i + 1) % n], f = q[(i + n - 1) % n], t = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]), m = Math.min(.46, R / l); return [u[0] + (v[0] - u[0]) * m, u[1] + (v[1] - u[1]) * m]; }, A = t(p, f), B = t(p, b); i ? c.lineTo(...A) : c.moveTo(...A); c.quadraticCurveTo(...p, ...B); }); c.closePath(); };
  forma(r * .05, 1.04); c.fillStyle = tone(col, .3, .7); c.fill(); forma(0, 1); c.fillStyle = tone(col, .76); c.fill(); c.save(); c.clip(); forma(-r * .07, .97); c.fillStyle = col; c.fill(); forma(-r * .2, .66); c.fillStyle = tone(col, 1.03 + L * .05, .6); c.fill();
  for (let i = 0; i < r * 1.1; i++) { const a = rr(0, 6.28), d = r * rr(.1, .85), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * sy; line(c, X, Y, X + rr(-1, 1) * r * .22, Y + rr(.1, .5) * r * .4, .13, tone(col, rnd() < .7 ? .6 : 1.14, .5)); } c.restore();
  forma(0, 1); ink(c, Math.min(.3, .1 + r * .04), tone(col, .2, .92));
}
export function awning(c, w, h, col, kind) {
  c.save(); rrect(c, -w / 2, -h / 2, w, h, .5); c.fillStyle = col; c.fill(); c.clip();
  if (kind === 2) { const q = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], k = [1.25, .95, .68, .85]; q.forEach((p, i) => { poly(c, [p, q[(i + 1) % 4], [0, 0]]); c.fillStyle = tone(col, k[i]); c.fill(); ink(c, .2); }); }
  else if (kind === 3) { c.fillStyle = tone(col, 1.12); c.fillRect(-w / 2, -h / 2, w / 2, h); c.fillStyle = '#5b4636'; c.fillRect(0, -h / 2, w / 2, h); for (let y = -h / 2 + 1.6; y < h / 2; y += 1.7) line(c, -w / 2, y, w / 2, y, .13, 'rgba(30,10,30,.45)'); line(c, 0, -h / 2, 0, h / 2, .5); }
  else { if (kind === 1) for (let x = -w / 2; x < w / 2; x += 2.6) { c.fillStyle = '#efe4cb'; c.fillRect(x, -h / 2, 1.3, h); } const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,245,210,.45)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(30,10,40,.12)'); g.addColorStop(1, 'rgba(30,10,40,.5)'); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); line(c, -w / 2, 0, w / 2, 0, .2, tone(col, .4, .7)); }
  for (let i = 0; i < 5; i++) { const x = rr(-w / 2, w / 2); line(c, x, -h / 2, x + rr(-.5, .5), h / 2, .12, 'rgba(30,10,40,.35)'); } c.restore(); rrect(c, -w / 2, -h / 2, w, h, .5); ink(c, .36);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) disc(c, x * (w / 2 - .2), y * (h / 2 - .2), .5, '#d8b98a', { lw: .16 });
}

// cosillas pequeñas por el suelo y las mesas: no bloquean, dan vida
export function clutter(c) { const k = Math.floor(rnd() * 9);
  if (k === 0) { disc(c, 0, 0, 1.3, '#b98650', { hgt: .6, lw: .24 }); for (let i = 0; i < 6; i++) disc(c, rr(-.6, .6), rr(-.6, .6), .42, pick(['#b8402c', '#e0a83a', '#6d9a3c', '#efe0c0']), { lw: .09 }); }
  else if (k === 1) { disc(c, 0, 0, 1.05, pick(['#a8623c', '#5a7f8d', '#8d8480']), { hgt: .7, lw: .24 }); disc(c, 0, 0, .55, '#2a1a20', { lw: .1 }); }
  else if (k === 2) for (let i = 0; i < 3; i++) at(c, i * .25, i * .2, rr(-30, 30), () => book(c, -.9, -.6, 1.8, 1.25));
  else if (k === 3) for (const y of [-.5, .5]) box(c, -.9, y - .38, 1.7, .76, '#4a3226', { hgt: .3, r: .35, lw: .18 });
  else if (k === 4) for (let i = 0; i < 4; i++) box(c, -1.9, -1.2 + i * .62, 3.8, .6, pick(['#8f5f35', '#a8753f']), { hgt: .3, lw: .16 });
  else if (k === 5) { line(c, -2.2, 0, 1.6, 0, .5); line(c, -2.2, 0, 1.6, 0, .26, '#c99a62'); box(c, 1.2, -.7, 1.1, 1.4, '#d8b45f', { lw: .18, r: .2 }); }
  else if (k === 6) { disc(c, 0, 0, .5, '#3f7d5a', { hgt: .6, lw: .18 }); disc(c, .9, .5, .5, '#8d2f2f', { hgt: .6, lw: .18 }); }
  else if (k === 7) { c.fillStyle = '#efe2c4'; c.fillRect(-.9, -.6, 1.8, 1.2); c.lineWidth = .14; c.strokeStyle = INK; c.strokeRect(-.9, -.6, 1.8, 1.2); line(c, -.5, -.2, .5, -.2, .08, '#6b5a48'); line(c, -.5, .15, .3, .15, .08, '#6b5a48'); }
  else P.stool(c); }
