// Del plano en casillas al terreno continuo: alturas suaves, riscos redondeados y cuánto hay de cada suelo en cada punto.
import { CASILLAS_X as W, CASILLAS_Y as H, ESCALON } from './datos.js';
import { ruido } from './azar.js';

export const SUB = 5, VX = W * SUB + 1, VY = H * SUB + 1, LARGO = 9;  // vértices por casilla; números por vértice
const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Casillas 0/1 → campo suave en la malla (B-spline cúbica): las esquinas de la rejilla desaparecen. */
function suaviza(dato) {
  const peso = t => { const a = 1 - t; return [a * a * a / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6]; };
  const eje = n => Array.from({ length: n * SUB + 1 }, (_, i) => { const x = i / SUB - .5, b = Math.floor(x); return [[-1, 0, 1, 2].map(k => Math.min(n - 1, Math.max(0, b + k))), peso(x - b)]; });
  const ex = eje(W), ey = eje(H), t = new Float32Array(VX * H), o = new Float32Array(VX * VY);
  for (let y = 0; y < H; y++) for (let i = 0; i < VX; i++) { const [c, w] = ex[i]; t[y * VX + i] = dato(c[0], y) * w[0] + dato(c[1], y) * w[1] + dato(c[2], y) * w[2] + dato(c[3], y) * w[3]; }
  for (let j = 0; j < VY; j++) { const [c, w] = ey[j]; for (let i = 0; i < VX; i++) o[j * VX + i] = t[c[0] * VX + i] * w[0] + t[c[1] * VX + i] * w[1] + t[c[2] * VX + i] * w[2] + t[c[3] * VX + i] * w[3]; }
  return o;
}
const lee = (a, x, y) => { const u = Math.min(VX - 1.001, Math.max(0, x * SUB)), v = Math.min(VY - 1.001, Math.max(0, y * SUB)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * VX + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + VX] * (1 - p) + a[k + VX + 1] * p) * q; };

export function creaRelieve(mundo) {
  const S = (x, y) => mundo.suelo[y][x], N = (x, y) => +mundo.nivel[y][x], n = ruido(mundo.semilla, 'contorno');
  const campos = [(x, y) => N(x, y) >= 1, (x, y) => N(x, y) >= 2, (x, y) => N(x, y) >= 3, (x, y) => 'ap'.includes(S(x, y)), (x, y) => 'cpe'.includes(S(x, y)), (x, y) => S(x, y) === 'b' || (S(x, y) === 'r' && (x * 7 + y * 3) % 5 === 0), (x, y) => S(x, y) === 'g'].map(f => suaviza((x, y) => +f(x, y)));
  const h = new Float32Array(VX * VY), P = new Float32Array(VX * VY * LARGO);
  for (let j = 0, k = 0; j < VY; j++) for (let i = 0; i < VX; i++, k++) {
    const x = i / SUB, y = j / SUB, a = x + .34 * n(x * .5, y * .5, 2) + .1 * n(x * 1.7 + 9, y * 1.7, 2), b = y + .34 * n(x * .5 + 31, y * .5 + 7, 2) + .1 * n(x * 1.7, y * 1.7 + 5, 2), f = q => lee(campos[q], a, b), agua = paso(.40, .78, f(3));
    h[k] = .07 + .05 * n(x * .35, y * .35 + 50, 2) + ESCALON * (paso(.5, .9, f(0)) + paso(.5, .9, f(1)) + paso(.5, .9, f(2))) - .95 * agua;
    P.set([x, y, h[k], 0, 0, f(4), f(5), Math.max(f(6) * 1.4, paso(.1, .5, f(3))), 0], k * LARGO);
  }
  for (let j = 0, k = 0; j < VY; j++) for (let i = 0; i < VX; i++, k++) { const dx = (h[k + (i < VX - 1)] - h[k - (i > 0)]) * SUB / 2, dy = (h[k + (j < VY - 1 ? VX : 0)] - h[k - (j > 0 ? VX : 0)]) * SUB / 2, l = Math.hypot(dx, dy, 1); P[k * LARGO + 3] = -dx / l; P[k * LARGO + 4] = -dy / l; P[k * LARGO + 8] = paso(.28, .62, Math.hypot(dx, dy)); }
  const I = new Uint32Array((VX - 1) * (VY - 1) * 6); for (let j = 0, q = 0; j < VY - 1; j++) for (let i = 0; i < VX - 1; i++) { const k = j * VX + i; I[q++] = k; I[q++] = k + 1; I[q++] = k + VX; I[q++] = k + 1; I[q++] = k + VX + 1; I[q++] = k + VX; }
  const puentes = new Set(mundo.puentes.map(([x, y]) => y * W + x));
  return { vertices: P, indices: I, altura: (x, y) => lee(h, x, y), /** Dónde pisa alguien: el suelo o las tablas del puente. */ pisa: (x, y) => { const c = Math.floor(y) * W + Math.floor(x); return puentes.has(c) ? Math.max(.3, lee(h, x, y)) : Math.max(-.1, lee(h, x, y)); } };
}
