"""«El Cañón del Vado»: la composición. Coordenadas en casillas, con el origen abajo a la izquierda (24 × 30).
Cambiar el mapa es cambiar estos trazados y estas listas; cómo se ve cada cosa está en piezas.py."""
from math import atan2, cos, degrees, hypot, pi, sin
import numpy as np
import piezas as p
from malla import Malla, lin
from suelo import Suelo, curva, paso as paso_

ANCHO, ALTO = 24, 30
TRAZA = dict(
    valle=[(4.4, -3), (3.9, 2), (2.9, 5.5), (2.5, 9), (2.0, 13), (2.5, 17.5), (2.2, 20.6), (3.3, 23), (5.4, 25.1), (9, 26), (13, 26.3), (16, 26.9), (18.4, 26.2), (20.9, 24.9), (22.3, 22), (22.1, 18), (22.7, 14), (22.3, 10), (22.9, 6), (22.2, 2), (22.6, -3)],
    caminos=[([(10.6, -2), (11.2, 1.5), (11, 4.5), (11.1, 8), (11.2, 12)], 1.5), ([(11.2, 13), (11.1, 16), (11, 18.4)], 1.1), ([(10.5, 12.5), (9, 14.1), (7.6, 14.9)], .9), ([(12, 12.8), (15, 13.2), (18, 13), (20.2, 13.2), (22.8, 13.3)], 1.0), ([(9.4, 13.6), (8.4, 17), (6, 18.4), (5.5, 21), (5.1, 22.2)], .7), ([(11.3, 9), (13, 9.2), (15, 8)], .7), ([(10.8, 8.6), (8.6, 7.4), (6.2, 7.4)], .7), ([(16.6, 13.4), (16.9, 14.9)], 1.2)],
    claros=[(11.2, 12.6, 2.1, 1.8), (17.1, 15.1, 2.0, 1.5), (11, 5.6, 1.9, 1.1)], rios=[([(19.3, 23), (20.5, 20.5), (20.1, 17.5), (20.6, 14.5), (20.7, 12), (20.1, 9), (20.8, 6), (20.3, 3), (20.9, -3)], 1.15)], pozas=[(18.5, 23.6, 1.75, 1.75)], tuneles=[(21.6, 25, 12.55, 14.05)])
MURALLA = [[(2.0, 8.6), (2.9, 6.7), (4.6, 5.3), (7.0, 4.5), (9.1, 4.25)], [(12.9, 4.25), (15.2, 4.5), (17.4, 5.4), (18.7, 6.6), (19.4, 7.6)]]

