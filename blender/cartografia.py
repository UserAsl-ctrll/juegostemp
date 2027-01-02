"""Del render de la ciudad al mapa ilustrado: acuarela, papel, marco y, para el director de juego, rótulos y leyenda.

    python cartografia.py DIR --salida CARPETA      →  dm_es, dm_en (con textos) y jugadores (sin ningún texto)
"""
import argparse, os
from math import cos, pi, sin
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
import ciudad
from acabado import capas, gris, guarda, kuwahara, lineas, lum, manchas, matas, paso, rayado, rgb
SEPIA, CREMA, ROJO = (58, 42, 30), (240, 233, 208), (128, 48, 36); AQUI = os.path.dirname(os.path.abspath(__file__))

def olas(C, e, r):
    """Rizos de agua a plumilla: pares de arcos cortos, apretados por rachas."""
    agua = (C['pid.X'] > 3.5).astype('u1'); H, W = agua.shape; agua = cv2.erode(agua, np.ones((3, 3)), iterations=max(1, round(9 * e))); g = gris(r, H, W, 420 * e, 3); o = np.zeros((H, W), 'u1'); n = 5200
    for x, y, d in zip(r.integers(0, W, n), r.integers(0, H, n), r.random(n)):
        if not agua[y, x] or d > (g[y, x] - .3) * 1.6: continue
        l = r.uniform(10, 24) * e; t = np.linspace(-1, 1, 9)
        for k in range(int(r.integers(1, 3))): P = np.stack([x + t * l * (1 - .3 * k) + k * 9 * e, y + k * 9 * e + 2.6 * e * np.sin(t * 3.6 + k)], 1); cv2.polylines(o, [(P * 16).astype('i4')], False, int(r.integers(110, 230)), max(1, round(1.7 * e)), cv2.LINE_AA, 4)
    return o.astype('f4') / 255

def pinta(ruta, semilla=3):
    """Capas del render → acuarela de día (sRGB 0-1)."""
    C, L = capas(ruta + '.exr'), capas(ruta + '_luz_.exr'); T = capas(ruta + '_tinta.exr'); H, W = C['pid.X'].shape; e = W / 3072; r = np.random.default_rng(semilla); sol, cielo = (np.maximum(rgb(L, k), 0) for k in ('sol', 'cielo')); alb = np.clip(rgb(C, 'Diffuse Color'), .004, 1); ao = C['Ambient Occlusion.R']; p = C['pid.X']
    t = lineas(C, e, r, .45) * np.where(p < 1.5, .8, .62); t = np.maximum(t, np.clip(T['FreeStyle.A'] if 'FreeStyle.A' in T else T['Freestyle.A'], 0, 1) * cv2.dilate((p < 1.5).astype('f4'), np.ones((3, 3))))
    raya, punto = rayado(C, L, e, r, 8); t = np.clip(cv2.GaussianBlur(t, (0, 0), .9 * e) * 1.45, 0, 1); t = np.maximum(np.maximum(t, olas(C, e, r) * .5), np.maximum(matas(C, e, r, 3) * .9, np.maximum(raya * .55, punto * .42)))
    c = sol * (1.02, .96, .85) + cielo * (1.0, 1.0, .98); luz = lum(c / alb); c = c * (manchas(luz, 3.6, .5) / np.maximum(luz, 1e-3))[..., None] * (.34 + .66 * np.clip(ao * 1.2, 0, 1) ** 1.1)[..., None] * .96; c = np.clip(c * (1 + c * .06) / (1 + c * .62) * 1.38, 0, 1) ** (1 / 2.2)
    g = lum(c)[..., None]; c = g + (c - g) * 1.0; k = kuwahara(c.astype('f4'), max(2, round(3 * e))); q = np.where(p > 1.5, .6, .25).astype('f4')[..., None]; c = k * q + c * (1 - q); c = c + (c - cv2.GaussianBlur(c, (0, 0), 1.8 * e)) * .5
    c = c + (c - cv2.GaussianBlur(c, (0, 0), 7 * e)) * .32  # contraste local
    c = c + (np.array([.155, .11, .08]) - c) * (t * .92)[..., None]  # tinta sepia
    agua, grano = gris(r, H, W, 300 * e, 5), gris(r, H, W, 3 * max(e, .6), 2); c = c * np.array([1.02, 1.0, .945]) * (1 + (agua - .5) * .16)[..., None] + np.array([.022, .018, .0]) + .05 * (1 - np.clip(c, 0, 1)) ** 2; c = c * (1 + (grano - .5) * .11)[..., None]; return np.clip(c, 0, 1).astype('f4')

