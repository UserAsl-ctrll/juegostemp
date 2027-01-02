"""Piezas a escala de ciudad (1 unidad = 10 m). Igual que en piezas.py: cada función dibuja en el origen y se coloca con `m.en`."""
from math import atan2, cos, degrees, hypot, pi, sin
import numpy as np
from malla import lin
from piezas import bola_en, hojas, roca

ROJAS = ['#96563f', '#8a4c39', '#a3654a', '#77402f', '#a86a45', '#87583f']; PARDAS = ['#94683f', '#765340', '#a07848', '#6d4d3d']; GRISES = ['#767a80', '#6a6e75', '#84857f', '#7b7570']; PAJAS = ['#a8935c', '#98844f', '#b5a06a']
CAL = ['#cbbfa4', '#bdb093', '#d4cab2', '#b3a68c']; SILLAR = ['#a5a49d', '#97978f', '#b0aea5']; COBRE = '#5f9488'; VERDES = ['#62803a', '#557536', '#719044', '#4c6a33', '#7f994a']

# ------------------------------------------------------------------------------------------ casas
def faldon(m, p, col):
    """Un plano de tejado: p = alero izq., alero der., cumbrera der., cumbrera izq. Las tejas siguen el alero."""
    p = np.array(p, float); u = p[1] - p[0]; u /= np.linalg.norm(u); n = np.cross(u, p[2] - p[0]); n /= np.linalg.norm(n); w = np.cross(n, u); l = np.stack([(p - p[0]) @ u, (p - p[0]) @ w, np.zeros(4)], 1); m.pon(p, np.array([[0, 1, 2, 3]]), 'teja', col, l, orienta='arriba', var=.09)
def tejado(m, w, d, z, sube, col, tipo='dos', al=.07):
    """Cumbrera a lo largo de x. tipo: dos (aguas), cuatro, punta."""
    X, Y = w / 2 + al, d / 2 + al; q = {'dos': X, 'cuatro': max(0, X - Y * .9), 'punta': .0}[tipo]; c = z + sube; E = [(-X, -Y, z), (X, -Y, z), (X, Y, z), (-X, Y, z)]; A, B = (-q, 0, c), (q, 0, c)
    faldon(m, [E[0], E[1], B, A], col); faldon(m, [E[2], E[3], A, B], col)
    if tipo == 'dos': [m.pon([(s * w / 2, -d / 2, z), (s * w / 2, d / 2, z), (s * w / 2, 0, c - .03)], np.array([[0, 1, 2]]), 'liso', '#b7a98c', orienta=None) for s in (-1, 1)]; m.viga((-X, 0, c), (X, 0, c), .05, .04, 'liso', col)
    else: faldon(m, [E[1], E[2], B, B], col); faldon(m, [E[3], E[0], A, A], col); q and m.viga((-q, 0, c), (q, 0, c), .05, .04, 'liso', col)
    for s in (-1, 1): m.viga((-X, s * Y, z - .01), (X, s * Y, z - .01), .03, .04, 'liso', '#5b4538')
def chimenea(m, x, y, z): m.caja(x - .06, y - .06, z - .2, .12, .12, .42, 'piedra', '#8a8278', .01); m.caja(x - .03, y - .03, z + .2, .06, .06, .03, 'liso', '#1b1715', 0)
def casa(m, w, d, h=.5, col=None, tipo=None, ala=None):
    """Casa de w × d; `ala` añade un cuerpo perpendicular (planta en L)."""
    if d > w:
        with m.en(0, 0, 0, 90): return casa(m, d, w, h, col, tipo, ala)
    col = col or m.uno(ROJAS); tipo = tipo or m.uno(['dos', 'dos', 'dos', 'cuatro']); sube = d * m.a(.36, .5); m.caja(-w / 2, -d / 2, -.4, w, d, h + .4, 'piedra', m.uno(CAL), .01); tejado(m, w, d, h, sube, col, tipo)
    if ala:
        b = d * .78; L = ala; s = m.uno([-1, 1]); x = m.uno([-1, 1]) * (w / 2 - b / 2)
        with m.en(x, s * (d / 2 + L / 2 - d * .2), 0, 90): m.caja(-L / 2 - d * .2, -b / 2, -.4, L + d * .4, b, h + .36, 'piedra', m.uno(CAL), .01); tejado(m, L + d * .4, b, h - .03, b * .4, col, 'dos')
    if m.r.random() < .7: x = m.a(-.3, .3) * w; y = m.uno([-1, 1]) * d * m.a(.1, .25); chimenea(m, x, y, h + sube * (1 - abs(y) * 2 / d))
    if w > 1.2 and m.r.random() < .35:  # buhardillas
        for x in np.linspace(-w * .28, w * .28, 2 if w < 1.8 else 3):
            with m.en(x, -d * .27, h + sube * .3, 90): m.caja(-.14, -.09, -.1, .26, .18, .18, 'liso', m.uno(CAL), .005); tejado(m, .3, .18, .08, .1, col, 'dos', .02)
