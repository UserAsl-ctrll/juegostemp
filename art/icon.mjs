// Icono de la app Android con el propio arte del juego: el águila sobre el tejado de la casa señorial.
import fs from 'node:fs'; import { createCanvas, loadImage } from '@napi-rs/canvas';
const A = new URL('../game/assets/', import.meta.url).pathname, R = new URL('../android/app/src/main/res/mipmap-nodpi/', import.meta.url).pathname, S = 432;
const J = JSON.parse(fs.readFileSync(A + 'atlas.json')), atlas = await loadImage(A + 'atlas.webp'), map = await loadImage(A + 'overview.webp');
const [bx, by, bw] = (process.argv[2] || '285,1040,330').split(',').map(Number);
const bg = createCanvas(S, S), b = bg.getContext('2d'); b.drawImage(map, bx, by, bw, bw, 0, 0, S, S); const g = b.createRadialGradient(S / 2, S / 2, S * .12, S / 2, S / 2, S * .6); g.addColorStop(0, 'rgba(63,143,147,.5)'); g.addColorStop(1, 'rgba(27,19,24,.85)'); b.fillStyle = g; b.fillRect(0, 0, S, S);
const fg = createCanvas(S, S), f = fg.getContext('2d'), k = .36, ala = J.wing, cuerpo = J.eagle; f.translate(S / 2, S / 2 + 4); f.rotate(-Math.PI / 2); f.scale(k, k); f.shadowColor = 'rgba(0,0,0,.55)'; f.shadowBlur = 12; f.shadowOffsetY = 12;
const pinta = (q, ax, ay) => f.drawImage(atlas, q[0], q[1], q[2], q[3], -q[2] * ax, -q[3] * ay, q[2], q[3]);
for (const lado of [1, -1]) { f.save(); f.scale(1, lado); f.translate(40, -10); f.rotate(-.1); pinta(ala, .66, .95); f.restore(); } pinta(cuerpo, .5, .5);
fs.writeFileSync(R + 'ic_bg.webp', await bg.encode('webp', 90)); fs.writeFileSync(R + 'ic_fg.webp', await fg.encode('webp', 95));
// icono de ficha para Google Play (512×512)
const pl = createCanvas(512, 512), p = pl.getContext('2d'), m = S * (1 - 72 / 108) / 2, v = S - 2 * m; for (const c of [bg, fg]) p.drawImage(c, m, m, v, v, 0, 0, 512, 512); fs.writeFileSync(new URL('../android/icono-play-512.png', import.meta.url).pathname, await pl.encode('png'));