def crea(semilla=7):
    m = Malla(semilla); S = Suelo(TRAZA, semilla); S.rodada([(10.6, -2), (11.2, 1.5), (11, 4.5), (11.1, 8), (11.0, 10.6)]); S.rodada([(12.6, 12.9), (15, 13.2), (18, 13), (20, 13.2)], .45); z = S.z
    def en(x, y, g=0, h=0, **k): return m.en(x, y, z(x, y) + h, g, **k)
    sitios = []  # lo ya colocado (x, y, radio): el reparto al azar no lo pisa
    def pon(lista):
        for x, y, g, f, *a in lista:
            sitios.append((x, y, {p.tienda: 1.35, p.pabellon: 1.9, p.carro: 1.1, p.hoguera: 1.3, p.mesa: .9, p.pozo: .8, p.petate: .7, p.banco: .6, p.lena: .55, p.huerto: 1.7, p.carretilla: .7}.get(f, .38)))
            with en(x, y, g): f(m, *a)

    # --- muralla, torres y puerta -----------------------------------------------------------------------
    for tramo in MURALLA:
        c = curva(tramo, 10); p.empalizada(m, c, 2.15, .15, z); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); n = np.stack([-d[:, 1], d[:, 0]], 1); b = p.pasarela(m, c + n * .16, 1.0, 1.4); cada = b[::6]
        p.baranda(m, [(*q, 1.45) for q in cada], 0, .5, doble=False)
        for q in b[3::6]: m.tronco((*q, z(*q) - .2), (*q, 1.4), .07)
        for i in range(3, len(c) - 2, 5):
            o = c[i] - n[i] * .3; g = degrees(atan2(-n[i][1], -n[i][0]))
            with m.en(*o, z(*o) + .1, g + m.a(-8, 8), gy=62): p.estaca(m, 1.25, .07)
    for x in (8.75, 13.25):
        with en(x, 4.75, 0): p.torre(m)
    with en(11, 4.35): p.puerta_doble(m, 2.5)
    pon([(9.9, 2.6, 12, p.caballete), (12.5, 2.3, -14, p.caballete), (8.3, 1.9, 40, p.caballete), (9.0, 3.1, 0, p.antorcha, 1.2), (12.9, 3.1, 0, p.antorcha, 1.2), (8.0, 6.45, 90, p.escala, 1.4), (14.4, 6.5, -80, p.escala, 1.4)])
    for x, y, g in ((6.5, 5.25, 15), (16.0, 5.35, 20)):  # en el adarve
        with m.en(x, y, 1.46, g): p.caja(m, .45)
    for x, y in ((5.2, 5.9), (17.2, 6.1), (3.3, 7.3)):
        with m.en(x, y, 1.46): p.barril(m, .2, .5) if x > 4 else p.rollo(m, .17)
    for x, y in ((3.9, 6.4), (14.9, 5.25)):
        with m.en(x, y, 1.46): p.antorcha(m, .55, True, 24)
    for i in range(5):  # rastrillo de estacas sobre el río
        with m.en(19.75 + i * .33, 7.75 + .1 * (i % 2), -.5): m.tronco((0, 0, 0), (0, 0, 1.15 + m.a(-.1, .15)), .07, .25)
    m.tronco((19.3, 7.75, .35), (21.7, 7.85, .35), .07); p.empalizada(m, [(21.6, 7.9), (22.3, 8.1), (23, 8.2)], 2.1, .15, z)

    # --- salón grande (sin girar) -----------------------------------------------------------------------
    with m.en(6.9, 18.6, .02):
        p.cabana(m, [(0, 0, 4.9, 5.2), (4.9, 0, 3.4, 2.5), (4.9, 2.5, 3.4, 2.7, 'piedra')], [(4.1, 0, 'h', .95), (4.9, 1.3, 'v', .7), (4.9, 3.7, 'v', .8), (7.4, 5.2, 'h', .7)])
        D = [(1.6, 5.1, 0, p.hogar, 1.5), (4.0, 2.2, 0, p.alfombra, .9, 3.1, '#6d2c28'), (1.75, 2.15, 90, p.mesa, 2.3, .8), (1.02, 2.15, 90, p.banco, 2.1), (2.48, 2.15, 90, p.banco, 2.1), (3.95, 4.55, 0, p.mesa, .95, .5), (3.95, 4.0, 180, p.silla), (3.05, 4.25, 30, p.cesta, ['#a83c2a', '#c98a3a']), (2.95, 1.1, 0, p.petate, '#56624a'), (.35, 4.5, 90, p.estante, 1.1, 1.1), (.4, .5, 0, p.barril), (.4, 1.05, 0, p.barril, .2, .55), (1.0, .42, 8, p.caja, .48), (1.6, .34, 0, p.saco), (2.05, .36, 50, p.saco, .9), (4.45, 2.9, 90, p.estante, .9, 1.1, 'libros'), (2.9, .42, 0, p.cofre), (.45, 3.4, 20, p.taburete), (3.2, 3.3, 0, p.taburete), (3.1, 4.6, 0, p.cubo),
             (7.55, .95, 90, p.cama), (5.75, 2.1, 0, p.estante, 1.0, 1.0, 'libros'), (6.35, 1.25, 0, p.alfombra, 1.2, .9, '#2f4f5e'), (5.45, .45, 0, p.cofre), (6.35, .4, 0, p.mesa, .8, .45), (7.95, 2.15, 0, p.taburete), (5.35, 1.75, 30, p.saco, .7),
             (6.3, 5.1, 0, p.hogar, 1.2), (6.5, 3.5, 0, p.mesa, 1.3, .75), (5.25, 4.7, 0, p.barril, .2, .55), (5.25, 3.05, 0, p.saco), (7.9, 4.5, 90, p.estante, .9, 1.0, 'cocina'), (7.85, 3.4, 15, p.caja, .5, .45, .4, ['#a83c2a', '#c98a3a', '#7d8a3a']), (7.85, 2.85, 0, p.barril, .21, .55), (7.2, 2.8, 0, p.cubo), (5.7, 2.8, 30, p.saco, .85, '#b9a67c', True)]
        for x, y, g, f, *a in D:
            with m.en(x, y, .13, g): f(m, *a)
        for x, y, w in ((1.75, 1.5, 7), (1.75, 2.9, 7), (6.35, .45, 6), (6.9, 3.5, 6), (4.0, 4.6, 5)):
            with m.en(x, y, .63): p.vela(m, w)
        m.luz(2.4, 2.4, 1.15, 34, (1, .56, .24), .25); m.luz(6.6, 1.3, 1.1, 20, (1, .56, .24), .2); m.luz(6.6, 3.9, 1.1, 20, (1, .56, .24), .2)
        with m.en(1.65, 4.05, .13, 15): p.piel(m, .95, '#6a5138')
        with m.en(7.0, 2.05, .13, 8): p.piel(m, .6)
        with m.en(0, 0, .13):
            oc = [(x, y, .5 if f in (p.mesa, p.hogar, p.cama, p.estante) else .3) for x, y, g, f, *a in D] + [(4.0, y, .6) for y in (.9, 1.5, 2.1, 2.8, 3.5)] + [(1.75, y, 1.0) for y in (1.2, 2.1, 3.0)] + [(2.95, 1.1, .8), (7.0, .95, .6), (6.5, .95, .6), (6.5, 3.5, .8), (1.6, 4.3, .8), (6.3, 4.5, .6)]
            for z_, n in (((.3, .3, 4.6, 4.9), 16), ((5.2, .3, 8.0, 2.2), 9), ((5.2, 2.8, 8.0, 4.9), 10)): p.revuelto(m, z_, oc, n, p.MENUDO)
        with m.capa('tejados'): p.tejado(m, 0, 0, 8.3, 5.2, 1.3, 1.75, .4, 'tablilla', (1.6, 4.35)); 
        for x in (3.4, 4.8):
            with m.en(x, -.25, 1.0): p.farol(m, 16)
        entrada = m.a; p.entablado(m, 3.3, -.95, 1.6, .85, .05, .2, p.VIEJA, .9); [m.tronco((x, -.85, 0), (x, -.85, 1.05), .07) for x in (3.35, 4.85)]

    # --- cabaña del cazador ------------------------------------------------------------------------------
    with m.en(5.35, 14.9, .02, -9):
        with m.en(-2, -2.1):
            p.cabana(m, [(0, 0, 4, 2.6), (0, 2.6, 2.1, 1.8), (2.1, 2.6, 1.9, 1.8)], [(4, 1.3, 'v', .85), (1.2, 2.6, 'h', .7), (3.1, 2.6, 'h', .7)])
            D = [(1.9, 1.35, 0, p.piel, 1.5, '#5d4431'), (.45, 1.3, 90, p.hogar, 1.15), (2.3, .5, 0, p.mesa, 1.2, .62), (1.5, .55, 90, p.silla), (3.15, .5, -90, p.silla), (3.55, 2.2, 0, p.barril), (.5, .4, 20, p.caja, .5), (3.6, .38, 0, p.saco), (2.6, 2.25, 0, p.estante, 1.0), (.62, 2.85, 0, p.cama, .85, 1.35, '#66703f'), (1.65, 4.0, 0, p.cofre), (1.6, 3.2, 0, p.piel, .6), (2.5, 4.05, 10, p.caja, .5), (3.1, 4.0, -6, p.caja, .55), (3.6, 3.95, 0, p.barril), (3.6, 3.4, 0, p.barril, .2, .55), (2.45, 3.3, 0, p.rollo), (2.95, 3.35, 0, p.saco), (3.3, 1.5, 20, p.taburete)]
            for x, y, g, f, *a in D:
                with m.en(x, y, .13, g): f(m, *a)
            with m.en(0, 0, .13): oc = [(x, y, .5 if f in (p.mesa, p.hogar, p.cama) else .3) for x, y, g, f, *a in D] + [(.62, 3.5, .6), (1.9, 1.35, .7), (1.2, 2.6, .5), (3.7, 1.3, .5)]; p.revuelto(m, (.3, .3, 3.7, 2.3), oc, 8, p.MENUDO); p.revuelto(m, (.3, 2.9, 3.7, 4.1), oc, 6, p.MENUDO)
            m.luz(2.1, 1.4, 1.1, 24, (1, .56, .24), .2); m.luz(1, 3.5, 1.0, 11, (1, .56, .24), .2); m.luz(3.1, 3.5, 1.0, 9, (1, .56, .24), .2)
            with m.en(2.5, .5, .63): p.vela(m, 6)
            with m.en(4.25, .75, 1.0): p.farol(m, 15)
            with m.capa('tejados'): p.tejado(m, 0, 0, 4, 4.4, 1.3, 1.55, .36, 'paja', (.45, 1.3))

    # --- herrería --------------------------------------------------------------------------------------
    with m.en(17.2, 16.05, .02, 5):
        with m.en(-1.8, -1.5):
            p.cabana(m, [(0, 0, 3.6, 3, 'piedra')], [(1.8, 0, 'h', 2.7)], suelo_=p.VIEJA)
            D = [(1.35, 2.35, 0, p.fragua), (1.5, 1.15, 25, p.yunque), (3.25, 1.2, 90, p.armero), (.42, .6, 0, p.barril, .24, .55, False, False), (.45, 1.55, 90, p.mesa, 1.1, .5, False), (3.1, 2.5, 0, p.carbon, .42), (2.6, .55, -20, p.caja, .5), (.45, 2.55, 0, p.cubo)]
            for x, y, g, f, *a in D:
                with m.en(x, y, .1, g): f(m, *a)
            for x, y, g, n in ((.4, 1.3, 80, 'espada'), (.5, 1.75, 95, 'martillo'), (.42, 1.95, 60, 'hacha')):
                with m.en(x, y, .6, g): p.arma(m, n)
            for i in range(14):
                with m.en(1.5 + m.a(-.7, .7), 1.1 + m.a(-.6, .5), .11, m.a(0, 360)): m.caja(0, 0, 0, m.a(.04, .12), .025, .02, 'metal', '#4a4850')
            with m.en(0, 0, .1): p.revuelto(m, (.3, .25, 3.4, 2.7), [(x, y, .5) for x, y, *_ in D], 8, [p.cubo, lambda q: p.arma(q, 'martillo'), lambda q: p.arma(q, 'espada'), p.escudo, lambda q: p.caja(q, .3), lambda q: p.saco(q, .7)])
            m.luz(1.8, .9, 1.1, 20, (1, .5, .2), .2)
            with m.capa('tejados'): p.tejado(m, 0, 0, 3.6, 3, 1.3, 1.2, .28, 'tablilla', (1.35, 2.35))

    # --- campamento ---------------------------------------------------------------------------------------
    pon([(5.3, 9.7, 14, p.tienda, 1.95, 2.5), (8.05, 9.9, -9, p.tienda, 1.7, 2.3), (13.9, 7.45, -62, p.tienda, 1.6, 2.1, 1.35), (4.1, 20.6, 76, p.tienda, 1.7, 2.3, 1.4), (16.6, 9.7, 0, p.pabellon), (11.2, 12.6, 0, p.hoguera), (11.2, 12.6, 25, p.asado), (14.1, 15.35, 0, p.pozo)])
    for g, x, y in ((95, 9.85, 12.5), (-20, 11.9, 11.3), (28, 10.3, 13.9)):
        with en(x, y, g): m.tronco((-.65, 0, .13), (.65, 0, .13), .15)
    for q in (.1, 1.2, 2.3, 4.6):
        with en(11.2 + cos(q) * 1.25, 12.6 + sin(q) * 1.15, m.a(0, 360)): p.taburete(m)
    pon([(5.3, 9.6, 14, lambda q: (p.piel(q, 1), )), (4.5, 8.1, 20, p.cofre), (6.45, 8.1, 0, p.barril), (6.85, 8.5, 0, p.barril, .2, .55), (6.6, 8.9, 30, p.caja, .45), (8.9, 8.35, 0, p.saco), (9.2, 8.7, 40, p.saco, .9, None, True), (9.35, 9.3, 15, p.caja, .55), (9.3, 10.0, 0, p.cubo), (3.5, 9.0, 20, p.lena, 9, .9), (3.3, 11.2, 0, p.tocon), (3.9, 11.7, 70, p.lena, 6, .8)])
    pon([(12.6, 9.9, 62, p.carro), (13.4, 11.2, 0, p.paja, .45, 170, .2), (18.6, 8.6, 70, p.armero), (18.35, 10.7, 0, p.barril), (18.75, 10.3, 0, p.barril), (18.8, 10.9, 20, p.caja, .5), (14.6, 11.0, -15, p.caja, .6), (14.55, 10.4, 20, p.caja, .45, .45, .4, ['#c98a3a', '#a83c2a']), (14.3, 9.9, 0, p.saco), (15.6, 7.5, 0, p.secadero), (15.1, 12.1, 0, p.estandarte), (6.75, 12.4, 0, p.estandarte, '#2f4f5e')])
    pon([(13.7, 13.95, 12, p.mesa, 1.3, .8), (13.7, 14.55, 12, p.banco, 1.1), (13.65, 13.35, 12, p.banco, 1.1), (14.9, 14.7, 0, p.cubo), (13.0, 15.75, 0, p.barril, .24, .6, False, False), (13.25, 16.2, 0, p.cubo, False)])
    pon([(8.9, 16.3, 20, p.maniqui), (8.1, 16.9, -10, p.maniqui), (9.5, 17.2, -25, p.diana), (8.6, 15.6, 50, p.arma, 'lanza'), (8.2, 16.1, 130, p.arma, 'espada'), (9.3, 15.9, 0, p.escudo)])
    for x, y, g in ((15.55, 19.3, 88), (15.6, 20.4, 92), (15.95, 19.8, 90)):
        with en(x, y, g): p.lena(m, 10, .95)
    pon([(16.6, 21.3, 0, p.paja, .65, 320, .34), (17.1, 20.4, 30, p.caja, .6), (17.4, 21.0, 0, p.barril), (16.9, 19.6, -15, p.caja, .5), (17.4, 19.2, 0, p.rollo, .22), (15.7, 21.9, 0, p.tocon), (6.45, 19.6, 0, p.barril), (6.4, 20.2, 0, p.barril, .2, .5, True), (6.35, 21.1, 90, p.caja, .6), (9.7, 17.9, 0, p.barril), (12.4, 17.9, 10, p.caja, .5), (12.9, 18.0, 0, p.saco), (13.4, 17.95, 0, p.barril, .2, .55), (8.0, 13.0, 0, p.barril), (7.95, 13.5, 20, p.caja, .5), (7.7, 16.6, 0, p.saco), (4.4, 12.2, 5, p.lena, 9, 1.0), (19.2, 15.0, 0, p.carbon, .4), (18.9, 14.2, 30, p.caja, .5), (15.9, 18.25, 2, p.lena, 6, 1.0), (14.85, 16.5, 0, p.barril, .22, .55, False, False)])
    pon([(9.75, 11.75, 0, p.antorcha), (13.2, 12.3, 0, p.antorcha), (10.0, 18.0, 0, p.antorcha), (12.2, 7.2, 0, p.antorcha), (9.8, 6.9, 0, p.antorcha), (7.9, 14.1, 0, p.antorcha), (18.9, 12.4, 0, p.antorcha), (14.65, 17.85, 0, p.antorcha), (4.0, 18.9, 0, p.antorcha), (18.2, 11.6, 0, p.antorcha), (22.0, 12.4, 0, p.antorcha, 1.0)])

    # --- puente y mina --------------------------------------------------------------------------------------
    with m.en(19.4, 13.2, .06, 1): p.puente(m, 2.5, 1.2)
    for s in (-.27, .27): m.viga((21.95, 13.3 + s, .09), (24.6, 13.3 + s, .09), .05, .07, 'metal', '#77757c')  # boca de la mina: vía, entibado y oscuridad
    for i in range(9): m.viga((22.05 + i * .3, 12.85, .04), (22.05 + i * .3, 13.75, .04), .12, .05)
    m.caja(23.25, 12.3, -.2, 1.6, 2, 1.5, 'liso', '#0b090b', 0)
    for i, x in enumerate((22.45, 22.95, 23.4)):
        for s in (-1, 1): m.viga((x, 13.3 + s * .82, -.1), (x, 13.3 + s * .76, 1.55), .17, col='#6a4c33')
        m.viga((x, 12.25, 1.62 + i * .03), (x, 14.35, 1.62 + i * .03), .2, .18, col='#7d5c3f')
    for s in (-.85, .85): m.viga((22.3, 13.3 + s, 1.5), (23.5, 13.3 + s, 1.55), .12, col='#6a4c33')
    for k in range(3):
        with m.en(23.05 + k * .2, 12.35, 1.8, 90): m.tabla(0, -.1, 0, 1.9, .18, .05, p.VIEJA, .8)
    with m.en(22.25, 13.3, .1, 3): p.vagoneta(m)
    with m.en(22.4, 14.2, 1.3): p.farol(m, 20)
    for x, y in ((22.0, 14.5), (22.3, 14.9)):
        with en(x, y): p.carbon(m, .28)
    pon([(21.95, 15.6, 10, p.caja, .5), (21.9, 11.6, 0, p.barril)])

    # --- mirador de madera sobre el risco del noroeste --------------------------------------------------------
    with m.en(3.0, 24.1, 1.95, -38):
        for a in (-1.35, 0, 1.35):
            for b in (-.8, .8): m.tronco((a, b, -2.4), (a, b, .0), .1)
        p.entablado(m, -1.5, -.95, 3.0, 1.9, 0, .2, p.VIEJA, .9, .025, rotas=.1); p.baranda(m, [(-1.5, -.95, .05), (-1.5, .95, .05), (0, .95, .05), (1.5, .95, .05), (1.5, -.15, .05)], 0, .55); p.baranda(m, [(-1.5, -.95, .05), (0, -.95, .05), (.55, -.95, .05)], 0, .55)
        for x, y, g, f, *a in [(-1.1, .5, 0, p.caja, .5), (-.5, .55, 0, p.barril, .2, .5), (.2, .3, 20, p.mesa, .8, .5), (.2, -.25, 180, p.taburete), (-1.1, -.4, 0, p.rollo), (1.15, .6, 0, p.antorcha, .9)]:
            with m.en(x, y, .06, g): f(m, *a)
    a, b = np.array([5.05, 21.95]), np.array([3.75, 22.95]); d = hypot(*(b - a))
    with m.en(*a, z(*a), degrees(atan2(*(b - a)[::-1]))): p.escalera(m, d, .95, 1.95 - z(*a), 10)

    # --- segunda vuelta: lo que llena los huecos -------------------------------------------------------------
    pon([(9.4, 25.0, 4, p.huerto, 3.0, 1.55), (12.4, 25.1, 0, p.colmena), (13.1, 25.3, 0, p.colmena), (13.7, 24.9, 0, p.colmena), (7.3, 24.9, -60, p.carretilla), (11.5, 24.6, 0, p.cubo), (13.15, 17.0, 6, p.tendedero, 2.0), (13.4, 20.0, 0, p.tocon), (6.2, 22.5, 0, p.cesta, ['#7d8a3a', '#c9b25a']), (15.0, 23.2, 10, p.secadero)])
    with m.en(16.15, 23.0, 0, 8): p.muelle(m, 1.75)
    with m.en(18.35, 22.75, -.13, 70): p.barca(m)
    pon([(16.0, 22.35, 0, p.cubo), (15.75, 23.9, 20, p.cesta, ['#9fb0b5', '#8a9aa0']), (4.55, 9.9, 104, p.petate), (5.9, 7.95, 30, p.petate_atado), (9.0, 11.0, 0, p.petate, '#6b4a3a'), (9.95, 10.75, 14, p.petate, '#4f5d6b'), (7.3, 8.1, 0, p.cesta), (10.2, 9.6, 80, p.caja, .5), (10.05, 9.1, 0, p.barril, .2, .5), (17.8, 11.6, 0, p.saco), (18.9, 9.5, 20, p.saco, 1, None, True), (15.0, 9.0, 0, p.cubo), (14.9, 6.5, 30, p.caja, .4), (12.6, 6.4, 90, p.armero), (9.7, 6.0, 20, p.barril, .22, .55), (9.9, 6.45, 0, p.saco), (7.0, 6.6, 5, p.lena, 9, .9), (16.6, 6.9, 30, p.lena, 6, .9), (3.5, 10.2, 0, p.cubo), (12.0, 15.9, 0, p.saco, .9), (12.3, 15.4, 15, p.caja, .45), (9.9, 15.2, 30, p.carretilla), (19.0, 16.3, 60, p.carretilla), (3.3, 15.6, 0, p.barril), (3.2, 16.1, 20, p.caja, .45), (5.0, 11.6, 0, p.huesos), (12.5, 13.6, 0, p.huesos), (10.3, 12.0, 0, p.cubo)])
    pon([(13.0, 1.2, 200, p.carro, False), (14.2, 1.6, 0, p.rueda), (9.4, .9, 0, p.cartel), (7.3, 1.1, 0, p.tocon), (5.0, 3.7, 0, p.tocon, False), (15.0, 3.2, 12, p.caballete), (6.7, 3.0, -25, p.caballete), (12.3, .3, 20, p.caja, .5), (12.1, .8, 0, p.saco), (18.1, 1.2, 40, p.lena, 6, 1.1), (19.2, 5.2, 0, p.cesta, ['#9fb0b5']), (21.8, 17.2, 80, p.secadero), (21.9, 18.4, 0, p.caja, .45), (21.35, 16.9, 0, p.antorcha)])
    for zona, n in (((3.4, 8.2, 9.6, 12.0), 14), ((12.4, 6.6, 19.0, 12.0), 16), ((7.0, 12.4, 10.0, 18.0), 9), ((12.6, 14.6, 15.6, 18.3), 9), ((3.0, 17.4, 6.6, 22.4), 8), ((15.4, 18.4, 18.0, 22.2), 8)):
        for _ in range(n):
            x, y = m.a(zona[0], zona[2]), m.a(zona[1], zona[3])
            if ocupado(x, y, .3) or -1.0 < S.en(S.dc, x, y)[0] < -.35 or S.en(S.da, x, y)[0] < .5 or abs(x - 11.1) < .9 or any(hypot(x - u, y - v) < w + .2 for u, v, w in sitios): continue
            sitios.append((x, y, .3))
            with en(x, y, m.a(0, 360)): m.uno(p.MENUDO + [p.flores, lambda q: p.paja(q, .25, 50, .05)])(m)
    naturaleza(m, S, z); S.a_blender(m); return m, S

