// map.json → imágenes. El pase base nunca lleva texto ni rejilla; la rejilla se dibuja encima, en otra copia.
import type { MapDoc, Point } from './schema.ts';
import { createCanvas, paint, pincel as D, detalle as detail, type Canvas, type Plan } from './engine.ts';
import { toPlan } from './document.ts';
import { fogPixels, type Fog } from './fog.ts';
import { inside } from './geometry.ts';

const LEAF = ['#4b7532', '#577b34', '#426a34', '#618238'];

/** `scale`: píxeles por unidad (par, 2–10). Con 4 sale 2256×3384. */
export function renderBase(doc: MapDoc, scale = 4): Promise<Canvas> {
  const { fogMask, heightmap: hm } = doc.terrain;
  return renderPlan(toPlan(doc), { w: doc.meta.width, h: doc.meta.height, mask: fogMask, inside: (x, y) => hm.tier[Math.floor(y / hm.cell) * hm.cols + Math.floor(x / hm.cell)] >= 0 }, scale);
}
/** La lámina: el plano hecho a mano (art/map.mjs) con el mismo acabado que los mapas por semilla. */
export function renderHandmade(original: Plan, scale = 4): Promise<Canvas> {
  const plan = structuredClone({ ...original }); // el pintor anota datos en el plano: se trabaja sobre una copia
  const wall: Point[] = plan.palisades.slice(0, 4).flatMap((p: any) => p[0]), edge = wall.slice().sort((a, b) => Math.atan2(a[1] - 400, a[0] - 285) - Math.atan2(b[1] - 400, b[0] - 285));
  const extra = plan.lamina, { awnings, muebles } = extra, mas = Object.fromEntries(['light', 'grassPatches', 'trees', 'bushes', 'decks', 'props'].map(k => [k, [...plan[k], ...extra[k]]])), houses = plan.houses.map((h: any) => muebles[h.n] ? { ...h, f: [...h.f, ...muebles[h.n]] } : h);
  return renderPlan({ ...plan, ...mas, houses, awnings: [...plan.awnings, ...awnings.map(([x, y, w, h, ...o]: any[]) => [x - w / 2, y - h / 2, w, h, ...o])], cliffs: plan.relieve }, { w: plan.W, h: plan.H, mask: plan.clouds.map(([x, y, q]: number[]) => ({ pos: [x, y], radius: Math.round(q * .62) })), inside: (x, y) => inside(edge, x, y) }, scale);
}

async function renderPlan(plan: Plan, fogAt: Fog, scale: number): Promise<Canvas> {
  if (!Number.isInteger(scale) || scale < 2 || scale > 10 || scale % 2) throw new Error('La escala debe ser 2, 4, 6, 8 o 10');
  const { cv } = await paint(plan, scale), c = cv.getContext('2d'); // el contexto ya viene escalado a unidades
  // lo que queda por encima de la gente: toldos, copas y el águila en su nido
  for (const [x, y, w, h, color, style, rot = 0, cloth = 0] of plan.awnings) { D.reseed(cloth * 31 + Math.round(x + w / 2)); D.at(c, x + w / 2, y + h / 2, rot, () => detail.toldo(c, w, h, color, style)); }
  plan.trees.forEach(([x, y, r]: number[], i: number) => { D.reseed(40 + i); D.at(c, x, y, 0, () => detail.copa(c, r, LEAF[i % 4])); });
  eagle(c, plan.roost);
  develop(cv, scale);
  const f = fogPixels(fogAt), fog = createCanvas(f.w, f.h), k = fog.getContext('2d'), img = k.createImageData(f.w, f.h); img.data.set(f.data); k.putImageData(img, 0, 0);
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(fog, 0, 0, f.w, f.h); c.restore();
  return cv;
}

/** Revelado: realza la línea de tinta (máscara de enfoque) y neutraliza el magenta de las sombras. */
function develop(cv: Canvas, scale: number) {
  const { width: w, height: h } = cv, soft = createCanvas(w, h), s = soft.getContext('2d'); s.filter = `blur(${.5 * scale}px)`; s.drawImage(cv, 0, 0);
  const c = cv.getContext('2d'), img = c.getImageData(0, 0, w, h), a = img.data, b = s.getImageData(0, 0, w, h).data, AMOUNT = .5;
  for (let i = 0; i < a.length; i += 4) {
    const dark = Math.max(0, 1 - (a[i] + a[i + 1] + a[i + 2]) / 480), edge = AMOUNT * ((a[i] - b[i]) + (a[i + 1] - b[i + 1]) * 2 + (a[i + 2] - b[i + 2])) / 4; // solo luminancia: no tiñe los bordes
    const l = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11, tint = (v: number) => l * .98 + (v - l) * .86; // tinta algo apagada, como acuarela
    const R = tint(a[i]), G = tint(a[i + 1]), B = tint(a[i + 2]); a[i] = R + edge - 4 * dark; a[i + 1] = G + edge + 2 * dark; a[i + 2] = B + edge;
  }
  c.putImageData(img, 0, 0);
}

