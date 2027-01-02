"""Las piezas del mapa. Cada función dibuja una cosa en el origen (x a la derecha, y al norte, z arriba; 1 = una casilla = 1,5 m).
Se colocan con `with m.en(x, y, z, giro): pieza(m)`."""
from math import atan2, cos, degrees, hypot, pi, sin
import numpy as np
from scipy.spatial import ConvexHull, HalfspaceIntersection

TABLA, VIEJA, OSCURA, CLARA = '#7d6046', '#77695a', '#553d2b', '#a5815a'
LONAS = ['#d8c5a0', '#c9b48f', '#dfd0ae', '#bfb19a']; PIEDRA = ['#8b8d90', '#7c7f85', '#9a9a96', '#85817c']; TELAS = ['#7d2f2a', '#2f4f5e', '#5a6137', '#8a6a2e', '#553a56']

# ------------------------------------------------------------------------------------------ madera
def entablado(m, x, y, w, h, z=0, A=.2, col=TABLA, vieja=.5, hueco=.015, largo=2.2, fondo='#2b1f19', rotas=.06):
    """Suelo de tablones a lo largo de x, a matajunta, con ranuras y alguna tabla rota o levantada."""
    if fondo: m.caja(x + .03, y + .03, z - .06, w - .06, h - .06, .04, 'liso', fondo, 0)
    n = max(1, round(h / A)); A = h / n
    for i in range(n):
        q, j = x, m.a(.35, 1) * largo
        while q < x + w - .02:
            L = min(j, x + w - q); L = x + w - q if x + w - q - L < .35 else L; m.tabla(q, y + i * A + hueco / 2, z + m.a(-.006, .01), L - hueco, A - hueco, .05, col, vieja, rota=m.r.random() < rotas and L > .9); q += L; j = m.a(.7, 1.15) * largo
def pasarela(m, pts, ancho, z, col=VIEJA, A=.2, lado=1):
    """Tablones atravesados siguiendo una curva; devuelve el borde interior."""
    P = np.array(pts, float); d = np.diff(P, axis=0); L = np.hypot(*d.T); s_ = np.concatenate([[0], np.cumsum(L)]); n = int(s_[-1] / A); borde = []
    for i in range(n):
        t = (i + .5) * s_[-1] / n; k = min(len(d) - 1, int(np.searchsorted(s_, t) - 1)); k = max(0, k); p = P[k] + d[k] * (t - s_[k]) / L[k]; g = degrees(atan2(d[k][1], d[k][0])) + 90 * lado; borde.append(p + np.array([cos(g * pi / 180), sin(g * pi / 180)]) * ancho)
        with m.en(*p, z + m.a(-.01, .012), g + m.a(-2.5, 2.5)): m.tabla(m.a(-.05, .03), -A / 2 + .012, 0, ancho + m.a(-.06, .12), A - m.a(.015, .045), .05, col, .9, rota=m.r.random() < .07)
    return np.array(borde)
def baranda(m, pts, z, alto=.55, cada=1.0, doble=True):
    P = [np.array(p, float) for p in pts]; P = [(p[0], p[1], z) if len(p) == 2 else tuple(p) for p in P]
    for a, b in zip(P, P[1:]):
        for h in ((.5, 1) if doble else (1,)): m.viga((a[0], a[1], a[2] + alto * h), (b[0], b[1], b[2] + alto * h), .07, .06, col='#806248')
    for p in P: m.viga((p[0], p[1], p[2] - .1), (p[0], p[1], p[2] + alto + .1), .13, col='#8a6a4c')
def escalera(m, L, w, alto, n=None, barandas=True):
    """Peldaños que suben a lo largo de +x."""
    n = n or max(3, int(alto / .17)); p = L / n
    for s in (-w / 2 + .05, w / 2 - .05): m.viga((0, s, 0), (L, s, alto), .09, .16, col=OSCURA)
    for i in range(n):
        with m.en((i + 1) * p - .02, -w / 2 - .03, (i + 1) * alto / n - .02, 90): m.tabla(0, 0, 0, w + .06, p + .03, .05, VIEJA, .7)
    if barandas:
        for s in (-w / 2, w / 2): baranda(m, [(0, s, 0), (L, s, alto)], 0)
def escala(m, L=2.2, w=.4):
    for s in (-w / 2, w / 2): m.tronco((0, s, 0), (L, s, 0), .035)
    for i in range(int(L / .28)): m.tronco((.15 + i * .28, -w / 2 - .05, .02), (.15 + i * .28, w / 2 + .05, .02), .025)
def estaca(m, L=1.1, r=.075): m.tronco((0, 0, 0), (0, 0, L), r, .3, col='#5e4431')
def empalizada(m, pts, alto=2.1, r=.15, suelo=lambda x, y: 0):
    P = np.array(pts, float); d = np.hypot(*np.diff(P, axis=0).T); s_ = np.concatenate([[0], np.cumsum(d)]); n = int(s_[-1] / (r * 1.86))
    for i in range(n + 1):
        t = i * s_[-1] / n; x, y = np.interp(t, s_, P[:, 0]), np.interp(t, s_, P[:, 1]); R = r * m.a(.86, 1.12); h = alto + m.a(-.16, .2); z = suelo(x, y); a, b = m.a(-.05, .05), m.a(-.05, .05); m.tronco((x, y, z - .2), (x + a, y + b, z + h - .2), R, col=m.uno(['#6b4d36', '#5f4431', '#75563c'])); q = np.array([x + a, y + b, z + h - .2]); aro = lambda k, e: q + np.stack([np.cos(A_) * R * k, np.sin(A_) * R * k, np.full(11, e)], 1); A_ = np.arange(11) * 2 * pi / 11; m.loft([aro(1, 0), aro(.62, .13)], 'madera', '#b18c62', testa='#cfae7e')
    for h in (.62, 1.5): m.cuerda([(x, y, suelo(x, y) + h) for x, y in P], .03)

# ------------------------------------------------------------------------------------------ recipientes y trastos
def barril(m, r=.24, h=.62, tumbado=False, tapa=True):
    if tumbado:
        with m.en(0, 0, r, 0, gy=90): 
            with m.en(0, 0, -h / 2): return barril(m, r, h)
    n = 13; c = m.uno(['#7b5636', '#6a4a30', '#866444'])
    for i in range(n):
        a = np.linspace(i, i + .93, 3) * 2 * pi / n; aros = [[*[(cos(k) * R, sin(k) * R, z) for k in a], *[(cos(k) * (R - .03), sin(k) * (R - .03), z) for k in a[::-1]]] for R, z in ((r * .82, 0), (r * .97, h * .25), (r, h * .5), (r * .97, h * .75), (r * .82, h))]; m.loft(aros, 'madera', c, loc=[[(z, k * .05, 0) for k in range(6)] for z in (0, .15, .3, .45, .6)], var=.16)
    for z, R in ((.1, .9), (.3, .99), (.7, .99), (.9, .9)): m.torno(0, 0, h * z - .02, [(r * R, 0), (r * R + .014, 0), (r * R + .014, .04), (r * R, .04)], 'metal', '#4a4648', 20, var=.05)
    if tapa: entablado(m, -r * .55, -r * .55, r * 1.1, r * 1.1, h - .09, .1, c, .1, fondo=None, rotas=0); m.torno(0, 0, h - .1, [(r * .8, 0), (r * .8, .03), (0, .035)], 'madera', c, 18, False)
    else: m.torno(0, 0, h - .12, [(r * .8, 0), (0, .002)], 'liso', m.uno(['#2f4a52', '#3a1d1a']), 18)
def caja(m, l=.55, w=None, h=.45, llena=None):
    w = w or l; c = m.uno(['#8a6a48', '#7a5d41', '#94764f']); m.caja(-l / 2 + .03, -w / 2 + .03, .02, l - .06, w - .06, h - .1, 'liso', '#2a1d16', 0); n = max(3, round(w / .14))
    if llena is None:
        for i in range(n): m.tabla(-l / 2 + .02, -w / 2 + i * w / n + .006, h - .06, l - .04, w / n - .012, .035, c, .3)
    for s in (-1, 1):
        for k in range(3): m.caja(-l / 2, s * (w / 2 - .02) - .02, .02 + k * h / 3, l, .04, h / 3 - .02, col=c, var=.15); m.caja(s * (l / 2 - .02) - .02, -w / 2, .02 + k * h / 3, .04, w, h / 3 - .02, col=c, var=.15)
        m.caja(s * (l / 2 - .05) - .05, -w / 2 - .015, h - .05, .1, w + .03, .055, col=OSCURA)
    for a in (-1, 1):
        for b in (-1, 1): m.caja(a * (l / 2 - .025) - .04, b * (w / 2 - .025) - .04, 0, .08, .08, h + .01, col=OSCURA)
    if llena:
        for _ in range(int(l * w * 130)):
            with m.en(m.a(-l / 2 + .09, l / 2 - .09), m.a(-w / 2 + .09, w / 2 - .09), h - .1 + m.a(0, .05)): bola(m, .055, m.uno(llena))
