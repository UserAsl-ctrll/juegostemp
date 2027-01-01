// PLANOS DE CASA. Cada uno devuelve habitaciones [x, y, ancho, fondo, tipo, suelo] y puertas [x, y, 'h'|'v', ancho].
// La PRIMERA puerta es la de la calle y mira siempre hacia abajo (+y). Los muebles los pone furnish.js.
const wd = 'wood', st = 'stone', dk = 'dark', cl = 'claro';
const PEQUENAS = {
  lateral: (e, u) => { const L = e(33, 41), h = e(39, 46), b = e(22, 27), a = e(19, h - 20); return [[[b, 0, L, h, 'living', u([wd, wd, st])], [0, 0, b, a, 'bed', wd], [0, a, b, h - a, u(['bed', 'bed', 'bath', 'kitchen']), u([wd, dk])]], [[b + e(12, L - 10), h, 'h'], [b, a / 2, 'v'], [b, a + (h - a) / 2, 'v']]]; },
  alcobas: (e, u) => { const a = e(15, 18), s = e(10, 13), b = e(15, 18), A = e(24, 27), h = e(27, 32), w = a + s + b, R = [[[0, A, w, h, 'living', u([wd, st])], [0, 0, a, A, 'bed', wd], [a, 0, s, A, 'hall', dk], [a + s, 0, b, A, 'bed', wd]], [[w / 2 + e(-6, 8), A + h, 'h'], [a / 2, A, 'h'], [a + s / 2, A, 'h'], [a + s + b / 2, A, 'h']]]; if (u([1, 1, 0])) { R[0].push([-16, A, 16, e(20, 25), u(['store', 'bath']), dk]); R[1].push([0, A + 11, 'v']); } return R; },
  zaguan: (e, u) => { const L = e(38, 44), h = e(33, 37), b = e(23, 27), a = e(16, h - 16); return [[[b, 0, L, h, 'living', wd], [0, 0, b, a, 'bed', wd], [0, a, b, h - a, 'bed', wd], [b + 9, h, 20, 11, 'store', wd]], [[b + 19, h + 11, 'h'], [b + 19, h, 'h'], [b, a / 2, 'v'], [b, a + (h - a) / 2, 'v']]]; },
  atalaya: (e, u) => { const L = e(31, 37), a = e(13, 15), A = e(24, 26), h = A + e(16, 18); return [[[2 * a, 0, L, h, 'living', wd], [0, 0, a, A, 'bed', wd], [a, 0, a, A, 'bed', wd], [0, A, 2 * a, h - A, 'bath', st]], [[2 * a + L * .5, h, 'h'], [a / 2, A, 'h'], [a * 1.5, A, 'h'], [2 * a, A + 8, 'v']]]; },
  cruz: (e, u) => { const s = e(15, 17), m = e(26, 29), d = e(20, 23), h = e(28, 32); return [[[s, 20, m, h, 'living', st], [s, 0, m, 20, 'bed', wd], [0, 0, s, 33, 'store', dk], [s + m, 0, d, 33, 'bed', wd]], [[s + m * .65, 20 + h, 'h'], [s + 8, 20, 'h'], [s, 27, 'v'], [s + m, 26, 'v']]]; },
  sala: (e, u) => { const a = e(18, 21), b = e(18, 21), A = e(24, 28), h = e(29, 34); return [[[0, A, a + b, h, 'living', wd], [0, 0, a, A, 'bed', wd], [a, 0, b, A, u(['bed', 'kitchen', 'bath']), u([st, wd])]], [[a + e(-9, 9), A + h, 'h'], [a / 2, A, 'h'], [a + b / 2, A, 'h']]]; },
};
// casas de relleno para los huecos estrechos
const MINI = {
  cabana: (e, u) => { const L = e(30, 34), b = e(18, 21), h = e(27, 31); return [[[b, 0, L, h, 'living', u([wd, st])], [0, 0, b, h, 'bed', wd]], [[b + L * .5, h, 'h'], [b, h * .5, 'v']]]; },
  choza: (e, u) => { const a = e(28, 32), A = e(20, 23), h = e(27, 30); return [[[0, A, a, h, 'living', wd], [0, 0, a, A, 'bed', u([wd, dk])]], [[a * .5, A + h, 'h'], [a * .65, A, 'h']]]; },
};
const GRANDE = {
  capitan: (e, u) => { const w = e(33, 36); return [[[0, 26, w, 26, 'living', wd], [0, 0, w, 26, 'bigbed', wd], [0, 52, w, 24, 'kitchen', st], [w, 24, 17, 28, 'bed', wd], [-13, 36, 13, 28, 'bath', dk]], [[w * .6, 76, 'h'], [w / 2, 26, 'h'], [6, 52, 'h'], [w - 7, 52, 'h'], [w, 40, 'v'], [0, 45, 'v']]]; },
};
const SENORIAL = [
  (e, u) => { const a = e(60, 68), b = e(52, 58), c = e(30, 33), h = e(48, 52), y = 55 + h; return [[[0, 17, a, 57, 'manor', wd], [a, 0, b, 40, 'kitchen', st], [a, 40, b - 19, 15, 'hall', wd], [a + b - 19, 40, 19, 15, 'store', dk], [a, 55, c, h, 'dining', wd], [a + c, 55, b - c, 20, 'bath', dk], [a + c, 75, b - c, y - 75, 'bigbed', wd], [a, y, b, 25, 'study', wd]], [[a * .5, 74, 'h', 10], [a, 47, 'v', 9], [a + 14, 40, 'h', 8], [a + b - 19, 47, 'v'], [a + 14, 55, 'h', 9], [a + c, 65, 'v'], [a + c, 90, 'v'], [a + 15, y, 'h', 9]]]; },
  (e, u) => { const i = e(32, 36), m = e(58, 64), d = e(36, 40); return [[[i, 24, m, 56, 'manor', wd], [0, 24, i, 27, 'study', wd], [0, 51, i, 29, 'bigbed', wd], [i + m, 20, d, 34, 'kitchen', st], [i + m, 54, d, 40, 'dining', wd], [i, 0, 26, 24, 'store', dk], [i + 26, 0, m - 26, 24, 'bath', st]], [[i + m / 2, 80, 'h', 11], [i, 37, 'v', 8], [i, 66, 'v', 8], [i + m, 38, 'v', 9], [i + m, 68, 'v', 9], [i + 13, 24, 'h'], [i + 26 + (m - 26) / 2, 24, 'h']]]; },
];
const TABERNA = [
  (e, u) => { const s = e(48, 56), m = e(54, 58), b = e(28, 32); return [[[s, 32, m, 40, 'tavern', wd], [0, 17, s, 55, 'stage', wd], [s, 0, m, 32, 'kitchen', st], [s + m, 34, b, 38, 'bar', wd], [s + m, 16, b, 18, 'store', dk], [s + m / 2 - 14, 72, 28, 14, 'porch', wd]], [[s + m / 2, 86, 'h', 9], [s + m / 2, 72, 'h', 14], [s, 52, 'v', 14], [s + m / 2, 32, 'h', 8], [s + m, 54, 'v', 11], [s + m + b / 2, 34, 'h']]]; },
  (e, u) => { const a = e(60, 66), b = e(42, 46), k = e(42, 46); return [[[0, 26, a, 46, 'tavern', wd], [a, 26, b, 46, 'stage', wd], [0, 0, k, 26, 'kitchen', st], [k, 0, 25, 26, 'store', dk], [k + 25, 0, a + b - k - 25, 26, 'bar', wd], [20, 72, 28, 13, 'porch', wd]], [[34, 85, 'h', 9], [34, 72, 'h', 14], [a, 50, 'v', 14], [k / 2, 26, 'h', 8], [k + 9, 26, 'h'], [a + b * .55, 26, 'h', 9]]]; },
];
const HERRERIA = [(e, u) => { const a = e(38, 42), b = e(39, 43); return [[[a, 44, b, 36, 'shop', wd], [0, 4, a, 68, 'yard', cl], [a, 0, b, 44, 'smith', cl], [a + b / 2 - 13, 80, 26, 11, 'porch', cl]], [[a + b / 2, 91, 'h', 9], [a + b / 2, 80, 'h', 11], [a, 24, 'v', 10], [a + b / 2, 44, 'h', 9], [a, 58, 'v', 9]]]; }];

