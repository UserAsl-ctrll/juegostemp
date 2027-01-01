// Captura el mapa entero tal como se ve en el juego (con nubes, copas, toldos y águila). Uso: node test/mapa.mjs salida.png
import { open } from './probe.mjs'; const { p, end } = await open(1128, 1692);
await p.click('#play'); await p.evaluate(() => { __risco.view.map = true; document.getElementById('hud').style.display = document.getElementById('banner').style.display = document.getElementById('vig').style.display = 'none'; }); await p.waitForTimeout(9000); await p.screenshot({ path: process.argv[2] }); await end();
