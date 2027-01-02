// Todo lo que se ajusta sin tocar la lógica: medidas, edificios, criaturas, ritmo y climas.

export const CASILLAS_X = 56, CASILLAS_Y = 84;
export const INCLINA = 20;                                   // grados de la cámara; igual que blender/modulos.py
export const SUBE = Math.tan(INCLINA * Math.PI / 180);       // cuánto sube en pantalla una casilla de altura
export const ESCALON = 1.15;                                 // altura de cada terraza, en casillas
export const PASO = 1 / 20;                                  // segundos de cada paso de la simulación

export const DIA = 110, NOCHE = 60, JORNADA = DIA + NOCHE;   // segundos
export const NOCHES_PARA_GANAR = 7;

/** lado: casillas · obra: segundos de un peón · luz: se ilumina de noche · `orden`: lugar en el menú. */
export const EDIFICIOS = {
  campamento: { nombre: 'Campamento', w: 3, h: 3, madera: 16, piedra: 4, obra: 14, vida: 420, camas: 4, guarda: 60, sirve: 'Fuego, 4 camas y punto de entrega' },
  casa:       { nombre: 'Casa', w: 3, h: 3, madera: 22, piedra: 6, obra: 18, vida: 260, camas: 3, sirve: '3 camas: llegan más peones' },
  granja:     { nombre: 'Granja', w: 3, h: 3, madera: 10, piedra: 0, obra: 10, vida: 80, crece: 46, da: 16, sirve: 'Comida cada cosecha' },
  pozo:       { nombre: 'Pozo', w: 2, h: 2, madera: 4, piedra: 12, obra: 12, vida: 160, riega: 8, sirve: 'Las granjas cercanas crecen el doble' },
  almacen:    { nombre: 'Almacén', w: 3, h: 3, madera: 24, piedra: 8, obra: 18, vida: 260, guarda: 90, sirve: 'Guarda 90 más de cada cosa' },
  torre:      { nombre: 'Torre', w: 2, h: 2, madera: 14, piedra: 12, obra: 16, vida: 280, alcance: 6.5, golpe: 15, cada: 1.1, sirve: 'Un arquero dispara solo' },
  muro:       { nombre: 'Empalizada', w: 1, h: 1, madera: 2, piedra: 0, obra: 2, vida: 90, sirve: 'Cierra el paso al enemigo' },
  puerta:     { nombre: 'Puerta', w: 1, h: 1, madera: 6, piedra: 2, obra: 5, vida: 150, sirve: 'Solo pasan los tuyos' },
};
export const MENU = ['casa', 'granja', 'pozo', 'almacen', 'torre', 'muro', 'puerta', 'campamento'];

export const HEROE = { vida: 130, vel: 3.5, golpe: 24, alcance: 1.35, cada: .42, cura: 2.2, vuelve: 9 };
export const PEON = { vida: 40, vel: 2.15, carga: 4, golpe: 5, come: .034 };  // come: raciones por segundo
export const ENEMIGOS = {
  lobo:      { vida: 34, vel: 2.55, golpe: 6, cada: .8, alcance: .85, muro: .5 },
  saqueador: { vida: 70, vel: 1.55, golpe: 10, cada: 1.15, alcance: .8, muro: 1.6 },
};
/** Cuántos vienen la noche n (desde 1). */
export const oleada = n => ({ lobo: 1 + Math.round(n * 1.3), saqueador: n < 2 ? 0 : Math.round((n - 1) * 1.1 + Math.max(0, n - 3) ** 1.6 * .55) });

export const RECURSOS = {
  arbol: { da: 'madera', cuanto: 7, golpe: .85 }, mena: { da: 'piedra', cuanto: 16, golpe: 1.05 }, baya: { da: 'comida', cuanto: 6, golpe: .6, rebrota: 70 },
};
export const INICIO = { madera: 26, piedra: 10, comida: 34, peones: 4 };

/**
 * Climas. `tinte*`: multiplican las texturas del suelo · `hoja`: las copas · `nieve`: 0-1 · `bosque`: cuánto arbolado
 * `pinos`, `secos`: reparto de especies · `sol`, `cielo`: color de la luz de día · `agua`: clara y honda.
 */
export const BIOMAS = {
  valle:  { nombre: 'Valle templado', tinteHierba: [1.02, .96, .98], tinteBosque: [1, .97, 1], tinteTierra: [1, 1, 1], tinteRoca: [1, 1, 1], hoja: [1, 1, 1], nieve: 0, bosque: .5, pinos: .28, secos: .02, sol: [1.16, 1.02, .80], cielo: [.50, .56, .68], agua: [[.36, .60, .62], [.10, .26, .34]], niebla: [.83, .85, .84] },
  otono:  { nombre: 'Bosque de otoño', tinteHierba: [1.20, .93, .76], tinteBosque: [1.36, .88, .62], tinteTierra: [1.02, .94, .86], tinteRoca: [1.03, 1, .96], hoja: [2.35, .98, .5], nieve: 0, bosque: .62, pinos: .16, secos: .06, sol: [1.22, .98, .70], cielo: [.52, .54, .64], agua: [[.38, .55, .54], [.12, .24, .29]], niebla: [.86, .82, .76] },
  nieve:  { nombre: 'Sierra nevada', tinteHierba: [.84, .9, 1.02], tinteBosque: [.9, .95, 1.1], tinteTierra: [.9, .92, .98], tinteRoca: [.96, 1, 1.07], hoja: [.72, .88, 1.05], nieve: .8, bosque: .48, pinos: .88, secos: .08, sol: [1.10, 1.02, .90], cielo: [.54, .62, .78], agua: [[.46, .66, .74], [.14, .29, .42]], niebla: [.88, .91, .95] },
  canon:  { nombre: 'Cañón rojo', tinteHierba: [1.20, .93, .80], tinteBosque: [1.16, .90, .74], tinteTierra: [1.10, .88, .74], tinteRoca: [1.24, .90, .70], hoja: [1.15, .98, .74], nieve: 0, bosque: .34, pinos: .12, secos: .24, sol: [1.26, 1.02, .74], cielo: [.50, .53, .64], agua: [[.34, .60, .58], [.09, .28, .33]], niebla: [.90, .82, .72] },
  marjal: { nombre: 'Marjal', tinteHierba: [.84, .92, .74], tinteBosque: [.86, 1, .8], tinteTierra: [.78, .78, .74], tinteRoca: [.88, .95, .88], hoja: [.84, .9, .78], nieve: 0, bosque: .56, pinos: .3, secos: .22, sol: [1.04, 1.0, .80], cielo: [.50, .58, .60], agua: [[.34, .48, .40], [.10, .21, .20]], niebla: [.78, .83, .78] },
};
