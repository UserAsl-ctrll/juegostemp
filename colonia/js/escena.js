// Del estado del juego a lo que se dibuja: qué pieza del atlas va en cada sitio, luces, fuego, humo y partículas.
import { CASILLAS_X as W, CASILLAS_Y as H, SUBE, EDIFICIOS, DIA, JORNADA } from './datos.js';
import { azar, ruido } from './azar.js';
import { POR_PIEZA, POR_LUZ, POR_EFECTO } from './motor.js';
import { esArbol } from './sim.js';

const RUMBO = [['e', 1], ['ne', 1], ['n', 1], ['ne', -1], ['e', -1], ['se', -1], ['s', 1], ['se', 1]];
const TRASTOS = { casa: ['barril', 'cajas', 'sacos', 'lena', 'tendedero', 'mesa', 'colmena', 'pila_madera'], almacen: ['carro', 'cajas', 'barril', 'pila_piedra', 'sacos', 'carretilla', 'pila_madera'], campamento: ['diana', 'cajas', 'barril', 'lena'], granja: ['carretilla', 'sacos'], pozo: ['barril', 'cajas'], torre: ['diana', 'cajas'] };
const hash = (x, y, k = 0) => { let h = Math.imul(x * 73856093 ^ y * 19349663 ^ k * 83492791, 2654435761); h ^= h >>> 15; return ((Math.imul(h, 2246822519) >>> 0) % 10007) / 10007; };
const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Lista de piezas que crece sola; `pon` añade una por su nombre en el atlas. */
function lista(atlas) {
  let d = new Float32Array(POR_PIEZA * 1024), n = 0; const LISO = [1, 1, 1, 0];
  return {
    get datos() { return d; }, get n() { return n; }, vacia() { n = 0; },
    pon(nombre, x, y, z, { e = 1, espejo = 1, giro = 0, tinte = LISO, ve = 99, golpe = 0, op = 1, todo = 0 } = {}) {
      const p = atlas.piezas[nombre]; if (!p) throw new Error('no está en el atlas: ' + nombre); if ((n + 1) * POR_PIEZA > d.length) { const q = new Float32Array(d.length * 2); q.set(d); d = q; }
      const k = n++ * POR_PIEZA; d[k] = x; d[k + 1] = y; d[k + 2] = z; d[k + 3] = e; d[k + 4] = p.r[0]; d[k + 5] = p.r[1]; d[k + 6] = p.r[2]; d[k + 7] = p.r[3]; d[k + 8] = p.a[0]; d[k + 9] = p.a[1]; d[k + 10] = espejo; d[k + 11] = giro; d[k + 12] = tinte[0]; d[k + 13] = tinte[1]; d[k + 14] = tinte[2]; d[k + 15] = tinte[3]; d[k + 16] = ve; d[k + 17] = golpe; d[k + 18] = op; d[k + 19] = todo;
    },
    /** De norte a sur: lo de delante se mezcla sobre lo de detrás. */
    ordena() { const ix = Array.from({ length: n }, (_, i) => i).sort((a, b) => d[a * POR_PIEZA + 1] - d[b * POR_PIEZA + 1]), o = new Float32Array(d.length); ix.forEach((i, j) => o.set(d.subarray(i * POR_PIEZA, (i + 1) * POR_PIEZA), j * POR_PIEZA)); d = o; },
  };
}

