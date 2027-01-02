"""Las piezas sueltas del juego `colonia/`: edificios por etapas, muros modulares, naturaleza y personajes, en una sola lámina.

Cada pieza se construye en el origen, se mide, se coloca en la lámina y se renderiza con la misma cámara que el juego.
Para añadir una: una línea en `catalogo()`. El nombre es la clave con la que la pide el juego.
"""
from math import cos, pi, radians, sin, tan
import numpy as np
import piezas as p
from malla import Malla

INCLINA = 20            # grados bajo la vertical: la misma que usa colonia/js/datos.js
PX = 96                 # píxeles por casilla
LADO = 4096             # ancho de la lámina en píxeles
ANCHO = LADO / PX
ALTO = None             # lo decide el reparto
MARGEN = .1             # hueco entre piezas, en casillas
TRANSPARENTE = True
SOMBRA = .7
TRAZOS = (('contorno', 1.9, True, False, .95), ('aristas', .85, False, True, .6))
INDICE = {}
TRONCO = ['#7a5a3f', '#6c4f38', '#86654a']

# ------------------------------------------------------------------------------------------ edificios
def piedras(m, x0, y0, x1, y1, n, e=.12):
    for _ in range(n):
        with m.en(m.a(x0, x1), m.a(y0, y1), e * .3, m.a(0, 360)): p.roca(m, e * m.a(.6, 1.3))

def troncos(m, n, L, r=.075):
    """Pila de troncos tumbados a lo largo de x."""
    fila, z, base = n, r, n
    while fila > 0:
        for i in range(fila): m.tronco((-L / 2 + m.a(-.05, .05), (i - (fila - 1) / 2) * r * 2.05, z), (L / 2 + m.a(-.05, .05), (i - (fila - 1) / 2) * r * 2.05, z), r * m.a(.9, 1.05), col=m.uno(TRONCO), corte='#c8a676')
        fila -= 1; z += r * 1.75

def sillares(m, n=14, r=.34):
    for i in range(n):
        d = r * (1 - i / n) ** .6; a = i * 2.4
        with m.en(cos(a) * d, sin(a) * d, .07 + .2 * (i / n) ** 1.3, m.a(0, 360)): m.caja(-.1, -.08, -.07, .2, .16, .14, 'piedra', m.uno(p.PIEDRA), .03, .012, .14)

def solar(m, w, h):
    """Etapa 0: estacas, cuerdas y el material a pie de obra."""
    a, b = w / 2 - .18, h / 2 - .18; E = [(-a, -b), (a, -b), (a, b), (-a, b)]
    for x, y in E: m.tronco((x, y, -.1), (x + m.a(-.03, .03), y, .42), .045, .3, col='#7d5d40')
    m.cuerda([(*q, .32) for q in (*E, E[0])], .014, '#d8c89e')
    with m.en(-w * .2, h * .2, 0, 8): troncos(m, 3, w * .42)
    with m.en(w * .22, h * .17): sillares(m, 11, .28)
    for i in range(4): m.tabla(-w * .3 + m.a(-.06, .06), -h * .3 + i * .13, .01 + .03 * (i % 2), w * .5, .11, .04, p.TABLA, .3)
    with m.en(w * .3, -h * .22, 0, 30): p.caja(m, .32, .26, .24)
    with m.en(w * .1, -h * .05, .02, 40): p.arma(m, 'martillo')

def casa(m, tipo=0, etapa=2):
    """Cabaña de 3 × 3: paredes de troncos, tejado pieza a pieza, chimenea y trastos en la puerta."""
    w, h = (2.5, 1.95) if tipo != 2 else (2.35, 2.1); x, y, alto = -w / 2, -h / 2 + .12, .95
    if etapa == 1:
        p.cabana(m, [[x, y, w, h, 'madera']], [(x + w * .55, y, 'h', .6)], .17, .5)
        for X in (x, x + w):
            for Y in (y, y + h): m.viga((X, Y, 0), (X, Y, 1.05), .13, col='#8a6747')
            m.viga((X, y + h / 2, 0), (X, y + h / 2, 1.85), .13, col='#8a6747')
            for s in (0, h): m.viga((X, y + s, 1.0), (X, y + h / 2, 1.85), .09, col='#94704d')
        m.viga((x - .15, y + h / 2, 1.85), (x + w + .15, y + h / 2, 1.85), .12, col='#94704d')
        for s in (0, h): m.viga((x - .1, y + s, 1.0), (x + w + .1, y + s, 1.0), .1, col='#8a6747')
        for k in (1, 2, 3):
            for s in (0, h): m.viga((x + w * k / 4, y + s, 1.0), (x + w * k / 4, y + h / 2, 1.87), .07, col='#a07a54')
        with m.en(x + w * .2, -h / 2 - .32, 0, 62, gy=-38): p.escala(m, 1.4, .3)
        with m.en(x + w * .78, -h / 2 - .2, 0, 4): troncos(m, 3, .8, .06)
        return
    p.cabana(m, [[x, y, w, h, 'madera']], [(x + w * .55, y, 'h', .6)], .17, alto)
    p.tejado(m, x, y, w, h, alto + .06, (.95, 1.0, .8)[tipo], .24, ('tablilla', 'paja', 'tablilla')[tipo], (x + w * .2, y + h * .74))
    for X in (x + w * .2, x + w * .87): m.caja(X - .13, y - .11, .42, .26, .05, .28, 'liso', '#ffc873', 0); [m.caja(X - .16 + k, y - .14, .4, .05, .06, .32, col='#5a402c') for k in (0, .27)]; m.luz(X, y - .35, .6, 9)
    m.caja(x + w * .55 - .36, y - .42, 0, .72, .3, .07, 'piedra', '#8b8d90', .03, .01)
    if tipo == 0:
        with m.en(x + w * .97, y - .16, 0, 90): p.barril(m, .15, .4)
        with m.en(x + .1, y - .2): p.lena(m, 5, .5)
    elif tipo == 1:
        with m.en(x + .12, y - .2): p.cesta(m, ['#a83c2a', '#c98a3a'])
        with m.en(x + w * .98, y - .15): p.saco(m, .8)
    else:
        m.caja(x + w * .5, y - .5, alto - .05, w * .5, .55, .05, col='#6e5b4a'); [m.viga((x + w * k, y - .45, 0), (x + w * k, y - .45, alto - .05), .07) for k in (.52, .97)]
        with m.en(x + w * .8, y - .25): p.caja(m, .3)
        with m.en(x + w * .12, y - .2): p.barril(m, .14, .38)