def bola(m, r, col, mat='liso', aplasta=1): a = np.linspace(-pi / 2, pi / 2, 5); m.torno(0, 0, r * aplasta, [(max(.002, cos(k) * r), sin(k) * r * aplasta) for k in a], mat, col, 8)
def saco(m, e=1, col=None, abierto=False):
    col = col or m.uno(['#a58f68', '#94805c', '#b39d76']); q = m.r.uniform(-1, 1, (6, 14)) * .02
    m.loft([[(cos(a) * r * e * (1 + q[i, j]) * 1.1, sin(a) * r * e * (1 + q[i, j]), z * e) for j, a in enumerate(np.arange(14) * 2 * pi / 14)] for i, (r, z) in enumerate([(.17, 0), (.24, .08), (.23, .22), (.15, .33), (.06, .38), (.1, .45)])], 'lona', col, suave=True)
    if abierto: m.torno(0, 0, .4 * e, [(.1 * e, 0), (.02, .03)], 'liso', m.uno(['#c9a14a', '#8a3a2a', '#d8cdb0']), 10)
    else: m.torno(0, 0, .37 * e, [(.07 * e, 0), (.07 * e, .03)], 'liso', '#5a4127', 10)
def rollo(m, r=.2, vueltas=4): t = np.linspace(0, vueltas * 2 * pi, vueltas * 16); m.cuerda(np.stack([np.cos(t) * (r - .025 * np.sin(t * .37)), np.sin(t) * (r + .02 * np.sin(t * .5)), .025 + t / (2 * pi) * .022], 1), .026, m.uno(['#b39a6a', '#a08758']))
def cubo(m, agua=True):
    m.torno(0, 0, 0, [(.11, 0), (.15, .24), (.13, .24), (.1, .05)], 'madera', '#7f6144', 12, False); m.torno(0, 0, .17, [(.142, 0), (.15, 0), (.152, .03), (.145, .03)], 'metal', '#45424a', 14)
    if agua: m.torno(0, 0, .19, [(.13, 0), (.01, .001)], 'liso', '#4d7d86', 12)
    t = np.linspace(0, pi, 9); m.cuerda(np.stack([np.cos(t) * .15, np.sin(t) * .12, .24 + np.sin(t) * .02], 1), .01, '#3a3638')
def lena(m, n=9, L=.9):
    f, k, z = 4, 0, .09
    while k < n and f:
        for i in range(f):
            if k >= n: break
            m.tronco((-L / 2 + m.a(-.05, .05), (i - (f - 1) / 2) * .19, z), (L / 2 + m.a(-.05, .05), (i - (f - 1) / 2) * .19, z), m.a(.075, .1)); k += 1
        f -= 1; z += .155
def tocon(m, hacha=True):
    m.tronco((0, 0, 0), (0, 0, .3), .26, col='#5b4331')
    for a in m.r.uniform(0, 360, 7):
        with m.en(0, 0, 0, a): m.tronco((.15, 0, .1), (.42, 0, -.03), .06, col='#5b4331')
    if hacha:
        with m.en(.05, .02, .3, m.a(0, 360), gy=-50): arma(m, 'hacha')
    for _ in range(14):
        with m.en(m.a(-.7, .7), m.a(-.7, .7), .015, m.a(0, 360)): m.caja(0, 0, 0, m.a(.05, .14), .035, .015, col='#c9a574', bisel=.004)
def arma(m, n='espada'):
    if n == 'espada':
        m.pon([(.16, -.035, 0), (.85, -.03, 0), (.98, 0, 0), (.85, .03, 0), (.16, .035, 0), (.16, 0, .018), (.9, 0, .016)], [np.array([[0, 1, 6, 5], [5, 6, 3, 4]]), np.array([[1, 2, 6], [2, 3, 6]])], 'metal', '#aeb4bd', orienta='arriba'); m.caja(.12, -.13, -.01, .045, .26, .04, 'metal', '#8a6a30'); m.tronco((-.08, 0, .01), (.13, 0, .01), .022, col='#4a2e22'); bola_en(m, -.1, 0, .0, .035, '#9a7a3a')
    elif n == 'lanza': m.tronco((-.9, 0, .02), (.75, 0, .02), .022, col='#7c5c3c'); m.pon([(.72, -.02, .02), (.82, -.05, .02), (1.02, 0, .02), (.82, .05, .02), (.72, .02, .02), (.8, 0, .04)], np.array([[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 4, 5]]), 'metal', '#b4bac2', orienta='arriba')
    elif n == 'hacha': m.tronco((-.35, 0, .02), (.3, 0, .02), .024, col='#83603d'); m.caja(.17, -.02, .0, .11, .05, .05, 'metal', '#6a6a72'); m.pon([(.17, .02, .03), (.11, .2, .03), (.22, .24, .03), (.34, .2, .03), (.28, .02, .03)], np.array([[0, 1, 2], [0, 2, 4], [2, 3, 4]]), 'metal', '#b0b5bc', orienta='arriba')
    elif n == 'martillo': m.tronco((-.25, 0, .02), (.2, 0, .02), .02, col='#83603d'); m.caja(.15, -.08, 0, .09, .16, .07, 'metal', '#55555d')
def bola_en(m, x, y, z, r, col, mat='metal'):
    with m.en(x, y, z): bola(m, r, col, mat)
def escudo(m, r=.3):
    c = m.uno(TELAS); m.torno(0, 0, 0, [(r, 0), (r, .03), (r * .6, .07), (.01, .09)], 'madera', c, 20, False); m.torno(0, 0, .0, [(r * .93, .035), (r, .04), (r + .01, .0)], 'metal', '#5c5a60', 20); bola_en(m, 0, 0, .05, r * .24, '#8d8a92')
def armero(m, n=5):
    m.viga((-.6, 0, .5), (.6, 0, .5), .07); m.viga((-.6, 0, 0), (-.6, 0, .6), .09); m.viga((.6, 0, 0), (.6, 0, .6), .09); m.viga((-.6, .18, .05), (.6, .18, .05), .07)
    for i in range(n):
        with m.en(-.48 + i * .96 / (n - 1), .2, .1, -90 + m.a(-5, 5), gy=-32): arma(m, m.uno(['lanza', 'lanza', 'espada', 'hacha']))
def antorcha(m, alto=1.1, pie=True, fuerza=26):
    if pie: m.tronco((0, 0, -.1), (0, 0, alto), .04, col='#4e3828'); m.viga((-.16, 0, .02), (.16, 0, .02), .06); m.viga((0, -.16, .02), (0, .16, .02), .06)
    m.torno(0, 0, alto - .03, [(.05, 0), (.085, .1), (.07, .11)], 'metal', '#37343a', 10); llama(m, 0, 0, alto + .06, .12); m.luz(0, 0, alto + .32, fuerza)
def llama(m, x, y, z, r, n=5):
    """Lenguas de fuego: se inclinan hacia el norte para que desde arriba se vea la llama y no un punto."""
    for i in range(n):
        g = m.a(-.9, .9); L = r * m.a(1.6, 3.1); w = r * m.a(.4, .62); dx = g * r * .8
        with m.en(x + dx, y + m.a(-.4, .15) * r, z, -degrees(g) * .45, gx=-62): m.torno(0, 0, 0, [(w * .35, 0), (w, L * .2), (w * .85, L * .42), (w * .4, L * .72), (.004, L)], 'llama', '#ff8a30', 7)
def farol(m, fuerza=9): m.caja(-.06, -.06, 0, .12, .12, .03, 'metal', '#3a373c'); m.caja(-.04, -.04, .03, .08, .08, .11, 'llama', '#ffb050', 0); m.caja(-.065, -.065, .14, .13, .13, .03, 'metal', '#3a373c'); m.luz(0, 0, .3, fuerza, radio=.06)
def vela(m, fuerza=3): m.torno(0, 0, 0, [(.03, 0), (.028, .07), (.004, .075)], 'liso', '#e8dcc0', 8); m.torno(0, 0, .075, [(.01, 0), (.015, .03), (.002, .07)], 'llama', '#ffc060', 6); m.luz(0, 0, .2, fuerza, radio=.05)
def hoguera(m, r=.55):
    m.torno(0, 0, 0, [(r, .0), (r * .8, .03), (.01, .05)], 'liso', '#2a2422', 18, ruido=.1)
    for i in range(13):
        a = i / 13 * 2 * pi
        with m.en(cos(a) * r, sin(a) * r, .05, m.a(0, 360)): roca(m, .13, aplasta=.75)
    for i in range(7):
        with m.en(0, 0, .06, i * 51 + m.a(-12, 12), gy=-22): m.tronco((-.02, 0, .03), (-.02 - m.a(.34, .46), 0, -.02), .05, col='#33261f', corte='#8a5a34')
    for _ in range(16): bola_en(m, m.a(-.2, .2), m.a(-.2, .2), .05, m.a(.03, .05), '#ff5a20', 'brasa')
    llama(m, 0, 0, .1, .2, 9); m.luz(0, 0, .75, 130, radio=.22)
def asado(m):
    for s in (-1, 1): m.tronco((s * .75, 0, 0), (s * .72, 0, .85), .035); m.tronco((s * .72, 0, .8), (s * .72, .1, .95), .025)
    m.tronco((-.85, 0, .84), (.85, 0, .84), .025, col='#4a3626'); m.torno(.25, 0, .42, [(.03, -.02), (.16, .02), (.2, .14), (.17, .24), (.15, .23), (.02, .2)], 'metal', '#2c2a2f', 14); m.torno(.25, 0, .62, [(.15, 0), (.01, .004)], 'liso', '#9a6a34', 12)
    with m.en(-.28, 0, .84, 0, gy=90): m.torno(0, 0, -.2, [(.02, 0), (.09, .06), (.1, .2), (.07, .34), (.02, .4)], 'liso', '#7a3f22', 10)

