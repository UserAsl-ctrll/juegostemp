// Une las piezas: carga, bucle, cámara, marcador, menú de obra y partida guardada.
import { CASILLAS_X as W, CASILLAS_Y as H, SUBE, PASO, DIA, JORNADA, EDIFICIOS, MENU, HEROE, NOCHES_PARA_GANAR } from './datos.js';
import { aSemilla } from './azar.js';
import { creaMundo, VERSION } from './mundo.js';
import { creaJuego } from './sim.js';
import { creaRelieve } from './relieve.js';
import { cargaArte, creaMotor } from './motor.js';
import { creaEscena, decorado, luzDe } from './escena.js';
import { creaEntrada } from './entrada.js';
import { creaSonido } from './sonido.js';

const $ = id => document.getElementById(id), lienzo = $('mapa'), rot = $('rotulos'), rc = rot.getContext('2d'), CLAVE = 'colonia.partida', sonido = creaSonido();
let arte, motor, J, relieve, escena, modo = 'titulo', obra = null, cam = { x: 0, y: 0 }, libre = null, zoom = 10.5, acum = 0, antes = 0, reloj = 0, calidad = 1, lentos = 0, rapidos = 0, medida = { w: 0, h: 0, px: 1 }, casaVista = 0, guia = 0, accionDe = null;

// --- dibujar una pieza del atlas en un botón ------------------------------------------------------------------------
function icono(nombre, t = 128) { const c = document.createElement('canvas'), p = arte.atlas.piezas[nombre], [x, y, w, h] = p.r, k = Math.min(t / w, t / h); c.width = c.height = t; c.getContext('2d').drawImage(arte.color, x, y, w, h, (t - w * k) / 2, (t - h * k) / 2, w * k, h * k); return c; }
const PINTA = { casa: 'casa0', granja: 'granja3', muro: 'muro_e0', puerta: 'puerta_h' }, ACCION = { ataque: 'heroe_ne_curra1', arbol: 'lenador_e_curra1', mena: 'cantero_e_curra1', baya: 'baya0', obra: 'obrero_e_curra1', '': 'heroe_ne_anda0' };

// --- partida --------------------------------------------------------------------------------------------------------
function monta(semilla, guardada) {
  J = creaJuego(semilla, guardada); relieve = creaRelieve(J.mundo); motor.mundo(J.mundo, relieve, decorado(J.mundo, relieve, arte.atlas)); J.pisado = null; escena = creaEscena(J, relieve, arte.atlas, motor); acum = 0; libre = null; obra = null; casaVista = 0;
  if (guardada) { escena.visto.fill(0); } const h = J.e.heroe; cam = { x: h.x, y: h.y - relieve.altura(h.x, h.y) * SUBE }; escena.antes(); location.hash = J.e.semilla;
}
const guarda = () => { if ((modo === 'juego' || modo === 'pausa') && J && !J.e.fin) try { localStorage.setItem(CLAVE, JSON.stringify(J.e)); } catch { /* sin sitio: se sigue jugando */ } };
const lee = () => { try { const e = JSON.parse(localStorage.getItem(CLAVE)); return e?.version >= 1 && e.version <= VERSION ? e : null; } catch { return null; } };
function pon(m) { modo = m; $('titulo').hidden = m !== 'titulo'; $('hud').hidden = m === 'titulo'; $('menu').hidden = m !== 'pausa' && m !== 'fin'; if (m !== 'juego') { cierraObra(); $('casa').hidden = true; } }
function titulo() { const g = lee(); pon('titulo'); $('seguir').hidden = !g; if (g) $('seguir').textContent = `Seguir: día ${Math.floor(g.t / JORNADA) + 1}, semilla ${g.semilla}`; $('semilla').value = J.e.semilla; cuentaTierra(); }
function cuentaTierra() { $('tierra').textContent = `${J.mundo.paleta.nombre}, ${J.mundo.encajado ? 'río encajado entre riscos' : 'río de llanura'}`; }
function empieza() { guia = 0; pon('juego'); sonido.arranca(); avisa(GUIA[0], 7); }
function fin() {
  const e = J.e, gana = e.fin === 'victoria'; localStorage.removeItem(CLAVE); pon('fin'); $('menut').textContent = gana ? 'La colonia resiste' : 'El fuego se apagó'; $('menup').textContent = `${gana ? `Siete noches en pie.` : `Aguantaste ${Math.max(0, e.noche - 1)} noches.`} ${e.peones.length} peones, ${e.edificios.filter(b => b.hecho).length} obras en pie, ${e.abatidos} enemigos abatidos y ${e.caidos} caídos.`; $('vuelve').textContent = gana ? 'Seguir sin fin' : 'Volver a intentarlo'; sonido.toca(gana ? 'alba' : 'derrumbe');
}
const pausa = () => { pon('pausa'); $('menut').textContent = 'Pausa'; $('menup').textContent = `Semilla ${J.e.semilla}, ${J.mundo.paleta.nombre.toLowerCase()}. Quien escriba la misma semilla jugará en esta misma tierra.`; $('vuelve').textContent = 'Seguir'; $('mudo').textContent = sonido.mudo ? 'Activar sonido' : 'Silenciar'; guarda(); };