def almacen(m, etapa=2):
    """Cobertizo abierto por el frente con la mercancía a la vista."""
    w, h, al = 2.6, 1.5, 1.05; x, y = -w / 2, -.1
    p.entablado(m, x - .05, -1.25, w + .1, 2.6, .05, .2, '#94714c', .4, rotas=.03)
    for X in (x, 0, x + w):
        for Y in (y, y + h): m.viga((X, Y, 0), (X, Y, al), .13, col='#7a583c')
    for Y in (y, y + h): m.viga((x - .1, Y, al), (x + w + .1, Y, al), .11, col='#7a583c')
    if etapa == 1:
        for X in (x, 0, x + w):
            for Y in (y, y + h): m.viga((X, Y, al), (X, y + h / 2, al + .7), .09, col='#94704d')
        m.viga((x - .1, y + h / 2, al + .72), (x + w + .1, y + h / 2, al + .72), .1, col='#94704d')
        with m.en(-.5, -.8, .08, 5): troncos(m, 3, .9)
        with m.en(.7, -.8, .08): sillares(m)
        return
    p.tejado(m, x, y, w, h, al, .72, .22, 'tablilla')
    with m.en(-.85, -.75, .1, 4): troncos(m, 4, .75, .065)
    with m.en(.05, -.8, .1): sillares(m, 15, .28)
    for q, X, Y, g in ((lambda: p.barril(m, .17, .45), .62, -.55, 0), (lambda: p.barril(m, .17, .45, tapa=False), .98, -.5, 40), (lambda: p.saco(m, .9), .6, -.98, 20), (lambda: p.saco(m, .9, abierto=True), .95, -.95, 80), (lambda: p.caja(m, .36, .3, .28), -.35, -.35, 12), (lambda: p.cesta(m, ['#a83c2a', '#c98a3a', '#7d8a3a']), .25, -.35, 0)):
        with m.en(X, Y, .1, g): q()
    with m.en(x - .02, -1.15, 0): p.antorcha(m, .95)

def campamento(m, etapa=2):
    """El corazón de la colonia: fuego, tienda del héroe, estandarte y provisiones."""
    with m.en(-.55, .5, 0, 0, .86): p.tienda(m, 1.9, 2.2, 1.35, '#c4b796')
    with m.en(.72, -.45): p.hoguera(m, .42)
    with m.en(.72, .62, 0, 0, .9): p.estandarte(m, '#8d2f2a')
    with m.en(.72, -1.15, 0, 4): p.banco(m, .9)
    with m.en(1.28, -.42, 0, 92): p.banco(m, .7)
    with m.en(-.62, -1.05, 0, 12): p.lena(m, 7, .6)
    with m.en(-1.25, -.85): p.barril(m, .17, .45)
    with m.en(-.05, -1.2, 0, 30): p.cofre(m, .42, .28)
    with m.en(1.2, .35, 0, 20): p.caja(m, .36, .3, .28)

def campo(m, etapa):
    """Bancal de 3 × 3 con cerca: 0 recién labrado, 1 brotes, 2 verde, 3 trigo maduro y coles."""
    l, w = 2.72, 2.6; n = 7
    for i in range(n):
        y = -w / 2 + .24 + i * (w - .48) / (n - 1); f = m.a(0, 6); m.manto(lambda U, V: (-l / 2 + .14 + U * (l - .28), y + (V - .5) * .36, .012 + .1 * np.sin(V * pi) + .02 * np.sin(U * 41 + f) * np.sin(V * pi)), 60, 6, 'liso', m.uno(['#54402f', '#4d392c', '#5b4534']))
        if etapa == 0: continue
        col = i % 3 == 2
        for X in np.arange(-l / 2 + .26, l / 2 - .2, .24 if col else .1):
            with m.en(X + m.a(-.02, .02), y + m.a(-.03, .03), .09):
                if col:
                    q = (.45, .8, 1)[etapa - 1]; [m.manto(lambda U, V: (np.cos(a + (V - .5) * 1.5) * U * R * q, np.sin(a + (V - .5) * 1.5) * U * R * q, z + U * U * .07), 4, 5, 'hoja', c, orienta=None) for R, z, c, s in ((.15, .0, '#6f9352', 0), (.11, .03, '#84a862', .5), (.065, .06, '#aac47c', .2)) for a in s + np.arange(5) * 2 * pi / 5]
                else:
                    c = ('#7fa04a', '#8aa244', '#d3a63f')[etapa - 1]; H = (.12, .3, .42)[etapa - 1]
                    for _ in range(5 if etapa > 1 else 3):
                        dx, dy = m.a(-.09, .09), m.a(-.08, .08); m.pon([(0, -.012, 0), (0, .014, 0), (dx, dy + .012, H), (dx, dy - .012, H)], np.array([[0, 1, 2, 3]]), 'paja', c, orienta='arriba', var=.18)
                        if etapa == 3: m.torno(dx, dy, H - .03, [(.004, 0), (.022, .03), (.018, .09), (.003, .13)], 'paja', '#e0b84e', 5)
    P = [(-1.38, -1.36), (1.38, -1.36), (1.38, 1.36), (-1.38, 1.36)]
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
        (x0, y0), (x1, y1) = P[a], P[b]
        for i in range(5): t = i / 5; m.tronco((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, -.05), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .42 + m.a(-.04, .04)), .036, .2)
        for z in (.2, .35):
            if a == 0: m.tronco((x0, y0, z), (-.3, y0, z), .022, col='#8a6d4a'); m.tronco((.3, y0, z), (x1, y1, z), .022, col='#8a6d4a')
            else: m.tronco((x0, y0, z), (x1, y1, z + m.a(-.03, .03)), .022, col='#8a6d4a')
    with m.en(.55, .5, .1, 0, .8): p.maniqui(m)

