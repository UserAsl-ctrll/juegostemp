// Una lámina grande del terreno virgen de una semilla, con su profundidad y sus normales casadas al píxel.
// La usa `colonia/lamina.mjs`; el juego no la carga.
import { CASILLAS_X as W, CASILLAS_Y as H, SUBE, DIA } from './datos.js';
import { azar } from './azar.js';
import { creaJuego } from './sim.js';
import { creaRelieve } from './relieve.js';
import { cargaArte, creaMotor, POR_LUZ, POR_EFECTO } from './motor.js';
import { creaEscena, decorado, luzDe } from './escena.js';

const Z = { profundidad: [-1, 6.5], profundidad_terreno: [-1, 4] };   // alturas, en casillas, que son negro y blanco
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** Dónde van las antorchas: a los dos lados de cada paso estrecho y de las puertas que pide el plano. */
function antorchas(m, [x0, y0, x1, y1]) {
  const arboles = new Set(m.recursos.flatMap(([, x, y]) => [[0, 0], [-1, 0], [1, 0], [0, -1]].map(([i, j]) => (y + j) * W + x + i))), l = [], pon = (x, y) => { const s = m.suelo[y]?.[x]; if (x < x0 + 1 || x > x1 - 2 || y < y0 + 2 || y > y1 - 1 || !s || 'acpr'.includes(s) || arboles.has(y * W + x) || l.some(q => Math.hypot(q[0] - x, q[1] - y) < 2.5)) return; l.push([x, y]); };
  const lados = (x, y) => { for (const r of [1, 2]) for (const [i, j] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) pon(x + i, y + j); };
  for (const p of m.pasos) { const n = l.length; lados(...p.desde); if (l.length > n + 2) l.length = n + 2; const k = l.length; lados(...p.hasta); if (l.length > k + 2) l.length = k + 2; }
  for (const [x, y] of m.puertas) { const k = l.length; lados(x, y); if (l.length > k + 1) l.length = k + 1; } return l;
}

/** Maleza de más para la lámina: el juego deja el llano despejado para construir. No cierra el paso a nadie. */
function maleza(m, relieve, B) {
  const r = azar(m.semilla, 'maleza'), l = [], ocupado = new Set(m.recursos.map(([, x, y]) => y * W + x)), TR = { tinte: [...B.tinteRoca, B.nieve], todo: 1 }, TN = { tinte: [1, 1, 1, B.nieve] }, T = { tinte: [...B.hoja, B.nieve] }, grupos = Array.from({ length: 46 }, () => [r.entre(1, W - 1), r.entre(1, H - 1), r.entre(1.2, 3)]);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const s = m.suelo[y][x]; if ((s !== 'h' && s !== 'b') || ocupado.has(y * W + x)) continue; const corro = grupos.some(([a, b, R]) => Math.hypot(a - x, b - y) < R); if (r() > (corro ? .55 : .09)) continue;
    const u = x + r.entre(.2, .8), v = y + r.entre(.2, .8), k = r(), [p, o] = k < .30 ? ['canto' + r.entero(5), { ...TR, e: r.entre(.9, 1.9) }] : k < .55 ? ['arbusto' + r.entero(3), { ...T, e: r.entre(.7, 1.15) }] : k < .74 ? ['tocon' + r.entero(2), { ...TN, e: r.entre(.8, 1.05) }] : k < .84 ? ['tronco', { ...TN, e: r.entre(.8, 1.05) }] : k < .92 ? ['risco' + r.entero(8), { ...TR, e: r.entre(.5, .8) }] : ['helecho' + r.entero(2), { ...T, e: 1 }];
    l.push([p, u, v, relieve.pisa(u, v) - (p.startsWith('risco') ? .25 : 0), { ...o, espejo: r() < .5 ? 1 : -1 }]);
  } return l;
}