def naturaleza(m, S, z):
    r = m.r; en_ = S.en
    # riscos: bloques grandes, medianos y cascotes, densos en los escalones y con la cara al valle
    puestos = []
    def riega(n, e0, e1, dmin, dmax, sep, hunde, al=.8):
        X, Y = r.uniform(-.9, 24.9, n), r.uniform(-.9, 30.9, n); D, A = en_(S.dv, X, Y), en_(S.da, X, Y); E = r.uniform(e0, e1, n)
        for x, y, d, a, e in zip(X, Y, D, A, E):
            if not dmin < d < dmax or a < e * .5 or (x > 21.9 and abs(y - 13.3) < .85 + e * .9) or hypot(x - 3.3, y - 24.2) < 1.3 + e * .3 and e > .3 or any((x - u) ** 2 + (y - v) ** 2 < (sep * (e + w)) ** 2 for u, v, w in puestos): continue
            puestos.append((x, y, e))
            sobra = 6.8 - e * .6 < x < 11.1 + e * .6 and 24 - e * .6 < y < 26.05 + e * .6  # el huerto queda libre de peñascos
            with m.en(x, y, z(x, y) - e * hunde, e=.001 if sobra else 1): p.roca(m, e, aplasta=al * m.a(.8, 1.35), largo=m.a(.7, 1.25))
    riega(5000, .75, 1.1, .35, 9, .62, .25, .85); riega(9000, .42, .75, .05, 9, .6, .2); riega(16000, .2, .4, -.15, 9, .6, .1); puestos.clear(); riega(5000, .08, .2, -.55, .6, .9, 0)
    # cantos en la orilla, rocas en el agua y piedras sueltas
    X, Y = r.uniform(0, 24, 26000), r.uniform(-.5, 27, 26000); A, D = en_(S.da, X, Y), en_(S.dv, X, Y)
    for x, y, a, d in zip(X, Y, A, D):
        if d > .2: continue
        q = r.random()
        if abs(a) < .22 and q < .34 and abs(y - 13.2) > .6 and not (15.9 < x < 18 and 22.2 < y < 23.9): e = m.a(.04, .15) if q < .3 else m.a(.17, .32)
        elif -.5 < a < -.2 and q < .018 and abs(y - 13.2) > .7: e = m.a(.1, .24)
        elif a > .4 and q < .004: e = m.a(.05, .13)
        else: continue
        with m.en(x, y, max(z(x, y), -.2) - e * .15): p.roca(m, e, aplasta=.7)
    # cascada: hebras de agua y espuma
    zc = max(z(18.5, 26.6), 1.9); f = r.uniform(0, 6.28, 9); c0, c1, c2 = lin('#5f97a3'), lin('#a9cdd0'), lin('#f3f8f5')
    for capa, (an, y0, ad) in enumerate(((.92, 26.75, 0), (.55, 26.62, .1), (.3, 26.55, .17))):  # una lámina que rompe en el labio y cae deshilachada
        hebra = lambda U, V: np.clip(.5 + .28 * np.sin(V * 47 + f[capa] + 1.5 * np.sin(U * 4 + V * 9)) + .25 * np.sin(V * 113 + f[3] + 2 * U) + .2 * np.sin(V * 23 - U * 3 + f[4]), 0, 1)
        col = lambda U, V: (lambda h, e: (c0 * (1 - h) + c1 * h) * (1 - e) + c2 * e)(hebra(U, V)[..., None], np.clip(paso_(.62, .95, hebra(U, V)) + paso_(.72, 1, U) * .9 + np.exp(-((U - .2) / .07) ** 2) * .6, 0, 1)[..., None])
        m.manto(lambda U, V: (18.5 + (V - .5) * 2 * an * (.72 + .3 * U) + .03 * np.sin(U * 9 + V * 30), y0 - 1.75 * U + .05 * np.sin(V * 21 + f[5]) * U, zc + .1 + ad - (zc + .15 + ad * .3) * np.clip((U - .18) / .82, 0, 1) ** 1.6 + .05 * hebra(U, V)), 40, 110, 'espuma', '#fff', colores=col)
    for _ in range(420): d = abs(r.normal(0, .5)); g = m.a(pi, 2 * pi); p.bola_en(m, 18.5 + cos(g) * d * 1.9 + m.a(-.3, .3), 25.05 + sin(g) * d, -.13, m.a(.03, .13) * (1.15 - min(d, .9)), m.uno(['#f1f6f3', '#dfecea', '#c6dcdc']), 'espuma')
    # árboles y matorral
    for x, y, R, c in [(15.1, 25.3, .95, '#5d7030'), (3.2, 2.9, 1.0, '#5a6b2f'), (6.0, 2.3, .8, '#68762f'), (16.3, 2.0, 1.05, '#5d7030'), (18.6, 3.6, .8, '#556a33'), (21.9, 19.8, .75, '#68762f'), (5.9, 24.6, .8, '#5a6b2f'), (2.9, 12.9, .6, '#61713a'), (22.0, 9.6, .6, '#61713a'), (14.0, .6, .75, '#6b7a35')]:
        with m.en(x, y, z(x, y), m.a(0, 360)): p.copa(m, R, 1.1, c)
    for x, y, R, h in [(1.0, 17.6, .95, 2.6), (.5, 11.0, .9, 2.4), (23.4, 17.2, .9, 2.4), (23.6, 21.9, .95, 2.6), (23.3, 4.6, .85, 2.3), (1.6, 6.0, .8, 2.2), (9.3, 28.2, .95, 2.5), (12.9, 28.6, .9, 2.5), (6.2, 28.1, .85, 2.2), (21.6, 27.3, .95, 2.5), (1.1, 27.6, .9, 2.4), (16.0, 29.0, .9, 2.4), (.7, 1.2, .95, 2.5), (23.7, .4, .85, 2.2)]:
        with m.en(x, y, z(x, y) + .1, m.a(0, 360)): p.pino(m, R, h)
    libre = lambda x, y: en_(S.dc, x, y)[0] > .15 and en_(S.da, x, y)[0] > .35 and not ocupado(x, y)
    for i in range(1100):
        x, y = r.uniform(.3, 23.7), r.uniform(0, 29.5); d = en_(S.dv, x, y)[0]; cerca = -1.3 < d < .5 or d > .5 and r.random() < .22
        if not cerca or not libre(x, y) or r.random() < .35: continue
        with m.en(x, y, z(x, y)): q = r.random(); p.mata(m, m.a(.17, .36), m.uno(['#5f7236', '#6d7a38', '#50652f', '#737a42'])) if q < .55 else p.helecho(m, m.a(.25, .42)) if q < .85 else p.flores(m)
    for _ in range(60):
        x, y = r.uniform(3, 22), r.uniform(0, 25)
        if en_(S.dv, x, y)[0] < -.3 and libre(x, y):
            with m.en(x, y, z(x, y)): p.flores(m)
    # hierba: densa junto a caminos y muros, rala en los claros
    n = 60000; X, Y = r.uniform(-.5, 24.5, n), r.uniform(-.5, 30, n); C, A, D = en_(S.dc, X, Y), en_(S.da, X, Y), en_(S.dv, X, Y); pr = np.where(C < .34, .8, .17) * (C > .03) * (A > .32) * np.clip(1 - D * 2.2, 0, 1) + (D > .4) * (A > .5) * .05; ok = (r.random(n) < pr) & ~np.array([ocupado(x, y, 0) for x, y in zip(X, Y)]); X, Y = X[ok], Y[ok]; tono = np.stack([lin(c) for c in ('#7c8a42', '#8f9a4e', '#64763a', '#9a9a58')])[r.integers(0, 4, len(X))]; p.hierbas(m, X, Y, en_(S.h, X, Y), tono)

_cajas = [(11.05, 21.2, 8.5, 5.5, 0), (5.35, 15.0, 4.2, 4.6, -9), (17.2, 16.05, 3.8, 3.2, 5)]
def ocupado(x, y, g=.15):
    for cx, cy, w, h, a in _cajas:
        t = -a * pi / 180; u, v = (x - cx) * cos(t) - (y - cy) * sin(t), (x - cx) * sin(t) + (y - cy) * cos(t)
        if abs(u) < w / 2 + g and abs(v) < h / 2 + g: return True
    return 10 < x < 12.1 and 17.4 < y < 18.7