# ------------------------------------------------------------------------------------------ muebles
def mesa(m, l=1.2, w=.7, servida=True, col='#86613e'):
    for a in (-1, 1):
        for b in (-1, 1): m.viga((a * (l / 2 - .09), b * (w / 2 - .09), 0), (a * (l / 2 - .09), b * (w / 2 - .09), .44), .08, col=OSCURA)
    n = max(3, round(w / .17))
    for i in range(n): m.tabla(-l / 2, -w / 2 + i * w / n + .004, .44, l, w / n - .008, .05, col, .2)
    if servida: vajilla(m, l, w, .495)
def vajilla(m, l, w, z):
    for _ in range(int(3 + l * w * 6)):
        with m.en(m.a(-l / 2 + .12, l / 2 - .12), m.a(-w / 2 + .1, w / 2 - .1), z, m.a(0, 360)): m.uno([plato, plato, jarra, jarra, botella, pan, papel, lambda q: vela(q, 1.6)])(m)
def plato(m): m.torno(0, 0, 0, [(.05, 0), (.09, .02), (.08, .02), (.01, .012)], 'liso', m.uno(['#d8ccb0', '#b9a78a', '#8d6a48']), 14); m.r.random() < .7 and [bola_en(m, m.a(-.035, .035), m.a(-.035, .035), .012, m.a(.015, .03), m.uno(['#a8532b', '#c98b3a', '#6d7f3a', '#8a3a2a']), 'liso') for _ in range(4)]
def jarra(m): m.torno(0, 0, 0, [(.04, 0), (.045, .1), (.036, .1), (.03, .07), (.004, .07)], 'madera', '#8a6340', 10, False); m.torno(0, 0, .085, [(.036, 0), (.004, .01)], 'liso', '#e8d8a8', 9)
def botella(m): m.torno(0, 0, 0, [(.035, 0), (.037, .1), (.014, .14), (.014, .19), (.002, .19)], 'metal', m.uno(['#3f5a3a', '#5a2a22', '#2f4a5a']), 9)
def pan(m): 
    with m.en(0, 0, 0, 0, gy=90): m.torno(0, 0, -.08, [(.005, 0), (.035, .03), (.042, .08), (.035, .13), (.005, .16)], 'liso', '#b9803f', 8)
def papel(m): f = m.a(-.02, .02); m.manto(lambda U, V: (U * .2 - .1, V * .15 - .075, .006 + .012 * (U - .5) ** 2 * 4 + f * 0), 4, 3, 'tejido', m.uno(['#e3d6b4', '#d5c49a'])); [m.caja(-.07, -.05 + i * .025, .012, m.a(.07, .14), .004, .003, 'liso', '#5a4535', 0) for i in range(4)]
def libro(m): c = m.uno(TELAS); m.caja(0, 0, 0, .14, .1, .035, 'tejido', c, .006); m.caja(.006, .008, .006, .137, .086, .022, 'liso', '#dccfae', .002)
def banco(m, l=1.1): m.tabla(-l / 2, -.12, .24, l, .24, .05, '#7c5a3a', .3); [m.caja(s * (l / 2 - .15) - .03, -.1, 0, .06, .2, .24, col=OSCURA) for s in (-1, 1)]
def taburete(m): m.tronco((0, 0, .2), (0, 0, .26), .14, corte='#9c7650'); [m.tronco((cos(a) * .08, sin(a) * .08, .2), (cos(a) * .13, sin(a) * .13, 0), .02) for a in (0, 2.1, 4.2)]
def silla(m):
    for i in range(3): m.tabla(-.16, -.15 + i * .1, .25, .32, .095, .035, '#7c5a3a', .2)
    for a in (-1, 1): m.viga((a * .14, -.13, 0), (a * .14, -.13, .25), .045); m.viga((a * .14, .15, 0), (a * .14, .17, .62), .05)
    m.viga((-.15, .16, .55), (.15, .16, .55), .035, .1); m.viga((-.15, .155, .4), (.15, .155, .4), .03, .07)
def tela_arrugada(m, x, y, l, w, z, col, alto=.05, cuelga=.1, mat='tejido', franjas=None):
    f = m.r.uniform(0, 6.28, 6)
    def sup(U, V):
        e = np.minimum(np.minimum(U, 1 - U) * l, np.minimum(V, 1 - V) * w); Z = z + alto * np.clip(e / .1, 0, 1) ** .5 + .014 * np.sin(U * 9 + f[0] + 3 * V) + .012 * np.sin(V * 13 + f[1] + 4 * U) + .008 * np.sin((U + V) * 21 + f[2]); return x + U * l, y + V * w, Z - np.where(e < .005, cuelga, 0)
    c = None
    if franjas: c = lambda U, V: np.where((np.floor(V * 9) % 2 == 0)[..., None], lin(col), lin(franjas))
    m.manto(sup, 26, 22, mat, col, colores=c)
def cama(m, l=.95, h=1.4, col=None):
    col = col or m.uno(['#7d3a34', '#3f5f6b', '#66703f', '#8a7040'])
    for s in (-1, 1): m.viga((s * l / 2, 0, .2), (s * l / 2, h, .2), .08, .14, col=OSCURA)
    for y, z in ((0, .42), (h, .62)):
        for s in (-1, 1): m.viga((s * l / 2, y, 0), (s * l / 2, y, z), .1, col=OSCURA)
        m.viga((-l / 2, y, z - .12), (l / 2, y, z - .12), .06, .18, col='#6b4a31')
    tela_arrugada(m, -l / 2 + .05, .05, l - .1, h - .1, .24, '#cbbf9f', .05); tela_arrugada(m, -l / 2 + .0, .03, l, h * .62, .27, col, .08, .16, franjas=m.uno([None, '#c9b88f'])); tela_arrugada(m, -l / 2 + .04, h * .55, l - .08, .18, .31, '#d8ccae', .05, .02); tela_arrugada(m, -l / 2 + .16, h - .36, l - .32, .27, .3, '#ddd3ba', .09, .04)
def alfombra(m, l, w, col=None, borde=None):
    c1, c2, c3 = lin(col or m.uno(TELAS)), lin(borde or '#b99a5a'), lin('#c9bb96')
    def colores(U, V):
        e = np.minimum(np.minimum(U, 1 - U) * l, np.minimum(V, 1 - V) * w); rom = np.abs(((U - .5) * l * 2.2) % 1 - .5) + np.abs(((V - .5) * w * 2.2) % 1 - .5); K = np.broadcast_to(c1, (*U.shape, 3)).copy(); K[rom < .22] = c2; K[(e > .1) & (e < .16)] = c2; K[(e > .17) & (e < .2)] = c3; K[e < .05] = c1 * .6; return K
    f = m.r.uniform(0, 6, 3); m.manto(lambda U, V: (U * l - l / 2, V * w - w / 2, .02 + .008 * np.sin(U * 11 + f[0]) * np.sin(V * 9 + f[1])), int(l * 38), int(w * 38), 'tejido', '#fff', colores=colores)
    for s in (-1, 1):
        for i in range(int(w / .05)): y = -w / 2 + i * .05 + .02; m.viga((s * l / 2, y, .015), (s * (l / 2 + .07), y + m.a(-.02, .02), .01), .018, mat='liso', col='#c9bb96')
def piel(m, e=1, col=None):
    """Piel de animal: contorno con patas y cuello, y capas de mechones peinados hacia fuera."""
    col = col or m.uno(['#6a5138', '#8a7358', '#4d3c2f']); borde = lambda a: (.36 + .24 * np.abs(np.cos(2 * a + .785)) ** 4 + .12 * np.maximum(0, np.cos(a)) ** 9) * e; a = np.arange(40) * 2 * pi / 40; m.loft([np.stack([np.cos(a) * borde(a) * 1.3 * k, np.sin(a) * borde(a) * k, np.full(40, z)], 1) for k, z in ((.97, .004), (.8, .03), (.02, .035))], 'paja', col, False, True)
    n = int(520 * e); A = m.r.uniform(0, 2 * pi, n); d = np.sqrt(m.r.uniform(.02, 1, n)); d = np.sort(d)[::-1]; R = borde(A) * d; L = m.r.uniform(.07, .13, n) * e ** .5; g = A + m.r.normal(0, .3, n); x, y = np.cos(A) * R * 1.3, np.sin(A) * R; w = .016; z = .035 + (1 - d) * .03; P = np.stack([np.stack([x - np.sin(g) * -w, y + np.cos(g) * -w, z], 1), np.stack([x - np.sin(g) * w, y + np.cos(g) * w, z], 1), np.stack([x + np.cos(g) * L, y + np.sin(g) * L, z - .02], 1)], 1).reshape(-1, 3); m.pon(P, np.arange(n * 3).reshape(-1, 3), 'paja', np.repeat(lin(col) * m.r.uniform(.6, 1.5, (n, 1)) * (.75 + .5 * np.abs(np.sin(A)))[:, None], 3, 0), orienta='arriba', var=0)
def estante(m, l=1.2, h=1.1, que='mixto'):
    m.caja(-l / 2, -.15, 0, l, .3, .03, col=OSCURA); [m.caja(s * l / 2 - .03, -.15, 0, .06, .3, h, col=OSCURA) for s in (-1, 1)]; m.caja(-l / 2, .11, 0, l, .04, h, col='#4a3526')
    for z in (h * .5, h): m.tabla(-l / 2, -.15, z - .04, l, .3, .04, '#7a5738', .2)
    x = -l / 2 + .09
    while x < l / 2 - .1:
        with m.en(x, m.a(-.07, .02), h, m.a(-12, 12)): w = m.uno([botella, botella, jarra, plato, libro, tarro] if que == 'mixto' else [libro, libro, papel] if que == 'libros' else [botella, tarro]); w(m)
        x += m.a(.1, .2)