function eagle(c: any, [x, y]: Point) {
  D.reseed(8); D.at(c, x - 5, y - 7, 200, () => {
    for (const s of [-1, 1]) D.at(c, 0, s * 2, 0, () => { for (let i = 9; i >= 0; i--) { const a = s * (1.95 - i * .105), l = 15 + i * .75; c.beginPath(); c.ellipse(Math.cos(a) * l * .55, Math.sin(a) * l * .55, l * .56, 1.75, a, 0, 7); c.fillStyle = i % 2 ? '#573520' : '#6b4226'; c.fill(); D.ink(c, .26); } c.beginPath(); c.ellipse(1.5, s * 4.6, 5.4, 2.6, s * .9, 0, 7); c.fillStyle = '#85532f'; c.fill(); D.ink(c, .26); });
    for (let i = -3; i < 4; i++) D.at(c, -9, 0, i * 8, () => { c.beginPath(); c.ellipse(-4, 0, 5.4, 1.2, 0, 0, 7); c.fillStyle = i % 2 ? '#50301c' : '#643c22'; c.fill(); D.ink(c, .25); });
    c.beginPath(); c.ellipse(-1, 0, 9.5, 3.9, 0, 0, 7); c.fillStyle = '#7b4a2b'; c.fill(); D.ink(c, .36); D.disc(c, 8.6, 0, 2.9, '#f0e6d2', { lw: .34 }); c.beginPath(); c.moveTo(10.8, -1.1); c.quadraticCurveTo(14.6, -.5, 14.8, .4); c.quadraticCurveTo(13, .9, 10.8, 1.1); c.closePath(); c.fillStyle = '#f0b52f'; c.fill(); D.ink(c, .26);
  });
}

const LABEL = { gate: 'PORTÓN', market: 'MERCADO', plaza: 'PLAZA' } as Record<string, string>, letter = (i: number): string => (i >= 26 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
export const GRID = { square: 4, block: 5 }; // una casilla = 4 unidades; trazo fuerte y coordenada cada 5 casillas

/** Copia el pase base y le superpone rejilla vectorial, coordenadas, nombres y cotas. */
export function renderGrid(base: Canvas, doc: MapDoc): Canvas {
  const { width: W, height: H } = doc.meta, S = base.width / W, cv = createCanvas(base.width, base.height), c = cv.getContext('2d'); c.drawImage(base, 0, 0); c.scale(S, S);
  const lines = (step: number, color: string, w: number) => { c.beginPath(); for (let x = step; x < W; x += step) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = step; y < H; y += step) { c.moveTo(0, y); c.lineTo(W, y); } c.strokeStyle = color; c.lineWidth = w; c.stroke(); };
  const B = GRID.square * GRID.block; lines(GRID.square, 'rgba(14,8,22,.28)', .16); lines(B, 'rgba(14,8,22,.55)', .34);
  const text = (t: string, x: number, y: number, px: number, color = '#fff6e2') => { c.font = `700 ${px}px "DejaVu Sans", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = px * .32; c.strokeStyle = 'rgba(20,10,26,.88)'; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y); };
  for (let i = 0; i * B < W; i++) text(letter(i), i * B + B / 2, 4, 4.4); for (let j = 0; j * B < H; j++) text(String(j + 1), 5, j * B + B / 2, 4.4);
  for (const b of doc.buildings) { const words = b.name.split(' '), half = Math.ceil(words.length / 2), rows = b.name.length > 15 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [b.name]; rows.forEach((t, i) => text(t, b.pos[0], b.pos[1] + (i - (rows.length - 1) / 2) * 5.6, b.large ? 5.4 : 4.4)); text(`cota ${b.tier}`, b.pos[0], b.pos[1] + rows.length * 3.1 + 2.6, 3.2, '#ffd98a'); }
  const named = new Set<string>(); for (const n of doc.graph.nodes) if (LABEL[n.kind] && !named.has(n.kind)) { named.add(n.kind); text(LABEL[n.kind], n.pos[0], n.pos[1] - 7, 5.4, '#ffe2a8'); }
  return cv;
}
