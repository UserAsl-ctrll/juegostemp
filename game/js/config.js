// VALORES DE AJUSTE. Para equilibrar el juego se toca solo este archivo.
// Distancias en unidades de mapa (una puerta mide 7), tiempos en segundos.
export const HERO = { hp: 100, speed: 31, sprint: 1.35, dmg: [10, 10, 17], reach: 9.5, arc: 1.05, swing: .2, combo: .55, knock: 32, dodge: { t: .26, speed: 92, cd: .8 }, bolt: { dmg: 16, cd: .85, speed: 150, range: 110 }, eagle: { dmg: 85, r: 17, cd: 32, delay: 1 }, respawn: 6, regen: .6, regenDay: 12, inv: .22 };
export const FOES = {
  ban: { name: 'Saqueador', hp: 26, speed: 18, dmg: 9, reach: 7, wind: .38, cd: 1, gold: 4, r: 2, gate: 5 },
  wolf: { name: 'Lobo', hp: 15, speed: 30, dmg: 7, reach: 6.5, wind: .28, cd: .95, gold: 3, r: 2, gate: 2 },
  arc: { name: 'Arquero', hp: 19, speed: 15, dmg: 9, reach: 58, wind: .6, cd: 2.1, gold: 5, r: 2, gate: 3, ranged: 78 },
  bru: { name: 'Bruto', hp: 95, speed: 10.5, dmg: 24, reach: 9.5, wind: .6, cd: 1.5, gold: 13, r: 3.2, gate: 17 },
  cap: { name: 'Capitán de los saqueadores', hp: 300, speed: 16, dmg: 21, reach: 9.5, wind: .36, cd: .8, gold: 70, r: 2.6, gate: 20, boss: 1 },
  tro: { name: 'Trol de la sierra', hp: 950, speed: 9, dmg: 42, reach: 17, wind: .85, cd: 1.3, gold: 250, r: 5, gate: 42, boss: 1, slam: 13 },
};
export const ALLY = { hp: 80, speed: 23, dmg: 11, reach: 9, wind: .28, cd: .9, r: 2, leash: 62 };
export const BALLISTA = { range: 185, cd: 2.9, dmg: 20, speed: 210, pierce: 3 };
export const FOE_HP_PER_NIGHT = .14;
export const GATE_HP = 220, GATE2_HP = 160, MANOR_HP = 100;
export const DAY = 80, LAST_NIGHT = 5;
// noches: [tipo, cantidad, segundo de llegada, intervalo entre uno y otro]
export const NIGHTS = [
  [['ban', 8, 0, 1.3], ['wolf', 4, 12, .8], ['ban', 4, 20, 1]],
  [['ban', 10, 0, .9], ['arc', 5, 6, 1.4], ['wolf', 8, 15, .5], ['ban', 6, 24, .7]],
  [['ban', 12, 0, .7], ['bru', 4, 4, 4], ['arc', 7, 10, 1], ['wolf', 8, 20, .4], ['cap', 1, 24, 1], ['ban', 8, 26, .6]],
  [['wolf', 14, 0, .3], ['ban', 16, 3, .6], ['bru', 7, 8, 2.5], ['arc', 10, 12, .9], ['cap', 1, 26, 1], ['ban', 12, 28, .5]],
  [['ban', 18, 0, .5], ['wolf', 14, 8, .4], ['bru', 8, 10, 2.5], ['arc', 12, 14, .8], ['cap', 2, 26, 6], ['tro', 1, 30, 1], ['ban', 16, 34, .5]],
];
export const COST = { sword: n => 35 + n * 35, armor: n => 30 + n * 30, xbow: n => 30 + n * 30, ally: n => 35 + n * 10, meal: () => 8, ballista: n => 45 + n * 40, gate: () => 20, manor: () => 30 };
export const START_GOLD = 45;