def tarro(m): m.torno(0, 0, 0, [(.045, 0), (.06, .05), (.05, .1), (.035, .12), (.037, .14), (.003, .145)], 'liso', m.uno(['#8a5a3c', '#a98a5a', '#5c6a6a', '#7a3f2f']), 10)
def cofre(m, l=.62, w=.4):
    c = '#6b4527'; m.caja(-l / 2, -w / 2, 0, l, w, .26, col=c); a = np.linspace(0, pi, 8); m.loft([[(x, -cos(k) * w / 2, .26 + sin(k) * .15) for k in a] for x in (-l / 2, l / 2)], 'madera', c, loc=[[(x, k * .15, 0) for k in a] for x in (0, l)])
    for x in (-l / 2 + .03, -.03, l / 2 - .09): m.loft([[(x + d, -cos(k) * (w / 2 + .012), .26 + sin(k) * .165) for k in a] for d in (0, .06)], 'metal', '#8a7038'); m.caja(x, -w / 2 - .012, 0, .06, w + .024, .26, 'metal', '#8a7038')
    m.caja(-.05, -w / 2 - .03, .18, .1, .04, .12, 'metal', '#c0a050')
def hogar(m, l=1.3, fuego=True):
    """Chimenea de piedra apoyada en la pared norte (y = 0 es la pared)."""
    for i in range(int(l / .2)):
        for s, z in ((0, .0), (1, .2), (0, .4), (1, .6), (0, .8)):
            X = -l / 2 + i * .2 + (.1 if s else 0)
            if abs(X + .1) > l / 2 - .28 or z > .55: 
                with m.en(X + .1, -.17, z + .1, m.a(-8, 8)): m.caja(-.1, -.17, -.1, .2, .34, .2, 'piedra', m.uno(PIEDRA), .03, .012, .15)
    m.caja(-l / 2, -.08, 0, l, .08, .8, 'piedra', '#3a3534'); m.torno(0, -.2, .0, [(l / 2 - .1, 0), (l / 2 - .12, .04), (.01, .05)], 'piedra', '#55504c', 20, False); m.tabla(-l / 2 - .06, -.24, 1.0, l + .12, .26, .07, '#6b4a30', .2)
    for x in (-l / 3, l / 4):
        with m.en(x, -.11, 1.07): m.uno([tarro, botella, lambda q: vela(q, 2)])(m)
    if fuego: [m.tronco((-.2, -.4 + i * .09, .07 + .05 * (i % 2)), (.22, -.42 + i * .1, .1), .04, col='#33261f') for i in range(3)]; llama(m, 0, -.44, .1, .15, 8); m.luz(0, -.55, .55, 30, radio=.15)
def yunque(m): m.tronco((0, 0, 0), (0, 0, .32), .2, col='#4f3a2b'); m.caja(-.13, -.07, .32, .26, .14, .07, 'metal', '#3c3c44'); m.caja(-.08, -.05, .39, .16, .1, .07, 'metal', '#3c3c44'); m.caja(-.2, -.08, .46, .36, .16, .09, 'metal', '#5a5a64', .015); m.loft([[(.16 + k * .2, cos(a) * .07 * (1 - k * .8), .5 + sin(a) * .045 * (1 - k * .8)) for a in np.arange(8) * pi / 4] for k in (0, .5, 1)], 'metal', '#5a5a64')
def fragua(m):
    for z in (0, .18, .36):
        for i in range(7):
            for j in range(5):
                if z > .3 and 0 < i < 6 and 0 < j < 4: continue
                with m.en(-.6 + i * .2 + (.04 if z == .18 else 0), -.4 + j * .2, z, m.a(-5, 5)): m.caja(-.1, -.1, 0, .2, .2, .18, 'piedra', m.uno(PIEDRA), .025, .01, .16)
    for _ in range(60): bola_en(m, m.a(-.42, .42), m.a(-.24, .24), .36 + m.a(0, .05), m.a(.035, .06), '#2a2425' if m.r.random() < .55 else '#ff5a20', 'liso' if m.r.random() < .5 else 'brasa')
    llama(m, 0, 0, .42, .14, 6); m.luz(0, 0, .95, 60, (1, .38, .1), .2)
    with m.en(1.0, 0, .2, 0): m.loft([[(x, s * w, z) for s, z in ((-1, 0), (1, 0), (1, h), (-1, h))] for x, w, h in ((-.35, .04, .08), (-.1, .2, .2), (.25, .26, .28))], 'lona', '#5a3c2a'); m.tabla(-.1, -.2, .22, .6, .4, .04, '#6b4a30')
def carbon(m, r=.5): [bola_en(m, cos(a) * d, sin(a) * d, max(0, .28 * (1 - d / r)), m.a(.05, .09), m.uno(['#262228', '#1c1a1f', '#36323a']), 'metal') for a, d in zip(m.r.uniform(0, 6.28, 75), r * m.r.uniform(0, 1, 75) ** .6)]
def paja(m, r=.6, n=260, h=.3, col=None):
    for a, d, g in zip(m.r.uniform(0, 6.28, n), r * m.r.uniform(0, 1, n) ** .55, m.r.uniform(0, 360, n)):
        with m.en(cos(a) * d, sin(a) * d, h * (1 - (d / r) ** 2) + .01, g, gy=m.a(-14, 14)): L = m.a(.14, .32); m.pon([(0, 0, 0), (L, -.006, 0), (L, .012, 0), (0, .014, .004)], np.array([[0, 1, 2, 3]]), 'paja', col or m.uno(['#b99a4c', '#a5863c', '#cdb264', '#8f7434']), orienta='arriba')

# ------------------------------------------------------------------------------------------ grandes
def carro(m, carga=True):
    for i in range(6): m.tabla(-.95, -.48 + i * .16, .42, 1.9, .15, .05, VIEJA, .7)
    for s in (-1, 1):
        for z in (.5, .66): m.tabla(-.95, s * .5 - .02, z, 1.9, .045, .13, '#75593f', .5)
        m.viga((.9, s * .3, .44), (2.0, s * .22, .28), .07); [m.viga((x, s * .5, .4), (x, s * .5, .85), .06) for x in (-.9, 0, .9)]
        with m.en(-.15, s * .66, .36, 0, gx=90): rueda(m)
    m.tronco((-.15, -.72, .36), (-.15, .72, .36), .04)
    if carga:
        for x, y in ((-.65, .22), (-.6, -.24), (-.15, .0)):
            with m.en(x, y, .47, m.a(0, 360)): saco(m, .9, abierto=m.r.random() < .4)
        with m.en(.4, .12, .47, 8): caja(m, .5, llena=['#a83c2a', '#c98a3a', '#7d8a3a'])
        with m.en(.5, -.3, .47, 30): rollo(m, .15)
def rueda(m, r=.36): m.torno(0, 0, -.035, [(r - .06, 0), (r, 0), (r, .07), (r - .06, .07), (r - .06, 0)], 'madera', '#5d432f', 22, False); m.torno(0, 0, -.06, [(.07, 0), (.07, .12), (.002, .13)], 'madera', OSCURA, 10, False); [m.viga((0, 0, 0), (cos(a) * (r - .04), sin(a) * (r - .04), 0), .045) for a in np.arange(8) * pi / 4]
def pliegues(m, sup, trazos, r=.011, n=12, afila=True):
    """Arrugas a tinta sobre una lona: cada trazo va de (u, v) a (u, v) pegado a la superficie y se afila hacia la punta."""
    for a, b in trazos:
        if afila:
            if m.r.random() < .22: continue
            k = m.a(.45, 1.15); b = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + m.a(-.02, .02))
        t = np.linspace(0, 1, n); U, V = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + (.012 * np.sin(t * pi) if afila else 0); P = np.stack([np.broadcast_to(c, t.shape) for c in sup(np.clip(U, 0, 1), np.clip(V, 0, 1))], 1) + (0, 0, .012); d = np.gradient(P, axis=0); q = np.stack([-d[:, 1], d[:, 0], 0 * t], 1); q /= np.linalg.norm(q, axis=1, keepdims=True) + 1e-9; g = (r * (1 - t) ** .7 + .002 if afila else np.full(n, r))[:, None]
        i = np.arange(n - 1) * 2; m.pon(np.stack([P - q * g, P + q * g], 1).reshape(-1, 3), np.stack([i, i + 1, i + 3, i + 2], 1), 'trazo', '#35281d', orienta='arriba')