/** Lo que nunca cambia: riscos, puentes, matas, flores y ruinas. Devuelve la función que pide el motor para cada trozo. */
export function decorado(mundo, relieve, atlas) {
  const r = azar(mundo.semilla, 'decorado'), n = ruido(mundo.semilla, 'matas'), B = mundo.paleta, T = [...B.hoja, B.nieve], TR = [...B.tinteRoca, B.nieve], TN = [1, 1, 1, B.nieve], L = [], S = (x, y) => mundo.suelo[y]?.[x] ?? 'x', z = relieve.altura, seco = mundo.bioma === 'canon';
  const pon = (p, x, y, o = {}) => L.push([p, x, y, o.z ?? z(x, y), { tinte: T, ...o }]), ocupado = new Set(mundo.recursos.map(([, x, y]) => y * W + x)), muro = new Set([...mundo.muralla, ...mundo.puertas].map(([x, y]) => y * W + x)), [cx, cy] = mundo.inicio;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = S(x, y), libre = !ocupado.has(y * W + x), lejos = Math.hypot(x - cx, y - cy), m = n(x * .17, y * .17, 3);
    if (s === 'r') { for (let i = 0; i < 3; i++) { const u = x + r.entre(.05, .95), v = y + r.entre(.05, 1); pon('risco' + r.entero(8), u, v, { z: z(u, v) - r.entre(.32, .55), e: r.entre(.6, 1.12) * (i ? .8 : 1), espejo: r() < .5 ? 1 : -1, tinte: TR, todo: 1 }); } if (r() < .16) pon('arbusto' + r.entero(3), x + r(), y + r(), { e: r.entre(.5, .8) }); continue; }
    if (s === 'g') { if (r() < .34) pon('junco' + r.entero(2), x + r(), y + r(), { e: r.entre(.7, 1.1) }); if (r() < .30) pon('canto' + r.entero(5), x + r(), y + r(), { e: r.entre(.7, 1.3), tinte: TR, todo: 1 }); continue; }
    if (s === 'a') { if (r() < .07) pon('canto' + (2 + r.entero(3)), x + r(), y + r(), { z: -.1, e: r.entre(.8, 1.4), tinte: TR, todo: 1 }); continue; }
    if (s === 'c') { if (r() < .10) pon('canto' + r.entero(2), x + r(), y + r(), { e: r.entre(.5, .9), tinte: TR, todo: 1 }); continue; }
    if (s !== 'h' && s !== 'b') continue; const densa = s === 'b' ? 2.1 : 1.0 + 2.2 * Math.max(0, m);
    for (let i = densa * (seco ? .45 : 1) * (lejos < 9 ? .6 : 1) + r() - .5; i > 0; i--) pon('mata' + r.entero(6), x + r(), y + r(), { e: r.entre(.7, 1.25), espejo: r() < .5 ? 1 : -1 });
    if (!muro.has(y * W + x)) {
      if (s === 'h' && m > .18 && r() < .20 && !seco) pon('flor' + Math.max(0, Math.min(2, Math.floor((n(x * .05, y * .05, 1) + 1) * 1.5))), x + r(), y + r(), { e: r.entre(.7, 1.1), tinte: [1, 1, 1, 0] });
      if (s === 'b' && r() < .16) pon('helecho' + r.entero(2), x + r(), y + r(), { e: r.entre(.7, 1.1) }); if (s === 'b' && libre && r() < .12) pon('arbusto' + r.entero(3), x + .2 + r() * .6, y + .2 + r() * .6, { e: r.entre(.7, 1.1) });
      if (r() < .05) pon('canto' + r.entero(5), x + r(), y + r(), { e: r.entre(.6, 1.2), tinte: TR, todo: 1 }); if (libre && lejos > 11) { if (s === 'b' && r() < .02) pon('tronco', x + .5, y + .5, { espejo: r() < .5 ? 1 : -1, tinte: TN }); else if (r() < .007) pon('ruina' + r.entero(3), x + .5, y + .5, { e: 1.05, tinte: TR, todo: 1 }); else if (r() < (seco ? .012 : .004)) pon('huesos', x + .5, y + .5); }
    }
  }
  for (const [x, y, o] of mundo.puentes) pon('puente_' + o, x + .5, y + .5, { z: .12, tinte: TN });
  for (const [x, y] of mundo.entradas) pon('cartel', Math.min(W - 2, Math.max(2, x + 1.3)), Math.min(H - 3, Math.max(3, y)), { tinte: TN });
  L.sort((a, b) => a[2] - b[2]); const l = lista(atlas);
  return (x0, y0, x1, y1) => { l.vacia(); for (const [p, x, y, zz, o] of L) { const v = y - zz * SUBE; if (x > x0 && x < x1 && v > y0 && v < y1) l.pon(p, x, y, zz, o); } return l; };
}