// plano(azar, tipo) → { rooms, doors } centrado en (0,0), con la mitad de las casas reflejadas
export function plano(azar, tipo) {
  const e = (a, b) => Math.round(a + (b - a) * azar()), u = l => l[Math.floor(azar() * l.length)], f = { senorial: () => u(SENORIAL), taberna: () => u(TABERNA), herreria: () => u(HERRERIA), capitan: () => GRANDE.capitan, mini: () => u(Object.values(MINI)) }[tipo] || (() => PEQUENAS[tipo] || u(Object.values(PEQUENAS)));
  let [rooms, doors] = f()(e, u); if (azar() < .5) { rooms = rooms.map(([x, y, w, ...r]) => [-x - w, y, w, ...r]); doors = doors.map(([x, ...r]) => [-x, ...r]); }
  const x0 = Math.min(...rooms.map(r => r[0])), x1 = Math.max(...rooms.map(r => r[0] + r[2])), y0 = Math.min(...rooms.map(r => r[1])), y1 = Math.max(...rooms.map(r => r[1] + r[3])), cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2);
  return { rooms: rooms.map(([x, y, ...r]) => [x - cx, y - cy, ...r]), doors: doors.map(([x, y, ...r]) => [x - cx, y - cy, ...r]), rad: Math.hypot(x1 - x0, y1 - y0) / 2 };
}
