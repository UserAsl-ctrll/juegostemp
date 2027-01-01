// Pase opcional de estilo: se manda map_base.png como referencia a una API de imagen. La geometría manda; el estilo solo repinta.
import type { MapDoc } from './schema.ts';

export const STYLE_LOCK = [
  'Hand-painted top-down fantasy battle map, orthographic view, roofless cutaway interiors.',
  'Fine dark ink outlines, soft ambient occlusion, painterly texture; palette of timber, ochre and grey stone with muted violet shadows.',
  'Keep the exact layout of the reference image: same walls, buildings, rooms, furniture, streets, cliffs, stairs and fog, in the same positions and scale.',
  'No text, no letters, no grid lines, no watermark, no logo, no people.',
].join(' ');

export function stylePrompt(doc: MapDoc): string {
  return `${STYLE_LOCK} Scene: fortified cliffside settlement on ${doc.meta.elevationTiers} rocky terraces joined by stairs, ${doc.buildings.length} furnished buildings, covered market on the east side, manor and round eagle plaza on the top terrace, mist around the edges.`;
}
export interface ImageApi { url: string; key: string; model: string }
/** Configuración por variables de entorno; la clave nunca se escribe en disco ni en la salida. */
export function imageApiFromEnv(env = process.env): ImageApi | null { const { IMAGE_API_KEY: key, IMAGE_API_URL: url = 'https://api.openai.com/v1/images/edits', IMAGE_API_MODEL: model = 'gpt-image-1' } = env; return key ? { url, key, model } : null; }

/** Formato `images/edits` (multipart con `image` y `prompt`, respuesta con `b64_json`), que aceptan varios proveedores. */
export async function restyle(doc: MapDoc, base: Buffer, api: ImageApi): Promise<Buffer> {
  const form = new FormData(); form.set('model', api.model); form.set('prompt', stylePrompt(doc)); form.set('size', '1024x1536'); form.set('image', new Blob([new Uint8Array(base)], { type: 'image/png' }), 'map_base.png');
  const r = await fetch(api.url, { method: 'POST', headers: { Authorization: `Bearer ${api.key}` }, body: form }); if (!r.ok) throw new Error(`La API de imagen respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const b64 = ((await r.json()) as { data?: { b64_json?: string }[] }).data?.[0]?.b64_json; if (!b64) throw new Error('La API de imagen no devolvió ninguna imagen'); return Buffer.from(b64, 'base64');
}
