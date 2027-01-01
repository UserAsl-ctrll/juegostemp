import { workerData, parentPort } from 'node:worker_threads'; import { filas } from '../game/gen/terrain.js';
const d = filas(workerData); parentPort.postMessage(d, [d.buffer]);