// --- avisos ---------------------------------------------------------------------------------------------------------
let avisoHasta = 0; function avisa(t, s = 3.2, grave = false) { const a = $('aviso'); a.textContent = t; a.className = 'viva' + (grave ? ' grave' : ''); avisoHasta = reloj + s; }
const GUIA = ['Arrastra el dedo por el mapa para mover a tu héroe', 'Mantén pulsado el botón grande junto a un árbol para talar', 'Toca el botón de la obra para mandar construir', 'De noche todos se refugian: defiende el fuego'];
const SUCESOS = { noche: q => avisa(`Noche ${q.n}: vienen ${q.cuantos}`, 4, true), alba: q => { avisa(q.n < NOCHES_PARA_GANAR ? `Amanece. Quedan ${NOCHES_PARA_GANAR - q.n} noches` : 'Amanece'); guarda(); }, llega: q => avisa(`${q.nombre} se une a la colonia`), hambre: () => avisa('Un peón ha muerto de hambre. Faltan granjas', 4, true), vuelve: () => avisa('Vuelves al fuego') };

// --- modo obra ------------------------------------------------------------------------------------------------------
const linea = () => obra && (obra.tipo === 'muro' || obra.tipo === 'puerta');
function abreObra() { if (obra) return cierraObra(); const h = J.e.heroe; obra = { tipo: 'casa', x: Math.floor(h.x) - 1, y: Math.floor(h.y) - 4 }; libre = { ...cam }; $('taller').hidden = false; $('mandos').hidden = true; $('capataz').firstElementChild.checked = J.e.auto; eligePlano(MENU.find(t => J.e.recursos.madera >= EDIFICIOS[t].madera) ?? 'casa'); sonido.toca('menu'); if (guia === 2) guia = 3; }
function cierraObra() { obra = null; libre = null; $('taller').hidden = true; $('mandos').hidden = false; }
function eligePlano(t) { obra.tipo = t; const s = J.sitioPara(t) ; if (s && !linea()) { obra.x = s[0]; obra.y = s[1]; libre.x = s[0] + EDIFICIOS[t].w / 2; libre.y = s[1] - relieve.altura(s[0], s[1]) * SUBE + EDIFICIOS[t].h / 2 + ($('taller').offsetHeight / 2 - 40) / medida.px; } for (const b of $('planos').children) b.setAttribute('aria-pressed', b.dataset.t === t); revisaPlano(); marcaZonas(); }
function revisaPlano() { const d = EDIFICIOS[obra.tipo]; obra.mal = J.cabe(obra.tipo, obra.x, obra.y); $('detalle').textContent = linea() ? `${d.nombre}: toca o arrastra sobre el mapa` : obra.mal || d.sirve; $('detalle').className = obra.mal && !linea() ? 'mal' : ''; $('poner').hidden = linea(); $('poner').disabled = !!obra.mal; for (const b of $('planos').children) { const q = EDIFICIOS[b.dataset.t]; b.classList.toggle('caro', J.e.recursos.madera < q.madera || J.e.recursos.piedra < q.piedra); } }
function marcaZonas() { const m = new Uint8Array(W * H * 2); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[(y * W + x) * 2] = J.cabe('muro', x, y) ? 0 : 255; if (obra && !linea()) { const d = EDIFICIOS[obra.tipo]; for (let y = obra.y; y < obra.y + d.h; y++) for (let x = obra.x; x < obra.x + d.w; x++) if (x >= 0 && y >= 0 && x < W && y < H) m[(y * W + x) * 2 + 1] = 255; } motor.tMarca.sube(m); }
function ponAqui() { if (J.coloca(obra.tipo, obra.x, obra.y)) { sonido.toca('martillo'); avisa(`${EDIFICIOS[obra.tipo].nombre}: los peones llevan el material`); eligePlano(obra.tipo); } else sonido.toca('mal'); }
/** Píxel de pantalla → casilla del mundo, contando con que lo alto se ve desplazado. */
function mundoEn(sx, sy) { const x = cam.x + (sx - innerWidth / 2) / medida.px, p = cam.y + (sy - innerHeight / 2) / medida.px; let y = p; for (let i = 0; i < 6; i++) y = p + Math.max(0, relieve.altura(x, y)) * SUBE; return [x, y]; }
function marcaLinea(sx, sy) { const [x, y] = mundoEn(sx, sy).map(Math.floor); if (J.coloca(obra.tipo, x, y)) { sonido.toca('martillo'); marcaZonas(); } }
const entrada = creaEntrada(lienzo, $('palanca'), $('accion'), {
  obra: () => !!obra, zoom: k => { zoom = Math.min(20, Math.max(7, zoom * k)); }, tecla: c => { if (modo === 'juego') { if (c === 'KeyB') abreObra(); else if (c === 'Escape' || c === 'KeyP') obra ? cierraObra() : pausa(); else if (c === 'Enter' && obra && !linea()) ponAqui(); } else if (modo === 'pausa' && (c === 'Escape' || c === 'KeyP')) pon('juego'); },
  toque: (x, y) => { if (modo !== 'juego') return; if (obra) { if (linea()) marcaLinea(x, y); else { const [u, v] = mundoEn(x, y), d = EDIFICIOS[obra.tipo]; obra.x = Math.round(u - d.w / 2); obra.y = Math.round(v - d.h / 2); revisaPlano(); marcaZonas(); } return; } const b = J.enCasilla(...mundoEn(x, y)); if (b) abreCasa(b); },
  arrastra: (dx, dy, d, dos) => { if (obra && linea() && !dos) marcaLinea(d.x, d.y); else if (libre) { libre.x -= dx / medida.px; libre.y -= dy / medida.px; } },
});
function abreCasa(b) { const d = EDIFICIOS[b.tipo]; casaVista = b.id; $('casa').hidden = false; $('casat').textContent = d.nombre; $('casap').textContent = b.hecho ? `${d.sirve}. Resistencia ${Math.ceil(b.vida)} de ${d.vida}.` : `En obra: ${b.madera}/${d.madera} de madera${d.piedra ? `, ${b.piedra}/${d.piedra} de piedra` : ''}. Ponte al lado y pulsa el botón grande para ayudar.`; $('derribar').hidden = b === J.e.edificios[0]; }