def claustro(m, w, d, h=.6, b=.55, col=None, jardin=True):
    """Edificio alrededor de un patio."""
    col = col or m.uno(ROJAS)
    for x, y, L, g in ((0, -d / 2 + b / 2, w, 0), (0, d / 2 - b / 2, w, 0), (-w / 2 + b / 2, 0, d - b, 90), (w / 2 - b / 2, 0, d - b, 90)):
        with m.en(x, y, 0, g): m.caja(-L / 2, -b / 2, -.4, L, b, h + .4, 'piedra', m.uno(CAL), .01); tejado(m, L, b, h + (.01 if g else 0), b * .42, col, 'dos', .05)
    if jardin:
        m.caja(-w / 2 + b, -d / 2 + b, -.1, w - 2 * b, d - 2 * b, .12, 'liso', '#8d9560', 0); m.torno(0, 0, .02, [(.2, 0), (.2, .1), (.15, .1), (.15, .05), (.01, .05)], 'piedra', '#b5b3a8', 14, False); m.torno(0, 0, .06, [(.15, 0), (.005, .002)], 'liso', '#7fb0ae', 12)
        for a in (-1, 1):
            for c in (-1, 1): arbol_(m, a * (w / 2 - b) * .6, c * (d / 2 - b) * .6, .17)
def arbol_(m, x, y, r):
    with m.en(x, y): arbol(m, r)
def cono(m, r, h, sube, col='#5d7488', seg=18, muro='#a5a49d', almenas_=False):
    m.torno(0, 0, -.4, [(r, 0), (r * .94, h + .4)], 'piedra', muro, seg, False); k = r * 1.16
    for a in np.arange(seg) * 2 * pi / seg:
        b = a + 2 * pi / seg; faldon(m, [(cos(a) * k, sin(a) * k, h), (cos(b) * k, sin(b) * k, h), (0, 0, h + sube), (0, 0, h + sube)], col)
    bola_en(m, 0, 0, h + sube, .045, '#c2a050')
def cupula(m, r, z, col=COBRE, nervios=12):
    m.torno(0, 0, z - .3, [(r * 1.05, 0), (r * 1.05, .3)], 'piedra', SILLAR[0], 28, False); a = np.linspace(0, pi / 2, 9); m.torno(0, 0, z, [(max(.01, cos(t) * r), sin(t) * r * .85) for t in a], 'liso', col, 36, True, ruido=.004)
    for g in np.arange(nervios) * 2 * pi / nervios: m.cuerda([(cos(g) * cos(t) * r * 1.01, sin(g) * cos(t) * r * 1.01, z + sin(t) * r * .86) for t in a], .022, '#4a7a70', 5)
    with m.en(0, 0, z + r * .82): m.torno(0, 0, 0, [(r * .2, 0), (r * .2, .18), (r * .24, .2), (.01, .42)], 'liso', '#d0c49a', 10, False)

# ------------------------------------------------------------------------------------------ defensas
def merlones(m, p, q, z, paso=.2, a=.1, col=None):
    p, q = np.array(p, float), np.array(q, float); L = hypot(*(q - p)); n = max(1, int(L / paso)); g = degrees(atan2(*(q - p)[::-1]))
    for i in range(n):
        with m.en(*(p + (q - p) * (i + .5) / n), z, g): m.caja(-a / 2, -.045, 0, a, .09, .13, 'piedra', col or m.uno(SILLAR), .008)