def torre(m, etapa=2):
    if etapa == 1:
        k = .72
        for a in (-1, 1):
            for b in (-1, 1): m.tronco((a * k * 1.1, b * k * 1.1, -.2), (a * k, b * k, 1.6 + m.a(-.1, .1)), .1, col=m.uno(TRONCO))
        for z in (.7, 1.35):
            for s in (-1, 1): m.viga((-k, s * k, z), (k, s * k, z), .1); m.viga((s * k, -k, z), (s * k, k, z), .1)
        for i in range(3): m.tabla(-k, -.5 + i * .2, 1.42, 1.44, .18, .05, p.TABLA, .3)
        with m.en(.5, -.95, 0, 96, gy=-52): p.escala(m, 1.6, .3)
        return
    p.torre(m, 1.62, 1.75)
    with m.en(-.1, .1, 1.78, -60, .9): persona(m, 'vigia', 'curra', 1)
    with m.en(.72, -.95, 0, 96, gy=-62): p.escala(m, 1.9, .3)

def pozo(m, etapa=2):
    for i in range(3):
        for j in range(3 + i * 5):
            a = j / (3 + i * 5) * 2 * pi + i * .4; R = .3 + i * .28
            if m.r.random() < .16 * i: continue
            with m.en(cos(a) * R, sin(a) * R, 0, m.a(0, 360)): m.caja(-.13, -.11, 0, .26, .22, .05, 'piedra', m.uno(p.PIEDRA), .05, .015, .14)
    if etapa == 1:
        for x, y in ((.5, .5), (-.5, .45)):
            with m.en(x, y): sillares(m, 8, .22)
        m.torno(0, 0, .0, [(.42, 0), (.42, .17), (.3, .17), (.3, .03), (.01, .03)], 'piedra', '#77756f', 18, False); return
    p.pozo(m, .46)
    for s in (-1, 1): m.caja(-.68, min(0, s * .5), 1.2, 1.36, .5, .05, col='#6e5b4a')
    for s in (-1, 1):
        with m.en(0, 0, 1.45, 0, gx=s * 32):
            for i in range(8): m.caja(-.72 + i * .18, 0 if s < 0 else -.56, -.02, .17, .56, .035, 'madera', m.uno(['#6e5b4a', '#7b6a58', '#64513f']))
    m.viga((-.78, 0, 1.47), (.78, 0, 1.47), .09)
    with m.en(-.72, -.55): p.cubo(m)

def estacon(m, x, y, h, r=.135):
    """Tronco clavado con la punta afilada a hachazos."""
    a, b = m.a(-.03, .03), m.a(-.03, .03); m.tronco((x, y, -.1), (x + a, y + b, h), r, col=m.uno(['#6b4d36', '#5f4431', '#75563c'])); A = np.arange(9) * 2 * pi / 9; aro = lambda k, z: np.stack([x + a + np.cos(A) * r * k, y + b + np.sin(A) * r * k, np.full(9, z)], 1); m.loft([aro(1, h), aro(.5, h + .14), aro(.12, h + .21)], 'madera', '#c39c6c')

def muro(m, lado, alto=1.25):
    """Media casilla de empalizada desde el centro hacia un lado: e, w, n, s. `p`: el poste maestro."""
    if lado == 'p': m.tronco((0, 0, -.1), (0, 0, alto + .22), .17, .2, col='#5f4431', corte='#c8a676'); m.torno(0, 0, alto * .55, [(.172, 0), (.185, .02), (.185, .09), (.172, .11)], 'metal', '#4a4648', 14); return
    dx, dy = dict(e=(1, 0), w=(-1, 0), n=(0, 1), s=(0, -1))[lado]
    for t in (.125, .375): estacon(m, dx * t, dy * t, alto + m.a(-.07, .1))
    for s in (-1, 1): m.viga((-dx * .02 + dy * s * .17, -dy * .02 + dx * s * .17, .82), (dx * .5 + dy * s * .17, dy * .5 + dx * s * .17, .82), .07, .09, col='#5d432f')
    for _ in range(2):
        with m.en(dx * m.a(.05, .45) + dy * m.a(.2, .26) * m.uno([-1, 1]), dy * m.a(.05, .45) + dx * m.a(.2, .26) * m.uno([-1, 1]), .03): p.roca(m, m.a(.05, .09))