def tienda(m, w=1.9, l=2.5, h=1.5, col=None, abierta=True):
    """Tienda a dos aguas: la lona cuelga entre la cumbrera y las estacas y se arruga donde tira cada viento."""
    col = col or m.uno(LONAS); f = m.r.uniform(0, 6.28, 8); nt = 4
    def sup(U, V):
        x = (U - .5) * 2; y = (V - .5) * l; a = np.abs(x); t = np.abs(((V * nt) % 1) - .5) * 2; Z = h * (1 - a) - .2 * np.sin(a * pi) * h * .55 - .05 * (1 - (2 * V - 1) ** 2) * (1 - a); tens = np.sin(V * nt * 2 * pi) * .03 * a; arr = .034 * np.sin(V * 34 + f[0] + a * 5) * np.exp(-((a - .15) / .25) ** 2) + .05 * np.sin((V + a * .35) * 23 + f[1]) * a * (1 - a) * 2 + .02 * np.sin(V * 61 + f[2]) * a; fes = .07 * (1 - t) * np.clip(a - .8, 0, 1) * 5
        return x * (w / 2 - fes * .6) + 0 * V, y * (1 + .03 * (1 - a)) , np.maximum(.03, Z + arr + tens + fes * .5)
    m.manto(sup, 72, 84, 'lona', col); pliegues(m, sup, [((.5 + s * .02, v), (.5 + s * u, v + d)) for s in (-1, 1) for v, k in ((.02, 1), (.98, -1)) for u, d in ((.16, .05 * k), (.24, .12 * k), (.2, .2 * k), (.1, .26 * k))] + [((.5 + s * .47, v), (.5 + s * u, v + m.a(-.03, .03))) for s in (-1, 1) for v, u in ((.02, .3), (.25, .36), (.5, .33), (.75, .37), (.98, .3))]); pliegues(m, sup, [((.01, v), (.99, v)) for v in (.34, .67)], .005, 40, False)
    for s in (-1, 1): m.pon([(-w / 2 + .05, s * l / 2, .02), (w / 2 - .05, s * l / 2, .02), (0, s * (l / 2 - .03), h * .97)], np.array([[0, 1, 2]]), 'lona', col if s > 0 or not abierta else '#2a211b', orienta=None)
    m.tronco((0, -l / 2 - .22, h - .0), (0, l / 2 + .22, h - .0), .035)
    for s in (-1, 1): m.tronco((0, s * (l / 2 + .03), 0), (0, s * (l / 2 + .03), h + .12), .035); viento(m, (0, s * l / 2, h), (0, s * (l / 2 + .95), 0))
    if abierta:
        for s in (-1, 1): m.manto(lambda U, V: (s * (.06 + U * w * .42), -l / 2 - .02 - .42 * (1 - U) * (1 - V) * V ** .0 - .05 * np.sin(V * 9), .03 + (h * .93 * (1 - U)) * V), 14, 16, 'lona', col, orienta=None)
    for i in range(nt + 1):
        for s in (-1, 1): y = (i / nt - .5) * l; viento(m, (s * (w / 2 - .02), y, .06), (s * (w / 2 + m.a(.25, .4)), y * 1.06, 0))
def viento(m, p, q): p, q = np.array(p, float), np.array(q, float); m.cuerda([p, (p + q) / 2 - (0, 0, .03), q], .011, '#d6c8a2', 4); d = (q - p) / np.linalg.norm(q - p); m.tronco((q[0] - d[0] * .03, q[1] - d[1] * .03, .12), (q[0] + d[0] * .03, q[1] + d[1] * .03, -.05), .022, col='#7a5a3a', seg=6)
def pabellon(m, r=1.7, h=2.0, col='#c4b796', franja='#7d3a30'):
    n = 10; f = m.r.uniform(0, 6.28, 5); c1, c2 = lin(col), lin(franja)
    def sup(U, V):
        a = V * 2 * pi; gajo = np.abs(np.cos(a * n / 2)); R = r * U * (.93 + .07 * gajo); Z = h * (1 - U) ** 1.25 + .75 * np.clip(1 - (U - .0) * .0, 0, 1) * (U < 2) - .1 * (1 - gajo) * U + .018 * np.sin(a * 31 + f[0]) * U * (1 - U) * 4 + .02 * np.sin(a * 17 + U * 9 + f[1]) * U; return np.cos(a) * R, np.sin(a) * R, Z
    pliegues(m, sup, [((.12, (i + .5) / n), (1, (i + .5) / n)) for i in range(n)], .006, 24, False); pliegues(m, sup, [((.98, ((i + .5) / n + k) % 1), (m.a(.6, .75), ((i + .5) / n + k * 2) % 1)) for i in range(n - 1) for k in (-.012, .012)] + [((.1, (i + .5 + k) / n), (m.a(.3, .45), (i + .5 + k * 1.3) / n)) for i in range(n - 1) for k in (-.2, .2)])
    m.manto(sup, 46, 241, 'lona', col, colores=lambda U, V: np.where((np.floor(V * n + .5) % 2 == 0)[..., None] & (U > .0)[..., None], c1, c1 * .55 + c2 * .45))
    def falda(U, V): a = V * 2 * pi; g = np.abs(np.cos(a * n / 2)); R = r * (.93 + .07 * g); return np.cos(a) * (R + .05 * (1 - U)), np.sin(a) * (R + .05 * (1 - U)), (.66 - .1 * (1 - g)) * U + .05 * np.abs(np.sin(a * n * 2)) * (U > .9)
    m.manto(falda, 6, 241, 'lona', col, orienta=None)
    for i in range(n): a = i * 2 * pi / n; viento(m, (cos(a) * r, sin(a) * r, .68), (cos(a) * (r + .55), sin(a) * (r + .55), 0))
    m.tronco((0, 0, h + .6), (0, 0, h + 1.15), .03); m.manto(lambda U, V: (.03 + U * .8, .05 * np.sin(U * 9) - (V - .5) * .34 * (1 - U * .7), h + .95 + (V - .5) * .15), 14, 6, 'tejido', franja, orienta=None); m.torno(0, 0, h + .68, [(.13, 0), (.1, .07), (.02, .12)], 'metal', '#a8894a', 12)
def pozo(m, r=.55):
    for z in range(3):
        for i in range(14):
            a = (i + (z % 2) * .5) / 14 * 2 * pi
            with m.en(cos(a) * r, sin(a) * r, z * .17, degrees(a)): m.caja(-.11, -.115, 0, .22, .23, .165, 'piedra', m.uno(PIEDRA), .03, .012, .16)
    m.torno(0, 0, .2, [(r - .08, 0), (.01, .001)], 'liso', '#1d3a44', 20)
    for s in (-1, 1): m.viga((s * (r + .05), 0, 0), (s * (r + .05), 0, 1.25), .11)
    m.tronco((-r - .15, 0, 1.05), (r + .25, 0, 1.05), .06); t = np.linspace(0, 8 * 2 * pi, 90); m.cuerda(np.stack([-.15 + t / t[-1] * .3, np.cos(t) * .075, 1.05 + np.sin(t) * .075], 1), .018); m.cuerda([(.02, .075, 1.0), (.02, .09, .6), (.02, .1, .5)], .014)
    with m.en(.02, .1, .28): cubo(m)
def maniqui(m):
    m.tronco((0, 0, 0), (0, 0, 1.3), .05); m.tronco((-.42, 0, .98), (.42, 0, .98), .04); m.viga((-.25, 0, .03), (.25, 0, .03), .08); m.viga((0, -.25, .03), (0, .25, .03), .08); m.torno(0, 0, .55, [(.09, 0), (.17, .15), (.18, .4), (.1, .52)], 'paja', '#b39650', 12, ruido=.08); m.torno(0, 0, 1.15, [(.05, 0), (.11, .1), (.1, .2), (.01, .26)], 'lona', '#a58f68', 12); m.torno(0, 0, .8, [(.185, 0), (.19, .05)], 'liso', '#5a3b26', 12)
def diana(m, r=.42):
    with m.en(0, 0, .75, 0, gx=72):
        for k, c in enumerate(['#b59a5a', '#a03a30', '#d8caa4', '#a03a30', '#d8caa4', '#a03a30']): q = r * (1 - k / 6); m.torno(0, 0, k * .006, [(q, -.1 if k == 0 else 0), (q, .04), (.003, .042)], 'paja', c, 24, False)
        for x, y in ((.08, .05), (-.12, .1), (.02, -.16)): m.tronco((x, y, .03), (x + .03, y - .04, .42), .01, col='#8d6a44', seg=5); m.caja(x - .02, y - .05, .33, .1, .008, .09, 'tejido', '#d8d0bd', 0)
    for s in (-1, 1): m.tronco((s * .36, 0, 0), (s * .1, .18, 1.25), .035)
    m.tronco((0, .75, 0), (0, .2, 1.2), .035)
def secadero(m):
    for s in (-1, 1): m.tronco((s * .7, -.18, 0), (s * .7, .03, 1.15), .03); m.tronco((s * .7, .24, 0), (s * .7, 0, 1.15), .03)
    m.tronco((-.85, .0, 1.05), (.85, 0, 1.05), .03)
    for x in (-.42, .1, .5): w = m.a(.3, .42); c = m.uno(['#7a5a3c', '#94714c', '#5d4431']); m.manto(lambda U, V: (x + (U - .5) * w * (1 - .25 * np.abs(V * 2 - 1)), (V - .5) * .55 * 1, 1.09 - np.abs(V - .5) * 1.2 + .02 * np.sin(U * 9)), 9, 15, 'paja', c)
def estandarte(m, col=None): c = col or m.uno(TELAS[:2]); m.tronco((0, 0, 0), (0, 0, 2.3), .035); m.tronco((-.05, 0, 2.15), (.6, 0, 2.15), .025); m.manto(lambda U, V: (.06 + U * .5, -.05 - V * (.8 + .25 * np.abs(U - .5)) + .03 * np.sin(U * 7), 2.14 - V * .75 + .05 * np.sin(U * 7 + V * 5)), 12, 16, 'tejido', c, orienta=None); m.manto(lambda U, V: (.19 + U * .24, -.25 - V * .28, 2.02 - V * .28), 4, 4, 'tejido', '#c9a95a', orienta=None)