def lienzo(m, p, q, ancho=.5, h=1.15, fuera=1):
    """Tramo de muralla con adarve enlosado, almenas hacia fuera (a la derecha de p→q si fuera = −1) y pretil por dentro."""
    p, q = np.array(p, float), np.array(q, float); L = hypot(*(q - p)); g = degrees(atan2(*(q - p)[::-1]))
    with m.en(*p, 0, g):
        n = max(1, int(L / .55))
        for i in range(n): m.caja(i * L / n, -ancho / 2, -.5, L / n + .004, ancho, h + .5, 'piedra', m.uno(SILLAR), .012, .004)
        k = int(L / .16)
        for i in range(k):
            for j in range(2): m.caja(i * L / k + .01, -ancho * .31 + j * ancho * .31, h, L / k - .015, ancho * .3, .012, 'liso', m.uno(['#b9b4a4', '#a9a494', '#c5c0b0']), 0, var=.05)
        s = fuera * (ancho / 2 - .05); merlones(m, (0, s), (L, s), h); m.caja(0, -s - .03, h, L, .06, .07, 'piedra', SILLAR[1], .008)
        for i in range(1, int(L / 1.4)): m.caja(i * 1.4 - .1, fuera * ancho / 2 - (.0 if fuera > 0 else .14), -.5, .2, .14, h + .25, 'piedra', SILLAR[1], .02)
def torre(m, r=.55, h=1.65, cuadrada=False, techo=None):
    if cuadrada:
        m.caja(-r, -r, -.5, 2 * r, 2 * r, h + .5, 'piedra', m.uno(SILLAR), .02)
        if techo: return tejado(m, 2 * r, 2 * r, h, r * .9, techo, 'punta')
        m.caja(-r + .1, -r + .1, h, 2 * r - .2, 2 * r - .2, .01, 'liso', '#8f8b80', 0); c = [(-r, -r), (r, -r), (r, r), (-r, r)]; [merlones(m, np.array(a) * .93, np.array(b) * .93, h) for a, b in zip(c, c[1:] + c[:1])]; m.caja(-.13, -.13, h, .26, .26, .04, 'madera', '#5d4632', .01); return
    m.torno(0, 0, -.5, [(r * 1.06, 0), (r, .5), (r, h + .3), (r * 1.08, h + .38), (r * 1.08, h + .5)], 'piedra', m.uno(SILLAR), 22, False); m.torno(0, 0, h, [(r * .86, .005), (.01, .006)], 'liso', '#a39e90', 20)
    if techo: return None
    n = int(2 * pi * r / .2)
    for i in range(n):
        a = i / n * 2 * pi
        with m.en(cos(a) * r, sin(a) * r, h, degrees(a) + 90): m.caja(-.05, -.045, 0, .1, .09, .13, 'piedra', m.uno(SILLAR), .008)
    m.torno(0, 0, h, [(r * .34, 0), (r * .34, .02), (.01, .025)], 'madera', '#5d4632', 12, False)
def puerta(m, techo='#6a6e75'):
    """Puerta de ciudad; el camino pasa a lo largo de y."""
    for s in (-1, 1):
        with m.en(s * .85, 0): torre(m, .5, 1.9, True)
    m.caja(-.45, -.35, .75, .9, .7, .75, 'piedra', SILLAR[0], .01); merlones(m, (-.4, -.31), (.4, -.31), 1.5); merlones(m, (-.4, .31), (.4, .31), 1.5)
    for s in (-1, 1): m.caja(s * .2 - .09, -.37, 1.05, .18, .01, .38, 'tejido', '#8a3b32', 0)