// --- marcador -------------------------------------------------------------------------------------------------------
function marcador() {
  const e = J.e, R = e.recursos; for (const li of $('bienes').children) { const k = li.dataset.k, v = k === 'gente' ? `${e.peones.length}/${J.camas()}` : String(Math.floor(R[k])), b = li.lastElementChild; if (b.textContent !== v) b.textContent = v; li.classList.toggle('falta', k === 'comida' && R.comida < e.peones.length * 2); }
  $('vida').firstElementChild.style.width = Math.max(0, e.heroe.vida / HEROE.vida * 100) + '%'; $('dia').textContent = `Día ${J.dia()}`; const c = $('esfera').getContext('2d'), a = e.t % JORNADA / JORNADA * 6.2832, f = DIA / JORNADA * 6.2832; c.clearRect(0, 0, 112, 112); c.save(); c.translate(56, 56); c.lineWidth = 5; c.strokeStyle = '#21150f'; for (const [x, y, col] of [[0, f, '#e9bd58'], [f, 6.2832, '#2c3a5e']]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 50, x - 1.5708, y - 1.5708); c.closePath(); c.fillStyle = col; c.fill(); } c.beginPath(); c.arc(0, 0, 50, 0, 7); c.stroke(); c.rotate(a); c.beginPath(); c.moveTo(0, -44); c.lineTo(7, 4); c.lineTo(-7, 4); c.closePath(); c.fillStyle = '#8d2f2a'; c.fill(); c.lineWidth = 3; c.stroke(); c.restore();
  const q = J.contexto().que; if (q !== accionDe) { accionDe = q; $('accion').replaceChildren(icono(ACCION[q], 160)); }
}
function rotulos() {
  const w = innerWidth, h = innerHeight, k = Math.min(2, devicePixelRatio || 1); if (rot.width !== Math.round(w * k)) { rot.width = Math.round(w * k); rot.height = Math.round(h * k); } rc.setTransform(k, 0, 0, k, 0, 0); rc.clearRect(0, 0, w, h); if (modo === 'titulo') return; const px = medida.px, X = x => (x - cam.x) * px + w / 2, Y = (x, y, z) => (y - (relieve.altura(x, y) + z) * SUBE - cam.y) * px + h / 2;
  const barra = (x, y, f, col, an = .8) => { const u = X(x) - an * px / 2, v = y; rc.fillStyle = '#21150f'; rc.fillRect(u - 1.5, v - 1.5, an * px + 3, 8); rc.fillStyle = '#5a4632'; rc.fillRect(u, v, an * px, 5); rc.fillStyle = col; rc.fillRect(u, v, an * px * Math.max(0, Math.min(1, f)), 5); };
  for (const q of J.e.enemigos) if (q.vida < (q.tipo === 'lobo' ? 34 : 70)) barra(q.x, Y(q.x, q.y, 1.5), q.vida / (q.tipo === 'lobo' ? 34 : 70), '#c8402f'); for (const p of J.e.peones) if (!p.dentro && p.vida < 40) barra(p.x, Y(p.x, p.y, 1.4), p.vida / 40, '#8fb648', .6);
  for (const b of J.e.edificios) { const d = EDIFICIOS[b.tipo], x = b.x + d.w / 2, y = b.y + d.h; if (!b.hecho && d.w > 1) { const m = (b.madera + b.piedra) / (d.madera + d.piedra); barra(x, Y(x, y, 0) + 3, m < 1 ? m : b.obra / d.obra, m < 1 ? '#b98a4e' : '#e2b64a', 1.5); } else if (b.hecho && b.vida < d.vida * .96) barra(x, Y(x, y, 0) + 3, b.vida / d.vida, '#c8402f', d.w > 1 ? 1.5 : .7); }
  rc.textAlign = 'center'; rc.lineJoin = 'round'; for (const c of escena.carteles) { const f = c.t / c.d; rc.globalAlpha = Math.min(1, (1 - f) * 3); rc.font = `600 ${Math.round(Math.max(17, px * .27))}px Grenze, serif`; rc.lineWidth = 4; rc.strokeStyle = '#21150fdd'; const u = X(c.x), v = Y(c.x, c.y, 1) - f * 26; rc.strokeText(c.txt, u, v); rc.fillStyle = c.col; rc.fillText(c.txt, u, v); } rc.globalAlpha = 1;
}