def puerta(m, vertical, abierta):
    with m.en(g=90 if vertical else 0):
        for s in (-1, 1): m.tronco((s * .5, 0, -.1), (s * .5, 0, 1.85), .15, .2, col='#5a402e', corte='#c8a676'); m.torno(s * .5, 0, .75, [(.152, 0), (.165, .02), (.165, .09), (.152, .11)], 'metal', '#4a4648', 14)
        m.tronco((-.72, 0, 1.6), (.72, 0, 1.6), .1, col='#6c4f38'); m.tronco((-.66, 0, 1.78), (.66, 0, 1.78), .06, col='#6c4f38')
        for s in (-1, 1):
            with m.en(s * .36, 0, 0, (0 if s < 0 else 180) + (s * -100 if abierta else 0)):
                for i in range(3): m.tronco((.06 + i * .125, 0, .05), (.06 + i * .125, 0, 1.2 + m.a(-.04, .04)), .062, .2, col='#7a5a3f')
                for z in (.35, .95): m.caja(0, -.085, z, .36, .04, .08, 'metal', '#3c383c')
    m.manto(lambda U, V: ((-.19 if vertical else 0) + (U - .5) * .42, -.14 - V * (.34 + .1 * np.abs(U - .5)), 1.59 - V * .62 + .02 * np.sin(U * 9)), 10, 12, 'tejido', '#8d2f2a', orienta=None)

def puente(m, vertical):
    """Una casilla de pasarela de troncos sobre el agua."""
    with m.en(g=90 if vertical else 0):
        for s in (-.5, .5): m.tronco((-.5, s, .08), (.5, s, .08), .1, col='#5f4431')
        for i in range(5): m.caja(-.5 + i * .2 + .008, -.68 + m.a(-.05, .02), .17, .184, 1.36 + m.a(-.03, .06), .06, 'madera', m.uno(['#8b6a4a', '#7c5d40', '#967453', '#81654c']), .012, .006, .15)
        for s in (-1, 1): m.tronco((0, s * .64, -.5), (0, s * .64, .72), .055, col='#5a402e'); m.tronco((-.5, s * .64, .6), (.5, s * .64, .6 + m.a(-.02, .02)), .04, col='#75563c')

# ------------------------------------------------------------------------------------------ naturaleza
def risco(m, e, alto):
    """Un tramo de peñasco: lajas verticales apretadas, más altas al centro."""
    for i in range(7):
        a = m.a(0, 2 * pi); d = e * m.a(0, .62) if i else 0; h = alto * (1 - .45 * d / e) * m.a(.8, 1.05)
        with m.en(cos(a) * d, sin(a) * d, h * .28, m.a(0, 360)): p.roca(m, e * m.a(.42, .62), m.uno(['#8f8a84', '#7f7b78', '#9b958c', '#716e6e']), h / e * m.a(.9, 1.15))
    for _ in range(4):
        a = m.a(0, 2 * pi)
        with m.en(cos(a) * e * .9, sin(a) * e * .9, .04): p.roca(m, e * m.a(.12, .24))

def mena(m, n):
    """Cantera: bloque claro con vetas, y cascajo alrededor."""
    for i in range(3 + n % 2):
        a = i * 2.1 + n; d = .22 if i else 0
        with m.en(cos(a) * d, sin(a) * d, .16, m.a(0, 360)): p.roca(m, m.a(.27, .4) * (1.15 if not i else .85), m.uno(['#a9a59b', '#b4aea2', '#9d9b97']), m.a(.9, 1.3))
    for _ in range(7):
        a = m.a(0, 2 * pi)
        with m.en(cos(a) * .45, sin(a) * .42, .03): p.roca(m, m.a(.05, .1), '#a9a59b')

def manojo(m, col, n, alto, r=.16, abre=.12):
    """Hierba a plumilla: hojas finas que salen de un punto."""
    for _ in range(n):
        a = m.a(0, 2 * pi); d = m.a(0, r); x, y = cos(a) * d, sin(a) * d * .8; g = m.a(0, 2 * pi); L = alto * m.a(.6, 1.15); u, v = cos(g) * abre * m.a(.3, 1), sin(g) * abre * m.a(.3, 1); q = .016
        m.pon([(x - q, y, 0), (x + q, y, 0), (x + u * .5 + q * .8, y + v * .5, L * .6), (x + u * .5 - q * .8, y + v * .5, L * .6), (x + u, y + v, L)], [np.array([[0, 1, 2, 3]]), np.array([[3, 2, 4]])], 'trazo', col, orienta='arriba', var=.22)

def seco(m, e=1.):
    """Árbol muerto: fuste torcido y ramas que se abren hacia fuera, cada vez más finas."""
    def rama(q, a, sube, L, r, k):
        f = q + np.array([cos(a) * L, sin(a) * L, sube * L]); m.tronco(tuple(q), tuple(f), r, .75, col='#75655a', corte='#75655a', seg=7)
        if k:
            for s in (-1, 1): rama(q + (f - q) * m.a(.55, .95), a + s * m.a(.35, .8), sube * m.a(.5, 1.1), L * m.a(.5, .68), r * .6, k - 1)
    alto = .75 * e; m.tronco((0, 0, -.1), (.05, .04, alto), .11 * e, .9, col='#6b5a4c', corte='#a08a70', seg=9)
    for i in range(5): rama(np.array([.05, .04, alto * m.a(.8, 1)]), i * 2 * pi / 5 + m.a(-.3, .3), m.a(.25, .7), m.a(.5, .66) * e, .065 * e, 1)

def juncos(m, n=26):
    manojo(m, '#7c8f45', n, .55, .2, .16)
    for _ in range(5): x, y = m.a(-.16, .16), m.a(-.14, .14); m.tronco((x, y, 0), (x + .03, y, .6), .01, col='#8a8a4a', seg=5); m.tronco((x + .03, y, .5), (x + .035, y, .64), .024, col='#5d3d26', seg=7)