def puente_piedra(m, L, w=1.25):
    """Puente a lo largo de x con tajamares, calzada y pretiles."""
    n = 4
    for i in range(1, n):
        x = -L / 2 + i * L / n; m.pon([(x - .22, -w / 2 - .1, z) for z in (-.5, .3)] + [(x, -w / 2 - .5, z) for z in (-.5, .22)] + [(x + .22, -w / 2 - .1, z) for z in (-.5, .3)], [np.array([[0, 1, 3, 2], [2, 3, 5, 4]]), np.array([[1, 3, 5]])], 'piedra', SILLAR[1], orienta=None); m.pon([(x - .22, w / 2 + .1, z) for z in (-.5, .3)] + [(x, w / 2 + .5, z) for z in (-.5, .22)] + [(x + .22, w / 2 + .1, z) for z in (-.5, .3)], [np.array([[0, 1, 3, 2], [2, 3, 5, 4]]), np.array([[1, 3, 5]])], 'piedra', SILLAR[1], orienta=None); m.caja(x - .22, -w / 2 - .1, -.5, .44, w + .2, .7, 'piedra', SILLAR[1], .01)
    m.caja(-L / 2 - .3, -w / 2, .12, L + .6, w, .16, 'piedra', SILLAR[0], .01); k, j = int((L + .5) / .17), 7
    for a in range(k):
        for b in range(j): m.caja(-L / 2 - .25 + a * (L + .5) / k + (.04 if b % 2 else 0), -w / 2 + .1 + b * (w - .2) / j, .28, (L + .5) / k - .02, (w - .2) / j - .02, .012, 'liso', m.uno(['#c6bea8', '#b5ad97', '#d2cbb7']), 0, var=.05)
    for s in (-1, 1):
        m.caja(-L / 2 - .3, s * (w / 2 - .04) - .05, .28, L + .6, .1, .16, 'piedra', SILLAR[2], .01)
        for i in range(n + 1):
            with m.en(-L / 2 + i * L / n, s * (w / 2 + .02)): m.torno(0, 0, .2, [(.13, 0), (.13, .32), (.02, .42)], 'piedra', SILLAR[0], 8, False)
def puente_tablas(m, L, w=.55):
    for i in range(int(L / .11)): m.caja(-L / 2 + i * .11, -w / 2 - m.a(0, .03), .12, .095, w + m.a(0, .05), .03, col=m.uno(['#80684d', '#715a42', '#8d7558']), bisel=.006)
    for s in (-1, 1): m.viga((-L / 2, s * w / 2, .3), (L / 2, s * w / 2, .3), .04, col='#6b5038'); [m.tronco((x, s * w / 2, -.4), (x, s * w / 2, .36), .035, seg=6) for x in np.linspace(-L / 2, L / 2, 5)]

# ------------------------------------------------------------------------------------------ monumentos
def palacio(m):
    c = [(-2.3, -1.7), (2.3, -1.7), (2.3, 1.7), (-2.3, 1.7)]
    for a, b in zip(c, c[1:] + c[:1]): lienzo(m, a, b, .36, 1.0, -1)
    for x, y in c:
        with m.en(x, y): cono(m, .46, 1.7, .95, '#5a6f86')
    with m.en(-.35, .55): casa(m, 2.5, 1.15, 1.25, '#5f7186', 'cuatro')
    with m.en(.9, .5): torre(m, .48, 2.5, True, '#566a80')
    with m.en(-1.35, -.45, 0, 90): casa(m, 1.3, .7, .8, '#6a7c90', 'dos')
    with m.en(1.3, -.75): casa(m, .95, .6, .6, '#6a7c90', 'cuatro')
    m.caja(-.35, -1.9, .6, .7, .5, .75, 'piedra', SILLAR[0], .01); m.torno(.1, -.75, 0, [(.28, 0), (.28, .1), (.2, .1), (.2, .05), (.01, .05)], 'piedra', '#c0beb2', 16, False); m.torno(.1, -.75, .07, [(.2, 0), (.01, .002)], 'liso', '#7fb0ae', 14)
def catedral(m):
    m.caja(-2.0, -.6, -.4, 4.0, 1.2, 1.6, 'piedra', CAL[2], .01); tejado(m, 4.0, 1.2, 1.2, .55, COBRE, 'dos', .05)
    with m.en(.55, 0, 0, 90): m.caja(-1.35, -.5, -.4, 2.7, 1.0, 1.55, 'piedra', CAL[0], .01); tejado(m, 2.7, 1.0, 1.15, .5, COBRE, 'dos', .05)
    with m.en(.55, 0): cupula(m, .72, 1.75)
    for s in (-1, 1):
        with m.en(-1.95, s * .62): torre(m, .3, 2.2, True, '#4f8378')
        for x in np.linspace(-1.3, 1.8, 7): m.caja(x - .05, s * .6 - (.0 if s > 0 else .2), -.4, .1, .2, 1.3, 'piedra', SILLAR[0], .01)
    m.torno(2.0, 0, -.4, [(.55, 0), (.55, 1.45), (.01, 1.9)], 'liso', COBRE, 16, False)
