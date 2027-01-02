#!/usr/bin/env node
// Plano lógico de una semilla:   node colonia/gen.mjs 7 > mapa.json     ·     node colonia/gen.mjs 7 --dibuja
import { creaMundo } from './js/mundo.js';
import { aSemilla } from './js/azar.js';
const [s = '1', ver] = process.argv.slice(2), m = creaMundo(aSemilla(s));
if (ver !== '--dibuja') console.log(JSON.stringify(m));
else {
  const T = { h: '·', b: '▒', g: ':', r: '█', a: '~', c: '=', p: '#', e: '/' }, g = m.suelo.map(f => [...f].map(c => T[c]));
  for (const [t, x, y] of m.recursos) g[y][x] = { mena: 'o', baya: '*' }[t] ?? '♣'; for (const [x, y] of m.muralla) g[y][x] = '+'; for (const [x, y] of m.puertas) g[y][x] = 'П'; g[m.inicio[1]][m.inicio[0]] = '@';
  console.log(g.map(f => f.join('')).join('\n')); console.log(m.bioma, 'intento', m.intento, 'zonas', m.zonas.length, 'muros', m.muralla.length, 'puertas', m.puertas.length);
}
