// Las reglas del juego. No sabe nada de la pantalla: recibe órdenes, avanza PASO segundos y deja `sucesos` para dibujo y sonido.
// Todo el estado son datos sencillos, así que guardar la partida es un JSON.stringify.
import { CASILLAS_X as W, CASILLAS_Y as H, PASO, DIA, JORNADA, NOCHES_PARA_GANAR, EDIFICIOS, HEROE, PEON, ENEMIGOS, RECURSOS, INICIO, oleada } from './datos.js';
import { azar } from './azar.js';
import { ruta, campo } from './ruta.js';
import { creaMundo, edificable, transitable, VERSION } from './mundo.js';

const cerca = (l, d, tope) => { let m = null; for (const q of l) { const k = d(q); if (k < tope) { tope = k; m = q; } } return m; };
const COSAS = ['madera', 'piedra', 'comida'], hyp = Math.hypot, celda = (x, y) => Math.floor(y) * W + Math.floor(x);
export const esArbol = t => t === 'roble' || t === 'pino' || t === 'seco';
const clase = t => esArbol(t) ? 'arbol' : t;
const OFICIO = { arbol: 'lenador', mena: 'cantero', baya: 'granjero', cosechar: 'granjero', construir: 'obrero', reparar: 'obrero' };

export function creaJuego(semilla, guardada) {
  const mundo = guardada ? creaMundo(guardada.semilla, guardada.version) : creaMundo(semilla), suelo = mundo.suelo.join(''), nivel = mundo.nivel.join(''), [cx, cy] = mundo.inicio;
  const e = guardada ?? { version: VERSION, semilla, t: 0, sig: 1, azar: 1, recursos: { madera: INICIO.madera, piedra: INICIO.piedra, comida: INICIO.comida }, heroe: null, peones: [], enemigos: [], edificios: [], nodos: [], flechas: [], auto: true, fin: null, libre: false, porVenir: [], noche: 0, llegada: 20, hambre: 0, visto: new Array(W * H).fill(0), talados: 0, caidos: 0, abatidos: 0 };
  const J = { e, mundo, sucesos: [], cambios: 0 };             // `cambios` sube cuando cambia lo construido
  const ocupa = new Int32Array(W * H), nodoEn = new Int32Array(W * H).fill(-1); let acecho = null, acechoDe = -1, r = null, presupuesto = 0;
  const azarSim = () => { r ??= azar(e.semilla, 'sim' + Math.floor(e.t)); return r(); };
  const pasa = (t, x, y, o) => J.sucesos.push({ t, x, y, ...o });
  const E = id => e.edificios.find(b => b.id === id), cubre = (b, f) => { const d = EDIFICIOS[b.tipo]; for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) f(y * W + x, x, y); };
  const centro = b => [b.x + EDIFICIOS[b.tipo].w / 2, b.y + EDIFICIOS[b.tipo].h / 2];
  const marca = () => { ocupa.fill(0); for (const b of e.edificios) cubre(b, c => { ocupa[c] = b.id; }); J.cambios++; acecho = null; };

  // --- por dónde se pasa -------------------------------------------------------------------------------------------
  const solido = b => b && b.hecho && b.tipo !== 'granja' && b.tipo !== 'puerta';
  const cerrado = c => !transitable(suelo[c]) || (nodoEn[c] >= 0 && e.nodos[nodoEn[c]].tipo === 'mena') || (ocupa[c] > 0 && solido(E(ocupa[c])));
  const costePeon = c => cerrado(c) ? Infinity : nodoEn[c] >= 0 ? 2.4 : suelo[c] === 'c' ? .8 : ocupa[c] ? 1.5 : 1;
  J.cerrado = cerrado;
  const libreDe = (x, y, R, enemigo) => { for (const [i, j] of [[-R, -R], [R, -R], [-R, R], [R, R]]) { const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= W || v >= H) return false; const c = celda(u, v); if (cerrado(c) || (enemigo && ocupa[c] > 0 && E(ocupa[c])?.tipo === 'puerta' && E(ocupa[c]).hecho)) return false; } return true; };
  /** Anda resbalando por las paredes; si quedó encerrado, sale. Devuelve si se movió. */
  const mueve = (q, dx, dy, R = .26, enemigo = false) => { const dentro = !libreDe(q.x, q.y, R, enemigo), x0 = q.x, y0 = q.y; if (dentro || libreDe(q.x + dx, q.y, R, enemigo)) q.x += dx; if (dentro || libreDe(q.x, q.y + dy, R, enemigo)) q.y += dy; q.x = Math.min(W - .3, Math.max(.3, q.x)); q.y = Math.min(H - .3, Math.max(.3, q.y)); return hyp(q.x - x0, q.y - y0) > 1e-4; };

  // --- construir ---------------------------------------------------------------------------------------------------
  /** ¿Cabe aquí? Devuelve '' o el motivo por el que no. El terreno ha de ser llano, firme y estar libre. */
  J.cabe = (tipo, x, y, margen = 0) => {
    const d = EDIFICIOS[tipo]; if (x < 1 || y < 1 || x + d.w > W - 1 || y + d.h > H - 1) return 'Fuera del mapa'; const k = nivel[y * W + x];
    for (let v = y; v < y + d.h; v++) for (let u = x; u < x + d.w; u++) {
      const c = v * W + u, s = suelo[c]; if (!(edificable(s) || (s === 'c' && (tipo === 'puerta' || tipo === 'muro')))) return s === 'a' || s === 'p' ? 'Aquí hay agua' : s === 'c' ? 'Corta el camino' : 'Terreno en pendiente';
      if (nivel[c] !== k) return 'El suelo no está a la misma altura'; if (ocupa[c]) return 'Ya está ocupado'; if (nodoEn[c] >= 0 && e.nodos[nodoEn[c]].tipo === 'mena') return 'Hay una cantera';
    }
    if (margen) for (let v = y - margen; v < y + d.h + margen; v++) for (let u = x - margen; u < x + d.w + margen; u++) if (ocupa[v * W + u]) return 'Muy pegado';
    return '';
  };
  J.coloca = (tipo, x, y, mia = true, gira = '') => {
    if (J.cabe(tipo, x, y)) return null; const d = EDIFICIOS[tipo], b = { id: e.sig++, tipo, x, y, vida: d.vida, hecho: false, obra: 0, madera: 0, piedra: 0, viene: { madera: 0, piedra: 0 }, mia, gira, t: 0 };
    if (tipo === 'puerta') b.gira = gira || (ocupa[y * W + x - 1] || ocupa[y * W + x + 1] ? 'h' : ocupa[(y - 1) * W + x] || ocupa[(y + 1) * W + x] ? 'v' : 'h');
    e.edificios.push(b); marca(); pasa('plano', x + d.w / 2, y + d.h / 2); return b;
  };
  J.enCasilla = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? null : E(ocupa[Math.floor(y) * W + Math.floor(x)]) ?? null;
  J.derriba = id => { const b = E(id); if (!b || b.tipo === 'campamento' && b.id === e.edificios[0].id) return false; const d = EDIFICIOS[b.tipo], f = b.hecho ? .5 : 1; e.recursos.madera += Math.floor((b.hecho ? d.madera : b.madera) * f); e.recursos.piedra += Math.floor((b.hecho ? d.piedra : b.piedra) * f); e.edificios = e.edificios.filter(q => q !== b); marca(); pasa('derrumbe', ...centro(b)); return true; };
  const arbolesDe = b => { const l = []; cubre(b, c => nodoEn[c] >= 0 && l.push(nodoEn[c])); return l; };
  const acaba = b => { b.hecho = true; b.vida = EDIFICIOS[b.tipo].vida; b.t = 0; marca(); pasa('hecho', ...centro(b), { tipo: b.tipo }); };
  const avanzaObra = (b, s) => { const d = EDIFICIOS[b.tipo]; if (b.hecho) { b.vida = Math.min(d.vida, b.vida + s * 16); return; } if (b.madera < d.madera || b.piedra < d.piedra) return; b.obra += s; if (b.obra >= d.obra && !arbolesDe(b).length) acaba(b); };

  // --- cuentas -----------------------------------------------------------------------------------------------------
  J.camas = () => e.edificios.reduce((s, b) => s + (b.hecho ? EDIFICIOS[b.tipo].camas ?? 0 : 0), 0);
  J.tope = () => e.edificios.reduce((s, b) => s + (b.hecho ? EDIFICIOS[b.tipo].guarda ?? 0 : 0), 0);
  J.hora = () => (e.t % JORNADA) / JORNADA; J.dia = () => Math.floor(e.t / JORNADA) + 1; J.esNoche = () => e.t % JORNADA >= DIA;
  const suma = (que, n) => { e.recursos[que] = Math.min(Math.max(J.tope(), 40), e.recursos[que] + n); };
  const entregas = () => e.edificios.filter(b => b.hecho && EDIFICIOS[b.tipo].guarda), cercano = (l, x, y) => l.reduce((m, b) => { const [u, v] = centro(b), d = hyp(u - x, v - y); return d < m[1] ? [b, d] : m; }, [null, Infinity])[0];

  // --- peones: cada uno lleva una tarea con fases ------------------------------------------------------------------
  const nuevoPeon = (x, y) => { const p = { id: e.sig++, x, y, g: 1.57, vida: PEON.vida, oficio: 'porteador', tarea: null, ruta: null, carga: null, pose: 'quieto', f: 0, t: 0, dentro: 0, nombre: NOMBRES[(e.sig * 7 + e.semilla) % NOMBRES.length] }; e.peones.push(p); return p; };
  const suelta = p => { const q = p.tarea; if (q) { if (q.nodo >= 0 && e.nodos[q.nodo]?.de === p.id) e.nodos[q.nodo].de = 0; if (q.reserva) { const b = E(q.obra); if (b) b.viene[q.que] -= q.reserva; } } p.tarea = null; p.ruta = null; };
  const pegado = (c, b) => { const d = EDIFICIOS[b.tipo], x = c % W, y = c / W | 0; return x >= b.x - 1 && x <= b.x + d.w && y >= b.y - 1 && y <= b.y + d.h; };
  const manda = (p, llega, guia) => { if (presupuesto <= 0) return false; presupuesto--; const c = celda(p.x, p.y); const l = ruta(W, H, c, llega, costePeon, { guia }); if (!l) return null; p.ruta = l; return true; };
  const vaA = (p, b) => { const [u, v] = centro(b); return manda(p, b.tipo === 'granja' || !b.hecho ? c => pegado(c, b) : c => pegado(c, b) && !cerrado(c), celda(u, v)); };
  /** Sigue la ruta. true: ha llegado. */
  const anda = (p, vel) => {
    if (!p.ruta?.length) return true; const c = p.ruta[0], x = c % W + .5, y = (c / W | 0) + .5, dx = x - p.x, dy = y - p.y, d = hyp(dx, dy), s = vel * PASO;
    if (cerrado(c)) { p.ruta = null; suelta(p); return false; }
    if (d <= s) { p.x = x; p.y = y; p.ruta.shift(); } else { p.x += dx / d * s; p.y += dy / d * s; } p.g = Math.atan2(dy, dx); p.pose = p.carga ? 'carga' : 'anda'; return !p.ruta.length;
  };
  const metas = () => { const b = e.edificios.filter(q => !q.hecho), pide = k => b.reduce((s, q) => s + EDIFICIOS[q.tipo][k] - q[k], 0), t = Math.max(40, J.tope()); return { madera: Math.min(t, 34 + pide('madera')), piedra: Math.min(t, 18 + pide('piedra')), comida: Math.min(t, 16 + e.peones.length * 9) }; };
  const nodoPara = (que, x, y) => { let m = -1, dm = 1e9; const b = cercano(entregas(), x, y), [bx, by] = b ? centro(b) : [cx, cy]; e.nodos.forEach((n, i) => { if (!n.queda || n.de || RECURSOS[clase(n.tipo)].da !== que) return; const d = hyp(n.x + .5 - x, n.y + .5 - y) * .6 + hyp(n.x + .5 - bx, n.y + .5 - by); if (d < dm && !(n.mal > e.t)) { dm = d; m = i; } }); return m; };
  const ocupados = f => e.peones.filter(p => p.tarea && f(p.tarea)).length;

  const buscaTarea = p => {
    const obras = e.edificios.filter(b => !b.hecho).sort((a, b) => (b.mia - a.mia) || a.id - b.id), R = e.recursos, enObra = ocupados(q => q.obra), maxObra = Math.max(2, Math.ceil(e.peones.length * .62));
    const granja = e.edificios.find(b => b.tipo === 'granja' && b.hecho && b.t >= 1 && !ocupados(q => q.granja === b.id)); if (granja && vaA(p, granja)) return p.tarea = { tipo: 'cosechar', granja: granja.id, fase: 0 };
    if (enObra < maxObra) for (const b of obras.slice(0, 5)) {
      const d = EDIFICIOS[b.tipo], a = arbolesDe(b).find(i => !e.nodos[i].de); if (a >= 0) { if (manda(p, c => Math.max(Math.abs(c % W - e.nodos[a].x), Math.abs((c / W | 0) - e.nodos[a].y)) <= 1, e.nodos[a].y * W + e.nodos[a].x)) { e.nodos[a].de = p.id; return p.tarea = { tipo: 'recoger', nodo: a, obra: b.id, fase: 0 }; } continue; }
      for (const que of ['madera', 'piedra']) { const falta = d[que] - b[que] - b.viene[que]; if (falta > 0 && R[que] >= 1) { const n = Math.min(PEON.carga + 2, falta, Math.floor(R[que])), s = cercano(entregas(), p.x, p.y); if (!s || !vaA(p, s)) continue; b.viene[que] += n; return p.tarea = { tipo: 'acarrear', obra: b.id, que, reserva: n, fase: 0 }; } }
      if (b.madera >= d.madera && b.piedra >= d.piedra && ocupados(q => q.tipo === 'construir' && q.obra === b.id) < (d.w > 1 ? 3 : 1) && vaA(p, b)) return p.tarea = { tipo: 'construir', obra: b.id, fase: 0 };
    }
    const roto = e.edificios.find(b => b.hecho && b.vida < EDIFICIOS[b.tipo].vida * .96 && !ocupados(q => q.obra === b.id)); if (roto && R.madera >= 1 && vaA(p, roto)) return p.tarea = { tipo: 'reparar', obra: roto.id, fase: 0 };
    const m = metas(), orden = COSAS.map(k => [(R[k] + 4 * ocupados(q => q.que === k && q.tipo === 'recoger')) / m[k], k]).sort((a, b) => a[0] - b[0]);
    for (const [lleno, que] of orden) { if (lleno >= 1.25 && e.peones.length > 1) continue; const i = nodoPara(que, p.x, p.y); if (i < 0) continue; const n = e.nodos[i], ok = manda(p, c => Math.max(Math.abs(c % W - n.x), Math.abs((c / W | 0) - n.y)) <= 1 && !cerrado(c), n.y * W + n.x); if (ok === null) { n.mal = e.t + 40; continue; } if (!ok) return null; n.de = p.id; return p.tarea = { tipo: 'recoger', nodo: i, que, fase: 0 }; }
    return null;
  };

  const trabaja = p => {
    const q = p.tarea, b = q.obra ? E(q.obra) : null;
    if (q.obra && !b) return suelta(p);
    if (q.tipo === 'recoger') {
      const n = e.nodos[q.nodo], R = n && RECURSOS[clase(n.tipo)]; if (n) p.oficio = OFICIO[clase(n.tipo)];  // sin nodo: ya va de vuelta con la carga
      if (q.fase === 0 && anda(p, PEON.vel)) { q.fase = 1; p.t = 0; }
      if (q.fase === 1) {
        p.g = Math.atan2(n.y + .5 - p.y, n.x + .5 - p.x); p.pose = 'curra'; p.t += PASO; p.f = p.t / R.golpe * 3;
        if (p.t >= R.golpe) { p.t = 0; if (n.queda > 0) { pega(q.nodo, 1); p.carga = { que: R.da, n: (p.carga?.n ?? 0) + 1 }; } if (!p.carga) return suelta(p); if (n.queda <= 0 || p.carga.n >= PEON.carga) { n.de = 0; q.nodo = -1; q.fase = 2; const s = cercano(entregas(), p.x, p.y); if (!s) return suelta(p); q.s = s.id; } }
      }
      if (q.fase === 2) { const s = E(q.s); if (!s) return suelta(p); const ok = vaA(p, s); if (ok) { q.fase = 3; p.oficio = 'porteador'; } else if (ok === null) { p.carga = null; suelta(p); } }
      if (q.fase === 3 && anda(p, PEON.vel * .88)) { suma(p.carga.que, p.carga.n); pasa('entrega', p.x, p.y, { que: p.carga.que, n: p.carga.n }); p.carga = null; suelta(p); }
    } else if (q.tipo === 'cosechar') {
      const g = E(q.granja); if (!g) return suelta(p); p.oficio = 'granjero'; if (q.fase === 0 && anda(p, PEON.vel)) { q.fase = 1; p.t = 0; }
      if (q.fase === 1) { const [u, v] = centro(g); p.g = Math.atan2(v - p.y, u - p.x); p.pose = 'curra'; p.t += PASO; p.f = p.t * 2.4; if (p.t > 4) { g.t = 0; suma('comida', EDIFICIOS.granja.da); pasa('entrega', u, v, { que: 'comida', n: EDIFICIOS.granja.da }); suelta(p); } }
    } else if (q.tipo === 'acarrear') {
      if (b.hecho) return suelta(p); p.oficio = 'porteador';
      if (q.fase === 0 && anda(p, PEON.vel)) { const n = Math.min(q.reserva, Math.floor(e.recursos[q.que])); b.viene[q.que] -= q.reserva; q.reserva = n; b.viene[q.que] += n; if (n < 1) return suelta(p); e.recursos[q.que] -= n; p.carga = { que: q.que, n }; q.fase = 1; }
      if (q.fase === 1) { const ok = vaA(p, b); if (ok) q.fase = 2; else if (ok === null) { suma(q.que, p.carga.n); p.carga = null; suelta(p); return; } }
      if (q.fase === 2 && anda(p, PEON.vel * .88)) { b[q.que] += p.carga.n; b.viene[q.que] -= q.reserva; q.reserva = 0; p.carga = null; pasa('deja', p.x, p.y); suelta(p); }
    } else {
      p.oficio = 'obrero'; if (q.fase === 0 && anda(p, PEON.vel)) { q.fase = 1; p.t = 0; if (q.tipo === 'reparar') e.recursos.madera = Math.max(0, e.recursos.madera - 1); }
      if (q.fase === 1) { const [u, v] = centro(b); p.g = Math.atan2(v - p.y, u - p.x); p.pose = 'curra'; p.t += PASO; p.f = p.t / .7 * 3; if (Math.floor(p.t / .7) > Math.floor((p.t - PASO) / .7)) pasa('martillo', p.x + Math.cos(p.g) * .5, p.y + Math.sin(p.g) * .5); avanzaObra(b, PASO); if (q.tipo === 'construir' ? b.hecho : b.vida >= EDIFICIOS[b.tipo].vida || p.t > 5) suelta(p); }
    }
  };
  const pega = (i, n) => { const q = e.nodos[i], k = clase(q.tipo); q.queda -= n; pasa(k === 'mena' ? 'pico' : k === 'baya' ? 'hojas' : 'hacha', q.x + .5, q.y + .5, { nodo: i }); if (q.queda <= 0) { q.cae = e.t; if (k === 'arbol') e.talados++; if (k === 'baya') q.vuelve = e.t + RECURSOS.baya.rebrota; else nodoEn[q.y * W + q.x] = -1; pasa(k === 'arbol' ? 'cae' : 'agota', q.x + .5, q.y + .5, { nodo: i }); J.cambios++; } };
  J.pega = pega;

  const peon = p => {
    p.pose = 'quieto'; if (p.dentro) { const b = E(p.dentro); if (!J.esNoche() || !b) { p.dentro = 0; if (b) { p.y = b.y + EDIFICIOS[b.tipo].h + .4; p.x = b.x + EDIFICIOS[b.tipo].w * .55; } } else { p.vida = Math.min(PEON.vida, p.vida + PASO); return; } }
    const malo = e.enemigos.reduce((m, q) => { const d = hyp(q.x - p.x, q.y - p.y); return d < m[1] ? [q, d] : m; }, [null, 1.15])[0];
    if (malo) { suelta(p); p.g = Math.atan2(malo.y - p.y, malo.x - p.x); p.pose = 'curra'; p.t += PASO; p.f = p.t * 4; if (p.t > .8) { p.t = 0; hiere(malo, PEON.golpe, p); } return; }
    if (J.esNoche()) {
      if (p.tarea && p.tarea.tipo !== 'refugio') { if (p.carga && p.tarea.tipo === 'recoger' && p.tarea.fase === 3) return trabaja(p); if (p.carga) { suma(p.carga.que, p.carga.n); p.carga = null; } suelta(p); }
      if (!p.tarea) { const l = e.edificios.filter(b => b.hecho && EDIFICIOS[b.tipo].camas && e.peones.filter(q => q.dentro === b.id || q.tarea?.casa === b.id).length < EDIFICIOS[b.tipo].camas), b = cercano(l, p.x, p.y); if (b && vaA(p, b)) p.tarea = { tipo: 'refugio', casa: b.id }; }
      if (p.tarea && anda(p, PEON.vel * 1.15) && p.tarea) { const b = E(p.tarea.casa); if (b) { p.dentro = b.id; p.x = b.x + EDIFICIOS[b.tipo].w / 2; p.y = b.y + EDIFICIOS[b.tipo].h / 2; } suelta(p); } return;
    }
    if (p.tarea?.tipo === 'refugio') suelta(p);
    if (!p.tarea) { if (p.carga) { suma(p.carga.que, p.carga.n); p.carga = null; } p.espera = (p.espera ?? 0) - PASO; if (p.espera <= 0) { if (!buscaTarea(p)) p.espera = .6 + azarSim() * .8; } }
    if (p.tarea) trabaja(p);
  };

  // --- capataz: decide qué falta y busca dónde ponerlo -------------------------------------------------------------
  const cuenta = (t, hecho) => e.edificios.filter(b => b.tipo === t && (!hecho || b.hecho)).length;
  const murallaCerrada = () => mundo.muralla.every(([x, y]) => ocupa[y * W + x]);
  J.sitioPara = (tipo, x0 = cx, y0 = cy, lejos = 9) => {
    const d = EDIFICIOS[tipo]; let m = null, mejor = 1e9, pozos = e.edificios.filter(b => b.tipo === 'pozo'), muro = new Set(mundo.muralla.concat(mundo.puertas).map(([x, y]) => y * W + x));
    for (let y = y0 - lejos; y <= y0 + lejos; y++) for (let x = x0 - lejos; x <= x0 + lejos; x++) {
      const u = x + d.w / 2, v = y + d.h / 2, r = hyp(u - x0 - .5, v - y0 - .5); if (r > lejos - .6 || J.cabe(tipo, x, y, 1)) continue; let n = 0, toca = false; for (let j = y - 1; j <= y + d.h; j++) for (let i = x - 1; i <= x + d.w; i++) { const c = j * W + i; if (muro.has(c)) toca = true; if (nodoEn[c] >= 0) n++; } if (toca) continue;
      let c = r + n * .8 + ((x * 7 + y * 13 + e.semilla) % 5) * .12; if (tipo === 'granja') c += Math.abs(r - 6.2) * .6 + (pozos.length && !pozos.some(b => hyp(b.x + 1 - u, b.y + 1 - v) < EDIFICIOS.pozo.riega) ? 4 : 0); if (tipo === 'pozo') c += Math.abs(r - 4) * .5;
      if (c < mejor) { mejor = c; m = [x, y]; }
    }
    return m;
  };
  const capataz = () => {
    if (!e.auto || e.edificios.filter(b => !b.hecho).length >= 3) return; const P = e.peones.length, camas = J.camas() + e.edificios.filter(b => !b.hecho).reduce((s, b) => s + (EDIFICIOS[b.tipo].camas ?? 0), 0), G = cuenta('granja'), dia = J.dia(), pon = t => { const s = J.sitioPara(t) ?? J.sitioPara(t, cx, cy, t === 'granja' ? 15 : 13); return s && J.coloca(t, s[0], s[1], false); };
    if (cuenta('granja') < 1 && pon('granja')) return; if (P >= camas && pon('casa')) return; if (G < Math.ceil(P / 3.2) && pon('granja')) return; if (!cuenta('pozo') && P >= 5 && pon('pozo')) return;
    if (!cuenta('torre') && mundo.puertas.length && P >= 5 && torreEn(0)) return; if (!cuenta('almacen') && P >= 7 && pon('almacen')) return;
    if (dia >= 2 && cuenta('torre') < Math.min(6, dia) && torreEn(cuenta('torre'))) return;
    if (P >= 6 || dia >= 2) { let n = 0; for (const [x, y, g] of mundo.puertas) if (!ocupa[y * W + x] && J.coloca('puerta', x, y, false, g)) n++; const l = mundo.muralla.filter(([x, y]) => !ocupa[y * W + x]); if (l.length) { const [ax, ay] = e.edificios.findLast(b => b.tipo === 'muro' || b.tipo === 'puerta') ? (b => [b.x, b.y])(e.edificios.findLast(b => b.tipo === 'muro' || b.tipo === 'puerta')) : [cx, cy]; l.sort((a, b) => hyp(a[0] - ax, a[1] - ay) - hyp(b[0] - ax, b[1] - ay)); for (const [x, y] of l.slice(0, 5)) if (J.coloca('muro', x, y, false)) n++; } if (n) return; }
    if (P < 26) pon('casa');
  };
  /** Torres por dentro de la muralla: primero junto a las puertas y luego repartidas. */
  const torreEn = k => { const l = k < mundo.puertas.length ? mundo.puertas : mundo.muralla, [x, y] = k < mundo.puertas.length ? l[k] : l[(k * 23) % l.length], a = Math.atan2(cy - y, cx - x); let m = null, mejor = 1e9; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const u = x + i, v = y + j; if (hyp(u + 1 - cx, v + 1 - cy) > 8.4 || J.cabe('torre', u, v, 1)) continue; const d = hyp(u + 1 - x - Math.cos(a) * 2, v + 1 - y - Math.sin(a) * 2); if (d < mejor) { mejor = d; m = [u, v]; } } m ??= J.sitioPara('torre', cx, cy, 12); return m && J.coloca('torre', m[0], m[1], false); };

  // --- combate -----------------------------------------------------------------------------------------------------
  const hiere = (q, n, de) => { q.vida -= n; q.dolor = .18; const d = de ? hyp(q.x - de.x, q.y - de.y) || 1 : 1; if (de && q.tipo) mueve(q, (q.x - de.x) / d * .22, (q.y - de.y) / d * .22, .24, true); pasa('golpe', q.x, q.y, { n, quien: q.tipo ?? (q === e.heroe ? 'heroe' : 'peon') }); if (q.vida <= 0) { pasa('muere', q.x, q.y, { quien: q.tipo ?? 'peon', g: q.g }); if (q.tipo) e.abatidos++; } };
  const rompe = (b, n) => { b.vida -= n; pasa('astillas', ...centro(b), { id: b.id }); if (b.vida <= 0) { const corazon = b === e.edificios[0]; for (const p of e.peones) { if (p.dentro === b.id) p.dentro = 0; if (p.tarea?.obra === b.id) { p.carga = null; p.tarea = null; } } e.edificios = e.edificios.filter(q => q !== b); marca(); pasa('derrumbe', ...centro(b), { tipo: b.tipo }); if (corazon) e.fin = 'caida'; } };
  /** Campo de distancias hacia la colonia. Lo construido se puede atravesar a golpes, pero cuesta: prefieren rodear. */
  const mapaAcecho = () => { if (acecho && e.t - acechoDe < 3) return acecho; acechoDe = e.t; const metas_ = []; for (const b of e.edificios) if (b.hecho && !['muro', 'puerta', 'granja'].includes(b.tipo)) cubre(b, c => metas_.push(c)); return acecho = campo(W, H, metas_, c => { if (!transitable(suelo[c]) || (nodoEn[c] >= 0 && e.nodos[nodoEn[c]].tipo === 'mena')) return Infinity; const b = ocupa[c] ? E(ocupa[c]) : null; return (b?.hecho ? b.tipo === 'granja' ? 2 : 3 + b.vida / 12 : 1) + (nodoEn[c] >= 0 ? .6 : 0); }); };
  const enemigo = q => {
    const d = ENEMIGOS[q.tipo]; q.pose = 'quieto'; q.espera = Math.max(0, (q.espera ?? 0) - PASO); q.dolor = Math.max(0, (q.dolor ?? 0) - PASO);
    if (!J.esNoche()) { q.huye = (q.huye ?? 0) + PASO; if (q.huye > 9) { q.vida = -1; return; } }
    const vivos = [e.heroe.vida > 0 ? e.heroe : null, ...e.peones.filter(p => !p.dentro)].filter(Boolean); let v = null, dm = q.huye ? 0 : q.tipo === 'lobo' ? 5.5 : 3.6; for (const p of vivos) { const k = hyp(p.x - q.x, p.y - q.y); if (k < dm) { dm = k; v = p; } }
    if (v && dm < d.alcance) { q.g = Math.atan2(v.y - q.y, v.x - q.x); q.pose = 'curra'; q.f = (1 - q.espera / d.cada) * 3; if (!q.espera) { q.espera = d.cada; v === e.heroe ? danaHeroe(d.golpe, q) : hiere(v, d.golpe, q); } return; }
    let gx, gy; const c = celda(q.x, q.y), x = c % W, y = c / W | 0;
    if (q.huye) { const [ex, ey] = q.de; gx = ex + .5 - q.x; gy = ey + .5 - q.y; }
    else if (v && dm < 5.5 && mueve({ ...q }, (v.x - q.x) / dm * .1, (v.y - q.y) / dm * .1, .24, true)) { gx = v.x - q.x; gy = v.y - q.y; }
    else { const A = mapaAcecho(); let k = -1, a = A[c]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = x + i, w = y + j; if (u < 0 || w < 0 || u >= W || w >= H) continue; if (i && j && (A[y * W + u] === Infinity || A[w * W + x] === Infinity || ocupa[y * W + u] || ocupa[w * W + x])) continue; const o = A[w * W + u]; if (o < a) { a = o; k = w * W + u; } } if (k < 0) k = c; gx = k % W + .5 - q.x; gy = (k / W | 0) + .5 - q.y;
      const b = ocupa[k] ? E(ocupa[k]) : null, obra = b && b.hecho && b.tipo !== 'granja' ? b : ocupa[c] && E(ocupa[c])?.hecho && E(ocupa[c]).tipo !== 'granja' ? E(ocupa[c]) : null;
      if (obra && hyp(gx, gy) < 1.25) { q.g = Math.atan2(gy, gx); q.pose = 'curra'; q.f = (1 - q.espera / d.cada) * 3; if (!q.espera) { q.espera = d.cada; rompe(obra, d.golpe * d.muro); } return; } }
    const l = hyp(gx, gy) || 1, s = d.vel * PASO * (q.huye ? 1.3 : 1); let ex = 0, ey = 0; for (const o of e.enemigos) if (o !== q) { const k = hyp(q.x - o.x, q.y - o.y); if (k < .55 && k > .01) { ex += (q.x - o.x) / k * (.55 - k); ey += (q.y - o.y) / k * (.55 - k); } }
    q.g = Math.atan2(gy, gx); q.pose = 'anda'; mueve(q, gx / l * s + ex * .25, gy / l * s + ey * .25, .24, !q.huye);
  };
  const danaHeroe = (n, de) => { const h = e.heroe; if (h.vida <= 0) return; h.vida -= n; h.dolor = .25; h.herido = e.t; pasa('golpe', h.x, h.y, { n, quien: 'heroe' }); if (h.vida <= 0) { h.vuelve = HEROE.vuelve; pasa('muere', h.x, h.y, { quien: 'heroe', g: h.g }); } };

  /** Lo que haría ahora el botón de acción: lo más cercano, y antes que nada defenderse. */
  J.contexto = () => {
    const h = e.heroe, malo = cerca(e.enemigos, q => hyp(q.x - h.x, q.y - h.y), HEROE.alcance + .25); if (malo) return { que: 'ataque', x: malo.x, y: malo.y };
    const n = cerca(e.nodos, q => q.queda > 0 ? hyp(q.x + .5 - h.x, q.y + .5 - h.y) : 99, 1.5); if (n) return { que: clase(n.tipo), nodo: e.nodos.indexOf(n), x: n.x + .5, y: n.y + .5 };
    const b = e.edificios.find(q => (!q.hecho || q.vida < EDIFICIOS[q.tipo].vida) && hyp(centro(q)[0] - h.x, centro(q)[1] - h.y) < EDIFICIOS[q.tipo].w / 2 + 1); return b ? { que: 'obra', id: b.id, x: centro(b)[0], y: centro(b)[1] } : { que: '' };
  };

  // --- héroe -------------------------------------------------------------------------------------------------------
  const heroe = o => {
    const h = e.heroe; h.pose = 'quieto'; h.dolor = Math.max(0, (h.dolor ?? 0) - PASO);
    if (h.vida <= 0) { h.vuelve -= PASO; if (h.vuelve <= 0) { const b = e.edificios[0]; h.x = b.x + 1.5; h.y = b.y + 3.5; h.vida = HEROE.vida * .6; pasa('vuelve', h.x, h.y); } return; }
    const m = hyp(o.x, o.y); if (m > .12) { const s = HEROE.vel * PASO * Math.min(1, m) * (suelo[celda(h.x, h.y)] === 'c' ? 1.1 : 1); h.g = Math.atan2(o.y, o.x); h.pose = 'anda'; mueve(h, o.x / m * s, o.y / m * s); h.f = (h.f ?? 0) + s * 2.6; }
    if (e.t - (h.herido ?? -99) > 6) h.vida = Math.min(HEROE.vida, h.vida + HEROE.cura * PASO * (cercano(e.edificios.filter(b => b.tipo === 'campamento' && b.hecho), h.x, h.y) && hyp(h.x - cx, h.y - cy) < 4 ? 4 : 1));
    h.espera = Math.max(0, (h.espera ?? 0) - PASO); if (h.tajo > 0) { h.tajo -= PASO; h.pose = 'curra'; }
    if (o.accion && !h.espera) {
      const q = J.contexto(), n = e.nodos[q.nodo]; h.espera = HEROE.cada; h.tajo = .3; if (q.x !== undefined) h.g = Math.atan2(q.y - h.y, q.x - h.x);
      if (q.que === 'ataque') { for (const b of e.enemigos) { const d = hyp(b.x - h.x, b.y - h.y), a = Math.atan2(b.y - h.y, b.x - h.x) - h.g; if (d < HEROE.alcance + .25 && Math.cos(a) > .25) hiere(b, HEROE.golpe, h); } }
      else if (n) { const da = RECURSOS[clase(n.tipo)].da; pega(q.nodo, 1); suma(da, 1); pasa('entrega', q.x, q.y - .2, { que: da, n: 1 }); }
      else if (q.que === 'obra') { const b = E(q.id); if (!b.hecho) for (const k of ['madera', 'piedra']) { const f = Math.min(3, EDIFICIOS[b.tipo][k] - b[k], Math.floor(e.recursos[k])); if (f > 0) { e.recursos[k] -= f; b[k] += f; } } avanzaObra(b, 1.1); pasa('martillo', h.x + Math.cos(h.g) * .6, h.y + Math.sin(h.g) * .6); }
      else pasa('aire', h.x, h.y);
    }
  };

  // --- el reloj ----------------------------------------------------------------------------------------------------
  J.paso = (orden = { x: 0, y: 0, accion: false }) => {
    if (e.fin) return; const antes = J.esNoche(); e.t += PASO; r = null; presupuesto = 5; const noche = J.esNoche();
    if (noche && !antes) { e.noche = J.dia(); const o = oleada(e.noche); e.porVenir = Object.entries(o).flatMap(([tipo, n]) => Array.from({ length: n }, (_, i) => ({ tipo, en: e.t + 2 + i * (22 / Math.max(1, n)) + azarSim() * 2, por: Math.floor(azarSim() * mundo.entradas.length) }))); pasa('noche', cx, cy, { n: e.noche, cuantos: e.porVenir.length }); }
    if (!noche && antes) { e.porVenir = []; pasa('alba', cx, cy, { n: e.noche }); if (e.noche >= NOCHES_PARA_GANAR && !e.libre) { e.fin = 'victoria'; return; } }
    for (const q of e.porVenir.filter(q => q.en <= e.t)) { const [x, y] = mundo.entradas[q.por]; e.enemigos.push({ id: e.sig++, tipo: q.tipo, x: x + .5, y: y + .5, g: 0, vida: ENEMIGOS[q.tipo].vida, f: 0, de: [x, y] }); }
    e.porVenir = e.porVenir.filter(q => q.en > e.t);
    heroe(orden); for (const p of e.peones) { peon(p); if (p.pose === 'anda' || p.pose === 'carga') p.f += PASO * 6; } for (const q of e.enemigos) { enemigo(q); if (q.pose === 'anda') q.f += PASO * ENEMIGOS[q.tipo].vel * 2.6; }
    const caen = e.peones.filter(p => p.vida <= 0); for (const p of caen) { suelta(p); e.caidos++; } if (caen.length) e.peones = e.peones.filter(p => p.vida > 0); e.enemigos = e.enemigos.filter(q => q.vida > 0);
    for (const b of e.edificios) { const d = EDIFICIOS[b.tipo]; if (!b.hecho) continue; if (b.tipo === 'granja' && b.t < 1) { const [u, v] = centro(b); b.t = Math.min(1, b.t + PASO / d.crece * (e.edificios.some(q => q.tipo === 'pozo' && q.hecho && hyp(q.x + 1 - u, q.y + 1 - v) < EDIFICIOS.pozo.riega) ? 2 : 1)); } if (b.tipo === 'torre') { b.t = Math.max(0, b.t - PASO); if (!b.t) { const [u, v] = centro(b), q = e.enemigos.reduce((m, q) => { const k = hyp(q.x - u, q.y - v); return k < m[1] ? [q, k] : m; }, [null, d.alcance])[0]; if (q) { b.t = d.cada; e.flechas.push({ x: u, y: v, z: 2.2, a: q.id, t: 0, d: hyp(q.x - u, q.y - v) / 13 }); pasa('arco', u, v); } } } }
    for (const f of e.flechas) { f.t += PASO; const q = e.enemigos.find(o => o.id === f.a); if (q) { f.u = q.x; f.v = q.y; } if (f.t >= f.d && q) hiere(q, EDIFICIOS.torre.golpe, null); } e.flechas = e.flechas.filter(f => f.t < f.d);
    for (const n of e.nodos) if (n.vuelve && n.vuelve <= e.t) { n.queda = RECURSOS.baya.cuanto; n.vuelve = 0; J.cambios++; }
    // comida, hambre y recién llegados
    e.recursos.comida -= e.peones.length * PEON.come * PASO; if (e.recursos.comida <= 0) { e.recursos.comida = 0; e.hambre += PASO; if (e.hambre > 24) { e.hambre = 10; const p = e.peones[e.peones.length - 1]; if (p) { p.vida = 0; pasa('hambre', p.x, p.y); } } } else e.hambre = Math.max(0, e.hambre - PASO * 2);
    if (!noche && e.peones.length < J.camas() && e.recursos.comida > e.peones.length * 2 && (e.llegada -= PASO) <= 0) { e.llegada = 15; const [x, y] = mundo.caminos[Math.floor(azarSim() * mundo.caminos.length)].at(-12); const p = nuevoPeon(x + .5, y + .5); manda(p, c => hyp(c % W - cx, (c / W | 0) - cy) < 3.2, cy * W + cx); p.tarea = { tipo: 'llegar' }; pasa('llega', cx + .5, cy + .5, { nombre: p.nombre }); }
    for (const p of e.peones) if (p.tarea?.tipo === 'llegar' && anda(p, PEON.vel * 1.25)) suelta(p);
    if (Math.floor(e.t) !== Math.floor(e.t - PASO)) { if (!noche) capataz(); mira(); }
    if (!e.peones.length && e.recursos.comida <= 0) e.fin = 'caida';
  };
  /** Lo que se ha visto del mapa: el papel en blanco se pinta donde alguien ha estado. */
  const mira = () => { const ver = (x, y, R) => { for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(H - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(W - 1, x + R); i++) if (hyp(i + .5 - x, j + .5 - y) < R) e.visto[j * W + i] = 1; }; ver(e.heroe.x, e.heroe.y, 8.5); for (const p of e.peones) ver(p.x, p.y, 5); for (const b of e.edificios) if (b.hecho) ver(...centro(b), b.tipo === 'torre' ? 10 : 6); };

  if (guardada) { for (const n of e.nodos) if (n.queda > 0 || n.tipo === 'baya') nodoEn[n.y * W + n.x] = e.nodos.indexOf(n); marca(); }
  else {
    mundo.recursos.forEach(([tipo, x, y], i) => { e.nodos.push({ tipo, x, y, queda: RECURSOS[clase(tipo)].cuanto, de: 0 }); nodoEn[y * W + x] = i; });
    e.heroe = { x: cx + 1.2, y: cy + 2.6, g: 1.57, vida: HEROE.vida, f: 0 }; const b = J.coloca('campamento', cx - 1, cy - 1, false); acaba(b); for (let i = 0; i < INICIO.peones; i++) nuevoPeon(cx + .5 + Math.cos(i * 1.6) * 2.6, cy + .5 + Math.sin(i * 1.6) * 2.6); mira(); J.sucesos.length = 0;
  }
  return J;
}
const NOMBRES = ['Bruna', 'Tello', 'Mencía', 'Lope', 'Aldara', 'Nuño', 'Jimena', 'Gome', 'Elvira', 'Froila', 'Urraca', 'Beltrán', 'Sancha', 'Ordoño', 'Leonor', 'Munio', 'Inés', 'Fortún', 'Toda', 'Gonzalo', 'Oria', 'Ximeno', 'Aurembiaix', 'Ramiro'];
