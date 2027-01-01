// Validación en masa: node test/map/semillas.ts desde hasta [segundos]
import { generate } from '../../src/map/generate.ts';
const [a = 1, b = 20, limit = 50] = process.argv.slice(2).map(Number), t0 = Date.now(); let n = 0, bad = 0, rejected = 0, slow = 0, max = 0; const size: number[] = [];
for (let s = a; s <= b && Date.now() - t0 < limit * 1000; s++, n++) { const t = Date.now(); try { const d = await generate(s, { onReject: () => rejected++ }); size.push(d.buildings.length); max = Math.max(max, d.meta.attempt); } catch (e) { bad++; console.log('MAL', s, String(e)); } slow = Math.max(slow, Date.now() - t); }
console.log(`${n} mapas, ${bad} sin solución, ${rejected} intentos descartados (máximo ${max} seguidos), edificios ${Math.min(...size)}-${Math.max(...size)}, el más lento ${(slow / 1000).toFixed(1)} s`);