/** Posición del sol o la luna y color de la luz, según la hora del reloj. */
export function luzDe(t, B) {
  // amanece un poco antes de que acabe la noche: el día empieza ya con luz
  const ALBA = 9, LUZ = DIA + ALBA, s = (t + ALBA) % JORNADA, d = s / LUZ; let sol, cSol, cCielo, noche;
  const alba = suave(0, .10, d) , ocaso = 1 - suave(.84, 1, d);
  if (s < LUZ) { const k = Math.min(alba, ocaso), a = -2.55 + (d - .5) * 1.5, h = .42 + 1.0 * Math.sin(Math.PI * Math.min(1, Math.max(0, d * .9 + .05))), l = Math.hypot(1, h); sol = [Math.cos(a) / l, Math.sin(a) / l, h / l]; noche = 1 - k; cSol = mezcla([1.05, .48, .26], B.sol, suave(0, .8, k)).map(v => v * (.20 + .55 * k)); cCielo = mezcla([.24, .26, .40], B.cielo, k); }
  else { const q = (s - LUZ) / (JORNADA - LUZ), a = -2.2 + q * .9, h = 1.15, l = Math.hypot(1, h), k = Math.sin(Math.PI * Math.min(1, Math.max(0, q))) ** .3; sol = [Math.cos(a) / l, Math.sin(a) / l, h / l]; noche = 1; cSol = [.26 * k, .35 * k, .55 * k]; cCielo = mezcla([.24, .26, .40], [.21, .255, .42], k); }
  return { sol, cSol, cCielo, noche };
}