// --- bucle ----------------------------------------------------------------------------------------------------------
function cuadro(ahora) {
  const dt = Math.min(.1, (ahora - antes) / 1000 || .016); antes = ahora; reloj += dt; pinta(dt); requestAnimationFrame(cuadro);
}
/** Si el móvil va justo, baja la resolución interna del dibujo; si le sobra, la sube. */
function ajusta(dt) { if (window.__fija) return; if (dt > 1 / 40) { if (++lentos > 40 && calidad > .5) { calidad = Math.max(.5, calidad - .1); lentos = rapidos = 0; } } else if (dt < 1 / 55) { if (++rapidos > 600 && calidad < 1) { calidad = Math.min(1, calidad + .1); rapidos = lentos = 0; } } else lentos = Math.max(0, lentos - 1); }
function avanza(s) {
  acum += s; let n = 0; while (acum >= PASO && n++ < 6) { acum -= PASO; escena.antes(); J.paso(obra ? { x: 0, y: 0, accion: false } : entrada); for (const q of J.sucesos) { SUCESOS[q.t]?.(q); sonido.toca(q.t, Math.hypot(q.x - cam.x, q.y - cam.y)); } escena.sucesos(J.sucesos); J.sucesos.length = 0; if (J.e.fin) { fin(); break; } } if (n >= 6) acum = 0;
}
function pinta(dt) {
  if (!J) return; if (modo === 'juego') { avanza(dt); ajusta(dt); const h = J.e.heroe; if (guia === 0 && Math.hypot(entrada.x, entrada.y) > .2) { guia = 1; avisa(GUIA[1], 8); } else if (guia === 1 && J.e.recursos.madera > 30) { guia = 2; avisa(GUIA[2], 8); } else if (guia === 3 && !obra && J.hora() > .55) { guia = 4; avisa(GUIA[3], 6); } void h; }
  if (reloj > avisoHasta) $('aviso').className = '';
  const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1), px = Math.min(w, h * .8) / zoom; medida = { w, h, px }; const CW = Math.round(w * dpr * calidad), CH = Math.round(h * dpr * calidad); if (lienzo.width !== CW || lienzo.height !== CH) { lienzo.width = CW; lienzo.height = CH; }
  const mx = w / px / 2, my = h / px / 2, H0 = J.e.heroe; let tx = H0.x + (modo === 'juego' ? entrada.x * .9 : 0), ty = H0.y - relieve.altura(H0.x, H0.y) * SUBE - .3 + (modo === 'juego' ? entrada.y * .9 : 0); if (modo === 'titulo') { tx = J.mundo.inicio[0] + 2.4 * Math.sin(reloj * .11); ty = J.mundo.inicio[1] + my * .42 + 1.6 * Math.cos(reloj * .09); } if (libre) { tx = libre.x; ty = libre.y; }
  const lim = (v, m, t) => m * 2 > t ? t / 2 : Math.min(t - m, Math.max(m, v)), q = 1 - Math.exp(-dt * (libre ? 18 : 5)); tx = lim(tx, mx, W); ty = lim(ty, my, H - .6); cam.x += (tx - cam.x) * q; cam.y += (ty - cam.y) * q; if (libre) { libre.x = lim(libre.x, mx, W); libre.y = lim(libre.y, my, H - .6); }
  const t = modo === 'titulo' ? DIA * .32 : J.e.t, luz = luzDe(t, J.mundo.paleta), tem = escena.temblor, C = { x: cam.x + (Math.random() - .5) * tem * .5, y: cam.y + (Math.random() - .5) * tem * .5, mx, my }; escena.monta(acum / PASO, dt, reloj, C, luz, obra && !linea() ? obra : null);
  const fw = Math.ceil(CW * (mx + .8) / mx / 2) * 2, fh = Math.ceil(CH * (my + .8) / my / 2) * 2, B = J.mundo.bioma; motor.cuadro({ ...C, w: fw, h: fh, piezas: escena.P.datos, nPiezas: escena.P.n, luces: escena.luces, nLuces: escena.nL, efectos: escena.efectos, nEfectos: escena.nE, t: reloj, luz, obra: obra ? 1 : 0, niebla: (B === 'marjal' ? .75 : .28) + .35 * luz.noche }); if (modo !== 'titulo') marcador(); rotulos();
}

