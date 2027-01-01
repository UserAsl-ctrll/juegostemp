// Único puente con el motor compartido con el juego (JavaScript). El resto de src/map está tipado.
// @ts-ignore módulo JavaScript sin tipos
import { aldea, cotasDe, rejilla } from '../../game/gen/aldea.js';
// @ts-ignore
import { pintar } from '../../game/gen/pintar.js';
// @ts-ignore
import * as pincel from '../../game/gen/draw.js';
// @ts-ignore
import * as detalle from '../../game/gen/detalle.js';
// @ts-ignore
import { revelar } from '../../game/gen/revelado.js';
// @ts-ignore
import { completo } from '../../art/lamina.mjs';
// @ts-ignore
import { terreno } from '../../art/terreno.mjs';
import { createCanvas, type Canvas } from '@napi-rs/canvas';

/** Plano en el formato del pintor: tuplas compactas. */
export type Plan = Record<string, any>;
export interface Painted { cv: Canvas; fallos: string[]; seen: Uint8Array }

export const layout = (seed: number, attempt: number, op: { cotas: number; W: number; H: number }): Plan => aldea(seed, attempt, op);
/** Pinta el plano a S píxeles por unidad, sin texto ni rejilla. */
export const paint = (plan: Plan, S: number): Promise<Painted> => pintar(plan, { S, createCanvas, cuadricula: false, log() {}, terreno });
/** Recorre el mismo plano sin pintar y devuelve el suelo que se alcanza a pie desde el portón. */
export const measure = (plan: Plan): Promise<Omit<Painted, 'cv'>> => pintar(plan, { S: 2, createCanvas, cuadricula: false, medir: true, log() {}, terreno() {} });
/** Herramientas de rejilla del generador: rellenar polígonos y sacar contornos. */
export const raster = (W: number, H: number): { rellenar(p: number[][], cell: (i: number) => void): void; contornos(mask: Uint8Array): [number, number][][] } => rejilla(W, H);
/** Cotas que le tocan a una semilla (3, 4 o 5). */
export const tiersFor = (n: number): 3 | 4 | 5 => cotasDe(n);
export { completo, createCanvas, revelar, pincel, detalle, type Canvas };