export function creaEscena(J, relieve, atlas, motor) {
  let enseres = { de: -1, l: [] };
  const P = lista(atlas), B = J.mundo.paleta, T = [...B.hoja, B.nieve], TN = [1, 1, 1, B.nieve * .9], TR = [...B.tinteRoca, B.nieve], luces = new Float32Array(POR_LUZ * 64), efectos = new Float32Array(POR_EFECTO * 900); let nL = 0, nE = 0, motas = [], cambios = -1, previo = new Map(), visto = new Float32Array(W * H), vistoU = new Uint8Array(W * H), temblor = 0, sacude = new Map();
  const r = Math.random, z = relieve.pisa, carteles = [];
  const mota = (c, x, y, h, o) => { if (motas.length < 420) motas.push({ c, x, y, z: h, vx: 0, vy: 0, vz: 0, g: 0, e: .1, ce: 0, a: r() * 6.28, va: 0, t: 0, d: 1, col: [1, 1, 1], op: 1, ...o }); };
  const chorro = (n, f) => { for (let i = 0; i < n; i++) f(r() * 6.283, r()); };
  const SUCESO = {
    hacha: q => { sacude.set(q.nodo, 1); chorro(5, (a, k) => mota(3, q.x, q.y - .1, .5, { vx: Math.cos(a) * 1.4 * k, vy: Math.sin(a) * 1.4 * k, vz: 1.5 + k, g: 7, e: .035 + .02 * k, d: .5, col: [.82, .62, .38] })); chorro(3, (a, k) => hoja(q.x + Math.cos(a) * .4, q.y + Math.sin(a) * .4, 1.3)); },
    pico: q => { sacude.set(q.nodo, 1); chorro(7, (a, k) => mota(3, q.x, q.y, .4, { vx: Math.cos(a) * 1.8 * k, vy: Math.sin(a) * 1.8 * k, vz: 1.4 + k, g: 8, e: .03 + .03 * k, d: .5, col: [.72, .70, .66] })); polvo(q.x, q.y, 2, .25); },
    hojas: q => { sacude.set(q.nodo, 1); chorro(4, a => hoja(q.x + Math.cos(a) * .3, q.y + Math.sin(a) * .3, .5)); },
    cae: q => { chorro(22, (a, k) => hoja(q.x + Math.cos(a) * .7 * k, q.y + Math.sin(a) * .7 * k, .5 + r() * 1.5)); polvo(q.x, q.y, 6, .5); }, agota: q => polvo(q.x, q.y, 5, .4),
    martillo: q => chorro(4, (a, k) => mota(3, q.x, q.y, .6, { vx: Math.cos(a) * k, vy: Math.sin(a) * k, vz: 1.2 + k, g: 7, e: .03, d: .4, col: [.80, .62, .40] })), deja: q => polvo(q.x, q.y, 2, .25),
    hecho: q => { polvo(q.x, q.y, 12, .9); cartel(q.x, q.y, EDIFICIOS[q.tipo].w > 1 ? '¡' + EDIFICIOS[q.tipo].nombre + ' lista!' : '', '#ffe2a0'); }, plano: q => polvo(q.x, q.y, 3, .5), derrumbe: q => { polvo(q.x, q.y, 16, 1.0); temblor = Math.max(temblor, .22); chorro(16, (a, k) => mota(3, q.x, q.y, .8, { vx: Math.cos(a) * 3 * k, vy: Math.sin(a) * 3 * k, vz: 2 + 2 * k, g: 8, e: .05 + .05 * k, d: .8, col: [.48, .33, .22] })); },
    astillas: q => chorro(4, (a, k) => mota(3, q.x + Math.cos(a) * .3, q.y + Math.sin(a) * .3, .7, { vx: Math.cos(a) * 2 * k, vy: Math.sin(a) * 2 * k, vz: 1.5 + k, g: 8, e: .045, d: .5, col: [.56, .40, .26] })),
    golpe: q => { if (q.quien === 'heroe') temblor = Math.max(temblor, .12); chorro(6, (a, k) => mota(3, q.x, q.y, .6, { vx: Math.cos(a) * 2 * k, vy: Math.sin(a) * 2 * k, vz: 1 + k, g: 7, e: .035 + .02 * k, d: .4, col: [.60, .10, .08] })); cartel(q.x, q.y - .5, String(Math.round(q.n)), q.quien === 'heroe' || q.quien === 'peon' ? '#ff8a76' : '#fff3d8', .7); },
    muere: q => { polvo(q.x, q.y, 7, .5); chorro(10, (a, k) => mota(3, q.x, q.y, .4, { vx: Math.cos(a) * 1.6 * k, vy: Math.sin(a) * 1.6 * k, vz: 1.5 * k, g: 6, e: .05, d: .7, col: [.45, .08, .07] })); }, aire: () => {}, entrega: q => { cartel(q.x, q.y - .6, '+' + q.n + ' ' + q.que, { madera: '#f0c890', piedra: '#dfe3ea', comida: '#c9ec95' }[q.que]); },
  };
  const hoja = (x, y, h) => mota(4, x, y, h, { vx: (r() - .5) * .9, vy: (r() - .5) * .7, vz: .2, g: .9, va: (r() - .5) * 6, e: .05 + r() * .035, d: 1.3 + r() * .6, col: [.36 * B.hoja[0], .50 * B.hoja[1], .20 * B.hoja[2]] });
  const polvo = (x, y, n, R) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, k = r() * R; mota(2, x + Math.cos(a) * k, y + Math.sin(a) * k, .15, { vx: Math.cos(a) * .5, vy: Math.sin(a) * .5, vz: .3, e: .22 + r() * .2, ce: .5, d: .8 + r() * .5, col: [.70, .60, .46], op: .5 }); } };
  const cartel = (x, y, txt, col, d = 1.1) => { if (txt) carteles.push({ x, y, txt, col, t: 0, d }); };
  const efecto = (x, y, h, e, c, az, giro, op, col = [1, 1, 1], a = 1) => { if (nE >= 900) return; efectos.set([x, y, h, e, c, az, giro, op, col[0], col[1], col[2], a], nE++ * POR_EFECTO); };
  const lumbre = (x, y, h, R, f, col) => { if (nL < 64) luces.set([x, y, h, R, ...col, f], nL++ * POR_LUZ); };
  const figura = (quien, q, x, y, o = {}) => { const a = ((Math.round(-q.g / (Math.PI / 4)) % 8) + 8) % 8, [d, espejo] = RUMBO[a], pose = quien === 'porteador' ? 'carga' + (q.pose === 'quieto' ? 0 : Math.floor(q.f) % 4) : q.pose === 'curra' ? 'curra' + Math.min(2, Math.max(0, Math.floor(q.f % 3))) : 'anda' + (q.pose === 'quieto' ? 0 : Math.floor(q.f) % 4); P.pon(`${quien}_${d}_${pose}`, x, y, z(x, y), { espejo, golpe: (q.dolor ?? 0) > 0 ? .75 : 0, ...o }); };

  return {
    P, carteles, get luces() { return luces; }, get nL() { return nL; }, get efectos() { return efectos; }, get nE() { return nE; }, get temblor() { return temblor; }, visto: vistoU,
    /** Guarda dónde estaba cada uno, para deslizarlo entre dos pasos de la simulación. */
    antes() { previo = new Map([J.e.heroe, ...J.e.peones, ...J.e.enemigos].map(q => [q, [q.x, q.y]])); },
    sucesos(l) { for (const q of l) SUCESO[q.t]?.(q); },
    /** Prepara las listas del cuadro. `k`: fracción entre pasos; `cam`: marco visible. */
    monta(k, dt, t, cam, luz, fantasma) {
      const e = J.e; P.vacia(); nL = nE = 0; temblor = Math.max(0, temblor - dt * .8); for (const [i, v] of sacude) v > .02 ? sacude.set(i, v * Math.exp(-dt * 9)) : sacude.delete(i);
      if (cambios !== J.cambios) { cambios = J.cambios; suelosPisados(J, motor); }
      let muda = false; for (let i = 0; i < W * H; i++) { const d = e.visto[i] - visto[i]; if (Math.abs(d) > .003) { visto[i] += Math.sign(d) * Math.min(Math.abs(d), dt * 1.3); const u = visto[i] * 255 | 0; if (u !== vistoU[i]) { vistoU[i] = u; muda = true; } } } if (muda) motor.tVisto.sube(vistoU);
      const dentro = (x, y, m = 2) => x > cam.x - cam.mx - m && x < cam.x + cam.mx + m && y > cam.y - cam.my - m && y < cam.y + cam.my + m + 2.4, donde = q => { const a = previo.get(q); return a && Math.hypot(a[0] - q.x, a[1] - q.y) < 1 ? [a[0] + (q.x - a[0]) * k, a[1] + (q.y - a[1]) * k] : [q.x, q.y]; };
      // naturaleza
      e.nodos.forEach((n, i) => {
        const h = hash(n.x, n.y), arbol = esArbol(n.tipo), x = n.x + .5 + (arbol ? (h - .5) * .5 : 0), y = n.y + .5 + (arbol ? (hash(n.x, n.y, 3) - .5) * .5 : 0); if (!dentro(x, y)) return; const h2 = hash(n.x, n.y, 7), s = sacude.get(i) ?? 0, giro = s * Math.sin(t * 46) * .035, zz = z(x, y);
        if (arbol) { if (n.queda > 0) P.pon(n.tipo + Math.floor(h2 * (n.tipo === 'seco' ? 2 : 4)), x, y, zz, { e: .86 + h * .36, espejo: h2 * 10 % 1 < .5 ? 1 : -1, giro: giro + Math.sin(t * .9 + x * .7 + y) * .008, tinte: n.tipo === 'pino' ? [mixa(B.hoja[0]), mixa(B.hoja[1]), mixa(B.hoja[2]), B.nieve] : [T[0] * (.86 + h2 * .28), T[1] * (.88 + h * .24), T[2], T[3]] }); else if (e.t - n.cae < 150 && !J.enCasilla(n.x, n.y)) { P.pon('tocon' + (h2 < .5 ? 0 : 1), x, y, zz, { e: .9, tinte: TN }); const c = e.t - n.cae; if (c < .9) { const f = c / .9, d = h < .5 ? 1 : -1; P.pon(n.tipo + Math.floor(h2 * (n.tipo === 'seco' ? 2 : 4)), x + d * f * f * .5, y + f * f * .2, zz, { e: .9, giro: d * f * f * 1.45, tinte: T, op: 1 - suave(.75, 1, f) }); } } }
        else if (n.tipo === 'mena') { if (n.queda > 0) P.pon('mena' + Math.floor(h2 * 3), x, y, zz, { e: .78 + .34 * n.queda / 16, giro, espejo: h < .5 ? 1 : -1, tinte: TR, todo: 1 }); } else P.pon(n.queda > 0 ? 'baya' + (h < .5 ? 0 : 1) : 'baya_sin', x, y, zz, { giro, tinte: [1, 1, 1, B.nieve * .5] });
      });
      // edificios, por etapas: solar → armazón → la pieza acabada sube desde el suelo
      for (const b of e.edificios) { const [u, v] = [b.x + EDIFICIOS[b.tipo].w / 2, b.y + EDIFICIOS[b.tipo].h / 2]; if (dentro(u, v, 3)) edificio(b, u, v, t, luz.noche); }
      for (const q of trastos()) if (dentro(q[1], q[2])) P.pon(q[0], q[1], q[2], z(q[1], q[2]), { espejo: q[3], tinte: TN, e: q[4] });
      if (fantasma) { const d = EDIFICIOS[fantasma.tipo], u = fantasma.x + d.w / 2, v = fantasma.y + d.h / 2, n = acabada(fantasma.tipo, fantasma); for (const p of n) P.pon(p, u, v, z(u, v) + .05, { op: .72, golpe: fantasma.mal ? 0 : .12, tinte: fantasma.mal ? [1.6, .5, .4, 0] : [1, 1, 1, 0] }); }
      // gente y enemigos
      for (const p of e.peones) { if (p.dentro) continue; const [x, y] = donde(p); if (dentro(x, y)) figura(p.carga && p.pose !== 'curra' ? 'porteador' : p.oficio === 'porteador' ? 'obrero' : p.oficio, p.carga && p.pose === 'quieto' ? p : p, x, y); }
      for (const q of e.enemigos) { const [x, y] = donde(q); if (dentro(x, y)) figura(q.tipo, q, x, y); }
      const h = e.heroe, [hx, hy] = donde(h); if (h.vida > 0) { const pose = h.tajo > 0 ? { ...h, pose: 'curra', f: (1 - h.tajo / .3) * 3 } : h; figura('heroe', pose, hx, hy, { e: 1.06 }); lumbre(hx, hy, 1.0, 3.4, .55 * luz.noche, [1, .72, .42]); }
      for (const f of e.flechas) { const a = Math.min(1, f.t / f.d), x = f.x + ((f.u ?? f.x) - f.x) * a, y = f.y + ((f.v ?? f.y) - f.y) * a, zz = 2.2 * (1 - a) + .5; for (let i = 0; i < 4; i++) efecto(x - ((f.u ?? f.x) - f.x) * i * .012, y - ((f.v ?? f.y) - f.y) * i * .012, zz, .045, 3, 0, 0, 1 - i * .2, [.93, .86, .68]); }
      P.ordena();
      // humo de chimeneas, motas y hojas al viento
      motas = motas.filter(m => (m.t += dt) < m.d); for (const m of motas) { m.vz -= m.g * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z = Math.max(.03, m.z + m.vz * dt); if (m.z <= .03) { m.vx *= .8; m.vy *= .8; } m.a += m.va * dt; m.e += m.ce * dt; const f = m.t / m.d; efecto(m.x, m.y, relieve.altura(m.x, m.y) + m.z, m.e, m.c, m.a, m.a, m.op * (m.c === 2 ? (1 - f) * Math.min(1, f * 6) : 1 - suave(.7, 1, f)), m.col.map(c => c * (.35 + .65 * (1 - luz.noche)))); }
      for (const c of carteles) c.t += dt; for (let i = carteles.length; i--;) if (carteles[i].t > carteles[i].d) carteles.splice(i, 1);
      return [hx, hy];
    },
  };
  /** Vida alrededor de las casas: trastos en las casillas libres pegadas a cada edificio. Solo adorno. */
  function trastos() {
    if (enseres.de === J.cambios) return enseres.l;
    const l = [], usado = new Set(), CAMINO = new Set(['c', 'p', 'e', 'a', 'r']);
    for (const b of J.e.edificios) {
      const d = EDIFICIOS[b.tipo], T = TRASTOS[b.tipo]; if (!b.hecho || !T) continue;
      const aro = []; for (let x = b.x - 1; x <= b.x + d.w; x++) for (let y = b.y; y <= b.y + d.h; y++) if (x < b.x || x >= b.x + d.w || y >= b.y + d.h) aro.push([x, y]);
      aro.sort((p, q) => hash(p[0], p[1], b.id) - hash(q[0], q[1], b.id)); let n = T.length > 3 ? 4 : 2;
      for (const [x, y] of aro) {
        if (!n) break; const k = y * W + x; if (usado.has(k) || J.enCasilla(x, y) || J.cerrado(k) || CAMINO.has(J.mundo.suelo[y]?.[x]) || (x === b.x + 1 && y === b.y + d.h)) continue;
        usado.add(k); n--; l.push([T[Math.floor(hash(x, y, 11) * T.length)], x + .3 + hash(x, y, 2) * .4, y + .3 + hash(x, y, 4) * .35, hash(x, y, 6) < .5 ? 1 : -1, .85 + hash(x, y, 8) * .2]);
      }
    }
    enseres = { de: J.cambios, l }; return l;
  }
  function mixa(v) { return 1 + (v - 1) * .35; }
  function acabada(tipo, b) { return tipo === 'casa' ? ['casa' + Math.floor(hash(b.x, b.y, 5) * 3)] : tipo === 'granja' ? ['granja2'] : tipo === 'muro' ? ['muro_p0', 'muro_e0', 'muro_w0'] : tipo === 'puerta' ? ['puerta_' + (b.gira || 'h')] : [tipo]; }
  function edificio(b, u, v, t, noche) {
    const d = EDIFICIOS[b.tipo], zz = z(u, v), G = d.w > 1, f = b.hecho ? 1 : Math.min(1, b.obra / d.obra), O = { tinte: TN };
    if (b.tipo === 'muro' || b.tipo === 'puerta') {
      const ve = b.hecho ? 99 : .12 + f * 1.3, junto = (i, j) => { const q = J.e.edificios.find(o => o.x === b.x + i && o.y === b.y + j && (o.tipo === 'muro' || o.tipo === 'puerta')); return q; }; if (b.tipo === 'puerta') { P.pon(`puerta_${b.gira || 'h'}${noche > .6 ? 'c' : ''}`, u, v, zz, { ...O, ve: ve * 1.6 }); return; }
      const l = { e: junto(1, 0), w: junto(-1, 0), n: junto(0, -1), s: junto(0, 1) }, hay = Object.entries(l).filter(([, q]) => q).map(([k]) => k); if (hay.length !== 2 || !((l.e && l.w) || (l.n && l.s)) || (b.x + b.y) % 5 === 0) P.pon('muro_p0', u, v, zz, { ...O, ve }); for (const k of hay) P.pon(`muro_${k}${hash(b.x, b.y, k.charCodeAt(0)) < .5 ? 0 : 1}`, u, v, zz, { ...O, ve }); if (!b.hecho && !hay.length) P.pon('muro_p0', u, v, zz, { ...O, ve }); return;
    }
    if (!b.hecho) {
      const lleno = (b.madera + b.piedra) / (d.madera + d.piedra); if (f <= 0 || b.tipo === 'granja' || b.tipo === 'campamento') P.pon(G && d.w === 3 ? 'solar3' : 'solar2', u, v, zz, O); if (b.tipo === 'granja') { if (f > 0) P.pon('granja0', u, v, zz + .01, { op: f }); return; } if (b.tipo === 'campamento') { if (f > 0) P.pon('campamento', u, v, zz, { ...O, ve: f * 1.6 }); return; }
      if (f > 0) P.pon(b.tipo + '_obra', u, v, zz, { ...O, ve: suave(0, .45, f) * 2.4 }); if (f > .5) P.pon(acabada(b.tipo, b)[0], u, v, zz + .01, { ...O, ve: (f - .5) * 2 * 2.6 }); else if (lleno > .3) P.pon('pila_madera', u + d.w / 2 - .5, v + d.h / 2 - .3, zz, { ...O, e: .8 }); return;
    }
    const n = b.tipo === 'granja' ? 'granja' + Math.min(3, Math.floor(b.t * 3.001)) : acabada(b.tipo, b)[0]; P.pon(n, u, v, zz, b.tipo === 'granja' ? { tinte: [1, 1, 1, 0] } : O);
    for (const [lx, ly, lz, fz] of atlas.piezas[n].l ?? []) {
      const x = u + lx, y = v - ly, h = zz + lz, tem = .88 + .12 * Math.sin(t * 9 + b.id * 3 + lx * 7) * Math.sin(t * 5.3 + b.id); if (fz > 60) { lumbre(x, y, h, 7.5, (.55 + 1.5 * noche) * tem, [1, .56, .22]); for (let i = 0; i < 3; i++) efecto(x + (i - 1) * .13, y + .04 * i, h - .62, (.50 + .10 * Math.sin(t * 7 + i * 2.1)) * (i === 1 ? 1.15 : .8), 0, i * .37 + b.id * .1, 0, 1); humo(x, y, h + .2, t, b.id, .55); efecto(x, y, h, 1.7, 1, 0, 0, .20 + .25 * noche, [1, .55, .2]); }
      else if (fz > 12) { lumbre(x, y, h, 5.2, 1.5 * noche * tem, [1, .58, .25]); if (noche > .2) { efecto(x, y, h - .32, .25 + .03 * Math.sin(t * 8 + lx), 0, b.id * .31, 0, 1); efecto(x, y, h, .9, 1, 0, 0, .35 * noche, [1, .6, .25]); } }
      else if (noche > .25) { lumbre(x, y + .2, h, 2.8, .85 * noche, [1, .66, .32]); efecto(x, y + .05, h - .1, .34, 1, 0, 0, .8 * noche, [1, .78, .4]); }
    }
    if (b.tipo === 'casa') humo(u - .76, v - .55, zz + 2.1, t, b.id, .32); if (b.vida < d.vida * .5) humo(u, v, zz + 1, t * 1.6, b.id + 9, .8);
  }
  function humo(x, y, h, t, id, e) { for (let i = 0; i < 5; i++) { const f = (t * .16 + i / 5 + id * .13) % 1; efecto(x + f * .7 + Math.sin(f * 6 + id) * .1, y - f * .25, h + f * 1.6, e * (.35 + f * 1.1), 2, i * .21 + id * .07, 0, .34 * Math.sin(Math.PI * f) , [.78, .76, .74]); } }
}

/** La tierra se pela alrededor de lo construido; se repinta solo lo que cambió. */
function suelosPisados(J, motor) {
  const d = new Uint8Array(W * H), E = J.e.edificios; for (const b of E) { const q = EDIFICIOS[b.tipo], m = b.tipo === 'muro' ? 0 : 1, f = b.tipo === 'muro' ? 92 : 150; for (let y = Math.max(0, b.y - m); y < Math.min(H, b.y + q.h + m); y++) for (let x = Math.max(0, b.x - m); x < Math.min(W, b.x + q.w + m); x++) { const fuera = x < b.x || y < b.y || x >= b.x + q.w || y >= b.y + q.h, k = y * W + x; d[k] = Math.max(d[k], fuera ? 105 : f); } }
  const a = J.pisado ?? new Uint8Array(W * H); let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let i = 0; i < d.length; i++) if (d[i] !== a[i]) { const x = i % W, y = i / W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } J.pisado = d; if (x1 >= 0) { motor.tPisado.sube(d); motor.ensucia(x0, y0, x1, y1); }
}

