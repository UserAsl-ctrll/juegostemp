// Amuebla una habitación según su tipo: pega muebles a la pared y respeta puertas y paso.
import { size, flat, rnd, rr, reseed } from './draw.js';
// w = contra la pared, k = en esquina, c = al centro
const KIT = {
  fogon: ['firepit c', 'bookcase w', 'cabinet w', 'sofa w', 'counter w', 'shelf w', 'barrel k', 'chest w', 'squaretable r', 'plant k', 'sacks k', 'crate k', 'cabinet w', 'night w', 'shelf w', 'rack w', 'barrel w', 'plant w', 'crate w'],
  living: ['hearth w', 'rug c', 'roundtable c', 'cabinet w', 'shelf w', 'bookcase w', 'sofa w', 'plant k', 'barrel k', 'night w', 'chest w', 'counter w', 'sacks k', 'crate k', 'shelf w', 'plant w'],
  great: ['firepit c', 'squaretable r', 'cabinet w', 'cabinet w', 'bookcase w', 'wardrobe w', 'rack w', 'barrel k', 'crate k', 'chest w', 'armor k', 'bookcase w', 'sacks w', 'shelf w', 'plant k'],
  bed: ['bed k', 'chest w', 'night w', 'cabinet w', 'wardrobe w', 'shelf w', 'plant k', 'crate k', 'night w'], bigbed: ['bigbed w', 'rug c', 'wardrobe w', 'night w', 'chest w', 'bookcase w', 'plant k', 'desk w', 'night w'],
  kitchen: ['oven w', 'counter w', 'counter w', 'cabinet w', 'shelf w', 'barrel k', 'sacks k', 'crate k', 'cauldron w', 'counter w', 'keg w', 'roundtable c', 'shelf w', 'barrel w', 'sacks w', 'counter w'], bath: ['tub k', 'bucket w', 'cabinet w', 'shelf w', 'barrel k', 'plant k', 'bucket w', 'night w'],
  store: ['barrel k', 'crate k', 'crate w', 'shelf w', 'sacks k', 'barrel w', 'keg w', 'crate w', 'sacks w', 'barrel w', 'crate k'], hall: ['plant k', 'shelf w', 'night w', 'armor k', 'plant w'], porch: [],
  dining: ['rug c', 'longtable c', 'plant k', 'plant k', 'shelf w', 'keg w', 'armor k', 'night k'],
  manor: ['hearth w', 'stagerug c', 'statue c', 'sofa w', 'bookcase w', 'roundtable r', 'roundtable r', 'plant k', 'plant k', 'bookcase w', 'armor w', 'armor w', 'chest w', 'sofa w', 'desk w', 'keg w', 'bookcase w', 'plant k', 'rack w'],
  study: ['stagerug c', 'desk c', 'bookcase w', 'bookcase w', 'bookcase w', 'bookcase w', 'plant k', 'chest w', 'armor k', 'sofa w', 'armor k', 'plant k'],
  tavern: ['roundtable r', 'roundtable r', 'roundtable r', 'roundtable r', 'roundtable r', 'plant k', 'keg w', 'barrel w', 'bench w', 'shelf w'], bar: ['bartable c', 'keg w', 'keg w', 'keg w', 'shelf w', 'barrel k', 'crate k', 'keg w'],
  stage: ['stagerug k', 'piano k', 'hearth w', 'roundtable r', 'roundtable r', 'roundtable r', 'roundtable r', 'roundtable r', 'roundtable r', 'squaretable r', 'bench w', 'keg w', 'cabinet w', 'plant k', 'bookcase w', 'sofa w', 'barrel k', 'bench w', 'shelf w'],
  smith: ['forgefire w', 'anvil c', 'workbench w', 'rack w', 'barrel k', 'crate k', 'grind w', 'bucket w', 'rack w', 'logs w', 'barrel w', 'sacks k'], shop: ['rug c', 'counter w', 'rack w', 'armor w', 'armor w', 'rack w', 'chest w', 'bookcase w', 'wardrobe w', 'roundtable c'],
  yard: ['logs w', 'workbench w', 'plankstackb w', 'grind w', 'barrel k', 'barrel w', 'crate k', 'crate w', 'anvil c', 'rack w', 'barrel w', 'cauldron w', 'plankstackb r', 'sacks w', 'crate w', 'workbench w', 'logs r'],
};
const SALA = ['armchair', 'squaretable', 'fur', 'baul', 'crate', 'armchair', 'sofa', 'night'], CENTRO = { living: SALA, fogon: SALA, great: SALA, manor: ['armchair', 'sofa', 'baul', 'squaretable'], kitchen: ['counter', 'crate', 'sacks', 'baul'], bed: ['fur', 'baul', 'night'], bigbed: ['fur', 'baul'], yard: ['logs', 'crate', 'workbench', 'plankstackb', 'barrel'], smith: ['crate', 'barrel', 'workbench'], shop: ['fur', 'armor', 'chest'], study: ['fur', 'armchair', 'night'], store: ['crate', 'barrel'] };
const CASA = ['cabinet', 'shelf', 'bookcase', 'crate', 'barrel', 'counter', 'sacks', 'night', 'wardrobe', 'bucket', 'plant'], RELLENO = { living: CASA, fogon: CASA, great: CASA, kitchen: ['counter', 'cabinet', 'shelf', 'barrel', 'sacks', 'crate', 'bucket'], bed: ['cabinet', 'night', 'shelf', 'crate', 'bookcase', 'bucket'], bigbed: ['cabinet', 'night', 'bookcase'], bath: ['shelf', 'bucket', 'barrel'], store: ['barrel', 'crate', 'sacks', 'shelf'], manor: CASA, study: ['bookcase', 'cabinet'], dining: ['cabinet', 'plant', 'night'], tavern: ['barrel', 'crate', 'bucket'], stage: ['barrel', 'cabinet', 'crate'], bar: ['barrel', 'shelf', 'crate'], smith: ['crate', 'barrel', 'rack', 'bucket'], shop: ['rack', 'shelf', 'crate', 'cabinet'], yard: ['crate', 'barrel', 'sacks', 'workbench', 'bucket'] };
const SZ = { ...size, plankstackb: [13, 5], bench: [11, 3], stagerug: [26, 20] };
export function furnish([x, y, w, h, kind], doors) {
  const out = [], taken = [], pad = 1.1;
  const free = (a, clr = .25) => a[0] >= x + .6 && a[1] >= y + .6 && a[2] <= x + w - .6 && a[3] <= y + h - .6 && taken.every(t => a[2] + clr <= t[0] || a[0] - clr >= t[2] || a[3] + clr <= t[1] || a[1] - clr >= t[3]) &&
    doors.every(d => { const g = 4.8, k = (d[3] || 7) / 2 + .6, bx = d[2] === 'h' ? [d[0] - k, d[1] - g, d[0] + k, d[1] + g] : [d[0] - g, d[1] - k, d[0] + g, d[1] + k]; return a[2] <= bx[0] || a[0] >= bx[2] || a[3] <= bx[1] || a[1] >= bx[3]; });
  for (const it of KIT[kind] || []) {
    let [n, how] = it.split(' '); let [sw, sh] = SZ[n] || [4, 4]; const isFlat = flat.has(n);
    if (isFlat) { sw = Math.min(n === 'stagerug' ? 30 : 15, w - 6); sh = Math.min(n === 'stagerug' ? 20 : 11, h - 6); if (sw < 5 || sh < 4) continue; if (how === 'k') { out.push({ n: 'rug', x: x + sw / 2 + 4, y: y + sh / 2 + 4, r: 0, o: { w: sw, h: sh, col: '#9a7a42' } }); continue; } if (rnd() < .6) out.push({ n: 'rug', x: x + w / 2, y: y + h / 2, r: 0, o: { w: sw, h: sh } }); continue; }
    const real = n === 'plankstackb' ? 'plankstack' : n === 'harp' ? 'armor' : n;
    if (how === 'c') { const c = [x + w / 2, y + h / 2], a = [c[0] - sw / 2, c[1] - sh / 2, c[0] + sw / 2, c[1] + sh / 2]; if (w > sw + 6 && h > sh + 1 && free(a) || n === 'bartable') { taken.push([a[0] - 2.6, a[1] - 2.6, a[2] + 2.6, a[3] + 2.6]); out.push({ n: real, x: c[0], y: c[1], r: 0 }); } continue; }
    if (how === 'r') { const e = Math.max(sw, sh) / 2; for (let t = 0; t < 50; t++) { const c = [rr(x + e + 2, x + w - e - 2), rr(y + e + 2, y + h - e - 2)], a = [c[0] - e + .6, c[1] - e + .6, c[0] + e - .6, c[1] + e - .6]; if (free(a, 2.2)) { taken.push(a); out.push({ n: real, x: c[0], y: c[1], r: 0 }); break; } } continue; }
    for (let t = 0; t < 60; t++) {
      const side = Math.floor(rnd() * 4), v = side > 1, len = v ? h : w, tt = how === 'k' || rnd() < .35 ? (rnd() < .5 ? sw / 2 + pad : len - sw / 2 - pad) : rr(sw / 2 + pad, len - sw / 2 - pad);
      if (len < sw + pad * 2 || (v ? w : h) < sh + 5) continue; const dd = sh / 2 + pad * .85;
      const [cx, cy, r] = side === 0 ? [x + tt, y + dd, 0] : side === 1 ? [x + tt, y + h - dd, 180] : side === 2 ? [x + dd, y + tt, -90] : [x + w - dd, y + tt, 90], a = v ? [cx - sh / 2, cy - sw / 2, cx + sh / 2, cy + sw / 2] : [cx - sw / 2, cy - sh / 2, cx + sw / 2, cy + sh / 2];
      const clr = n === 'hearth' ? 1.4 : .25; if (free(a, clr)) { taken.push(a); out.push({ n: real, x: cx, y: cy, r, side }); break; }
    }
  }
  // centro de la estancia: pieles en el suelo, sillones, mesitas y bultos entre los muebles grandes
  const C = CENTRO[kind]; if (C) for (let k = 0, hechos = 0; k < 90 && hechos < w * h / 190; k++) { const n = C[Math.floor(rnd() * C.length)], [sw, sh] = SZ[n], giro = Math.floor(rnd() * 4) * 90, v = giro % 180, W = v ? sh : sw, H = v ? sw : sh; if (w < W + 7 || h < H + 7) continue; const cx = rr(x + W / 2 + 3, x + w - W / 2 - 3), cy = rr(y + H / 2 + 3, y + h - H / 2 - 3), a = [cx - W / 2, cy - H / 2, cx + W / 2, cy + H / 2]; if (!free(a, flat.has(n) ? -.5 : 1.9)) continue; if (flat.has(n)) { out.unshift({ n, x: cx, y: cy, r: giro }); hechos++; continue; } taken.push(a); out.push({ n: n === 'plankstackb' ? 'plankstack' : n, x: cx, y: cy, r: giro }); hechos++; }
  // relleno: se pegan muebles pequeños hasta que las paredes quedan cubiertas, como en una casa vivida
  const F = RELLENO[kind]; if (F) for (let k = 0, hechos = 0; k < 160 && hechos < (w + h) / 5.5; k++) { const n = F[Math.floor(rnd() * F.length)], [sw, sh] = SZ[n], side = Math.floor(rnd() * 4), v = side > 1, len = v ? h : w; if (len < sw + 3 || (v ? w : h) < sh + 9) continue; const tt = rr(sw / 2 + 1, len - sw / 2 - 1), dd = sh / 2 + .9, [cx, cy, r] = side === 0 ? [x + tt, y + dd, 0] : side === 1 ? [x + tt, y + h - dd, 180] : side === 2 ? [x + dd, y + tt, -90] : [x + w - dd, y + tt, 90], a = v ? [cx - sh / 2, cy - sw / 2, cx + sh / 2, cy + sw / 2] : [cx - sw / 2, cy - sh / 2, cx + sw / 2, cy + sh / 2]; if (free(a, .1)) { taken.push(a); out.push({ n, x: cx, y: cy, r, side }); hechos++; } }
  return out;
}

