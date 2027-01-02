// Semilla → plano lógico en JSON: bioma, alturas, río, caminos, zonas edificables, muralla y recursos.
// No dibuja nada ni depende de la pantalla: el mismo número da el mismo JSON en el móvil y en Node.
import { BIOMAS, CASILLAS_X as W, CASILLAS_Y as H } from './datos.js';
import { azar, ruido } from './azar.js';
import { ruta } from './ruta.js';

export const VERSION = 1;
/** Letras de `suelo`: qué hay en cada casilla. */
export const SUELO = { hierba: 'h', bosque: 'b', orilla: 'g', risco: 'r', agua: 'a', camino: 'c', puente: 'p', rampa: 'e' };
export const edificable = s => s === 'h' || s === 'b' || s === 'g';
export const transitable = s => s !== 'a' && s !== 'r';
const V8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** El primer intento que pasa la revisión. Con la misma semilla, siempre el mismo. */
export function creaMundo(semilla) {
  let m; for (let intento = 0; intento < 24; intento++) { m = plano(semilla, intento); m.fallos = revisa(m); if (!m.fallos.length) break; }
  const { fallos, ...mundo } = m; if (fallos.length) throw new Error(`semilla ${semilla}: ${fallos.join(', ')}`);
  return mundo;
}

function plano(semilla, intento) {
  const s = semilla * 31 + intento, r = azar(s, 'plan'), bioma = azar(semilla, 'bioma').uno(Object.keys(BIOMAS)), B = BIOMAS[bioma];
  const n = ruido(s, 'altura'), nb = ruido(s, 'bosque'), nr = ruido(s, 'rio'), idx = (x, y) => y * W + x, dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const celdas = f => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f(x, y, y * W + x); };

  // 1. El río cruza el mapa; la colonia se asienta en una de sus orillas.
  const lado = r() < .5 ? -1 : 1, ancho = r.entre(1.2, 1.9), encajado = bioma === 'canon' || r() < .35, tumbado = r() < .38, cx = Math.round(W / 2 - (tumbado ? r.entre(-4, 4) : lado * r.entre(3, 6))), cy = Math.round(H / 2 + (tumbado ? -lado * r.entre(3, 8) : r.entre(-7, 7)));
  const cauce = t => lado * (13.5 + 3.2 * nr(t * .045, 3.7, 2) + 1.1 * nr(t * .16, 9.1, 2) + 2.5 * Math.sin(t * .05)), dRio = (x, y) => Math.abs(tumbado ? y - cy - cauce(x - cx + 40) : x - cx - cauce(y - cy + 40)) * .93;

  // 2. Alturas: ruido + sierra en los bordes, aplanado alrededor de la colonia y hundido hacia el río.
  const base = encajado ? 1 : 0, nivel = new Uint8Array(W * H);
  celdas((x, y, c) => {
    const borde = Math.min(x, W - 1 - x, (y + 2) * .8, (H + 1 - y) * .8), d = Math.hypot(x - cx, (y - cy) * .92);
    let e = base + .62 + 1.45 * n(x * .052, y * .052, 4) + 1.7 * paso(6.5, 0, borde) + .5 * paso(14, 30, d);
    e = base + .5 + (e - base - .5) * paso(10.5, 15, d);
    const q = dRio(x, y); e = encajado ? Math.min(e, .5 + 2.6 * paso(ancho + .8, ancho + 3.6, q + n(x * .16, y * .16, 2) * .9)) : Math.min(e, .5 + 3 * paso(ancho + 1.5, ancho + 6, q));
    nivel[c] = Math.max(0, Math.min(3, Math.floor(e)));
  });
  const agua = new Uint8Array(W * H); celdas((x, y, c) => { if (dRio(x, y) < ancho) { agua[c] = 1; nivel[c] = 0; } });
  for (let k = 0; k < 3; k++) { const a = nivel.slice(); celdas((x, y, c) => { if (agua[c]) return; const q = [0, 0, 0, 0]; q[a[c]] += 1.5; for (const [i, j] of V8) q[a[idx(Math.min(W - 1, Math.max(0, x + i)), Math.min(H - 1, Math.max(0, y + j)))]]++; nivel[c] = q.indexOf(Math.max(...q)); }); }
  for (let k = 0; k < 4; k++) celdas((x, y, c) => { for (const [i, j] of V8) if (dentro(x + i, y + j)) nivel[c] = Math.min(nivel[c], nivel[idx(x + i, y + j)] + 1); });
  const risco = new Uint8Array(W * H); celdas((x, y, c) => { for (const [i, j] of V8) if (dentro(x + i, y + j) && nivel[idx(x + i, y + j)] < nivel[c]) risco[c] = 1; });

  // 3. Caminos desde la colonia hasta las entradas del mapa. Cruzan el río por puentes y suben los riscos por rampas.
  const camino = new Uint8Array(W * H), caminos = [], entradas = [], inicio = idx(cx, cy), puente = {}, lados = [[x => idx(x, 0), W], [x => idx(x, H - 1), W], [y => idx((tumbado ? r() < .5 : lado > 0) ? W - 1 : 0, y), H]];
  const coste = c => { const x = c % W, y = c / W | 0; if (Math.abs(x - cx) < 2 && Math.abs(y - cy) < 2) return .5; return camino[c] ? .35 : 1 + 1.6 * Math.abs(nb(x * .11, y * .11, 2)) + (agua[c] ? 4.5 : 0) + (risco[c] ? 7 : 0) + (Math.min(x, W - 1 - x) < 2 ? 3 : 0); };
  for (const [f, largo] of lados) {
    const meta = f(Math.round(largo * r.entre(.3, .7))), via = ruta(W, H, inicio, c => c === meta, coste, { guia: null, diagonal: false }); if (!via) continue;
    via.forEach((c, i) => { camino[c] = 1; if (agua[c]) { const a = via[i - 1] ?? c, b = via[i + 1] ?? c; puente[c] = Math.abs(b % W - a % W) >= 1 ? 'h' : 'v'; } });
    caminos.push([inicio, ...via].map(c => [c % W, c / W | 0])); entradas.push([meta % W, meta / W | 0]);
  }

  // 4. Qué hay en cada casilla.
  const suelo = new Array(W * H), humedo = (x, y) => nb(x * .075, y * .075, 3) + .25 * paso(9, 3, dRio(x, y)) + .35 * paso(12, 20, Math.hypot(x - cx, y - cy)) - .45 * paso(9, 5, Math.hypot(x - cx, y - cy)), umbral = .72 - B.bosque;
  celdas((x, y, c) => {
    const orilla = V8.some(([i, j]) => dentro(x + i, y + j) && agua[idx(x + i, y + j)]);
    suelo[c] = Math.abs(x - cx) <= 1 && Math.abs(y - cy) <= 1 ? 'h' : camino[c] ? (agua[c] ? 'p' : risco[c] ? 'e' : 'c') : agua[c] ? 'a' : risco[c] ? 'r' : orilla ? 'g' : humedo(x, y) > umbral ? 'b' : 'h';
  });

  // 5. Recursos: bosque, menas al pie de los riscos y bayas, con un mínimo garantizado cerca.
  const q = azar(s, 'recursos'), recursos = [], puesto = new Uint8Array(W * H), lejos = (x, y) => Math.hypot(x - cx, y - cy), pon = (t, x, y) => { puesto[idx(x, y)] = 1; recursos.push([t, x, y]); };
  const libre = (x, y) => dentro(x, y) && edificable(suelo[idx(x, y)]) && !puesto[idx(x, y)], especie = () => { const k = q(); return k < B.secos ? 'seco' : k < B.secos + B.pinos ? 'pino' : 'roble'; };
  celdas((x, y, c) => {
    if (!libre(x, y) || lejos(x, y) < 5.2) return; const al_pie = V8.some(([i, j]) => dentro(x + i, y + j) && risco[idx(x + i, y + j)]), h = suelo[c] === 'b';
    if (al_pie && q() < .085) pon('mena', x, y); else if (q() < (h ? .40 : lejos(x, y) < 11 ? .03 : .06)) pon(especie(), x, y); else if (h && q() < .045) pon('baya', x, y);
  });
  const cerca = (t, d) => recursos.filter(([k, x, y]) => t(k) && lejos(x, y) < d).length, asegura = (t, tipo, minimo, d0, d1) => { for (let k = 0; k < 900 && cerca(t, d1) < minimo; k++) { const a = q() * 6.283, d = q.entre(d0, d1), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d); if (libre(x, y)) pon(tipo(), x, y); } };
  asegura(t => t === 'mena', () => 'mena', 5, 7, 14); asegura(t => t === 'baya', () => 'baya', 6, 6, 13); asegura(t => t === 'roble' || t === 'pino' || t === 'seco', especie, 46, 6, 15);

  // 6. Dónde se puede construir y por dónde irá la muralla (con sus puertas donde cruza un camino).
  const zonas = [], visto = new Uint8Array(W * H);
  celdas((x0, y0, c0) => {
    if (visto[c0] || !edificable(suelo[c0])) return; const k = nivel[c0], cola = [c0]; visto[c0] = 1; let X = 0, Y = 0, x1 = W, y1 = H, x2 = 0, y2 = 0;
    for (let i = 0; i < cola.length; i++) { const c = cola[i], x = c % W, y = c / W | 0; X += x; Y += y; x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); for (let j = 0; j < 4; j++) { const u = x + V8[j][0], v = y + V8[j][1]; if (!dentro(u, v)) continue; const e = idx(u, v); if (!visto[e] && nivel[e] === k && (edificable(suelo[e]) || suelo[e] === 'c')) { visto[e] = 1; cola.push(e); } } }
    if (cola.length >= 30) zonas.push({ nivel: k, casillas: cola.length, centro: [Math.round(X / cola.length), Math.round(Y / cola.length)], marco: [x1, y1, x2, y2] });
  });
  zonas.sort((a, b) => b.casillas - a.casillas);
  const nm = ruido(s, 'muralla'), recinto = (x, y) => { const a = Math.atan2(y - cy, x - cx); return Math.hypot(x - cx, (y - cy) * .94) < 9.6 + .8 * nm(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 2); }, muralla = [], puertas = [];
  celdas((x, y, c) => { if (!recinto(x, y) || V8.every(([i, j]) => recinto(x + i, y + j))) return; if (suelo[c] === 'c' || suelo[c] === 'e' || suelo[c] === 'p') puertas.push([x, y, Math.abs(x - cx) > Math.abs(y - cy) ? 'v' : 'h']); else if (edificable(suelo[c])) muralla.push([x, y]); });
  const filas = f => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => f(idx(x, y))).join(''));
  return { version: VERSION, semilla, intento, bioma, paleta: B, ancho: W, alto: H, encajado, inicio: [cx, cy], nivel: filas(c => nivel[c]), suelo: filas(c => suelo[c]), puentes: Object.entries(puente).map(([c, o]) => [c % W, c / W | 0, o]), caminos, entradas, zonas, muralla, puertas, recursos };
}