class Lienzo:
    """Dibujo vectorial en unidades del mapa (48 × 60, y hacia el norte), a doble tamaño para que el trazo salga limpio."""
    def __init__(s, W, H, K=2): s.W, s.H, s.K = W, H, K; s.u = W * K / ciudad.ANCHO; s.im = Image.new('RGBA', (W * K, H * K), (*SEPIA, 0)); s.d = ImageDraw.Draw(s.im)
    def p(s, x, y): return x * s.u, s.H * s.K - y * s.u
    def linea(s, P, w=.03, c=SEPIA, a=255): s.d.line([s.p(*q) for q in P], fill=(*c, a), width=max(1, round(w * s.u)), joint='curve')
    def poli(s, P, c=SEPIA, a=255, borde=None, w=.03): s.d.polygon([s.p(*q) for q in P], fill=(*c, a)); borde and s.linea([*P, P[0], P[1]], w, borde)
    def circulo(s, x, y, r, c=None, a=255, borde=None, w=.03): X, Y = s.p(x, y); R = r * s.u; s.d.ellipse([X - R, Y - R, X + R, Y + R], fill=c and (*c, a), outline=borde and (*borde, 255), width=max(1, round(w * s.u)))
    def fuente(s, f, t): return ImageFont.truetype(f'{AQUI}/fuentes/{f}.ttf', max(6, round(t * s.u)))
    def texto(s, x, y, t, f='fell', tam=.5, c=SEPIA, ancla='ls'): s.d.text(s.p(x, y), t, font=s.fuente(f, tam), fill=(*c, 255), anchor=ancla)
    def rotulo(s, x, y, t, tam, giro=0, f='cinzel-600', c=SEPIA, aire=.1, halo=.95):
        """Texto centrado con letras espaciadas, girado, sobre un halo de papel."""
        F = s.fuente(f, tam); an = [F.getlength(l) for l in t]; e = aire * tam * s.u; A = int(sum(an) + e * (len(t) - 1)); M = int(tam * s.u * 1.2); im = Image.new('L', (A + 2 * M, int(tam * s.u) + 2 * M), 0); d = ImageDraw.Draw(im); X = M
        for l, w in zip(t, an): d.text((X, im.height / 2), l, font=F, fill=255, anchor='lm'); X += w + e
        m = np.asarray(im.rotate(giro, Image.BICUBIC, expand=True), 'f4') / 255; h = np.clip(cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 5))), (0, 0), tam * s.u * .12) * 2.3, 0, 1) * halo; X, Y = s.p(x, y); o = (int(X - m.shape[1] / 2), int(Y - m.shape[0] / 2))
        for k, col in ((h, CREMA), (m, c)): z = Image.new('RGBA', (m.shape[1], m.shape[0]), (*col, 0)); z.putalpha(Image.fromarray((k * 255).astype('u1'))); s.im.alpha_composite(z, (max(0, o[0]), max(0, o[1])))
    def sobre(s, c): a = np.asarray(s.im.resize((s.W, s.H), Image.LANCZOS), 'f4') / 255; return c * (1 - a[..., 3:]) + a[..., :3] * a[..., 3:]

def papel(c, mascara, color=(.905, .885, .775), fuerza=.9):
    """Lavado de pergamino donde manda la máscara."""
    H, W = c.shape[:2]; r = np.random.default_rng(8); v = (.94 + .12 * gris(r, H, W, W / 9, 5)) * (1 + (gris(r, H, W, 3, 2) - .5) * .06); return c + (np.array(color) * v[..., None] - c) * (mascara * fuerza)[..., None]

def hexagonos(l, R):
    """Hexágonos de 30 m entre caras (≈ 100 pies)."""
    R /= 3 ** .5; dx, dy = 1.5 * R, 3 ** .5 * R
    for i in range(int(ciudad.ANCHO / dx) + 2):
        for j in range(int(ciudad.ALTO / dy) + 2): x, y = i * dx, j * dy + (dy / 2 if i % 2 else 0); l.linea([(x + R * cos(k * pi / 3), y + R * sin(k * pi / 3)) for k in range(4)], .022, SEPIA, 92)

