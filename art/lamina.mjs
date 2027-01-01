// El pueblo hecho a mano con todo su detalle: el plano base (map.mjs) más lo que añade `lamina`. Lo usan el juego y `gen-map --handmade`.
export function completo(base) {
  const plano = structuredClone({ ...base }), { lamina: L, relieve } = plano, suma = k => [...plano[k], ...L[k]]; // copia: el pintor anota datos en el plano
  return { ...plano, ...Object.fromEntries(['light', 'grassPatches', 'trees', 'bushes', 'decks', 'props'].map(k => [k, suma(k)])), cliffs: relieve, abiertas: L.abiertas,
    houses: plano.houses.map(h => L.muebles[h.n] ? { ...h, f: [...h.f, ...L.muebles[h.n]] } : h), awnings: [...plano.awnings, ...L.awnings.map(([x, y, w, h, ...o]) => [x - w / 2, y - h / 2, w, h, ...o])] };
}
