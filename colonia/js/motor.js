// Motor WebGL2: pinta el mapa por trozos una sola vez y cada cuadro reúne piezas, sombras, luces y acabado.
import { CASILLAS_X as W, CASILLAS_Y as H, SUBE } from './datos.js';
import { LARGO } from './relieve.js';
import * as P from './sombreado.js';

const TROZO = 14, MARGEN = .8;                                  // casillas por trozo; casillas de sobra alrededor
export const POR_PIEZA = 20, POR_LUZ = 8, POR_EFECTO = 12;     // números por instancia

export async function cargaArte(base = 'assets/') {
  const img = async n => createImageBitmap(await (await fetch(base + n)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const [color, relieve, suelo, sueloRel, atlas] = await Promise.all([img('color.webp'), img('relieve.webp'), img('suelo.webp'), img('suelo_relieve.webp'), fetch(base + 'atlas.json').then(r => r.json())]);
  return { color, relieve, suelo, sueloRel, atlas };
}

/** `res` y `max`: detalle del suelo ya pintado y cuántos trozos se guardan. Las láminas piden más que el juego. */
export function creaMotor(lienzo, arte, { res: RES = 1024, max: MAX_TROZOS = 10 } = {}) {
  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('Este aparato no tiene WebGL 2');
  const medio = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const compila = ([v, f]) => {
    const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => i + 1 + ': ' + l).join('\n').slice(0, 9000)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u };
  };
  const prog = Object.fromEntries(Object.entries(P).map(([n, s]) => [n, compila(s)]));
  const PON = { [gl.FLOAT]: (l, v) => gl.uniform1f(l, v), [gl.FLOAT_VEC2]: (l, v) => gl.uniform2fv(l, v), [gl.FLOAT_VEC3]: (l, v) => gl.uniform3fv(l, v), [gl.FLOAT_VEC4]: (l, v) => gl.uniform4fv(l, v) };
  /** Activa un programa y le da sus valores; las texturas ocupan las unidades por orden. */
  const usa = (n, v) => { const q = prog[n]; gl.useProgram(q.p); let k = 0; for (const [nom, [l, t]] of Object.entries(q.u)) { const x = v[nom]; if (x === undefined) throw new Error(`${n}: falta ${nom}`); if (PON[t]) PON[t](l, x); else { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(x.tipo, x.t); gl.uniform1i(l, k++); } } };

  // --- texturas ----------------------------------------------------------------------------------------------------
  const textura = (w, h, interno, formato, tipo, datos = null, { mip = false, rep = false, cerca = false } = {}) => {
    const t = gl.createTexture(), T = gl.TEXTURE_2D; gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage2D(T, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, interno, w, h); if (datos) { gl.texSubImage2D(T, 0, 0, 0, w, h, formato, tipo, datos); if (mip) gl.generateMipmap(T); }
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, cerca ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, cerca ? gl.NEAREST : gl.LINEAR); for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, e, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); return { t, tipo: T, w, h };
  };
  const tColor = textura(arte.color.width, arte.color.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, arte.color, { mip: true }), tRel = textura(arte.color.width, arte.color.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, arte.relieve, { mip: true });
  const baldosas = im => { const n = im.width, k = im.height / n, t = gl.createTexture(), T = gl.TEXTURE_2D_ARRAY, c = new OffscreenCanvas(n, n).getContext('2d', { willReadFrequently: true }); gl.bindTexture(T, t); gl.texStorage3D(T, Math.floor(Math.log2(n)) + 1, gl.RGBA8, n, n, k); for (let i = 0; i < k; i++) { c.drawImage(im, 0, -i * n); gl.texSubImage3D(T, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, c.getImageData(0, 0, n, n)); } gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return { t, tipo: T }; };
  const tSuelo = baldosas(arte.suelo), tSueloRel = baldosas(arte.sueloRel), tRuido = textura(256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, ruidoContinuo(), { rep: true, mip: true });
  const dato = (canales, cerca) => { const t = textura(W, H, canales === 1 ? gl.R8 : gl.RG8, canales === 1 ? gl.RED : gl.RG, gl.UNSIGNED_BYTE, new Uint8Array(W * H * canales), { cerca }); t.sube = d => { gl.bindTexture(gl.TEXTURE_2D, t.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, canales === 1 ? gl.RED : gl.RG, gl.UNSIGNED_BYTE, d); }; return t; };
  const tVisto = dato(1), tPisado = dato(1), tMarca = dato(2, true);

  // --- geometría ---------------------------------------------------------------------------------------------------
  const cuadro = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cuadro); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vao = largos => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, cuadro); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); const paso = largos.reduce((a, c) => a + c, 0) * 4; let d = 0; largos.forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, paso, d); gl.vertexAttribDivisor(i + 1, 1); d += n * 4; }); gl.bindVertexArray(null); return { v, b, paso }; };
  const vCuadro = vao([]), vPieza = vao([4, 4, 4, 4, 4]), vLuz = vao([4, 4]), vEfecto = vao([4, 4, 4]);
  const pinta = (V, datos, n) => { if (!n) return; gl.bindVertexArray(V.v); gl.bindBuffer(gl.ARRAY_BUFFER, V.b); gl.bufferData(gl.ARRAY_BUFFER, datos.subarray(0, n * V.paso / 4), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
  const entero = () => { gl.bindVertexArray(vCuadro.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const marco = (texs, fondo) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.t, 0)); if (fondo) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fondo); gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
  const hondura = (w, h) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); return r; };
  /** Las piezas se mezclan por su borde; el canal a de G0 guarda cuánto suelo queda a la vista. */
  const mezclaPiezas = () => { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); };

  // --- el mapa, por trozos -----------------------------------------------------------------------------------------
  let mundo = null, malla = null, nIndices = 0, trozos = new Map(), reloj = 0; const hTrozo = hondura(RES, RES), libres = [];
  const camDe = (i, j) => [(i + .5) * TROZO, (j + .5) * TROZO - 1, TROZO / 2, TROZO / 2];
  const nuevoTrozo = () => { const a = textura(RES, RES, gl.RGBA8, 0, 0, null, { mip: true }), b = textura(RES, RES, gl.RGB10_A2, 0, 0, null, { mip: true }); return { a, b, f: marco([a, b], hTrozo), sucio: true, uso: 0 }; };
  const comunPiezas = cam => ({ uCam: cam, uAtlas: [arte.atlas.ancho, arte.atlas.alto], uPx: arte.atlas.px, uColor: tColor, uRelieve: tRel, uRuido: tRuido, uAltura: arte.atlas.altura });
  const pintaTrozo = (q, i, j) => {
    const cam = camDe(i, j), B = mundo.paleta; gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, RES, RES); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(.1, .1, .1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    usa('terreno', { uCam: cam, uSuelo: tSuelo, uRel: tSueloRel, uRuido: tRuido, uPisado: tPisado, uMapa: [W, H], uTh: B.tinteHierba, uTb: B.tinteBosque, uTt: B.tinteTierra, uTr: B.tinteRoca, uNieve: B.nieve }); gl.bindVertexArray(malla); gl.drawElements(gl.TRIANGLES, nIndices, gl.UNSIGNED_INT, 0);
    mezclaPiezas(); usa('pieza', comunPiezas(cam)); const d = mundo.decorado(cam[0] - cam[2] - 2, cam[1] - cam[3] - 2, cam[0] + cam[2] + 2, cam[1] + cam[3] + 3); pinta(vPieza, d.datos, d.n); gl.disable(gl.BLEND); for (const t of [q.a, q.b]) { gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D); } q.sucio = false;
  };
  const trozoEn = (i, j, urgente) => {
    const k = j * 100 + i; let q = trozos.get(k); if (!q) { if (!urgente) return null; if (trozos.size >= MAX_TROZOS) { const [viejo, v] = [...trozos].sort((a, b) => a[1].uso - b[1].uso)[0]; if (v.uso < reloj - 1) { trozos.delete(viejo); libres.push(v); } } q = libres.pop() ?? nuevoTrozo(); q.sucio = true; q.i = i; q.j = j; trozos.set(k, q); } q.uso = reloj; return q;
  };

  // --- lienzos de cada cuadro --------------------------------------------------------------------------------------
  let F = null; const rango = medio ? 1 : .25;
  const medidas = (w, h) => {
    if (F && F.w === w && F.h === h) return; if (F) { for (const t of [F.g0, F.g1, F.s, F.l]) gl.deleteTexture(t.t); for (const f of [F.fg, F.fs, F.fl]) gl.deleteFramebuffer(f); gl.deleteRenderbuffer(F.z); }
    const w2 = Math.ceil(w / 2), h2 = Math.ceil(h / 2), g0 = textura(w, h, gl.RGBA8, 0, 0), g1 = textura(w, h, gl.RGB10_A2, 0, 0), s = textura(w2, h2, gl.RGBA8, 0, 0), l = textura(w2, h2, medio ? gl.RGBA16F : gl.RGBA8, 0, 0), z = hondura(w, h); F = { w, h, w2, h2, g0, g1, s, l, z, fg: marco([g0, g1], z), fs: marco([s]), fl: marco([l]) };
  };

  return {
    gl, TROZO, SUBE, tVisto, tPisado, tMarca,
    /** Cambia de mapa: `decorado(x0, y0, x1, y1)` da las piezas fijas que caen en ese marco proyectado. */
    mundo(m, relieve, decorado) {
      mundo = { paleta: m.paleta, decorado }; for (const q of trozos.values()) libres.push(q); trozos.clear(); if (malla) gl.deleteVertexArray(malla); malla = gl.createVertexArray(); gl.bindVertexArray(malla); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, relieve.vertices, gl.STATIC_DRAW); [[3, 0], [2, 3], [4, 5]].forEach(([n, d], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, LARGO * 4, d * 4); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, relieve.indices, gl.STATIC_DRAW); gl.bindVertexArray(null); nIndices = relieve.indices.length;
    },
    /** Se repinta el suelo de esas casillas (obra nueva, tierra pisada). */
    ensucia(x0, y0, x1, y1) { for (const q of trozos.values()) { const c = camDe(q.i, q.j); if (x1 > c[0] - c[2] - 1 && x0 < c[0] + c[2] + 1 && y1 > c[1] - c[3] - 1 && y0 < c[1] + c[3] + 3) q.sucio = true; } },
    /** Los mapas de relieve del último cuadro, sobre el lienzo y casados píxel a píxel con él. `zs`: altura que será negro y blanco. */
    mapa(cual, { mx, my }, zs) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, lienzo.width, lienzo.height); usa('mapas', { u1: F.g1, uZona: [mx / (mx + MARGEN), my / (my + MARGEN)], uCual: cual === 'normal' ? 1 : 0, uZ: zs }); entero(); },
    /** Un cuadro. cam: centro y medio marco visible, en casillas proyectadas. */
    cuadro({ x, y, mx, my, w, h, piezas, nPiezas, luces, nLuces, efectos, nEfectos, t, luz, obra, niebla, rejilla = .13 }) {
      reloj++; medidas(w, h); const MX = mx + MARGEN, MY = my + MARGEN, cam = [x, y, MX, MY], zona = [mx / MX, my / MY];
      const i0 = Math.max(0, Math.floor((x - MX) / TROZO)), i1 = Math.min(Math.ceil(W / TROZO) - 1, Math.floor((x + MX) / TROZO)), j0 = Math.max(-1, Math.floor((y - MY + 1) / TROZO)), j1 = Math.min(Math.ceil(H / TROZO), Math.floor((y + MY + 1) / TROZO)), ver = [];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = trozoEn(i, j, true); if (q.sucio) pintaTrozo(q, i, j); ver.push(q); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, F.fg); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearBufferfv(gl.COLOR, 0, [.3, .28, .24, 1]); gl.clearBufferfv(gl.COLOR, 1, [.5, .5, .14, 1]); gl.clearBufferfi(gl.DEPTH_STENCIL, 0, 1, 0); gl.clear(gl.DEPTH_BUFFER_BIT);
      for (const q of ver) { usa('trozo', { uCam: cam, uSitio: camDe(q.i, q.j), u0: q.a, u1: q.b }); entero(); }
      mezclaPiezas(); usa('pieza', comunPiezas(cam)); pinta(vPieza, piezas, nPiezas); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND);
      gl.viewport(0, 0, F.w2, F.h2); gl.bindFramebuffer(gl.FRAMEBUFFER, F.fs); usa('sombra', { u1: F.g1, uRuido: tRuido, uCam: cam, uSol: luz.sol, uLado: [F.w2, F.h2] }); entero();
      gl.bindFramebuffer(gl.FRAMEBUFFER, F.fl); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]); if (nLuces) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); usa('luz', { uCam: cam, u1: F.g1, uRuido: tRuido, uRango: rango }); pinta(vLuz, luces, nLuces); gl.disable(gl.BLEND); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); const LW = lienzo.width, LH = lienzo.height; gl.viewport(0, 0, LW, LH); const B = mundo.paleta;
      usa('final', { u0: F.g0, u1: F.g1, uSombra: F.s, uLuz: F.l, uRuido: tRuido, uVisto: tVisto, uMarca: tMarca, uCam: cam, uMapa: [W, H], uPix: [w, h], uZona: zona, uSol: luz.sol, uCSol: luz.cSol, uCCielo: luz.cCielo, uClara: B.agua[0], uHonda: B.agua[1], uCNiebla: B.niebla, uT: t, uNoche: luz.noche, uRango: rango, uRejilla: obra ? .34 : rejilla, uObra: obra, uNiebla: niebla }); entero();
      if (nEfectos) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); usa('efecto', { uCam: [x, y, mx, my], u1: F.g1, uRuido: tRuido, uT: t, uZona: zona }); pinta(vEfecto, efectos, nEfectos); gl.disable(gl.BLEND); }
    },
  };
}