def puente(m, L=2.6, w=1.15):
    for s in (-w / 2 + .08, w / 2 - .08): m.tronco((-.3, s, -.05), (L + .3, s, -.05), .1)
    with m.en(0, 0, 0): pasarela(m, [(0, w / 2), (L, w / 2)], w, .05, lado=-1, A=.21)
    for s in (-1, 1): baranda(m, [(0, s * w / 2), (L / 2, s * w / 2), (L, s * w / 2)], .05, .5, doble=False)
def torre(m, t=1.95, alto=2.3, suelo=0):
    """Torreta de vigía: cuatro pies, suelo de tablas con trampilla, parapeto de troncos y antorcha."""
    k = t / 2 - .1
    for a in (-1, 1):
        for b in (-1, 1): m.tronco((a * k * 1.08, b * k * 1.08, -.2), (a * k, b * k, alto + .78), .11)
    for s in (-1, 1): m.viga((-k, s * k, alto - .1), (k, s * k, alto - .1), .14); m.viga((s * k, -k, alto - .1), (s * k, k, alto - .1), .14); m.viga((-k, s * k, .2), (k, s * k, alto - .3), .09); m.viga((s * k, -k, .2), (s * k, k, alto - .3), .09)
    entablado(m, -t / 2, -t / 2, t, t, alto, .19, VIEJA, .9, .025, rotas=.1)
    for s in (-1, 1):
        m.tronco((-k, s * k, alto + .55), (k, s * k, alto + .55), .06); m.tronco((s * k, -k, alto + .55), (s * k, k, alto + .55), .06)
        for i in range(int(t / .19)): q = -k + .1 + i * .19; s < 0 and m.tronco((q, s * (k + .04), alto), (q, s * (k + .04), alto + .68 + m.a(-.05, .05)), .075)
        for i in range(4): m.tronco((s * k, -k + .22 + i * .4, alto), (s * k, -k + .22 + i * .4, alto + .55), .04)
    m.caja(-.28, .1, alto + .05, .62, .62, .012, 'liso', '#17100d', 0); [m.caja(-.34, .04 + d, alto + .05, .74, .07, .05, col=OSCURA) for d in (0, .67)]; [m.caja(-.34 + d, .04, alto + .05, .07, .74, .05, col=OSCURA) for d in (0, .67)]; [m.tronco((-.25, .2 + i * .15, alto + .04), (.3, .2 + i * .15, alto + .04), .022) for i in range(4)]
    with m.en(-.62, -.3, alto + .05, 20): caja(m, .36)
    with m.en(.55, -.55, alto + .05): rollo(m, .15)
    with m.en(-.15, -.68, alto + .05, 15): arma(m, 'lanza')
    with m.en(k, k, alto + .7): antorcha(m, .25, False, 34)
def puerta_doble(m, w=2.5, alto=2.1, abre=62):
    for s in (-1, 1):
        m.tronco((s * w / 2, 0, -.2), (s * w / 2, 0, alto + .75), .17)
        with m.en(s * w / 2 - s * .15, .1, 0, 0 if s < 0 else 180):
            with m.en(0, 0, 0, s * -abre):
                for i in range(6): m.tronco((.1 + i * .185, 0, .08), (.1 + i * .185, 0, alto - .1 + m.a(-.06, .06)), .09, .2)
                for z in (.5, 1.5): m.caja(0, -.12, z, 1.15, .05, .12, 'metal', '#3c383c'); m.viga((0, .11, z), (1.15, .11, z), .09)
    m.tronco((-w / 2 - .4, 0, alto + .45), (w / 2 + .4, 0, alto + .45), .13); m.tronco((-w / 2 - .3, .05, alto + .72), (w / 2 + .3, .05, alto + .72), .09)
    for x in (-.55, .55): m.manto(lambda U, V: (x + (U - .5) * .6, -.16 - V * (.5 + .16 * np.abs(U - .5)) - .03 * np.sin(U * 8 + V * 3), alto + .5 - V * .9), 10, 12, 'tejido', '#7d2f2a', orienta=None)
def caballete(m, L=1.3):
    """Caballo de frisa: un tronco con estacas cruzadas."""
    m.tronco((-L / 2, 0, .42), (L / 2, 0, .42), .075)
    for i in range(6):
        for s in (-1, 1): x = -L / 2 + .12 + i * (L - .24) / 5; m.tronco((x + s * .02, -s * .42, .03), (x, s * .42, .86), .038, .2)

def petate(m, col=None): c = col or m.uno(['#6b4a3a', '#56624a', '#4f5d6b', '#86704a']); tela_arrugada(m, -.3, -.75, .6, 1.5, .03, c, .05, .03, franjas=m.uno([None, '#b9a67c'])); tela_arrugada(m, -.24, .42, .48, .26, .07, '#cfc2a0', .08, .05)
def petate_atado(m): m.torno(0, 0, 0, [(.005, 0), (.13, .01), (.14, .3), (.13, .56), (.005, .57)], 'tejido', m.uno(['#6b4a3a', '#56624a', '#86704a']), 14, ruido=.05)
def cesta(m, con=None):
    c = m.uno(['#a07c48', '#8e6c3e']); [m.torno(0, 0, z, [(.17 + z * .25, 0), (.185 + z * .25, .03), (.165 + z * .25, .055)], 'paja', c, 16, False) for z in np.arange(0, .24, .05)]; m.torno(0, 0, .12, [(.18, 0), (.01, .004)], 'liso', '#2e2218', 14)
    for _ in range(18 if con else 0): a, d = m.a(0, 6.28), m.a(0, .15); bola_en(m, cos(a) * d, sin(a) * d, .16 + m.a(0, .05), m.a(.035, .055), m.uno(con), 'liso')