// --- arranque -------------------------------------------------------------------------------------------------------
try {
  $('titulo').classList.add('cargando'); arte = await cargaArte(); motor = creaMotor(lienzo, arte); await document.fonts?.ready;
  for (const li of $('bienes').children) li.prepend(icono(li.dataset.i, 72)); $('obra').append(icono('solar2', 128)); $('planos').append(...MENU.map(t => { const d = EDIFICIOS[t], b = document.createElement('button'); b.type = 'button'; b.dataset.t = t; const n = document.createElement('b'), c = document.createElement('small'); n.textContent = d.nombre; c.append(icono('pila_madera', 48), String(d.madera)); if (d.piedra) c.append(icono('pila_piedra', 48), String(d.piedra)); b.append(icono(PINTA[t] ?? t, 150), n, c); b.onclick = () => { eligePlano(t); sonido.toca('menu'); }; return b; }));
  const alea = () => Math.floor(Math.random() * 1e5), hash = location.hash.slice(1); monta(hash ? aSemilla(decodeURIComponent(hash)) : lee()?.semilla ?? 7); $('titulo').classList.remove('cargando'); $('carga').hidden = true; titulo();
  const prueba = () => { const s = aSemilla($('semilla').value || alea()); if (s !== J.e.semilla) monta(s); cuentaTierra(); }; $('semilla').onchange = prueba; $('azar').onclick = () => { $('semilla').value = alea(); prueba(); }; $('nueva').onsubmit = e => { e.preventDefault(); prueba(); if (J.e.t > 0) monta(J.e.semilla); empieza(); }; $('seguir').onclick = () => { const g = lee(); monta(g.semilla, g); guia = 9; pon('juego'); sonido.arranca(); };
  $('obra').onclick = abreObra; $('hecho').onclick = cierraObra; $('poner').onclick = ponAqui; $('pausa').onclick = pausa; $('capataz').firstElementChild.onchange = e => { J.e.auto = e.target.checked; }; $('casax').onclick = () => { $('casa').hidden = true; }; $('derribar').onclick = () => { J.derriba(casaVista); $('casa').hidden = true; };
  $('vuelve').onclick = () => { if (modo === 'pausa') pon('juego'); else if (J.e.fin === 'victoria') { J.e.fin = null; J.e.libre = true; pon('juego'); } else { monta(J.e.semilla); empieza(); } }; $('mudo').onclick = () => { sonido.cambia(); $('mudo').textContent = sonido.mudo ? 'Activar sonido' : 'Silenciar'; }; $('salir').onclick = () => { guarda(); const s = J.e.semilla; monta(s); titulo(); };
  $('bajar').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(creaMundo(J.e.semilla))], { type: 'application/json' })); a.download = `tierra-${J.e.semilla}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'juego') pausa(); }); lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); guarda(); location.reload(); }); if (location.hostname.endsWith('androidplatform.net')) $('bajar').hidden = true; /* lo llama el botón Atrás de Android */ window.riscoBack = () => { if (modo === 'juego') { obra ? cierraObra() : pausa(); return true; } if (modo === 'pausa') { pon('juego'); return true; } return false; };
  window.juego = { get J() { return J; }, get modo() { return modo; }, pinta, monta, empieza, set zoom(z) { zoom = z; }, salta(s, orden) { for (let i = 0; i < s / PASO && !J.e.fin; i++) { escena.antes(); J.paso(orden?.(J)); J.sucesos.length = 0; } }, get cam() { return cam; }, mira(x, y) { libre = x == null ? null : { x, y }; if (libre) cam = { x, y }; } };
  if (!window.__quieto) requestAnimationFrame(cuadro);
} catch (e) { $('carga').textContent = `No se pudo arrancar: ${e.message.slice(0, 300)}`; console.error(e); }