def marco(c, l):
    """Borde de acuarela verde apagada con filete doble y lacería en las esquinas."""
    H, W = c.shape[:2]; r = np.random.default_rng(4); u = W / ciudad.ANCHO; y, x = np.mgrid[0:H, 0:W].astype('f4'); d = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)) / u; n = gris(r, H, W, 2.2 * u, 6); m = paso(1.5, 1.0, d + (n - .5) * 1.0); c = c * (1 - .22 * np.exp(-((d + (n - .5) * 1.0 - 1.45) / .16) ** 2))[..., None]; c = papel(c, m, (.745, .775, .645), .97)
    A, B = ciudad.ANCHO, ciudad.ALTO
    for q, w in ((.38, .07), (.56, .025), (.98, .025)): k = 1.5; l.linea([(k, q), (A - k, q)], w); l.linea([(k, B - q), (A - k, B - q)], w); l.linea([(q, k), (q, B - k)], w); l.linea([(A - q, k), (A - q, B - k)], w)
    for sx, sy in ((0, 0), (1, 0), (1, 1), (0, 1)):
        f = lambda P: [(A - a if sx else a, B - b if sy else b) for a, b in P]
        for P, w in (([(.38, 1.5), (.38, .38), (1.5, .38)], .07), ([(.56, 1.5), (.56, 1.24), (1.24, 1.24), (1.24, .56), (1.5, .56)], .03), ([(.98, 1.5), (.98, .8), (.8, .8), (.8, .98), (1.5, .98)], .03)): l.linea(f(P), w)
        l.circulo(*f([(.62, .62)])[0], .07, SEPIA)
    return c

def rosa(l, x, y, R, letras):
    l.circulo(x, y, R * .80, borde=SEPIA, w=.03); l.circulo(x, y, R * .74, borde=SEPIA, w=.018); l.circulo(x, y, R * .30, borde=SEPIA, w=.03)
    for i in range(72): a = i * pi / 36; k = .77 if i % 9 else .83; l.linea([(x + cos(a) * R * .74, y + sin(a) * R * .74), (x + cos(a) * R * k, y + sin(a) * R * k)], .018)
    for largo, ancho, giro in ((.58, .11, pi / 8), (.58, .11, 3 * pi / 8), (.72, .15, pi / 4), (1, .19, 0)):
        for i in range(4):
            a = pi / 2 - giro - i * pi / 2; P = (x + cos(a) * R * largo, y + sin(a) * R * largo)
            for s, c in ((1, CREMA), (-1, (106, 122, 96) if giro else ((128, 62, 48) if i == 0 else (72, 92, 90)))): b = a + s * pi / 4; l.poli([(x, y), (x + cos(b) * R * ancho, y + sin(b) * R * ancho), P], c, 245, SEPIA, .022)
    l.circulo(x, y, R * .075, CREMA, borde=SEPIA, w=.03); l.circulo(x, y, R * .03, SEPIA)
    if letras: [l.rotulo(x + dx * R * 1.17, y + dy * R * 1.17, t, .95 if t == 'N' else .62, aire=0) for t, dx, dy in letras]

def escala(l, x, y, en):
    for i, (a, b) in enumerate(((0, 1), (1, 2), (2, 5), (5, 10))): l.poli([(x + a, y), (x + b, y), (x + b, y + .2), (x + a, y + .2)], SEPIA if i % 2 == 0 else CREMA, 255, SEPIA, .03)
    P = 3.048  # 100 pies en unidades de 10 m
    for i in range(3): l.poli([(x + i * P, y - .2), (x + (i + 1) * P, y - .2), (x + (i + 1) * P, y), (x + i * P, y)], CREMA if i % 2 == 0 else SEPIA, 255, SEPIA, .03)
    [l.rotulo(x + a, y + .62, t, .42, aire=.02) for a, t in ((0, '0'), (2, '20'), (5, '50'), (10, '100'))]; l.rotulo(x + 11, y + .62, 'm', .5, f='fell', aire=0); [l.rotulo(x + i * P, y - .62, t, .42, aire=.02) for i, t in enumerate(('0', '100', '200', '300'))]; l.rotulo(x + 10.5, y - .62, 'ft' if en else 'pies', .5, f='fell', aire=.02); l.rotulo(x + 5, y - 1.3, '1 hex = 30 m ≈ 100 ft'.replace('≈', '=') if en else '1 hexágono = 30 m = 100 pies', .44, f='fell-cursiva', aire=.02)