export async function lamina(lienzo, semilla, { ancho, alto, px }) {
  const J = creaJuego(semilla), m = { ...J.mundo, suelo: [...J.mundo.suelo] }, [cx, cy] = m.inicio, zb = +m.nivel[cy][cx], unir = (x, y) => { if (m.suelo[y][x] === 'h') m.suelo[y] = m.suelo[y].slice(0, x) + 'c' + m.suelo[y].slice(x + 1); };
  for (const via of m.caminos) for (const [x, y] of via.slice(0, 5)) unir(x, y);   // sin campamento encima, los caminos se juntan
  const relieve = creaRelieve(m), arte = await cargaArte(); lienzo.width = ancho * px; lienzo.height = alto * px;
  const motor = creaMotor(lienzo, arte, { res: 1536, max: 64 }), luz0 = luzDe(DIA * .9, m.paleta), lim = (v, n, t) => Math.max(0, Math.min(t - n, v));
  // el marco cae en casillas enteras al nivel de la colonia: la cuadrícula coincide con múltiplos de `px`
  const alza = (relieve.altura(cx + .5, cy + .5)) * SUBE, x0 = lim(Math.round(cx + .5 - ancho / 2), ancho, W), yc = m.charca?.centro[1] ?? cy, sube = Math.max(-alto / 2 + 7, Math.min(alto / 2 - 7, yc > cy ? Math.max(0, yc + 4 - cy - alto / 2) : Math.min(0, yc - 4 - cy + alto / 2))), y0 = lim(Math.round(cy + .5 - alto / 2 + sube), alto, H - 1), C = { x: x0 + ancho / 2, y: y0 + alto / 2 - alza, mx: ancho / 2, my: alto / 2 };
  const e = J.e; e.edificios = []; e.peones = []; e.heroe.vida = 0; e.visto.fill(1);
  const luz = { sol: luz0.sol, noche: .55, cSol: mezcla(luz0.cSol, [.60, .42, .27], .65), cCielo: mezcla(luz0.cCielo, [.30, .30, .39], .75) };
  const cuadro = (decora, piezas, nPiezas, luces, nL, efectos, nE) => { motor.mundo(m, relieve, decora); motor.cuadro({ ...C, w: Math.round((ancho + 1.6) * px / 2) * 2, h: Math.round((alto + 1.6) * px / 2) * 2, piezas, nPiezas, luces, nLuces: nL, efectos, nEfectos: nE, t: 0, luz, obra: 0, niebla: m.bioma === 'marjal' ? .40 : .08, rejilla: .26 }); };
  const foto = async () => { motor.gl.finish(); const c = new OffscreenCanvas(lienzo.width, lienzo.height); c.getContext('2d').drawImage(lienzo, 0, 0); const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()); return b; }, sale = {};

  const nada = decorado({ ...m, recursos: [], suelo: [], puentes: [], entradas: [] }, relieve, arte.atlas), vacio = new Float32Array(POR_LUZ);
  cuadro(nada, vacio, 0, vacio, 0, vacio, 0); for (const k of ['profundidad', 'normal']) { motor.mapa(k, C, Z.profundidad_terreno); sale[k + '_terreno'] = await foto(); }
  const escena = creaEscena(J, relieve, arte.atlas, motor), deco = decorado(m, relieve, arte.atlas); escena.monta(1, 1, 0, C, luz, null);
  const marco = [x0, y0, x0 + ancho, y0 + alto], A = antorchas(m, marco), luces = new Float32Array(POR_LUZ * 64), ef = new Float32Array(POR_EFECTO * 192); let nL = 0, nE = 0;
  for (const [x, y] of A.slice(0, 60)) { const u = x + .5, v = y + .5, z = relieve.pisa(u, v); escena.P.pon('antorcha', u, v, z); luces.set([u, v, z + 1.5, 7.2, 1, .54, .21, 2.6 * (1 - .65 * m.paleta.nieve)], nL++ * POR_LUZ); ef.set([u, v, z + 1.1, .28, 0, (x * 7 + y * 3) % 10 / 10, 0, 1, 1, 1, 1, 1], nE++ * POR_EFECTO); ef.set([u, v, z + 1.42, 1.1, 1, 0, 0, .4, 1, .6, .25, 1], nE++ * POR_EFECTO); }
  for (const [p, x, y, z, o] of maleza(m, relieve, m.paleta)) if (x > x0 - 2 && x < marco[2] + 2 && y > y0 - 2 && y < marco[3] + 4) escena.P.pon(p, x, y, z, o);
  cuadro(deco, escena.P.datos, escena.P.n, luces, nL, ef, nE); sale.lamina = await foto();   // el lienzo se copia antes de pintar encima los mapas
  for (const k of ['profundidad', 'normal']) { motor.mapa(k, C, Z.profundidad); sale[k] = await foto(); }
  return { sale, datos: { seed: semilla, biome: m.bioma, biome_name: m.paleta.nombre, pixels_per_tile: px, grid_width: ancho, grid_height: alto, origin_tile: [x0, y0], base_level: zb, camera: { type: 'orthographic', tilt_degrees: 20, tile_to_pixel: `px = (x - ${x0}) * ${px};  py = (y - ${y0} - (z - ${relieve.altura(cx + .5, cy + .5).toFixed(3)}) * ${SUBE.toFixed(4)}) * ${px}` }, depth: { near_is_white: true, range_z_tiles: { depth: Z.profundidad, depth_terrain_only: Z.profundidad_terreno }, water_level_z: 0 }, normal: 'OpenGL: +X right, +Y up, +Z to camera', colony_tile: [cx, cy], pond: m.charca, choke_points: m.pasos.filter(p => [p.desde, p.hasta].some(([x, y]) => x >= x0 && x < x0 + ancho && y >= y0 && y < y0 + alto)), map_version: m.version } };
}
