import type { Building, Point, Polygon, Room } from './schema.ts';
export const r1 = (v: number) => Math.round(v * 10) / 10;
export const turn = (x: number, y: number, deg: number): Point => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
export const toWorld = (b: { pos: Point; rot: number }, x: number, y: number): Point => { const [a, c] = turn(x, y, b.rot); return [a + b.pos[0], c + b.pos[1]]; };
export const toLocal = (b: { pos: Point; rot: number }, x: number, y: number): Point => turn(x - b.pos[0], y - b.pos[1], -b.rot);
export const corners = ([x, y, w, h]: Room['rect']): Polygon => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const rectAround = (a: Point, b: Point, w: number): Polygon => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: Point = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; };
export const inside = (p: Polygon, x: number, y: number) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
/** Solape de dos polígonos convexos por ejes separadores; `slack` tolera que compartan borde. */
export function overlap(a: Polygon, b: Polygon, slack = .5): boolean {
  for (const p of [a, b]) for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length], l = Math.hypot(x2 - x1, y2 - y1), n = [(y1 - y2) / l, (x2 - x1) / l], f = (q: Polygon) => q.map(v => v[0] * n[0] + v[1] * n[1]), A = f(a), B = f(b); if (Math.max(...A) <= Math.min(...B) + slack || Math.max(...B) <= Math.min(...A) + slack) return false; }
  return true;
}
export const roomPolygons = (b: Building) => b.rooms.map(r => corners(r.rect).map(([x, y]) => toWorld(b, x, y)));
/** Contorno exterior de una unión de rectángulos alineados y contiguos. */
export function outline(rects: Room['rect'][]): Polygon {
  const xs = [...new Set(rects.flatMap(r => [r[0], r[0] + r[2]]))].sort((a, b) => a - b), ys = [...new Set(rects.flatMap(r => [r[1], r[1] + r[3]]))].sort((a, b) => a - b);
  const full = (i: number, j: number) => i >= 0 && j >= 0 && i < xs.length - 1 && j < ys.length - 1 && rects.some(r => xs[i] >= r[0] && xs[i + 1] <= r[0] + r[2] && ys[j] >= r[1] && ys[j + 1] <= r[1] + r[3]);
  const next = new Map<string, Point[]>(), add = (a: Point, b: Point) => { const k = a.join(); next.set(k, [...(next.get(k) ?? []), b]); };
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { if (!full(i, j)) continue; const [x, X, y, Y] = [xs[i], xs[i + 1], ys[j], ys[j + 1]]; if (!full(i, j - 1)) add([x, y], [X, y]); if (!full(i + 1, j)) add([X, y], [X, Y]); if (!full(i, j + 1)) add([X, Y], [x, Y]); if (!full(i - 1, j)) add([x, Y], [x, y]); }
  const loops: Polygon[] = []; while (next.size) { const start = next.keys().next().value!, loop: Polygon = []; let k = start; do { const l = next.get(k)!, p = l.pop()!; if (!l.length) next.delete(k); loop.push(p); k = p.join(); } while (k !== start && next.has(k)); loops.push(loop); }
  const area = (p: Polygon) => Math.abs(p.reduce((s, q, i) => { const b = p[(i + 1) % p.length]; return s + q[0] * b[1] - b[0] * q[1]; }, 0)), p = loops.sort((a, b) => area(b) - area(a))[0];
  return p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return !(a[0] === q[0] && q[0] === b[0]) && !(a[1] === q[1] && q[1] === b[1]); });
}
