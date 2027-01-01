// Niebla del borde: cada bolsa de `fogMask` define dónde; un ruido fractal propio le da jirones. Función pura → RGBA.
const hash = (x: number, y: number, s: number) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 974634777) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise = (x: number, y: number, s: number) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(X, Y, s), b = hash(X + 1, Y, s), c = hash(X, Y + 1, s), d = hash(X + 1, Y + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const smooth = (a: number, b: number, t: number) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };

const PUFFS = [[-25, 40, 42], [-9, 54, 36], [15, 50, 30], [70, 12, 44], [40, 110, 52]];

export interface Fog { w: number; h: number; mask: { pos: number[]; radius: number }[]; inside: (x: number, y: number) => boolean; falls?: number[] | null }
export function fogPixels({ w, h, mask, inside, falls }: Fog): { w: number; h: number; data: Uint8ClampedArray } {
  const data = new Uint8ClampedArray(w * h * 4), s = mask.length * 31 + mask.reduce((a, f) => a + f.radius, 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let d = 0; for (const f of mask) { const q = ((x - f.pos[0]) ** 2 + (y - f.pos[1]) ** 2) / f.radius ** 2; if (q < 1) d += (1 - q) ** 2; } if (d <= 0 && !falls) continue;
    const wx = x + 26 * noise(x * .018, y * .018, s), wy = y + 26 * noise(x * .018, y * .018, s + 1), n = noise(wx * .02, wy * .024, s + 2) * .5 + noise(wx * .047, wy * .055, s + 3) * .27 + noise(wx * .11, wy * .13, s + 4) * .15 + noise(wx * .26, wy * .3, s + 5) * .08;
    let a = smooth(.34, 1.02, Math.min(1, d) * .6 + n * .95 - .2) * (inside(x, y) ? .22 : .78);
    if (falls) { // junto a la cascada la niebla se abre y quedan nubes sueltas a los lados del agua
      const dx = x - falls[0], dy = y - falls[1]; a *= .3 + .7 * smooth(.5, 1.2, Math.hypot(dx / 84, (dy - 40) / 66));
      const px = dx + 22 * (noise(x * .05, y * .07, 91) - .5) + 9 * (noise(x * .13, y * .17, 92) - .5), py = dy + 18 * (noise(x * .045, y * .07, 93) - .5) + 7 * (noise(x * .14, y * .2, 94) - .5); let b = 0; for (const [u, v, r] of PUFFS) { const q = ((px - u) ** 2 + ((py - v) * 1.2) ** 2) / r ** 2; if (q < 1) b += (1 - q) ** 2; }
      a = Math.max(a, .8 * smooth(0, 1.35, b) * smooth(-.15, .8, n + b * .2) * (1 - .5 * (1 - smooth(1.5, 7, Math.abs(dx))) * (1 - smooth(50, 64, dy))) * smooth(2, 20, dy));
    }
    const t = 206 + 46 * n, i = (y * w + x) * 4;
    data[i] = t; data[i + 1] = t; data[i + 2] = t + 9; data[i + 3] = a * 255;
  }
  return { w, h, data };
}