/** Cuatro ruidos suaves e independientes, sin costura; el canal a es grano puro para tramar sombras. */
function ruidoContinuo(n = 256) {
  const o = new Uint8Array(n * n * 4); let h = 12345; const r = () => { h = (Math.imul(h, 1103515245) + 12345) & 0x7fffffff; return h / 0x7fffffff; };
  for (let c = 0; c < 3; c++) {
    const v = new Float32Array(n * n); for (let k = 8, a = 1; k <= 128; k *= 2, a *= .55) { const g = Float32Array.from({ length: k * k }, r), e = n / k; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / e, w = y / e, i = u | 0, j = w | 0, s = t => t * t * (3 - 2 * t), p = s(u - i), q = s(w - j), G = (a, b) => g[(b % k) * k + a % k]; v[y * n + x] += a * ((G(i, j) * (1 - p) + G(i + 1, j) * p) * (1 - q) + (G(i, j + 1) * (1 - p) + G(i + 1, j + 1) * p) * q - .5); } }
    let m = 0; for (const x of v) m += x * x; m = Math.sqrt(m / v.length); for (let i = 0; i < v.length; i++) o[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + v[i] / m * 48));
  }
  for (let i = 0; i < n * n; i++) o[i * 4 + 3] = r() * 255; return o;
}