def teatro(m, r=1.25):
    for i in range(7):
        q = r * (1 - i * .1); z = .62 - i * .08; a = np.linspace(-.15, pi + .15, 30); aro = lambda R, h: np.stack([np.cos(a) * R, np.sin(a) * R, np.full(30, h)], 1); P = np.vstack([aro(q, z), aro(q - .115, z), aro(q - .125, z - .09)]); j = np.arange(29); m.pon(P, np.vstack([np.stack([j, j + 1, j + 31, j + 30], 1), np.stack([j + 30, j + 31, j + 61, j + 60], 1)]), 'piedra', m.uno(['#c0baa8', '#aea897', '#cbc6b5']), orienta='arriba')
    a = np.linspace(-.15, pi + .15, 30); m.pon(np.vstack([np.stack([np.cos(a) * r, np.sin(a) * r, np.full(30, z)], 1) for z in (-.3, .62)]), np.stack([np.arange(29), np.arange(1, 30), np.arange(31, 60), np.arange(30, 59)], 1), 'piedra', SILLAR[0], orienta=None); m.torno(0, 0, 0, [(.55, 0), (.55, .03), (.01, .03)], 'liso', '#c9b98e', 24, False)
    with m.en(0, -.42): casa(m, 1.7, .42, .55, GRISES[0], 'dos')
def fuente(m, r=.55):
    for k, (q, z) in enumerate(((1, .0), (.52, .14), (.24, .3))): m.torno(0, 0, z, [(r * q, 0), (r * q, .13), (r * q - .06, .13), (r * q - .07, .07), (.01, .07)], 'piedra', '#c4c0b2', 8 if k == 0 else 16, False); m.torno(0, 0, z + .1, [(r * q - .06, 0), (.005, .003)], 'liso', '#86b6b3', 16)
def puesto(m): c = m.uno(['#a3473a', '#3f6b74', '#b5893f', '#6f7c45', '#7d5276']); w, d = .42, .32; m.pon([(-w / 2, -d / 2, .2), (w / 2, -d / 2, .2), (w / 2, d / 2, .29), (-w / 2, d / 2, .29)], np.array([[0, 1, 2, 3]]), 'tejido', c, orienta='arriba'); [m.pon([(-w / 2 + i * w / 5, -d / 2, .204), (-w / 2 + (i + 1) * w / 5, -d / 2, .204), (-w / 2 + (i + 1) * w / 5, d / 2, .294), (-w / 2 + i * w / 5, d / 2, .294)], np.array([[0, 1, 2, 3]]), 'tejido', '#d9cdb0', orienta='arriba') for i in (1, 3)]; [m.viga((x, y, 0), (x, y, .24), .012) for x in (-w / 2, w / 2) for y in (-d / 2, d / 2)]
def madriguera(m, r=.62):
    """Casa mediana: loma de hierba con puerta redonda, chimenea y huerto."""
    a = np.linspace(0, pi / 2, 7); m.torno(0, 0, -.1, [(max(.01, cos(t) * r), .1 + sin(t) * r * .55) for t in a], 'hierba', m.uno(['#84905a', '#7b8753', '#8d9862']), 22, True, ruido=.05); m.caja(-r * .5, -r * 1.02, -.1, r, .24, .42, 'piedra', CAL[2], .03); m.pon([(-r * .56, -r * 1.08, .3), (r * .56, -r * 1.08, .3), (r * .5, -r * .6, .42), (-r * .5, -r * .6, .42)], np.array([[0, 1, 2, 3]]), 'liso', '#8a5a3c', orienta='arriba'); m.torno(0, -r * 1.06, .0, [(.1, 0), (.1, .012), (.01, .014)], 'liso', m.uno(['#4f7a4a', '#a3473a', '#3f6b74', '#c29a3f']), 12); chimenea(m, r * .3, r * .15, r * .5)
    for _ in range(3): arbusto_(m, m.a(-r, r), -r * m.a(1.15, 1.4), .09)
def arbusto_(m, x, y, r):
    with m.en(x, y): hojas(m, 0, 0, r * .4, r, m.uno(VERDES), 26, .05)
def molino(m, r=.42):
    m.torno(0, 0, -.2, [(r, 0), (r * .72, 1.5)], 'piedra', CAL[2], 16, False); a = np.linspace(0, pi / 2, 6); m.torno(0, 0, 1.3, [(max(.01, cos(t) * r * .8), sin(t) * .4) for t in a], 'teja', '#8a5a44', 16)
    for g in (20, 110, 200, 290):
        with m.en(0, -r * .9, 1.45, 0, gx=62):
            with m.en(0, 0, 0, g): m.viga((0, 0, 0), (1.15, 0, 0), .035); [m.viga((.25 + i * .1, .02, 0), (.25 + i * .1, .24, 0), .014) for i in range(9)]; m.pon([(.22, .02, -.01), (1.12, .02, -.01), (1.12, .25, -.01), (.22, .25, -.01)], np.array([[0, 1, 2, 3]]), 'lona', '#d8cdb2', orienta=None)
