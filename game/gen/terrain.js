// Terreno por píxel (roca entintada, tierra, hierba). Función pura: cada hilo calcula sus filas.
const h2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 974634777) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
const noise = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(X, Y, s), b = h2(X + 1, Y, s), c = h2(X, Y + 1, s), d = h2(X + 1, Y + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .28 + noise(x * 4.3, y * 4.3, s + 2) * .17;
const V = { f1: 0, f2: 0, dx: 0, dy: 0, id: 0 };
function voro(x, y, size, s) {
  const X = Math.floor(x / size), Y = Math.floor(y / size); let f1 = 1e9, f2 = 1e9, dx = 0, dy = 0, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = (X + i + .12 + .76 * h2(X + i, Y + j, s)) * size, cy = (Y + j + .12 + .76 * h2(X + i, Y + j, s + 9)) * size, ax = x - cx, ay = (y - cy) * 1.12, d = Math.sqrt(ax * ax + ay * ay); if (d < f1) { f2 = f1; f1 = d; dx = ax; dy = ay; id = h2(X + i, Y + j, s + 4); } else if (d < f2) f2 = d; }
  V.f1 = f1; V.f2 = f2; V.dx = dx / size; V.dy = dy / size; V.id = id;
}
const mix = (a, b, t) => a + (b - a) * t, sat = t => t < 0 ? 0 : t > 1 ? 1 : t, ss = (a, b, t) => { t = sat((t - a) / (b - a)); return t * t * (3 - 2 * t); };