def flor(m, col, n=6):
    manojo(m, '#6f8c40', 10, .16, .16)
    for _ in range(n): x, y, z = m.a(-.17, .17), m.a(-.15, .15), m.a(.13, .2); [m.pon([(x, y, z), (x + cos(a - .5) * .03, y + sin(a - .5) * .03, z + .01), (x + cos(a) * .05, y + sin(a) * .05, z), (x + cos(a + .5) * .03, y + sin(a + .5) * .03, z + .01)], np.array([[0, 1, 2, 3]]), 'trazo', col, orienta='arriba') for a in np.arange(5) * 2 * pi / 5]; p.bola_en(m, x, y, z + .01, .014, '#e8c34a', 'liso')

def baya(m, llena=True):
    for x, y, r in ((0, .05, .3), (-.2, -.08, .22), (.2, -.06, .23)): p.hojas(m, x, y, r * .55, r, '#587a38', int(95 * r / .3), .085)
    for _ in range(26 if llena else 0): a, d = m.a(0, 2 * pi), m.a(.05, .36); p.bola_en(m, cos(a) * d, sin(a) * d * .8, .26 + .22 * (1 - d / .4), .035, m.uno(['#b5302a', '#c9463a', '#8e2340']), 'liso')

def ruina(m, k):
    """Restos de un templo: fuste caído, columna rota o losas."""
    c = ['#a9a69d', '#b5b1a6', '#98968f']
    if k == 0:
        for i in range(3):
            with m.en(-.55 + i * .5, m.a(-.06, .06), .2, m.a(-7, 7), gy=90): m.torno(0, 0, 0, [(.2, 0), (.2, .44), (.01, .44)], 'piedra', m.uno(c), 14, False); m.torno(0, 0, 0, [(.2, .0), (.01, .0)], 'piedra', m.uno(c), 14, False)
    elif k == 1:
        m.caja(-.34, -.34, 0, .68, .68, .14, 'piedra', c[2], .04, .02); m.torno(0, 0, .14, [(.26, 0), (.22, .08), (.2, .5), (.21, .95)], 'piedra', c[0], 16, False)
        with m.en(0, 0, 1.05, 30): p.roca(m, .2, c[1], .5)
        piedras(m, -.5, -.5, .5, -.3, 4, .1)
    else:
        for i in range(3):
            for j in range(3):
                if m.r.random() < .25: continue
                with m.en(-.5 + i * .5, -.45 + j * .45, 0, m.a(-5, 5), gx=m.a(-4, 4)): m.caja(-.23, -.2, 0, .46, .41, .09, 'piedra', m.uno(c), .05, .02, .14)

# ------------------------------------------------------------------------------------------ gente y bichos
PIEL, CUERO = '#c98f63', '#5a3b26'
TRAJES = {  # túnica, calzas, tocado, color del tocado, útil
    'lenador': ('#7d3a2c', '#4a4238', 'caperuza', '#a23d2c', 'hacha'), 'cantero': ('#4c5f6e', '#4b4038', 'gorro', '#6d7f8a', 'pico'),
    'obrero': ('#8a6a2e', '#3f4a4a', 'gorra', '#c2953a', 'martillo'), 'granjero': ('#5f6d3a', '#5a4632', 'paja', '#d0aa58', 'azada'),
    'porteador': ('#6b5138', '#45403c', 'caperuza', '#8a6b45', None), 'vigia': ('#3f5a3a', '#4a4238', 'caperuza', '#4d6b3f', 'arco'),
    'heroe': ('#39506b', '#3b3a42', 'pelo', '#5b3520', 'espada'), 'saqueador': ('#3a3036', '#2f2a2c', 'mascara', '#54303a', 'maza')}

def bola(m, x, y, z, r, col, mat='liso'):
    with m.en(x, y, z): m.torno(0, 0, 0, [(max(.002, cos(k) * r), sin(k) * r) for k in np.linspace(-pi / 2, pi / 2, 8)], mat, col, 14, suave=True)

def util(m, que):
    if que == 'pico': m.tronco((-.3, 0, .02), (.34, 0, .02), .026, col='#83603d'); m.loft([[(.32 + .1 * (1 - (k / 2) ** 2) + cos(a) * .028 * (1 - abs(k) * .35), k * .13, .02 + sin(a) * .03 * (1 - abs(k) * .35)) for a in np.arange(6) * pi / 3] for k in (-2, -1, 0, 1, 2)], 'metal', '#9aa0a8')
    elif que == 'azada': m.tronco((-.35, 0, .02), (.4, 0, .02), .024, col='#8c6a45'); m.caja(.36, -.09, -.14, .035, .18, .17, 'metal', '#8f949b')
    elif que == 'maza':
        m.tronco((-.15, 0, .02), (.3, 0, .02), .03, col='#5a402e'); p.bola_en(m, .38, 0, .02, .09, '#5d5a62'); [p.bola_en(m, .38 + cos(a) * .09, sin(a) * .09, .04, .024, '#a9adb5') for a in np.arange(6) * pi / 3]
    elif que == 'arco':
        t = np.linspace(-1, 1, 11); m.cuerda(np.stack([.12 * (1 - t * t) + .02, t * .36, t * 0 + .02], 1), .02, '#7a4f2e'); m.cuerda([(.02, -.36, .02), (-.08, 0, .02), (.02, .36, .02)], .006, '#e0d6bd', 4); m.tronco((-.1, 0, .03), (.3, 0, .03), .01, col='#d8c9a4')
    elif que: p.arma(m, que)

