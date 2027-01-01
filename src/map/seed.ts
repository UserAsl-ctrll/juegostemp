import type { Seed, Tiers } from './schema.ts';
/** "42" y 42 son la misma semilla; cualquier otro texto se conserva tal cual. */
export function normalize(seed: Seed): Seed {
  const s = String(seed).trim(); if (!s) throw new Error('La semilla no puede estar vacía');
  return /^\d{1,10}$/.test(s) && +s <= 0xffffffff ? +s : s;
}
/** Semilla → entero de 32 bits para el PRNG (FNV-1a + mezcla final). Los números se usan directamente. */
export function toUint32(seed: Seed): number {
  const s = normalize(seed); if (typeof s === 'number') return s >>> 0;
  let h = 0x811c9dc5; for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 0x01000193);
  h = Math.imul(h ^ h >>> 16, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0;
}
export const tiersFor = (n: number): Tiers => (3 + (Math.imul(n ^ n >>> 15, 0x2c1b3c6d) >>> 8) % 3) as Tiers;