def faro(m): m.torno(0, 0, -.5, [(.95, 0), (.95, .75), (.8, .8), (.01, .81)], 'piedra', SILLAR[0], 20, False); m.torno(0, 0, .2, [(.42, 0), (.3, 1.9), (.4, 1.95), (.4, 2.02), (.01, 2.03)], 'piedra', CAL[2], 18, False); m.torno(0, 0, 2.2, [(.16, 0), (.16, .22)], 'llama', '#ffb050', 10, False); cono_(m, 0, 0, 2.42, .24, .26, '#8a4c39')
def cono_(m, x, y, z, r, h, col):
    for a in np.arange(12) * pi / 6: b = a + pi / 6; faldon(m, [(x + cos(a) * r, y + sin(a) * r, z), (x + cos(b) * r, y + sin(b) * r, z), (x, y, z + h), (x, y, z + h)], col)

# ------------------------------------------------------------------------------------------ puerto, campo y vegetación
def barco(m, L=2.4, velas=2, col='#7a5b40'):
    w = L * .3; t = np.linspace(0, 1, 17); W = np.sin(np.clip(t * .86 + .14, 0, 1) * pi) ** .55 * w / 2; W[-1] = .01; X = (t - .5) * L
    for f, g, z in ((.62, .0, -.15), (.9, .62, .05), (1, .9, .22)): m.loft([[(x, -q * f, z + .16 * (2 * u - 1) ** 2), (x, q * f, z + .16 * (2 * u - 1) ** 2), (x, q * max(g, .4), z - .2), (x, -q * max(g, .4), z - .2)] for x, q, u in zip(X, W, t)], 'madera', col, loc=[[(x, j * .1, z) for j in range(4)] for x in X])
    n = 9
    for i in range(n): y = (i - n / 2 + .5) * w * .8 / n; k = W * .88 > abs(y) + .01; xs = X[k]; len(xs) > 1 and m.pon([(xs[0], y - w * .04, .26 + .1 * (2 * 0) ** 2), (xs[-1], y - w * .04, .3), (xs[-1], y + w * .036, .3), (xs[0], y + w * .036, .26)], np.array([[0, 1, 2, 3]]), 'madera', m.uno(['#a5855e', '#96764f', '#b3946b']), orienta='arriba')
    for s in (-1, 1): m.cuerda([(x, s * q, .26 + .16 * (2 * u - 1) ** 2) for x, q, u in zip(X, W, t)], .03, '#5a4230', 6, 'madera')
    m.caja(-L / 2 + .04, -w * .3, .26, L * .2, w * .6, .16, col='#8a6a4a'); m.viga((L / 2 - .1, 0, .36), (L / 2 + L * .2, 0, .5), .035)
    for i in range(velas):
        x = (i - (velas - 1) / 2) * L * .36 + .05; h = L * .62; m.tronco((x, 0, .2), (x, 0, h), .035, seg=7); a = L * .25; m.viga((x, -a, h * .82), (x, a, h * .82), .03)
        m.manto(lambda U, V: (x + .05 + .34 * np.sin(U * pi) * (1 - (2 * V - 1) ** 2 * .4) + U * .34, (V - .5) * 2 * a * (.94 + .1 * U), h * .82 - U * h * .5), 9, 11, 'lona', m.uno(['#dfd5bb', '#d3c7a8', '#e5dcc6']), orienta=None)