def huerto(m, l=3, w=1.9):
    """Bancales con surcos, coles y zanahorias, y cerca baja de varas."""
    for i in range(5):
        y = -w / 2 + .2 + i * (w - .4) / 4; f = m.a(0, 6); m.manto(lambda U, V: (-l / 2 + .12 + U * (l - .24), y + (V - .5) * .34, .01 + .1 * np.sin(V * pi) + .02 * np.sin(U * 41 + f) * np.sin(V * pi)), 60, 6, 'liso', '#4d392c')
        for k in range(int((l - .4) / (.3 if i % 2 else .2))):
            with m.en(-l / 2 + .28 + k * (.3 if i % 2 else .2) + m.a(-.03, .03), y + m.a(-.02, .02), .1):
                if i % 2: [m.manto(lambda U, V: (np.cos(q + (V - .5) * 1.5) * U * R, np.sin(q + (V - .5) * 1.5) * U * R, z + U * U * .07), 4, 5, 'hoja', c, orienta=None) for R, z, c, s in ((.15, .0, '#7d9660', 0), (.11, .03, '#84a068', .5), (.065, .06, '#a5ba80', .2)) for q in s + np.arange(5) * 2 * pi / 5]
                else: helecho(m, .12, '#5f8038')
    P = [(-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2), (-l / 2, -w / 2)]
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        n = int(hypot(x1 - x0, y1 - y0) / .5); [m.tronco((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, -.05), (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, .42 + m.a(-.04, .04)), .03) for i in range(n)]; [m.tronco((x0, y0, z), (x1, y1, z + m.a(-.03, .03)), .018, col='#8a6d4a') for z in (.18, .33)]
def barca(m, L=1.9, w=.75):
    t = np.linspace(0, 1, 15); W = np.sin(np.clip(t, .02, .98) * pi) ** .6 * w / 2; W[:3] = np.maximum(W[:3], .17)
    for k, (f, z) in enumerate(((.45, .02), (.72, .09), (.9, .18), (1, .28))): 
        for s in (-1, 1): g = [.45, .72, .9, 1][max(0, k - 1)]; m.loft([[((u - .5) * L, s * q * f, z + .1 * (2 * u - 1) ** 2), ((u - .5) * L, s * (q * f + .03), z + .1 * (2 * u - 1) ** 2), ((u - .5) * L, s * (q * g + .03), z - .1 + .1 * (2 * u - 1) ** 2), ((u - .5) * L, s * q * g, z - .1 + .1 * (2 * u - 1) ** 2)] for u, q in zip(t, W)], 'madera', '#7b5c40', loc=[[(u * L, k * .13 + j * .05, 0) for j in range(4)] for u in t])
    m.pon([((u - .5) * L, s * q * .5, .03 + .1 * (2 * u - 1) ** 2) for u, q in zip(t, W) for s in (-1, 1)], np.array([[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(14)]), 'madera', '#5f4632', orienta='arriba')
    for x in (-.42, .05, .5):
        with m.en(x, -w * .46, .2, 90): m.tabla(0, -.09, 0, w * .92, .18, .04, '#8d6c4a', .5)
    for s in (-1, 1): m.tronco((-.5, s * .12, .27), (.75, s * .2, .29), .02, col='#9a7a54'); m.caja(.72, s * .2 - .05, .27, .28, .1, .025, col='#9a7a54')
    with m.en(-.68, 0, .1): rollo(m, .11, 3)
def muelle(m, L=1.7, w=.95):
    for x in (.3, L - .1):
        for s in (-1, 1): m.tronco((x, s * w / 2, -.6), (x, s * w / 2, .42), .08)
    for s in (-1, 1): m.viga((0, s * (w / 2 - .12), .06), (L, s * (w / 2 - .12), .06), .1, col=OSCURA)
    pasarela(m, [(0, w / 2), (L, w / 2)], w, .12, lado=-1, A=.2)
def vagoneta(m):
    for a in (-.28, .28):
        for s in (-.27, .27):
            with m.en(a, s, .1, 0, gx=90): m.torno(0, 0, -.025, [(.1, 0), (.1, .05), (.002, .052)], 'metal', '#55535a', 14)
    m.loft([[(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)] for x, y, z in ((.33, .22, .16), (.45, .32, .52), (.41, .28, .52), (.3, .19, .2))], 'metal', '#5d5450'); [m.viga((s * .46, -.33, .52), (s * .46, .33, .52), .05, mat='metal', col='#77706c') for s in (-1, 1)]; [m.viga((-.46, s * .33, .52), (.46, s * .33, .52), .05, mat='metal', col='#77706c') for s in (-1, 1)]
    for _ in range(26):
        with m.en(m.a(-.34, .34), m.a(-.21, .21), .44 + m.a(0, .12)): roca(m, m.a(.07, .12), m.uno(['#6d6e74', '#54555c', '#8a7a5a', '#a58a45']))
def tendedero(m, L=2.1):
    for s in (-1, 1): m.tronco((s * L / 2, 0, 0), (s * L / 2, 0, 1.35), .035); m.viga((s * L / 2, -.2, 1.28), (s * L / 2, .2, 1.28), .05)
    m.cuerda([(-L / 2, 0, 1.3), (0, 0, 1.18), (L / 2, 0, 1.3)], .01, '#cfc19a', 4); x = -L / 2 + .15
    while x < L / 2 - .4: w = m.a(.28, .5); f = m.a(0, 6); c = m.uno(['#cfc4a8', '#7a4a42', '#5c6b70', '#b9a67c', '#8c8f74']); m.manto(lambda U, V: (x + U * w, .28 * (V - .5) * 2 + .03 * np.sin(U * 9 + f), 1.24 - np.abs(V - .5) * 1.1 + .02 * np.sin(U * 12 + f)), 12, 14, 'tejido', c, orienta=None); x += w + m.a(.06, .16)
def colmena(m): m.caja(-.22, -.22, 0, .44, .44, .16, col=VIEJA); [m.torno(0, 0, .16 + i * .07, [(.2 * cos(i * .24), 0), (.22 * cos(i * .24), .035), (.2 * cos(i * .24 + .1), .075)], 'paja', '#b8964e', 18, False) for i in range(6)]; bola_en(m, 0, 0, .57, .05, '#a5843f', 'paja')
def carretilla(m):
    for i in range(4): m.tabla(-.4, -.26 + i * .13, .28, .8, .12, .04, VIEJA, .7)
    for s in (-1, 1): m.caja(-.4, s * .27 - .02, .3, .8, .04, .18, col='#75593f'); m.viga((-.95, s * .24, .36), (.62, s * .12, .2), .055); m.viga((-.3, s * .2, 0), (-.3, s * .2, .3), .05)
    m.caja(.38, -.27, .3, .04, .54, .18, col='#75593f')
    with m.en(.62, 0, .18, 0, gx=90): m.torno(0, 0, -.03, [(.18, 0), (.18, .06), (.01, .062)], 'madera', '#5d432f', 16, False)
    with m.en(-.02, 0, .32): carbon(m, .25) if m.r.random() < .3 else paja(m, .3, 80, .14)
def cartel(m): m.tronco((0, 0, 0), (0, 0, 1.3), .05); [m.caja(-.1 if s > 0 else -.62, -.13 + d, z, .72, .2, .04, col='#8d6c4a') for s, z, d in ((1, 1.2, 0), (-1, 1.05, -.2))]
def huesos(m): 
    for _ in range(6):
        with m.en(m.a(-.25, .25), m.a(-.25, .25), .03, m.a(0, 360)): m.tronco((0, 0, 0), (m.a(.12, .24), 0, 0), .014, col='#d9ceb4'); bola_en(m, 0, 0, 0, .022, '#d9ceb4', 'liso')
def revuelto(m, zona, ocupa, n, cosas, hueco=.3):
    """Reparte trastos en un rectángulo sin pisar lo que ya hay."""
    x0, y0, x1, y1 = zona; P = list(ocupa)
    for _ in range(n * 12):
        if n <= 0: break
        x, y = m.a(x0, x1), m.a(y0, y1); borde = min(x - x0, x1 - x, y - y0, y1 - y)
        if m.r.random() < borde * 1.3 or any(hypot(x - a, y - b) < d + hueco * .5 for a, b, d in P): continue
        P.append((x, y, .16)); n -= 1
        with m.en(x, y, 0, m.a(0, 360)): m.uno(cosas)(m)
MENUDO = [jarra, botella, papel, libro, tarro, cubo, lambda m: saco(m, .7), cesta, lambda m: cesta(m, ['#a83c2a', '#c98a3a', '#7d8a3a']), petate_atado, lambda m: caja(m, .32, .28, .25), lambda m: barril(m, .15, .38), lambda m: rollo(m, .13), lambda m: arma(m, 'martillo'), huesos, taburete]

# ------------------------------------------------------------------------------------------ cabañas
def cabana(m, salas, puertas, grosor=.2, alto=1.15, suelo_='#94714c'):
    """Muros de troncos cortados a media altura. salas: [x, y, w, h, 'madera'|'piedra']; puertas: [(x, y, 'h'|'v', ancho)]."""
    for x, y, w, h, *s in salas:
        if s and s[0] == 'piedra':
            m.caja(x, y, .0, w, h, .06, 'liso', '#2c2826', 0); q = y
            while q < y + h - .05:
                H = min(m.a(.24, .36), y + h - q); p = x
                while p < x + w - .05: L = min(m.a(.28, .5), x + w - p); L = x + w - p if x + w - p - L < .16 else L; m.caja(p + .01, q + .01, .04 + m.a(0, .015), L - .02, H - .02, .06, 'piedra', m.uno(PIEDRA), .018, .01, .14); p += L
                q += H
        else: entablado(m, x, y, w, h, .07, .185, suelo_, .3, rotas=.02)
    muros = {}
    for x, y, w, h, *_ in salas:
        for o, c, a, b in (('h', y, x, x + w), ('h', y + h, x, x + w), ('v', x, y, y + h), ('v', x + w, y, y + h)): muros.setdefault((o, round(c, 2)), []).append((a, b))
    for (o, c), T in muros.items():
        T.sort(); J = [list(T[0])]
        for a, b in T[1:]: 
            if a <= J[-1][1] + .01: J[-1][1] = max(J[-1][1], b)
            else: J.append([a, b])
        for a, b in J:
            cortes = sorted((p - an / 2, p + an / 2) for p, an in ((px if o == 'h' else py, an) for px, py, oo, an in puertas if oo == o and abs((py if o == 'h' else px) - c) < .05) if a < p < b); q = a; tr = []
            for u, v in cortes: tr.append((q, u)); q = v
            tr.append((q, b)); n = int(alto / (grosor * .86)); des = 0 if o == 'h' else grosor * .43
            for u, v in tr:
                if v - u < .05: continue
                U, V = (u - .2 if u == a else u), (v + .2 if v == b else v)
                for k in range(n + 1): z = .08 + des + k * grosor * .86; R = grosor / 2 * m.a(.94, 1.06); w = m.a(-.03, .03); m.tronco((U + w, c, z) if o == 'h' else (c, U + w, z), (V + w, c, z) if o == 'h' else (c, V + w, z), R, col=m.uno(['#7a5a3f', '#6c4f38', '#86654a']), corte='#c8a676')
            for u, v in cortes:
                for e in (u, v): P = (e, c) if o == 'h' else (c, e); m.viga((*P, 0), (*P, alto + .12), .15, .2 if o == 'h' else .2, col='#5a402c')
                if v - u > 1.5: continue
                with m.en(*((u + .05, c, .1) if o == 'h' else (c, u + .05, .1)), (m.a(55, 80) if o == 'h' else m.a(150, 170))): [m.caja(i * (v - u - .1) / 4, -.03, 0, (v - u - .1) / 4 - .01, .055, alto - .1, col='#75502f') for i in range(4)]; [m.caja(.02, -.045, z, (v - u - .1) * .9, .085, .06, 'metal', '#37343a') for z in (.2, .75)]
def tejado(m, x, y, w, h, z=1.35, subida=1.6, alero=.38, tipo='tablilla', chimenea=None):
    """Dos aguas con la cumbrera a lo largo de x. Cada tablilla (o brizna) es una pieza."""
    W, Hm = w + 2 * alero, h / 2 + alero; L = hypot(Hm, subida); inc = degrees(atan2(subida, Hm)); cx, cy = x + w / 2, y + h / 2
    for s in (0, 180):
        with m.en(cx, cy, z + subida, s, gx=0):
            with m.en(0, 0, 0, 0, gx=inc):  # plano local: y = −distancia a la cumbrera
                m.caja(-W / 2 + .03, -L, -.07, W - .06, L, .05, 'liso', '#2c1f18' if tipo == 'tablilla' else '#7a6233', 0)
                if tipo == 'tablilla':
                    n = int(L / .27)
                    for i in range(n + 1):
                        d = L - i * L / n; q = -W / 2 - m.a(0, .1); tono = m.uno(['#6e5b4a', '#64513f', '#775f49'])
                        while q < W / 2: a = m.a(.15, .27); musgo = m.r.random() < .07; m.caja(q, -d - m.a(0, .05), -.02 + m.a(0, .012), min(a, W / 2 - q + .06) - .012, .42, .035, 'madera', '#66693f' if musgo else m.uno([tono, '#7b6a58', '#5b4738']), .008, .008, .16); q += a
                else:
                    for i in range(int(W * L * 420)):
                        d = m.r.uniform(.0, 1) * L; X = m.a(-W / 2, W / 2); l = m.a(.35, .6); cap = np.floor(d / (L / 5)) * .012
                        with m.en(X, -d, .02 + m.a(0, .05) + ((d * 5 / L) % 1) * .035, -90 + m.a(-9, 9), gy=m.a(-2, 3)): m.pon([(0, 0, 0), (l, -.008, 0), (l, .012, 0), (0, .016, .006)], np.array([[0, 1, 2, 3]]), 'paja', m.uno(['#a38a55', '#917a48', '#b39a66', '#84703f', '#9b8455']), orienta='arriba', var=.15)
                    for d in (.35, L - .3): m.tronco((-W / 2, -d, .09), (W / 2, -d, .09), .035)
                    for X in np.linspace(-W / 2 + .3, W / 2 - .3, int(W / .9)): m.tronco((X, .05, .1), (X + m.a(-.1, .1), -L * .95, .1), .03)
    m.viga((cx - W / 2 - .1, cy, z + subida + .05), (cx + W / 2 + .1, cy, z + subida + .05), .16, .12, col='#5d452f')
    for X in (cx - W / 2, cx + W / 2):
        for s in (-1, 1): m.viga((X, cy + s * (Hm + .05), z - .04), (X, cy - s * .12, z + subida + .16), .1, .13, col='#6b4e35')
        with m.en(X, cy): m.pon([(0, -h / 2, z - .1), (0, h / 2, z - .1), (0, 0, z + subida - .1)], np.array([[0, 1, 2]]), 'madera', OSCURA, orienta=None)
    if chimenea:
        for k in range(14):
            for i in range(3):
                for j in range(3):
                    if i == j == 1: continue
                    with m.en(chimenea[0] - .26 + i * .26, chimenea[1] - .22 + j * .22, z + k * .17, m.a(-6, 6)): m.caja(-.13, -.11, 0, .26, .22, .165, 'piedra', m.uno(['#66645f', '#58585a', '#736e66']), .028, .012, .16)
        m.caja(chimenea[0] - .1, chimenea[1] - .1, z + 2.3, .2, .2, .02, 'liso', '#0c0a0a', 0)

# ------------------------------------------------------------------------------------------ naturaleza
_rocas = []
def _forma(r):
    """Poliedro tallado: una caja cortada por planos al azar, con caras planas y grandes."""
    n = r.normal(size=(15, 3)); n /= np.linalg.norm(n, axis=1, keepdims=True); d = r.uniform(.62, 1.02, 15); n = np.vstack([n, np.eye(3), -np.eye(3)]); d = np.concatenate([d, np.full(6, 1.)]); p = HalfspaceIntersection(np.hstack([n, -d[:, None]]), np.zeros(3)).intersections; p = np.unique(np.round(p, 4), axis=0); return p, ConvexHull(p).simplices
def roca(m, e=.5, col=None, aplasta=.8, largo=1.):
    if not _rocas: r = np.random.default_rng(77); _rocas.extend(_forma(r) for _ in range(46))
    p, c = m.uno(_rocas); g = m.a(0, 6.28); R = np.array([[cos(g), -sin(g), 0], [sin(g), cos(g), 0], [0, 0, 1]]); m.pon((p * [1, largo, 1] @ R.T) * [e, e, e * aplasta], c, 'roca', col or m.uno(['#8d9296', '#7f858b', '#9a9b99', '#767b82', '#8a867f']), var=.12)
def copa(m, r=1.0, h=1.3, col='#55682f', densidad=1.):
    """Copa de hojas: racimos redondos cubiertos de hojas orientadas hacia fuera."""
    m.tronco((0, 0, -.2), (0, 0, h), r * .11, col='#4c3829'); rac = [(0, 0, h + r * .55, r * .62)] + [(cos(a) * r * d, sin(a) * r * d, h + r * m.a(.05, .4), r * m.a(.36, .5)) for a, d in zip(np.arange(9) * 2 * pi / 9 + m.r.uniform(-.25, .25, 9), m.r.uniform(.5, .74, 9))]
    for x, y, z, R in rac: hojas(m, x, y, z, R, col, int(300 * R * R / .2 * densidad))
def hojas(m, x, y, z, R, col, n, t=.1):
    """Un racimo: bola oscura y n hojas en una sola malla."""
    k = np.linspace(-1.2, 1.57, 6); m.torno(x, y, z, [(max(.004, cos(a) * R * .88), sin(a) * R * .8) for a in k], 'hoja', tuple(np.array([int(col[i:i + 2], 16) / 255 for i in (1, 3, 5)]) * .5), 12, ruido=.06)
    d = m.r.normal(size=(n, 3)); d[:, 2] = np.abs(d[:, 2]) - .25; d /= np.linalg.norm(d, axis=1, keepdims=True); c = d * R * m.r.uniform(.86, 1.06, (n, 1)) * [1, 1, .92] + [x, y, z]; u = np.cross(d + m.r.normal(0, .35, (n, 3)), m.r.normal(size=(n, 3))); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(d + m.r.normal(0, .3, (n, 3)), u); w /= np.linalg.norm(w, axis=1, keepdims=True); s = t * m.r.uniform(.7, 1.35, (n, 1)); P = np.stack([c - u * s, c + w * s * .55, c + u * s, c - w * s * .55], 1).reshape(-1, 3); tono = np.repeat(lin(col) * (m.r.uniform(.62, 1.45, (n, 1)) * (.72 + .5 * np.clip(d[:, 2:3], 0, 1))) * m.r.uniform(.88, 1.12, (n, 3)), 4, 0); m.pon(P, np.arange(n * 4).reshape(-1, 4), 'hoja', tono, orienta=None)
def pino(m, r=.9, h=2.6, col='#3f5735'):
    m.tronco((0, 0, -.2), (0, 0, h), .1, .6, col='#4a3628', corte='#4a3628')
    for k in range(7):
        q = k / 7; R = r * (1 - q) ** .8; z = .5 + q * (h - .7); n = int(13 - q * 6)
        for i in range(n):
            a = (i + (k % 2) * .5) / n * 2 * pi + m.a(-.1, .1); L = R * m.a(.85, 1.1)
            with m.en(0, 0, z, degrees(a), gy=16):
                nh = 13; x = np.linspace(.12, 1, nh) * L; an = .2 * (1 - x / L * .72) * (1 + .35 * m.r.random(nh)); P, F = [], []
                for X, A in zip(x, an): 
                    for s in (-1, 1): b = len(P); P += [(X - .03, 0, .02), (X + .07, s * A, -.03), (X + .11, 0, .02)]; F.append([b, b + 1, b + 2])
                m.pon(P, np.array(F), 'hoja', col, orienta='arriba', var=.2)
def mata(m, r=.3, col='#5f7236', n=90): hojas(m, 0, 0, r * .35, r, col, n, .075)
def helecho(m, r=.4, col='#5c7a3a'):
    for a in np.arange(7) * 360 / 7 + m.a(0, 50):
        with m.en(0, 0, .03, a + m.a(-10, 10), gy=-16):
            P, F = [], []
            for i in range(9):
                t = i / 9; 
                for s in (-1, 1): b = len(P); P += [(r * t, 0, 0), (r * (t + .16), s * r * .25 * (1 - t) ** .7, -.06 * t), (r * (t + .1), 0, 0)]; F.append([b, b + 1, b + 2])
            m.pon(P, np.array(F), 'hoja', col, orienta='arriba')
def hierbas(m, xs, ys, zs, cols, alto=.13):
    """Miles de matas de hierba en una sola malla: 6 briznas por mata."""
    n = len(xs); k = 6; c = np.repeat(np.stack([xs, ys, zs], 1), k, 0); a = m.r.uniform(0, 6.28, n * k); L = m.r.uniform(.45, 1.3, n * k) * alto; d = np.stack([np.cos(a), np.sin(a)], 1); w = np.stack([-d[:, 1], d[:, 0]], 1) * .014; b = c[:, :2] + d * .02; p = np.zeros((n * k, 3, 3)); p[:, 0, :2] = b - w; p[:, 1, :2] = b + w; p[:, 2, :2] = b + d * L[:, None] * .75; p[:, 0, 2] = p[:, 1, 2] = c[:, 2] - .01; p[:, 2, 2] = c[:, 2] + L * .8; col = np.repeat(np.repeat(cols, k, 0) * m.r.uniform(.7, 1.3, (n * k, 1)), 3, 0); m.pon(p.reshape(-1, 3), np.arange(n * k * 3).reshape(-1, 3), 'hoja', col, orienta=None, var=0)
def flores(m, n=7):
    c = m.uno(['#d9c9a0', '#c9a23f', '#b05a4a', '#8a7aa8'])
    for _ in range(n): x, y = m.r.normal(0, .15, 2); m.cuerda([(x, y, 0), (x, y, .06), (x, y, .12)], .006, '#5c7a3a', 4); m.torno(x, y, .12, [(.035, .01), (.02, .0), (.003, .012)], 'hoja', c, 6, False)
from malla import lin  # noqa: E402