export function filas({ W, S, y0, y1, mk, mw, mh, ms, fino }) {
  const px = new Uint8ClampedArray(W * (y1 - y0) * 4); // máscara RGB: R=luz, G=hierba, B=tierra
  const M = (x, y, k) => { x = Math.max(0, Math.min(mw - 1.01, x * ms)); y = Math.max(0, Math.min(mh - 1.01, y * ms)); const X = x | 0, Y = y | 0, u = x - X, v = y - Y, i = (Y * mw + X) * 4 + k, a = mk[i], b = mk[i + 4], c = mk[i + mw * 4], d = mk[i + mw * 4 + 4]; return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) / 255; };
  for (let j = y0; j < y1; j++) for (let i = 0; i < W; i++) {
    const x = i / S, y = j / S, w1 = (noise(x * .35, y * .35, 1) - .5) * 2, w2 = (noise(x * .35, y * .35, 2) - .5) * 2, w3 = (noise(x * 1.6, y * 1.6, 3) - .5), w4 = (noise(x * 1.6, y * 1.6, 5) - .5);
    const wx = x + w1 * .9 + w3 * .5, wy = y + w2 * .9 + w4 * .5;
    const L = M(x + w1 * 3, y + w2 * 3, 0), big = noise(x * .035, y * .035, 20), rub = noise(x * .05 + 7, y * .05, 33);
    // roca: cantos redondeados con sombra violeta entre ellos; los grandes alternan con bolsas de guijarros
    const small = rub > .7, size = fino ? (small ? 8 : big > .5 ? 21 : 15) : small ? 6 : big > .5 ? 15 : 11.5; voro(wx, wy, size, small ? 50 : big > .5 ? 70 : 60);
    const e = (V.f2 - V.f1) / size, id = V.id, dir = -(V.dx + V.dy), dome = ss(.02, .3, e);
    const ct = mix(.55, 1, L); let k = 1 + (mix(.8, 1.03, dome) * (.88 + id * .24) + dir * .2 * (1 - dome * .5) - 1) * ct; k += (noise(x * 5, y * 5, 11) - .5) * .08 + (fbm(x * .7, y * .7, 12) - .5) * .2;
    const crack = Math.abs(noise(wx * .3 + id * 30, wy * .3 + id * 17, 14) - .5); if (!small && crack < .008 && id > .5) k *= .8;
    k *= mix(mix(.55, .34, L), 1, ss(.006, small ? .1 : .05, e + w3 * .012)); if (e > .1 && e < .24 && dir > .2) k *= 1.12; // junta de tinta y filo iluminado
    // estratos: cornisas que siguen la pendiente, con tinta en el borde y caída en sombra
    const alt = Math.hypot(x - 300, (y - 400) * .78) * .05 + fbm(x * .012 + 3, y * .018, 44) * 3.6 + L * 1.6 + w1 * .09 + w3 * .04, est = alt - Math.floor(alt), fuerza = ss(.5, .75, noise(x * .02, y * .02, 47) + (y > 700 ? .12 : 0)) * .55; k *= 1 - fuerza * .62 * (1 - ss(.01, .05, est)); k *= 1 - fuerza * .36 * (1 - ss(.03, .42, est)) * (.75 + .5 * noise(x * .9, y * .25, 48)); if (est > .86) k *= 1 + fuerza * .2;
    let r = mix(58, 128, L) * k, g = mix(53, 118, L) * k, b = mix(60, 110, L) * k;
    const gap = fbm(x * .03 + 4, y * .03, 40); if (L > .3 && gap > .56) { const q = ss(.56, .68, gap) * L * .72; r = mix(r, 136 * (.7 + k * .3), q); g = mix(g, 125 * (.7 + k * .3), q); b = mix(b, 114 * (.7 + k * .3), q); }
    if (fino) { const v = noise(x * .03 + 11, y * .03, 90), q = 1 - L * .6; r += (v * 9 + 4) * q; g += (v * 2 + .5) * q; b += (v * 15 + 1) * q; } // vetas violeta en la sombra
    const mg = M(x, y, 2); // tierra
    if (mg > .02) { const q = ss(.3, .62, mg + w3 * .25 + w1 * .1), n = .8 + fbm(x * .25, y * .25, 15) * .34 + (noise(x * 6, y * 6, 16) - .5) * .09, st = ss(.52, .7, fbm(x * .05, y * .05, 18)); let R = mix(146, 126, st) * n, G = mix(134, 114, st) * n, B = mix(128, 102, st) * n; if (noise(x * 2.3, y * 2.3, 19) > .87) { R *= .8; G *= .8; B *= .82; } r = mix(r, R, q); g = mix(g, G, q); b = mix(b, B, q); }
    const gr = M(x + w3 * 2.4 + w1 * 1.6, y + w4 * 2.4 + w2 * 1.6, 1); // hierba, con borde de tinta
    { const mus = Math.max(ss(.04, .36, gr) * .95, L * ss(.56, .72, fbm(x * .022 + 30, y * .022, 61)) * .5) * ss(.3, .62, fbm(x * .16, y * .16, 62)); if (mus > .01) { const n = .62 + k * .42; r = mix(r, 92 * n, mus * .8); g = mix(g, 128 * n, mus * .8); b = mix(b, 62 * n, mus * .8); } } // musgo: la piedra se sigue viendo debajo
    if (gr > .25) {
      const q = ss(.47, .5, gr); if (gr > .36 && q < 1) { const s = .55 + .45 * Math.abs(gr - .47) / .11; if (gr < .47) { r *= s; g *= s; b *= s; } }
      const a = fbm(x * .12, y * .12, 21), bl = noise(x * 1.1 + w1, y * 4.2, 22), n = .8 + a * .34 + (bl - .5) * .22 + (noise(x * 7, y * 7, 23) - .5) * .1, y2 = ss(.5, .72, fbm(x * .07 + 9, y * .07, 24)), rim = mix(.62, 1, ss(.49, .6, gr)), lit = mix(.62, 1, sat(L + .8 + (y < 210 ? .2 : 0)));
      r = mix(r, mix(86, 134, y2) * n * rim * lit, q); g = mix(g, mix(158, 148, y2) * n * rim * lit, q); b = mix(b, mix(56, 76, y2) * n * rim * lit, q);
    }
    const o = ((j - y0) * W + i) * 4; px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
  }
  return px;
}