// Lo que ocupa un mueble en el suelo: [radio], [ancho, fondo] o nada si se puede pisar
export function cuerpo(f, big) { const z = size[f.n] || [4, 4]; return flat.has(f.n) || ['plant', 'fur', 'bucket', 'night', 'stool'].includes(f.n) ? null : f.n === 'roundtable' || f.n === 'squaretable' ? [big ? 4 : 3.2] : f.n === 'mesa' ? [10, 6] : f.n === 'firepit' ? [5] : f.n === 'longtable' ? [6, 28] : [z[0] * .9, z[1] * .8]; }
// Recorre la casa desde la puerta de la calle; si no se llega a una habitación, retira de ella el mueble que más cerca queda de una puerta
export function despeja(all, rooms, doors, big, yaRevisada) {
  if (yaRevisada) return all; // el plano hecho a mano ya se comprobó mueble a mueble
  const x0 = Math.min(...rooms.map(r => r[0])) - 2, y0 = Math.min(...rooms.map(r => r[1])) - 2, w = Math.ceil(Math.max(...rooms.map(r => r[0] + r[2])) - x0) + 3, h = Math.ceil(Math.max(...rooms.map(r => r[1] + r[3])) - y0) + 3, B = 2.1;
  for (let n = 0; n < 40; n++) {
    const L = new Uint8Array(w * h), caja = (a, b, c, d, v) => { for (let y = Math.max(0, Math.ceil(b - y0)); y <= Math.min(h - 1, d - y0); y++) for (let x = Math.max(0, Math.ceil(a - x0)); x <= Math.min(w - 1, c - x0); x++) L[y * w + x] = v; };
    for (const [x, y, a, b] of rooms) caja(x + B + .8, y + B + .8, x + a - B - .8, y + b - B - .8, 1); for (const d of doors) { const k = (d[3] || 6.4) / 2 - B + .6; d[2] === 'v' ? caja(d[0] - 4, d[1] - k, d[0] + 4, d[1] + k, 1) : caja(d[0] - k, d[1] - 4, d[0] + k, d[1] + 4, 1); }
    for (const f of all) { const k = cuerpo(f, big); if (!k) continue; const g = (f.n === 'longtable' ? 0 : f.r || 0) / 57.2958, c = Math.cos(g), s = Math.sin(g), a = (k[0] * (k.length > 1 ? .5 : 1)) + B, b = ((k[1] ?? k[0] * 2) / 2) + B, e = Math.hypot(a, b); for (let y = Math.max(0, Math.ceil(f.y - e - y0)); y <= Math.min(h - 1, f.y + e - y0); y++) for (let x = Math.max(0, Math.ceil(f.x - e - x0)); x <= Math.min(w - 1, f.x + e - x0); x++) { const u = x + x0 - f.x, v = y + y0 - f.y; if (Math.abs(u * c + v * s) < a && Math.abs(v * c - u * s) < b) L[y * w + x] = 0; } }
    const q = []; for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { const i = Math.round(doors[0][1] + y - y0) * w + Math.round(doors[0][0] + x - x0); if (L[i] === 1) { L[i] = 2; q.push(i); } } for (let i = 0; i < q.length; i++) for (const d of [1, -1, w, -w]) if (L[q[i] + d] === 1) { L[q[i] + d] = 2; q.push(q[i] + d); }
    const mal = rooms.filter(r => { if (r[4] === 'porch') return false; let k = 0; for (let y = Math.ceil(r[1] - y0) + 2; y < r[1] + r[3] - y0 - 1; y++) for (let x = Math.ceil(r[0] - x0) + 2; x < r[0] + r[2] - x0 - 1; x++) k += L[y * w + x] === 2; return k < r[2] * r[3] * .1; }); if (!mal.length) break;
    let peor = null, cerca = 1e9; for (const r of mal) for (const d of doors) if (d[0] > r[0] - 1 && d[0] < r[0] + r[2] + 1 && d[1] > r[1] - 1 && d[1] < r[1] + r[3] + 1) for (const f of all) { const k = Math.hypot(f.x - d[0], f.y - d[1]); if (cuerpo(f, big) && k < cerca) { cerca = k; peor = f; } } if (!peor) break; all = all.filter(f => f !== peor);
  }
  return all;
}

// Mobiliario completo de una casa como datos: [mueble, x, y, giro, opciones, habitación]. Misma semilla, mismos muebles.
export function amuebla({ rooms, doors, big }, semilla) {
  reseed(semilla); const fogon = !big && rnd() < .66 ? rooms.findIndex(r => r[4] === 'living' && r[2] > 26 && r[3] > 24) : -1, d1 = v => Math.round(v * 10) / 10;
  const all = despeja(rooms.flatMap((r, i) => furnish(i === fogon ? [...r.slice(0, 4), 'fogon'] : r, doors).map(f => ({ ...f, hab: i }))), rooms, doors, big);
  return all.map(f => [f.n, d1(f.x), d1(f.y), f.r || 0, f.o || null, f.hab]);
}