def textos(c, l, en):
    H, W = c.shape[:2]; u = W / ciudad.ANCHO; r = np.random.default_rng(6); y, x = np.mgrid[0:H, 0:W].astype('f4'); X, Y = x / u, (H - y) / u; n = (gris(r, H, W, 1.6 * u, 6) - .5) * 1.1; caja = lambda a, b, d, e: np.minimum(np.minimum(X - a, d - X), np.minimum(Y - b, e - Y)) + n
    A, B, D, E = 33.0, 1.5, 46.6, 16.0; T = (33.6, 54.3, 46.7, 58.5); k = np.maximum(paso(.0, .55, caja(A, B, D, E)), paso(.0, .55, caja(*T))); bor = np.maximum(np.exp(-((caja(A, B, D, E) - .1) / .1) ** 2), np.exp(-((caja(*T) - .1) / .1) ** 2)); c = papel(c * (1 - .2 * bor)[..., None], k, fuerza=.93)
    i = 1 if en else 0; l.rotulo((T[0] + T[2]) / 2, 56.8, ciudad.TITULO[i], 1.38, aire=.06, halo=0); l.rotulo((T[0] + T[2]) / 2, 55.2, ciudad.TITULO[2 + i], .62, f='fell-cursiva', aire=.02, halo=0); xm = (T[0] + T[2]) / 2; l.linea([(xm - 4.6, 55.8), (xm - .3, 55.8)], .025); l.linea([(xm + .3, 55.8), (xm + 4.6, 55.8)], .025); l.poli([(xm - .18, 55.8), (xm, 55.98), (xm + .18, 55.8), (xm, 55.62)], ROJO)
    for q in ciudad.ROTULOS: nat = q[i] in ('Río Salvia', 'Sage River', 'Mar de las Gaviotas', 'Gull Sea', 'Camino Real', "King's Road"); l.rotulo(q[2], q[3], q[i] if nat else q[i].upper() if q[5] >= .8 else q[i], .84 * q[5] if not nat else q[5] * 1.05, q[4], 'fell-cursiva' if nat else 'cinzel-600' if q[5] >= .8 else 'fell-versalitas', (34, 66, 74) if 'Mar' in q[0] or 'Río' in q[0] else SEPIA, .12)
    l.rotulo((A + D) / 2, E - 1.05, 'Points of Interest' if en else 'Lugares de interés', .74, f='fell-versalitas', aire=.05, halo=0); X0, y0, s = [A + .75, A + 7.15], E - 2.0, .655; col = 0; yy = y0; antes = None; filas = 0
    for num, q in enumerate(ciudad.LUGARES, 1):
        if q[0] != antes:
            if col == 0 and num > 12: col, yy = 1, y0
            yy -= .12 if yy != y0 else 0; l.texto(X0[col], yy, ciudad.GRUPOS[q[0]][i], 'fell-versalitas', .56, ROJO); l.linea([(X0[col], yy - .13), (X0[col] + 5.7, yy - .13)], .014, ROJO, 150); yy -= s; antes = q[0]
        l.texto(X0[col] + .55, yy, f'{num}', 'cinzel-600', .4, ancla='rs'); l.texto(X0[col] + .7, yy, q[1 + i], 'fell', .5); yy -= s
    for num, q in enumerate(ciudad.LUGARES, 1): l.circulo(q[3], q[4] + .1, .43, CREMA, 250, SEPIA, .05); l.texto(q[3], q[4] + .1, str(num), 'cinzel-600', .5 if num < 10 else .42, ancla='mm')
    return c

def lamina(base, modo):
    """modo: 'es' o 'en' (director de juego) o None (jugadores, sin una sola letra)."""
    H, W = base.shape[:2]; l = Lienzo(W, H); y, x = np.mgrid[0:H, 0:W].astype('f4'); c = base * (1 - .17 * paso(.40, .76, np.hypot(x / W - .5, y / H - .5)))[..., None]; hexagonos(l, 3.0); c = l.sobre(c); l = Lienzo(W, H); c = marco(c, l)
    if modo: c = textos(c, l, modo == 'en'); escala(l, 2.6, 3.2, modo == 'en')
    rosa(l, 6.6, 9.3, 2.75, modo and [('N', 0, 1), ('S', 0, -1), ('E', 1, 0), ('W' if modo == 'en' else 'O', -1, 0)]); return np.clip(l.sobre(c), 0, 1)

if __name__ == '__main__':
    A = argparse.ArgumentParser(); A.add_argument('dir'); A.add_argument('--salida', required=True); a = A.parse_args(); os.makedirs(a.salida, exist_ok=True); b = pinta(a.dir + '/sin')
    for n, m in (('dm_es', 'es'), ('dm_en', 'en'), ('jugadores', None)): guarda(lamina(b, m), f'{a.salida}/ciudad_{n}')