def persona(m, oficio, pose='anda', f=0):
    """Figura de cabeza grande que mira a +x. `anda`: 4 pasos; `curra`: útil arriba, a medias y abajo; `carga`: 4 pasos con fardo."""
    tun, cal, toc, ctoc, ut = TRAJES[oficio]; paso = (0, 1, 0, -1)[f % 4] * (pose != 'curra'); bote = .025 * (f % 2) * (pose != 'curra'); golpe = f if pose == 'curra' else None
    for s in (-1, 1): x = s * paso * .13 + (s * .06 if golpe is not None else 0); m.tronco((0, s * .08, .34), (x, s * .095, .1), .06, col=cal, corte=cal, seg=8); m.loft([[(x - .07 + k * .07, s * .1 + cos(a) * R, max(0, .055 + sin(a) * R * .95)) for a in np.arange(8) * pi / 4] for k, R in ((0, .035), (.5, .058), (1.6, .058), (2.6, .05), (3, .02))], 'liso', CUERO)
    with m.en(0, 0, bote, paso * 7, gy=(0, 6, 16)[golpe] if golpe is not None else 5):
        m.torno(0, 0, .26, [(.19, 0), (.175, .1), (.155, .2), (.165, .3), (.1, .38)], 'tejido', tun, 16, ruido=.03); m.torno(0, 0, .42, [(.172, 0), (.178, .02), (.172, .05)], 'liso', CUERO, 14); m.caja(.155, -.03, .415, .03, .06, .06, 'metal', '#c9a04a')
        mano = lambda s: (.2, s * .12, (.84, .62, .42)[golpe]) if golpe is not None else (.1 - s * paso * .12, s * .23, .42) if pose == 'anda' else (.02, s * .2, .76)
        for s in (-1, 1): h = mano(s); m.tronco((0, s * .15, .58), ((h[0]) * .45, s * .22, (.58 + h[2]) / 2 - .02), .05, col=tun, corte=tun, seg=8); m.tronco((h[0] * .45, s * .22, (.58 + h[2]) / 2 - .02), h, .042, col=tun if oficio != 'heroe' else '#8d929b', corte=tun, seg=8); bola(m, *h, .05, PIEL)
        if pose == 'carga':
            with m.en(-.04, 0, .8, 90): troncos(m, 2, .62, .07)
        elif ut and golpe is not None:
            with m.en(.22, 0, mano(1)[2], 0, gy=(-105, -35, 28)[golpe]) if ut != 'arco' else m.en(.28, 0, .6): util(m, ut)
        elif ut:
            h = mano(-1)
            with m.en(h[0] + .03, h[1] - .03, h[2], -14, .95, gy=-34): util(m, ut)
        # cabeza
        m.torno(0, 0, .6, [(.17, 0), (.15, .06), (.07, .1)], 'tejido', ctoc if toc in ('caperuza', 'mascara') else tun, 14, ruido=.04); bola(m, .03, 0, .78, .135, PIEL); bola(m, .165, 0, .77, .032, '#b9774f')
        if toc in ('caperuza', 'mascara'):
            m.loft([[(.06 - k * .07 + sin(a) * 0, cos(a) * R, .8 + dz + sin(a) * R * .95) for a in np.arange(12) * pi / 6] for k, R, dz in ((0, .15, .01), (1, .172, .015), (2, .16, .02), (3, .11, .01), (4.4, .05, -.04), (5.4, .012, -.1))], 'tejido', ctoc)
            if toc == 'mascara': m.torno(.1, 0, .72, [(.01, .0), (.06, .02), (.075, .09), (.05, .15), (.01, .17)], 'liso', '#d9ceb4', 10)
            elif oficio == 'lenador': m.torno(.1, 0, .62, [(.01, 0), (.06, .05), (.085, .13), (.05, .17)], 'paja', '#6b3f22', 10)
        elif toc == 'paja': m.torno(0, 0, .83, [(.29, -.02), (.285, .0), (.15, .03), (.135, .11), (.01, .15)], 'paja', ctoc, 22, ruido=.03); m.torno(0, 0, .86, [(.152, 0), (.15, .035)], 'tejido', '#8d2f2a', 18)
        elif toc == 'gorro': m.torno(0, 0, .79, [(.15, 0), (.158, .03), (.15, .05), (.13, .11), (.05, .16), (.005, .17)], 'tejido', ctoc, 16); m.torno(.1, 0, .64, [(.01, 0), (.05, .03), (.07, .1), (.05, .14)], 'paja', '#8d8a82', 10)
        elif toc == 'gorra': m.torno(-.01, 0, .82, [(.19, 0), (.19, .02), (.145, .04), (.135, .09), (.005, .13)], 'tejido', ctoc, 18); m.pon([(-.02, .13, .9), (-.2, .2, .99), (-.25, .17, .97), (-.05, .1, .9)], np.array([[0, 1, 2, 3]]), 'tejido', '#b5302a', orienta='arriba')
        elif toc == 'pelo':
            m.torno(-.025, 0, .76, [(.1, -.06), (.15, 0), (.15, .07), (.1, .14), (.01, .165)], 'paja', ctoc, 14, ruido=.05); m.torno(-.01, 0, .845, [(.152, 0), (.162, .01), (.158, .04)], 'metal', '#e2b64a', 20)
            for s in (-1, 1): m.torno(0, s * .17, .54, [(.1, 0), (.095, .05), (.05, .09), (.01, .1)], 'metal', '#aab0ba', 12)
            m.manto(lambda U, V: (-.1 - U * (.34 + .08 * abs(paso)), (V - .5) * (.3 + .26 * U) + .03 * np.sin(U * 5 + paso), .6 - U * .42 + .03 * np.sin(V * 12 + paso * 2)), 9, 14, 'tejido', '#a02c28', orienta=None)
            if golpe is None:
                with m.en(-.02, .27, .44, 90, gx=70): p.escudo(m, .17)