/** Lo que tiene que cumplir un plano para que se pueda jugar. */
export function revisa(m) {
  const f = [], s = (x, y) => m.suelo[y][x], [cx, cy] = m.inicio, c0 = cy * W + cx;
  for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (!transitable(s(x, y))) f.push('inicio tapado');
  const visto = new Uint8Array(W * H), cola = [c0]; visto[c0] = 1; for (let i = 0; i < cola.length; i++) { const x = cola[i] % W, y = cola[i] / W | 0; for (let j = 0; j < 4; j++) { const u = x + V8[j][0], v = y + V8[j][1], c = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && !visto[c] && transitable(s(u, v))) { visto[c] = 1; cola.push(c); } } }
  if (m.entradas.length < 2 || m.entradas.some(([x, y]) => !visto[y * W + x])) f.push('entradas sin camino');
  const llega = (t, d) => m.recursos.filter(([k, x, y]) => t.includes(k) && visto[y * W + x] && Math.hypot(x - cx, y - cy) < d).length;
  if (llega(['mena'], 16) < 4) f.push('falta piedra'); if (llega(['roble', 'pino', 'seco'], 17) < 36) f.push('falta madera'); if (llega(['baya'], 16) < 4) f.push('faltan bayas');
  let llano = 0; for (let y = cy - 9; y <= cy + 9; y++) for (let x = cx - 9; x <= cx + 9; x++) if (Math.hypot(x - cx, y - cy) < 9.5 && edificable(s(x, y)) && m.nivel[y][x] === m.nivel[cy][cx]) llano++;
  if (llano < 190) f.push('poco llano'); if (!m.puertas.length) f.push('sin puertas');
  return f;
}
