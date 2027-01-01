// EL REVELADO: último paso de la imagen. Realza la línea de tinta (máscara de enfoque) y neutraliza el magenta de las sombras.
const FUERZA = .5;
export function revelar(cv, S, createCanvas) {
  const { width: w, height: h } = cv, suave = createCanvas(w, h), s = suave.getContext('2d', { willReadFrequently: true }); s.filter = `blur(${.5 * S}px)`; s.drawImage(cv, 0, 0);
  const c = cv.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const img = c.getImageData(0, 0, w, h), a = img.data, b = s.getImageData(0, 0, w, h).data;
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], g = a[i + 1], z = a[i + 2], sombra = Math.max(0, 1 - (r + g + z) / 480), filo = FUERZA * ((r - b[i]) + (g - b[i + 1]) * 2 + (z - b[i + 2])) / 4, l = r * .3 + g * .59 + z * .11, k = l * .12 + filo; // solo luminancia: no tiñe los bordes; tinta algo apagada, como acuarela
    a[i] = r * .86 + k - 4 * sombra; a[i + 1] = g * .86 + k + 2 * sombra; a[i + 2] = z * .86 + k;
  }
  c.putImageData(img, 0, 0); c.restore(); return cv;
}
/** Recorta la losa (x, y) de lado T ya revelada. Se revela con un margen para que no se noten las juntas. */
export function losa(cv, x, y, T, S, createCanvas) {
  const m = 2 * S, k = createCanvas(T + 2 * m, T + 2 * m); k.getContext('2d', { willReadFrequently: true }).drawImage(cv, m - x * T, m - y * T); revelar(k, S, createCanvas);
  const o = createCanvas(T, T); o.getContext('2d').drawImage(k, -m, -m); return o;
}
