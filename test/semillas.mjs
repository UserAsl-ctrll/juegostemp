// Valida aldeas en masa: que se generen, que todo sea alcanzable y que el portón sea la única entrada.
// Uso: node test/semillas.mjs desde hasta [segundos]   (en tandas de 12 o menos: cada aldea gasta mucha memoria)
import { createCanvas } from '@napi-rs/canvas'; import { aldea } from '../game/gen/aldea.js'; import { pintar } from '../game/gen/pintar.js'; import { World } from '../game/js/world.js'; import { Sim } from '../game/js/sim.js';
const [a = 1, b = 20, lim = 50] = process.argv.slice(2).map(Number), t0 = Date.now(); let n = 0, mal = 0, lenta = 0, rodeo = 0; const casas = [];
for (let s = a; s <= b && Date.now() - t0 < lim * 1000; s++, n++) {
  const mala = m => { mal++; console.log('MAL', s, m); }; try {
    const t = Date.now(), M = aldea(s); lenta = Math.max(lenta, Date.now() - t); casas.push(M.houses.length); const { mundo, fallos } = await pintar(M, { S: 1, createCanvas, terreno() { }, log() { } }); if (fallos.length) { mala(fallos.join(' · ')); continue; }
    const w = new World(JSON.parse(JSON.stringify(mundo))), J = w.juego, sim = new Sim(w), D = sim.manorField, [sx, sy] = w.nearest(...J.spawn); if (D[(sy | 0) * w.W + (sx | 0)] === 65535) { mala('los enemigos no llegan'); continue; }
    if (sim.errands.length < 3 || sim.chests.length < 4 || sim.bal.length !== 2) { mala(`encargos ${sim.errands.length} cofres ${sim.chests.length} balistas ${sim.bal.length}`); continue; }
    const e = { x: sx, y: sy }; let g2 = 0; for (let i = 0; i < 6000 && D[(e.y | 0) * w.W + (e.x | 0)] > 30; i++) { const [x, y] = w.down(D, e.x, e.y); w.slide(e, x * .8, y * .8); if (Math.hypot(e.x - sim.gates[1].x, e.y - sim.gates[1].y) < 16) g2 = 1; } if (D[(e.y | 0) * w.W + (e.x | 0)] > 60) { mala(`enemigo atascado en ${e.x | 0},${e.y | 0}`); continue; } if (!g2) rodeo++;
    const g = sim.gates[0]; for (let y = -24; y < 25; y++) for (let x = -24; x < 25; x++) { const X = (g.x + x) | 0, Y = (g.y + y) | 0, dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], k = Math.max(0, Math.min(1, ((X - g.a[0]) * dx + (Y - g.a[1]) * dy) / (dx * dx + dy * dy))); if (Math.hypot(X - g.a[0] - dx * k, Y - g.a[1] - dy * k) < 2.4) w.grid[Y * w.W + X] = 0; } if (w.field([[sx, sy]])[(J.manor[1] | 0) * w.W + (J.manor[0] | 0)] < 65535) mala('se entra sin romper el portón');
  } catch (e) { mala(e.stack.split('\n').slice(0, 3).join(' | ')); }
}
console.log(`${n} aldeas, ${mal} malas, ${rodeo} en las que el enemigo rodea la segunda puerta, generar: ${lenta} ms la más lenta, casas ${Math.min(...casas)}-${Math.max(...casas)}`);