def bote(m, L=.7): W = [0.01, .1, .12, .12, .08]; X = np.linspace(L / 2, -L / 2, 5); m.loft([[(x, -q, .08), (x, q, .08), (x, q * .5, -.1), (x, -q * .5, -.1)] for x, q in zip(X, W)], 'madera', m.uno(['#7a5b40', '#8a5f45', '#5f6f6a'])); m.pon([(x, s * q * .72, .085) for x, q in zip(X, W) for s in (-1, 1)], np.array([[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(4)]), 'liso', '#4d3a2b', orienta='arriba'); [m.caja(x - .03, -.1, .085, .06, .2, .02, col='#a5855e', bisel=.004) for x in (-.15, .08)]
def espigon(m, L, w=.5):
    for i in range(int(L / .12)): m.caja(i * .12, -w / 2 - m.a(0, .03), .1, .1, w + m.a(0, .06), .035, col=m.uno(['#8a7254', '#7a6348', '#968064']), bisel=.006)
    for i in range(int(L / .7) + 1): [m.tronco((.1 + i * .7, s * w / 2, -.5), (.1 + i * .7, s * w / 2, .26), .045, seg=7) for s in (-1, 1)]
    for _ in range(int(L * 1.6)): x, y = m.a(.3, L - .2), m.a(-w * .3, w * .3); m.r.random() < .5 and m.caja(x, y, .135, .1, .1, .09, col=m.uno(['#9a7a54', '#7a5d41']), bisel=.006) or m.torno(x, y, .135, [(.05, 0), (.06, .06), (.05, .12), (.01, .12)], 'madera', '#7b5636', 8, False)
def grua(m): m.caja(-.3, -.3, 0, .6, .6, .5, col='#7a6046'); tejado(m, .6, .6, .5, .3, PARDAS[0], 'punta', .05); m.viga((0, 0, .6), (-1.2, 0, 1.3), .07, col='#6b5038'); m.viga((.3, 0, .5), (-.6, 0, 1.0), .05); m.cuerda([(-1.2, 0, 1.3), (-1.2, 0, .8), (-1.2, 0, .4)], .012); m.caja(-1.28, -.08, .25, .16, .16, .15, col='#9a7a54')
def arbol(m, r=.4, col=None):
    col = col or m.uno(VERDES); hojas(m, 0, 0, r * .9, r * .62, col, int(170 * r + 40), .075); n = 5 if r < .3 else 7; o = m.a(0, 6)
    for i in range(n): a = o + i * 2 * pi / n; d = r * m.a(.48, .68); hojas(m, cos(a) * d, sin(a) * d, r * m.a(.45, .75), r * m.a(.36, .48), col, int(110 * r + 26), .07)
def cipres(m, r=.14): [hojas(m, 0, 0, .2 + k * .2, r * (1 - k * .2), '#4f6440', 26, .05) for k in range(4)]
def abeto(m, r=.36):
    c = m.uno(['#4c6344', '#435a3e', '#577049'])
    for k in range(4):
        q = r * (1 - k * .23); n = 9 - k; o = m.a(0, 6); P, F = [(0, 0, .35 + k * .28)], []
        for i in range(n): a = o + i * 2 * pi / n; b = .5 * 2 * pi / n; i0 = len(P); P += [(cos(a - b) * q * .55, sin(a - b) * q * .55, .22 + k * .26), (cos(a) * q * m.a(.9, 1.1), sin(a) * q, .1 + k * .25), (cos(a + b) * q * .55, sin(a + b) * q * .55, .22 + k * .26)]; F += [[0, i0, i0 + 1], [0, i0 + 1, i0 + 2]]
        m.pon(P, np.array(F), 'hoja', c, orienta='arriba')
def seto(m, p, q, r=.11): p, q = np.array(p, float), np.array(q, float); n = max(1, int(hypot(*(q - p)) / (r * 1.25))); [hojas(m, *(p + (q - p) * i / n), r * .8, r, '#5d7340', 24, .05) for i in range(n + 1)]
def hileras(m, l, w, sep=.34, col='#6d8045', r=.1):
    """Viñedo: hileras de cepas con sus postes."""
    for y in np.arange(-w / 2 + .15, w / 2 - .05, sep):
        for x in np.arange(-l / 2 + .12, l / 2 - .05, r * 1.7): hojas(m, x + m.a(-.03, .03), y + m.a(-.015, .015), .09, r * m.a(.75, 1.1), col, 15, .05)
def cerca(m, pts):
    for a, b in zip(pts, pts[1:]): a, b = np.array(a, float), np.array(b, float); n = max(1, int(hypot(*(b - a)) / .4)); [m.viga((*a, z), (*b, z), .018, col='#8a7356') for z in (.1, .18)]; [m.viga((*(a + (b - a) * i / n), 0), (*(a + (b - a) * i / n), .22), .03, col='#7a6348') for i in range(n + 1)]