def lobo(m, pose, f):
    """Lobo que mira a +x: 4 zancadas y 3 tiempos de dentellada."""
    g = f if pose == 'curra' else None; z = (0, 1, 0, -1)[f % 4] * (g is None); av = (0, .04, .14)[g] if g is not None else 0; c = '#5c5a5e'
    aro = lambda x, y, zz, ry, rz: [(x, y + cos(a) * ry, zz + sin(a) * rz) for a in np.arange(12) * pi / 6]
    for x, s in ((.24, -1), (.24, 1), (-.24, -1), (-.24, 1)): d = z * s * (1 if x > 0 else -1) * .17; m.tronco((x + av * .5, s * .085, .36), (x + d * .5, s * .1, .2), .05, .3, col=c, corte=c, seg=8); m.tronco((x + d * .5, s * .1, .2), (x + d, s * .1, .02), .03, col='#47454a', corte=c, seg=7); p.bola_en(m, x + d + .03, s * .1, .03, .035, '#3a383d', 'liso')
    m.loft([aro(x + av * (x > 0) * .6, 0, zz, ry, rz) for x, zz, ry, rz in ((-.36, .42, .03, .03), (-.3, .42, .1, .1), (-.12, .41, .11, .115), (.1, .43, .125, .14), (.26, .47, .13, .15), (.36, .52, .09, .1))], 'paja', c, suave=True)
    for _ in range(90): x, a = m.a(-.3, .34), m.a(.1, pi - .1); R = .125 if x > 0 else .11; y, zz = cos(a) * R, .43 + .05 * (x > .1) + sin(a) * R * 1.08; m.pon([(x, y - .014, zz), (x, y + .014, zz), (x - .11, y * 1.12, zz + .035)], np.array([[0, 1, 2]]), 'paja', m.uno(['#77747a', '#4a484d', '#8d8a8c', '#3c3a40']), orienta='arriba')
    hx = .46 + av; hz = .56 - av * .3
    m.loft([aro(hx + x, 0, hz + zz, ry, rz) for x, zz, ry, rz in ((-.13, -.02, .08, .09), (-.02, .0, .095, .09), (.07, -.01, .07, .065), (.17, -.03, .038, .04), (.22, -.03, .012, .015))], 'paja', '#6a686c', suave=True); p.bola_en(m, hx + .215, 0, hz - .015, .02, '#1c1a1d', 'liso')
    for s in (-1, 1): m.pon([(hx - .06, s * .05, hz + .06), (hx - .01, s * .085, hz + .06), (hx - .07, s * .09, hz + .18)], np.array([[0, 1, 2]]), 'paja', '#47454a', orienta=None); p.bola_en(m, hx + .07, s * .045, hz + .045, .014, '#f0c040', 'liso')
    m.loft([aro(-.36 - t * .34, sin(t * 3 + z) * .04, .42 - t * .1, .045 * (1.1 - t * .8) + .012, .05 * (1.1 - t * .8) + .012) for t in np.linspace(0, 1, 6)], 'paja', '#4f4d52', suave=True)

# ------------------------------------------------------------------------------------------ la lámina
RUMBOS = {'e': 0, 'ne': 45, 'n': 90, 'se': -45, 's': -90}  # los otros tres salen en espejo
def catalogo():
    C = {}
    def varias(nombre, n, f): C.update({f'{nombre}{i}': (lambda m, i=i: f(m, i)) for i in range(n)})
    varias('casa', 3, lambda m, i: casa(m, i)); C['casa_obra'] = lambda m: casa(m, 0, 1)
    C['solar3'] = lambda m: solar(m, 3, 3); C['solar2'] = lambda m: solar(m, 2, 2)
    for n, f in (('almacen', almacen), ('torre', torre), ('pozo', pozo)): C[n] = f; C[n + '_obra'] = lambda m, f=f: f(m, 1)
    C['campamento'] = campamento; varias('granja', 4, campo)
    for l in 'ewnsp': varias(f'muro_{l}', 1 if l == 'p' else 2, lambda m, i, l=l: muro(m, l))
    for o, v in (('h', 0), ('v', 1)): C[f'puerta_{o}'] = lambda m, v=v: puerta(m, v, True); C[f'puerta_{o}c'] = lambda m, v=v: puerta(m, v, False); C[f'puente_{o}'] = lambda m, v=v: puente(m, v)
    varias('roble', 4, lambda m, i: p.copa(m, (.62, .74, .86, .7)[i], (.9, 1.05, 1.15, 1.1)[i], '#6c8440', .8)); varias('pino', 4, lambda m, i: p.pino(m, (.6, .68, .76, .55)[i], (1.9, 2.2, 2.5, 1.7)[i], '#4c6b48')); varias('seco', 2, lambda m, i: seco(m, (1, 1.15)[i]))
    varias('tocon', 2, lambda m, i: p.tocon(m, False)); varias('mena', 3, mena); varias('baya', 2, lambda m, i: baya(m)); C['baya_sin'] = lambda m: baya(m, False)
    varias('arbusto', 3, lambda m, i: [p.hojas(m, x, y, r * .5, r, '#648240', int(110 * r / .3), .085) for x, y, r in ((0, 0, .26 + i * .03), (.22, -.06, .18), (-.2, .05, .16))]); varias('risco', 8, lambda m, i: risco(m, (.55, .62, .7, .5, .58, .66, .45, .74)[i], (.9, 1.1, 1.2, .8, .95, 1.05, .7, 1.15)[i])); varias('canto', 5, lambda m, i: [p.roca(m, .09 + i * .035), piedras(m, -.25, -.2, .25, .2, 3, .05)])
    varias('mata', 6, lambda m, i: manojo(m, ('#7f9a46', '#6f8c40', '#8fa552', '#64823c', '#98a85c', '#7a9448')[i], 9 + i * 2, .2 + .02 * i)); varias('flor', 3, lambda m, i: flor(m, ('#e9e4d4', '#c7566a', '#7f7fc4')[i])); varias('junco', 2, lambda m, i: juncos(m, 22 + i * 10)); varias('helecho', 2, lambda m, i: p.helecho(m, .3 + .08 * i)); varias('ruina', 3, ruina); C['huesos'] = p.huesos
    C['tronco'] = lambda m: [m.tronco((-.7, 0, .13), (.65, .1, .11), .14, .2, col='#5e4a3a', corte='#b18c62'), m.tronco((.1, .05, .2), (.3, .32, .42), .035, col='#5e4a3a'), manojo(m, '#6f8c40', 8, .2)]
    for n, f in (('antorcha', p.antorcha), ('barril', lambda m: p.barril(m, .18, .48)), ('cajas', lambda m: p.caja(m, .42, .36, .32)), ('sacos', lambda m: p.saco(m, .9)), ('carro', lambda m: p.carro(m)), ('lena', lambda m: p.lena(m, 9, .7)), ('cartel', p.cartel), ('tendedero', lambda m: p.tendedero(m, 1.7)), ('diana', p.diana), ('pila_madera', lambda m: troncos(m, 4, .8, .07)), ('pila_piedra', lambda m: sillares(m, 16, .32)), ('mesa', lambda m: p.mesa(m, 1.0, .55)), ('estandarte', lambda m: p.estandarte(m, '#8d2f2a')), ('colmena', p.colmena), ('carretilla', p.carretilla)): C[n] = f
    for o in TRAJES:
        if o == 'vigia': continue
        for d, g in RUMBOS.items():
            for pose, n in (('anda', 4), ('curra', 3)):
                if o == 'porteador': pose, n = ('carga', 4) if pose == 'anda' else (None, 0)
                for f in range(n): C[f'{o}_{d}_{pose}{f}'] = lambda m, a=(o, pose, f), g=g: gira(m, g, 1.12 if a[0] in ('heroe', 'saqueador') else 1, lambda: persona(m, *a))
    for d, g in RUMBOS.items():
        for pose, n in (('anda', 4), ('curra', 3)):
            for f in range(n): C[f'lobo_{d}_{pose}{f}'] = lambda m, a=(pose, f), g=g: gira(m, g, 1.12, lambda: lobo(m, *a))
    return C

