// Dedos, ratón y teclado → una orden para el héroe. En modo obra, los mismos gestos mueven el mapa y marcan casillas.
export function creaEntrada(lienzo, palanca, boton, { toque, arrastra, zoom, tecla, obra }) {
  const o = { x: 0, y: 0, accion: false }, T = new Set(), D = new Map(); let pal = null, pinza = 0; const perilla = palanca.firstElementChild, R = 46;
  const suelta = () => { pal = null; o.x = o.y = 0; palanca.classList.remove('viva'); perilla.style.transform = ''; };
  lienzo.addEventListener('pointerdown', e => {
    lienzo.setPointerCapture(e.pointerId); const d = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), lejos: false }; D.set(e.pointerId, d);
    if (D.size === 2) { suelta(); pinza = separa(); for (const q of D.values()) q.lejos = true; return; }
    if (!obra() && e.pointerType !== 'mouse' && D.size === 1) { pal = e.pointerId; palanca.style.left = e.clientX + 'px'; palanca.style.top = e.clientY + 'px'; } else if (!obra() && e.pointerType === 'mouse' && e.button === 2) o.accion = true;
  });
  lienzo.addEventListener('pointermove', e => {
    const d = D.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; if (Math.hypot(d.x - d.x0, d.y - d.y0) > 9) d.lejos = true;
    if (D.size === 2) { const s = separa(); if (pinza) zoom(pinza / s); pinza = s; if (obra()) arrastra(dx / 2, dy / 2, d, true); return; }
    if (pal === e.pointerId) { if (!d.lejos) return; palanca.classList.add('viva'); let u = d.x - d.x0, v = d.y - d.y0; const l = Math.hypot(u, v), k = Math.min(1, R / l); u *= k; v *= k; perilla.style.transform = `translate(${u}px, ${v}px)`; o.x = u / R; o.y = v / R; } else if (d.lejos) arrastra(dx, dy, d, false);
  });
  const fin = e => { const d = D.get(e.pointerId); if (!d) return; D.delete(e.pointerId); if (D.size < 2) pinza = 0; if (pal === e.pointerId) suelta(); if (e.button === 2) o.accion = false; if (e.type === 'pointerup' && !d.lejos && performance.now() - d.t < 450) toque(d.x, d.y); };
  const separa = () => { const [a, b] = [...D.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  lienzo.addEventListener('pointerup', fin); lienzo.addEventListener('pointercancel', fin); lienzo.addEventListener('contextmenu', e => e.preventDefault()); lienzo.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
  boton.addEventListener('pointerdown', e => { e.preventDefault(); boton.setPointerCapture(e.pointerId); o.accion = true; boton.classList.add('pulsado'); }); for (const t of ['pointerup', 'pointercancel']) boton.addEventListener(t, () => { o.accion = false; boton.classList.remove('pulsado'); });
  const MOV = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }, mueve = () => { let x = 0, y = 0; for (const t of T) { x += MOV[t][0]; y += MOV[t][1]; } o.x = x; o.y = y; };
  addEventListener('keydown', e => { if (e.target.matches?.('input')) return; if (MOV[e.code]) { T.add(e.code); mueve(); e.preventDefault(); } else if (e.code === 'Space' || e.code === 'KeyE') { o.accion = true; e.preventDefault(); } else if (!e.repeat) tecla(e.code); });
  addEventListener('keyup', e => { if (MOV[e.code]) { T.delete(e.code); mueve(); } else if (e.code === 'Space' || e.code === 'KeyE') o.accion = false; }); addEventListener('blur', () => { T.clear(); suelta(); o.accion = false; });
  return o;
}