def gira(m, g, e, f):
    with m.en(g=g, e=e): f()

def funde(M, m, dx, dy):
    for (_, mat, suave), L in m.lotes.items():
        if mat == 'llama': continue  # el fuego lo pinta el juego, que así puede moverlo
        D = M.lotes.setdefault(('base', 'liso' if mat == 'brasa' else mat, suave), dict(v=[], c=[], k=[], l=[], p=[], n=0)); D['c'] += [c + D['n'] for c in L['c']]; D['n'] += L['n']; D['v'] += [v + (dx, dy, 0) for v in L['v']]
        for q in 'klp': D[q] += L[q]

def crea(solo=None):
    """Construye, mide y reparte por estanterías, de alta a baja. Deja en INDICE dónde cae cada pieza, en casillas."""
    global ALTO
    t = tan(radians(INCLINA)); todo = []
    for i, (n, f) in enumerate(catalogo().items()):
        if solo and not any(n.startswith(s) for s in solo): continue
        persona_ = n.split('_')[0]; m = Malla(1000 + (sum(map(ord, persona_)) if '_anda' in n or '_curra' in n or '_carga' in n else i)); f(m); v = np.vstack([q for L in m.lotes.values() for q in L['v']]); v = v[v[:, 2] > -.01]; py = v[:, 1] + v[:, 2] * t; todo.append((n, m, v[:, 0].min() - MARGEN, v[:, 0].max() + MARGEN, py.min() - MARGEN, py.max() + MARGEN, v[:, 2].max()))
    todo.sort(key=lambda q: q[4] - q[5]); x = y = fila = 0.; M = Malla(1); sitio = []
    for n, m, x0, x1, y0, y1, z in todo:
        w, h = np.ceil((x1 - x0) * PX / 4) * 4 / PX, np.ceil((y1 - y0) * PX / 4) * 4 / PX
        if x + w > ANCHO: x, y, fila = 0., y + fila, 0.
        sitio.append((n, m, x, y, w, h, x0, y1, z)); x += w; fila = max(fila, h)
    ALTO = float(np.ceil((y + fila) * PX / 16) * 16 / PX); INDICE.clear()
    for n, m, x, y, w, h, x0, y1, z in sitio:  # y de la lámina crece hacia abajo; la del mundo, hacia arriba
        funde(M, m, x - x0, ALTO - y - y1); INDICE[n] = dict(r=[round(x * PX), round(y * PX), round(w * PX), round(h * PX)], a=[round(-x0 * PX, 1), round(y1 * PX, 1)], z=round(float(z), 2)); m.luces and INDICE[n].update(l=[[round(float(c), 2) for c in q[0]] + [q[1]] for q in m.luces])
    M.grupo = 'suelo'; M.pon([(-5, -5, 0), (ANCHO + 5, -5, 0), (ANCHO + 5, ALTO + 5, 0), (-5, ALTO + 5, 0)], np.array([[0, 1, 2, 3]]), 'liso', '#7a7466', orienta='arriba'); M.grupo = 'base'
    print(f'{len(INDICE)} piezas en {LADO} × {round(ALTO * PX)} px', flush=True); return M, None
