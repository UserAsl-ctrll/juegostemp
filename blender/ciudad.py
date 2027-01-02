"""«Puerto Salvia»: ciudad amurallada entre el mar y la montaña. 48 × 60 unidades de 10 m (480 × 600 m), origen abajo a la izquierda.
Aquí están el trazado, los barrios, los lugares con su número y los rótulos. Las casas se reparten solas a lo largo de las calles."""
from math import atan2, cos, degrees, hypot, pi, sin
import cv2, numpy as np
import piezas as p0
import piezas_ciudad as p
from malla import Malla, lin
from suelo import M, Suelo, curva, paso, ruido

ANCHO, ALTO, SOMBRA = 48, 60, .45
TRAZOS = (('contorno', 3.3, True, False, .95), ('aristas', 1.4, False, True, .62))
COSTA = [(6, 64), (8.6, 56), (6.8, 50.5), (7.2, 45), (8.4, 40), (9.8, 36.4), (11.6, 33.6), (11.5, 30.4), (11.3, 27), (11.2, 23.4), (9.2, 20.6), (8.3, 17), (10, 12.5), (14.4, 8), (18.4, 3.6), (20, -4)]
RIO = [(30, 64), (31, 57), (33.3, 51), (32.4, 45.5), (28.6, 40.3), (24, 36.1), (18, 33.4), (13, 32), (6, 31.8)]
MUROS = [[(7.5, 46.6), (11.3, 51), (19.2, 54), (26.5, 53.6), (31.7, 51.7)], [(34.9, 50.3), (38.8, 46), (41, 40), (41.6, 33.5), (41, 28), (38.5, 22.8), (33, 18.2), (26, 15.5), (18.5, 14.9), (12, 17), (9.4, 20.3)]]
PUERTAS = [(19.2, 54, 10), (41.6, 33.5, -90), (26, 15.5, 8)]
CALLES = [  # (ancho, puntos)
    (.72, [(27, -4), (25.6, 4), (26.8, 10), (26, 15.5), (25.6, 19), (25.5, 23), (25, 27.5), (24.6, 31.5), (24.3, 34.2)]), (.72, [(23.8, 37.9), (22.6, 41), (21.6, 45), (20.6, 49.5), (19.2, 54), (17.4, 56.4), (14.5, 57.2)]), (.72, [(12.2, 27), (16, 27.4), (20, 27.6), (25, 27.5), (30, 28.6), (35, 31), (41.6, 33.5), (46, 34.6), (52, 34)]),
    (.42, [(22.7, 40.6), (18, 40.7), (14, 42), (12.2, 45.4), (13.6, 49.3), (18, 50.6), (20.5, 49.6)]), (.42, [(21.8, 44), (26, 43.6), (29.2, 44.2), (30.6, 47.2), (28.6, 50.4), (23.5, 51.1), (20.4, 50.2)]), (.38, [(12.3, 45), (10, 41), (11.5, 37.2), (16, 36.6), (23.7, 38.2)]), (.34, [(26, 43.6), (26.5, 40.6), (23.7, 38.3)]), (.34, [(14, 42), (13.6, 39.4), (13.8, 36.8)]), (.34, [(18, 40.7), (19.9, 38.9), (20.2, 37.2)]), (.3, [(18.1, 40.8), (20.3, 42.6), (21.9, 43.6)]),
    (.4, [(24.5, 33.6), (29.3, 37.4), (32.7, 41.3), (34.8, 43)]), (.4, [(34.6, 43.0), (33.6, 43.3)]), (.4, [(30.2, 44.3), (29.2, 44.2)]), (.4, [(30, 28.6), (30.6, 33), (29.3, 37.4)]), (.4, [(30.6, 33), (35.5, 35.4), (40, 37.6)]), (.46, [(35, 31), (35.5, 35.4), (35.1, 40), (36.4, 44.4), (35.8, 47.4)]), (.32, [(35.1, 40), (37.6, 40.6), (39.8, 41)]), (.32, [(32.6, 37.1), (35.2, 38.6)]), (.32, [(38, 32.2), (38.3, 36.8), (37.6, 40.6)]), (.3, [(33, 30), (33.4, 34.4)]), (.3, [(32.9, 34.3), (32.6, 37.1), (31.4, 39.6)]), (.32, [(36.4, 44.4), (38.2, 44.9)]),
    (.42, [(35, 31), (36.5, 27.2), (35, 24), (30.5, 24.6), (25.5, 23.4)]), (.34, [(38, 32.2), (39.3, 28.6), (37, 25.4), (35, 24)]), (.3, [(33, 30), (33.2, 26.8), (32.9, 24.4)]), (.3, [(36.3, 28.2), (39.3, 28.6)]), (.4, [(30, 28.6), (30.6, 24.6), (30, 20.6), (25.7, 19.2)]), (.34, [(30, 20.6), (33.5, 20.8), (35, 24)]), (.28, [(27.8, 19.8), (28, 18.2)]),
    (.38, [(20, 27.6), (19.7, 31.2), (24.6, 32)]), (.38, [(20, 27.6), (20.2, 23.8), (25.5, 23.4)]), (.38, [(16, 27.4), (15.7, 30.6), (19.7, 31.2)]), (.3, [(22.5, 27.6), (22.4, 31.6)]), (.3, [(22.8, 27.5), (22.9, 23.6)]), (.3, [(27.6, 28), (27.5, 32.2), (25, 33.8)]), (.3, [(27.9, 27.9), (28, 24)]), (.3, [(27.5, 30.6), (30.3, 31)]), (.3, [(17.9, 27.5), (17.9, 24)]), (.5, [(12.4, 23.2), (12.5, 27), (12.7, 30.6)]),
    (.3, [(25.6, 20), (21.5, 20.3), (18.6, 19.6), (13.6, 19.4), (12.4, 23.2)]), (.3, [(18.6, 19.6), (18.5, 22), (17.9, 24), (20.2, 23.8)]), (.26, [(21.5, 20.3), (22.8, 17.4), (25.6, 17.6)]), (.26, [(18.6, 19.6), (17.6, 16.8), (13.6, 17.9), (13.6, 19.4)]),
    (.5, [(26.8, 10), (33, 8.4), (39.5, 11.5), (43, 18), (42.8, 26), (43.8, 34.1)]), (.4, [(25.6, 4), (21.5, 6), (18, 11), (15, 13), (12.4, 14)]), (.36, [(33, 8.4), (33.6, 3), (36, -3)]), (.36, [(46, 34.6), (45, 38), (46.2, 43), (52, 44)]), (.34, [(17.4, 56.4), (20, 57), (23.4, 56)])]
PLAZAS = [(25, 27.5, 2.3, 1.75), (36.8, 33.9, .9, .8), (26, 45.1, 2.2, .9), (16.9, 43.4, 1.3, .7), (28.8, 21.9, .7, .6)]
PARQUE = [(12.9, 18.6), (15, 16.6), (18.5, 15.7), (25, 16.4), (24.9, 22.3), (20.6, 22.9), (17.4, 23.4), (13.4, 23.5)]
ESTANQUES = [(21.0, 18.5, 1.25, .8)]
MONTES = [[(8.5, 64), (9.2, 59.4), (13, 59.1), (17, 58.9), (20.5, 58.2), (24, 57.6), (28.2, 57), (28, 64)], [(33.4, 64), (34, 57.5), (36.8, 53), (40.4, 49.4), (44.2, 46.8), (52, 45.4), (52, 64)]]
MINA = (14.2, 57.3, 4.2, 2.1)
CAMPOS = [  # x, y, largo, ancho, giro, cultivo
    (45.6, 28.3, 4.2, 5.8, 0, 'vid'), (46.6, 39.6, 3.2, 4.6, 8, 'vid'), (45.9, 21.6, 4.2, 4.6, -4, 'trigo'), (21.6, 11.3, 5.2, 3.4, -14, 'surcos'), (22.1, 2.0, 4.6, 3.4, 12, 'trigo'), (30.6, 12.9, 4.8, 3.0, 24, 'trigo'), (30.2, 4.6, 4.2, 5.2, 4, 'surcos'), (36.4, 15.6, 4.6, 3.4, 34, 'huerta'), (38.8, 6.0, 6.2, 4.6, 14, 'trigo'), (45.4, 11.6, 3.6, 6.4, 18, 'surcos'), (42.6, 2.0, 7, 3.4, 6, 'barbecho'), (40.6, 20.0, 2.2, 3.4, 20, 'huerta'), (16.2, 11.6, 3.4, 2.4, 38, 'huerta')]
BARRIOS = {'alta': [(20, 47), (13, 40), (28, 46), (24, 41)], 'mercante': [(24, 28), (20, 25.5), (28, 31), (28, 26)], 'vieja': [(34, 35), (37, 42), (37, 29), (33, 28)], 'mediana': [(31, 20.5), (28, 20), (35, 22.5)], 'puerto': [(13.6, 28), (14, 25)]}

ROTULOS = [  # español, inglés, x, y, giro, tamaño (1 = barrio)
    ('Ciudad Alta', 'Upper City', 17.6, 42.2, 0, 1), ('Distrito Mercante', 'Merchant District', 21.9, 29.2, 0, 1), ('Casco Viejo', 'Old Town', 35.6, 36.9, 0, 1), ('Distrito Mediano', 'Halfling District', 31.1, 19.4, 20, .86), ('Jardines', 'Gardens', 20.0, 21.6, 0, .9), ('Minas', 'Mines', 14.4, 54.9, 0, .9), ('Puerto', 'Harbour', 4.6, 28.1, 0, 1),
    ('Río Salvia', 'Sage River', 29.5, 41.4, 53, .6), ('Mar de las Gaviotas', 'Gull Sea', 3.7, 38.5, 78, .9), ('Montes de Ceniza', 'Ashen Hills', 41.3, 50.9, -33, .8), ('Viñedo de Olmeda', 'Olmeda Vineyard', 43.9, 24.9, 0, .6), ('Granja de Brezo', 'Heather Farm', 21.4, 8.9, 0, .6), ('Camino Real', "King's Road", 27.6, 6.6, 78, .5)]
LUGARES = [  # grupo, español, inglés, x, y
    ('alta', 'Palacio del Gobernador', "Governor's Palace", 16.3, 46.9), ('alta', 'Catedral del Alba', 'Cathedral of Dawn', 25.2, 47.5), ('alta', 'Torre del Astrónomo', "Astronomer's Tower", 9.5, 42.5), ('alta', 'Teatro de Piedra', 'Stone Theatre', 24.45, 41.8), ('alta', 'Academia de Mapas', 'Academy of Maps', 17.0, 38.6),
    ('mercante', 'Plaza del Mercado', 'Market Square', 25, 26.55), ('mercante', 'Lonja de los Gremios', 'Guildhall', 29.2, 26.2), ('mercante', 'Posada El Grifo Dormido', 'The Sleeping Griffin Inn', 21.5, 25.5), ('mercante', 'Casa de Cambio', 'Exchange House', 23.55, 30.1), ('mercante', 'Puente de los Cuatro Ojos', 'Four-Arch Bridge', 24.05, 36.05),
    ('vieja', 'Torre de la Campana', 'Bell Tower', 31.7, 35.4), ('vieja', 'Cuartel de la Guardia', 'Watch Barracks', 39.5, 34.9), ('vieja', 'Pozo Viejo', 'The Old Well', 36.1, 33.3), ('vieja', 'Templo Olvidado', 'Forgotten Temple', 37.5, 41.5),
    ('mediana', 'Colina del Tejón', 'Badger Hill', 32.3, 22.8), ('mediana', 'Horno de la Abuela', "Granny's Bakery", 28.1, 22.9), ('mediana', 'Molino de Viento', 'Windmill', 35.0, 23.0),
    ('jardines', 'Laberinto de Seto', 'Hedge Maze', 15.7, 21.5), ('jardines', 'Estanque de los Sauces', 'Willow Pond', 21.0, 18.5),
    ('puerto', 'Lonja de Pescado', 'Fish Market', 14.15, 29.1), ('puerto', 'Astilleros', 'Shipyard', 11.9, 22.0), ('puerto', 'Faro Viejo', 'Old Lighthouse', 4.0, 22.2),
    ('fuera', 'Mina de Plata', 'Silver Mine', 14.3, 57.9), ('fuera', 'Bodega Olmeda', 'Olmeda Winery', 45.1, 32.6)]
GRUPOS = {'alta': ('Ciudad Alta', 'Upper City'), 'mercante': ('Distrito Mercante', 'Merchant District'), 'vieja': ('Casco Viejo', 'Old Town'), 'mediana': ('Distrito Mediano', 'Halfling District'), 'jardines': ('Jardines', 'Gardens'), 'puerto': ('Puerto', 'Harbour'), 'fuera': ('Extramuros', 'Beyond the Walls')}
TITULO = ('Puerto Salvia', 'Sage Haven', 'Ciudad libre entre el mar y la montaña', 'A free city between sea and mountain')

class SueloCiudad(Suelo):
    PX, AN, AL = 64, ANCHO + 2, ALTO + 2
    def __init__(s, semilla=1):
        s.r = r = np.random.default_rng(semilla); H, W = s.AL * s.PX, s.AN * s.PX; s.forma = (H, W); k = 4; h, w = H // k, W // k; q = s.PX / k
        from scipy.ndimage import distance_transform_edt as edt
        a = lambda L: np.round((np.asarray(L, float) + M) * q * 16).astype('i4'); li = lambda: np.zeros((h, w), 'u1'); dist = lambda m: (edt(m == 0) - edt(m)).astype('f4') / q; gr = lambda m: cv2.resize(m.astype('f4'), (W, H), interpolation=cv2.INTER_CUBIC)
        def elipses(m, L): [cv2.ellipse(m, (int((x + M) * q), int((y + M) * q)), (int(rx * q), int(ry * q)), 0, 0, 360, 1, -1) for x, y, rx, ry in L]; return m
        n1, n2 = ruido(r, (h, w), 2.5 * q, 5) - .5, ruido(r, (h, w), .5 * q, 4) - .5; Y, X = np.mgrid[0:h, 0:w].astype('f4') / q - M; manso = 1 - .88 * np.exp(-(((X - 11.3) / 2.5) ** 2 + ((Y - 27) / 5) ** 4))
        mar = li(); cv2.fillPoly(mar, [a(np.vstack([[(-4, 64)], curva(COSTA), [(-4, -4)]]))], 1, shift=4); cv2.polylines(mar, [a(curva(RIO))], False, 1, int(1.95 * q), shift=4); elipses(mar, ESTANQUES)
        ca = li(); [cv2.polylines(ca, [a(curva(P))], False, 1, max(1, round(an * q)), shift=4) for an, P in CALLES]; pl = elipses(li(), PLAZAS); ci = li(); cv2.fillPoly(ci, [a([*MUROS[0], *MUROS[1], (11.2, 24), (11.6, 32), (8.8, 39)])], 1, shift=4); mo = li(); [cv2.fillPoly(mo, [a(P)], 1, shift=4) for P in MONTES]; mi = elipses(li(), [MINA]); pa = li(); cv2.fillPoly(pa, [a(PARQUE)], 1, shift=4)
        s.da = gr(dist(mar) + (n1 * 1.1 + n2 * .3) * manso); s.dc = gr(dist(ca | pl) + n2 * .12); s.dp = gr(dist(pl)); s.dci = gr(dist(ci)); s.dv = gr(-dist(mo) + n1 * 1.6); s.dm = gr(dist(mi) + n1 * .9); s.dpa = gr(dist(pa)); X, Y = gr(X), gr(Y); n3 = ruido(r, (H, W), 2.2 * s.PX, 5) - .5
        d = np.maximum(s.dv, 0) * (1 - paso(.4, -.5, s.dm)); colina = .7 * np.exp(-(((X - 18) / 7) ** 2 + ((Y - 47.5) / 4.2) ** 2)); s.h = (colina + .8 * paso(0, .6, d) + .9 * paso(1.3, 2.1, d + n3 * 1.5) + 1.1 * paso(3, 4.2, d + n3 * 2) + d * .22 + n3 * .3 * paso(0, 1, d)) * paso(.05, .8, s.da) - .4 * paso(.1, -.3, s.da)
        s.cota = colina * 1.6 + d * .55 + (ruido(r, (H, W), 9 * s.PX, 3) - .5) * 2.6 + .9 * paso(0, 7, s.da); s.XY = X, Y; s.pinta()

    def pinta(s):
        r, (H, W) = s.r, s.forma; rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], 'f4'); liso = lambda c: np.broadcast_to(rgb(c), (H, W, 3)); mez = lambda a, b, k: a + (b - a) * (k[..., None] if isinstance(k, np.ndarray) else k); n = [ruido(r, (H, W), t * s.PX, 5) for t in (7, 1.6, .3)]; X, Y = s.XY
        g = mez(liso('#8fa466'), liso('#a9b67c'), paso(.3, .7, n[0])); g = mez(g, liso('#748c52'), paso(.45, .75, n[1]) * .8); g = mez(g, liso('#a89f7c'), paso(.15, -.6, s.dci) * paso(0, 1, s.dpa) * .45); s.denso = paso(.25, .55, np.maximum(np.exp(-((X - 35.5) / 6.5) ** 2 - ((Y - 34.5) / 9) ** 2), np.exp(-((X - 23) / 8.5) ** 4 - ((Y - 28.5) / 4.2) ** 4))) * paso(.0, -.5, s.dci) * paso(.2, .9, s.dpa) * paso(.3, .9, s.da); g = mez(g, s.adoquines(rgb) * np.array([.80, .79, .80], 'f4'), s.denso * (.72 + .28 * n[1])); g = mez(g, liso('#93a46a'), paso(.1, -.2, s.dpa) * .75); g = np.ascontiguousarray(g * (.94 + .12 * n[2][..., None])); rel = np.full((H, W), .5, 'f4')
        for c in CAMPOS: s.campo(g, rel, c, n)
        x, y = r.integers(0, W, 30000), r.integers(0, H, 30000)  # matas a plumilla: dos o tres trazos cortos
        for X0, Y0 in zip(x, y):
            if n[1][Y0, X0] < .47 or s.dc[Y0, X0] < .25 or s.campos_[Y0, X0]: continue
            c = tuple(map(float, g[Y0, X0] * r.uniform(.62, .84)))
            for k in range(3): cv2.line(g, (int(X0 + k * 3), int(Y0)), (int(X0 + k * 3 + (k - 1) * 2), int(Y0 + r.uniform(4, 8))), c, 1, cv2.LINE_AA)
        # curvas de nivel: línea fina en sepia, una de cada cinco más marcada
        gy, gx = np.gradient(cv2.GaussianBlur(s.cota, (0, 0), 8)); pend = np.hypot(gx, gy) + 1e-5; f = s.cota * 2.4; cur = np.abs(f - np.round(f)) / (pend * 2.4); q5 = (np.round(f) % 5 == 0); k = paso(2.3, .7, cur) * np.where(q5, .85, .58) * paso(.002, .0035, pend * 2.4) * (.55 + .9 * n[1]) * paso(.0, .5, s.dci) * ~s.campos_ * 1.25; g = mez(g, liso('#4e4028'), np.clip(k, 0, .9))
        # mina: tierra ocre en bancales
        q = paso(.2, -.3, s.dm); oc = mez(liso('#c6ad78'), liso('#a98e60'), paso(.35, .7, n[1])) * (.9 + .2 * n[2][..., None]); oc = oc * (1 - .25 * paso(.35, .5, np.abs(((s.dm + n[1] * .4) * 1.5) % 1 - .5)))[..., None]; g = mez(g, oc, q)
        # calles de tierra clara con borde a tinta; plazas empedradas
        q = paso(.05, -.04, s.dc); ti = mez(liso('#d3c5a0'), liso('#beae8a'), paso(.35, .7, n[1])) * (.92 + .16 * n[2][..., None]); em = s.adoquines(rgb); ti = mez(ti, em, np.maximum(paso(.05, -.05, s.dp), paso(.2, -.2, s.dci) * .55)); g = mez(g, ti, q); g = mez(g, liso('#5b4a36'), np.exp(-((s.dc - .03) / .028) ** 2) * (.35 + .5 * n[1]))
        ro = mez(liso('#a7a497'), liso('#87867e'), n[1]) * (.86 + .28 * n[2][..., None]); g = mez(g, ro, paso(-.1, .4, s.dv) * (1 - q) * paso(-.3, .3, s.dm))
        # costa: playa, orilla oscura, agua con líneas de oleaje paralelas
        q = paso(.55, .12, s.da + (n[2] - .5) * .3); g = mez(g, liso('#d6c69c') * (.92 + .16 * n[2][..., None]), q * .85); g = g * (1 - .3 * paso(.2, .0, s.da))[..., None]
        d = -s.da; ag = mez(liso('#a9ccbf'), liso('#7fb0ab'), paso(.05, .7, d)); ag = mez(ag, liso('#54898c'), paso(.6, 2.6, d + (n[1] - .5) * 1.2)); ag = mez(ag, liso('#3f727a'), paso(3, 9, d + (n[0] - .5) * 4)); ag = ag * (.93 + .14 * n[1][..., None]); t = d + (n[1] - .5) * .22 + (n[2] - .5) * .05; esp = np.zeros((H, W), 'f4'); tin = esp.copy()
        for a, b, w, v in ((.05, 0, .05, .95), (.24, .5, .016, .7), (.46, .6, .014, .5), (.75, .7, .013, .35)): esp += v * np.exp(-((t - a) / w) ** 2) * (paso(.36, .5, n[1]) if b else 1); b and np.add(tin, .32 * np.exp(-((t - a - .05) / .014) ** 2) * paso(.4, .55, n[1]), out=tin)
        ol = np.abs(((Y * 1.6 + .25 * np.sin(X * 2.1 + n[0] * 9) + n[1] * .6) % 1) - .5); tin += .28 * paso(.045, .01, ol) * paso(.56, .7, ruido(r, (H, W), 1.1 * s.PX, 3)) * paso(1, 1.8, d); ag = mez(ag, liso('#2f5d63'), np.clip(tin, 0, .6)); ag = mez(ag, liso('#f1f1e2'), np.clip(esp, 0, .95)); s.imagenes = {'tierra': (g, rel), 'agua': (ag, .5 + .3 * esp + .2 * (n[1] - .5))}

    def adoquines(s, rgb):
        """Losas irregulares (celdas de Voronoi sobre una malla movida)."""
        r, (H, W) = s.r, s.forma; c = 8; h, w = H // c + 3, W // c + 3; ox, oy, to = r.uniform(.15, .85, (h, w)).astype('f4'), r.uniform(.15, .85, (h, w)).astype('f4'), r.uniform(.84, 1.1, (h, w)).astype('f4'); y, x = np.mgrid[0:H, 0:W].astype('f4') / c; iy, ix = y.astype('i4') + 1, x.astype('i4') + 1; d1 = np.full((H, W), 9., 'f4'); d2 = d1.copy(); t = d1.copy()
        for j in (-1, 0, 1):
            for i in (-1, 0, 1): a, b = iy + j, ix + i; d = np.hypot(x + 1 - b - ox[a, b], y + 1 - a - oy[a, b]); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); t = np.where(m, to[a, b], t); d1 = np.where(m, d, d1)
        return rgb('#cabf9f') * (t * (.66 + .34 * paso(.05, .2, d2 - d1)))[..., None]

    campos_ = None
    def campo(s, g, rel, c, n):
        x, y, l, w, a, tipo = c; X, Y = s.XY; s.campos_ = np.zeros(s.forma, bool) if s.campos_ is None else s.campos_; t = np.radians(a); R = hypot(l, w) / 2 + .5; i0, i1, j0, j1 = [int(np.clip(v * s.PX, 0, L)) for v, L in ((y + M - R, s.forma[0]), (y + M + R, s.forma[0]), (x + M - R, s.forma[1]), (x + M + R, s.forma[1]))]; z = np.s_[i0:i1, j0:j1]; u, v = (X[z] - x) * np.cos(t) + (Y[z] - y) * np.sin(t), -(X[z] - x) * np.sin(t) + (Y[z] - y) * np.cos(t); e = np.minimum(l / 2 - np.abs(u), w / 2 - np.abs(v)) + (n[1][z] - .5) * .35; e = np.minimum(e, np.minimum(s.dc[z] - .22, s.da[z] - .4)); m = paso(0, .08, e)
        base, surco, sep = {'vid': ('#b9a878', '#8b8a58', .34), 'trigo': ('#d2bd80', '#8d7544', .2), 'surcos': ('#b0946b', '#67523a', .24), 'barbecho': ('#b9ab7e', '#7f7350', .22), 'huerta': ('#a79a6a', '#6f7f45', .26)}[tipo]; rgb = lambda c_: np.array([int(c_[i:i + 2], 16) for i in (1, 3, 5)], 'f4'); comba = .55 * np.cos(u / l * 2.6 + a) + .03 * np.sin(u * 2.3 + v); o_ = np.abs(((v + comba) / sep + (n[1][z] - .5) * .22) % 1 - .5); f = paso(.12, .42, o_) if tipo in ('vid', 'huerta') else .5 * paso(.05, .3, o_) + .9 * paso(.34, .46, o_) * paso(.28, .5, n[1][z]); col = rgb(base) + (rgb(surco) - rgb(base)) * f[..., None]; col = col * (.88 + .24 * n[1][z])[..., None]; g[z] += (col - g[z]) * m[..., None]; g[z] *= (1 - .35 * np.exp(-((e - .02) / .03) ** 2))[..., None]; rel[z] += m * (.25 - .5 * f); s.campos_[z] |= e > 0

def crea(semilla=11):
    m = Malla(semilla); S = SueloCiudad(semilla); z, r = S.z, m.r; Q = 16; oc = np.zeros((S.AL * Q, S.AN * Q), 'u1'); ch = lambda a: cv2.resize(a, oc.shape[::-1], interpolation=cv2.INTER_AREA)
    oc[(ch(S.da) < .38) | (ch(S.dc) < .03)] = 1; muro = np.zeros_like(oc); [cv2.polylines(muro, [((np.array(P) + M) * Q).astype('i4')], False, 1, int(1.15 * Q)) for P in MUROS]; oc |= muro; monte = ch(S.dv) > -.2; oc[monte] = 1; oc[ch(S.dm) < .2] = 1; camp = ch(S.campos_.astype('f4')) > .3; dc = ch(S.dc); gy, gx = np.gradient(cv2.GaussianBlur(dc, (0, 0), 5)); dentro = ch(S.dci) < 0; parque = ch(S.dpa) < .1; oc[camp] = 1
    def caja(x, y, w, d, g, holg=0): c, s_ = cos(g * pi / 180), sin(g * pi / 180); return ((np.array([[a * (w / 2 + holg) * c - b * (d / 2 + holg) * s_, a * (w / 2 + holg) * s_ + b * (d / 2 + holg) * c] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]) + (x + M, y + M)) * Q).round().astype('i4')
    def cabe(x, y, w, d, g, marca=True, holg=.05):
        P = caja(x, y, w, d, g); a, b = np.maximum(P.min(0), 0), P.max(0) + 1
        if (P.min(0) < 8).any() or b[0] >= oc.shape[1] - 8 or b[1] >= oc.shape[0] - 8: return False
        t = np.zeros((b[1] - a[1], b[0] - a[0]), 'u1'); cv2.fillPoly(t, [P - a], 1)
        if (oc[a[1]:b[1], a[0]:b[0]] & t).any(): return False
        if marca: cv2.fillPoly(oc, [caja(x, y, w, d, g, holg)], 1)
        return True
    def hito(x, y, w, d, g, f, *a, h=0, **k):
        if not cabe(x, y, w, d, g, False): print(f'  aviso: {f.__name__} en ({x}, {y}) pisa calle, agua u otro edificio')
        cv2.fillPoly(oc, [caja(x, y, w, d, g, .12)], 1)
        with m.en(x, y, z(x, y) + h, g): f(m, *a, **k)

    # --- murallas, puertas y puentes -----------------------------------------------------------------------
    for P in MUROS:
        for a, b in zip(P, P[1:]):
            a, b = np.array(a, float), np.array(b, float); L = hypot(*(b - a)); k = max(1, round(L / 3.4))
            for i in range(k):
                u, v = a + (b - a) * i / k, a + (b - a) * (i + 1) / k
                with m.en(0, 0, z(*((u + v) / 2)) * .9): p.lienzo(m, u, v, .5, 1.1, 1)
                if i:
                    with m.en(*u, z(*u), degrees(atan2(*(b - a)[::-1]))): p.torre(m, .42, 1.45, True)
        for q in P:
            if not any(hypot(q[0] - x, q[1] - y) < .5 for x, y, _ in PUERTAS):
                with m.en(*q, z(*q)): p.torre(m, .62, 1.7)
    for x, y, g in PUERTAS:
        with m.en(x, y, z(x, y), g): p.puerta(m)
    with m.en(33.3, 51.0, .25, -24): m.caja(-1.5, -.22, .55, 3.0, .44, .5, 'piedra', p.SILLAR[0]); p.merlones(m, (-1.5, .17), (1.5, .17), 1.05); [m.viga((x, 0, -.5), (x, 0, .6), .05, mat='metal', col='#55555a') for x in np.arange(-1.1, 1.2, .2)]
    with m.en(24.05, 36.05, .0, 98): p.puente_piedra(m, 3.7)
    with m.en(31.95, 43.8, .02, -14): p.puente_tablas(m, 3.7)

    for x, y, w, d, g in ((24.05, 36.05, 4.9, 1.7, 98), (31.95, 43.8, 4.3, .9, -14)): cv2.fillPoly(oc, [caja(x, y, w, d, g)], 1)

    # --- lugares con número -----------------------------------------------------------------------------------
    hito(16.6, 46.4, 5.3, 4.1, 0, p.palacio); hito(26, 47.4, 4.6, 2.7, 0, p.catedral); hito(9.5, 43.4, 1.5, 1.5, 0, p.cono, .6, 2.0, 1.5, '#4f6c8c', 20); hito(24.45, 41.65, 2.2, 1.95, 0, p.teatro, 1.08); hito(17.0, 38.6, 2.7, 2.1, 6, p.claustro, 2.7, 2.1, .65, .6, p.GRISES[1])
    with m.en(25, 27.5, z(25, 27.5)): p.fuente(m)
    for i in range(20):
        a = i / 20 * 2 * pi + .15; q = (1.15 if i % 2 else 1.6); x, y = 25 + cos(a) * q * 1.2, 27.5 + sin(a) * q * .85
        if abs(x - 25) > .35 and abs(y - 27.5) > .3:
            with m.en(x, y, z(x, y), m.a(-25, 25) + (90 if i % 3 == 0 else 0), 1.25): p.puesto(m)
    hito(29.2, 26.2, 2.4, 1.35, 94, p.casa, 2.4, 1.35, .9, '#7d4636', 'cuatro'); hito(21.5, 25.5, 2.0, 1.9, 0, p.claustro, 2.0, 1.9, .6, .5); hito(23.5, 30.2, 1.25, 1.3, 0, p.casa, 1.25, 1.25, .95, p.GRISES[0], 'cuatro')
    hito(31.7, 35.5, 1.1, 1.1, 20, p.torre, .48, 2.6, True, COBRE_ := '#4f8378'); hito(39.5, 34.9, 1.5, 1.7, 8, p.claustro, 1.5, 1.7, .7, .48, p.PARDAS[1], False); hito(37.5, 42.5, 1.7, 1.7, 0, lambda m: (m.torno(0, 0, -.4, [(.8, 0), (.78, 1.0), (.84, 1.05)], 'piedra', p.SILLAR[1], 20, False), p.cupula(m, .7, .95, '#8d8f86')))
    with m.en(36.8, 33.9, z(36.8, 33.9), 0, .34): p0.pozo(m)
    hito(32.3, 22.6, 2.0, 2.0, 15, p.madriguera, 1.0); hito(28.1, 22.95, 1.4, 1.0, 5, p.casa, 1.4, .95, .5, p.PAJAS[0], 'dos'); hito(35.5, 22.2, .95, .95, 15, p.molino)
    hito(14.15, 29.1, 1.3, 2.2, 0, p.casa, 1.3, 2.2, .6, p.GRISES[3], 'dos'); hito(45.1, 32.6, 1.5, .9, 0, p.casa, 1.5, .9, .5, p.ROJAS[0], 'dos', .7)
    # jardines: laberinto, sauces y parterres
    with m.en(15.7, 21.5, z(15.7, 21.5)):
        for k, h in ((0, .5), (1, -.4), (2, .2)):
            a, b = 1.55 - k * .46, 1.15 - k * .36; p.seto(m, (-a, -b), (h - .2, -b)); p.seto(m, (h + .2, -b), (a, -b)); p.seto(m, (-a, b), (a, b)); p.seto(m, (-a, -b), (-a, b)); p.seto(m, (a, -b), (a, b))
        p.fuente(m, .16)
    cv2.fillPoly(oc, [caja(15.7, 21.5, 3.6, 2.9, 0)], 1)
    for x, y in ((23.5, 21.4), (23.5, 19.2)):
        for k in range(4):
            with m.en(x - .55 + (k % 2) * 1.1, y - .4 + (k // 2) * .8, z(x, y)): [p.hojas(m, m.a(-.36, .36), m.a(-.22, .22), .05, .08, c, 12, .04) for c in [m.uno(['#a8524a', '#c9a24a', '#8a6a90'])] for _ in range(12)]; [p.seto(m, a, b, .06) for a, b in (((-.45, -.3), (.45, -.3)), ((.45, -.3), (.45, .3)), ((.45, .3), (-.45, .3)), ((-.45, .3), (-.45, -.3)))]
        cv2.fillPoly(oc, [caja(x, y, 2.3, 1.7, 0)], 1)
    # puerto: muelle de sillar, espigones, barcos, grúa, astillero y faro
    M_ = [(11.55, 31.1), (11.35, 29), (11.25, 27), (11.2, 25), (11.15, 23.3)]
    for a, b in zip(M_, M_[1:]):
        g = degrees(atan2(b[1] - a[1], b[0] - a[0])); L = hypot(b[0] - a[0], b[1] - a[1])
        with m.en(*a, 0, g): [m.caja(i * L / 5, -.3, -.5, L / 5 - .01, .62, .6, 'piedra', m.uno(p.SILLAR), .012, .004) for i in range(5)]; [m.tronco((x, -.2, 0), (x, -.2, .24), .05, seg=7) for x in (.5, 1.4)]
    for x, y, L, g in ((11.0, 29.9, 3.4, 176), (10.9, 27.6, 4.2, 180), (10.85, 25.2, 3.6, 184)):
        with m.en(x, y, .02, g): p.espigon(m, L)
    for x, y, g, L, v in ((8.5, 28.75, 3, 2.3, 2), (8.4, 26.4, 4, 2.5, 2), (9.1, 24.2, 186, 2.2, 2), (3.4, 32.5, 28, 2.9, 3), (4.2, 15.6, -40, 2.1, 2)):
        with m.en(x, y, -.1, g): p.barco(m, L, v)
    for x, y in ((10.3, 30.5), (9.6, 30.7), (10.2, 26.6), (9.7, 23.2), (7.6, 30.2), (6.3, 25.6), (8.0, 20.0), (14.6, 32.0), (17.6, 33.2), (20.5, 34.7), (29.3, 41.5), (5.9, 29.0), (21.2, 18.3)):
        with m.en(x, y, -.1, m.a(0, 360)): p.bote(m, m.a(.55, .8))
    with m.en(11.35, 28.4, .1, 20): p.grua(m)
    with m.en(11.5, 22.35, z(11.5, 22.35), -60): [m.viga((-1.0 + i * .28, -.28 * sin(.5 + i * .33), 0), (-1.0 + i * .28, -.42 * sin(.5 + i * .33), .42), .05, col='#a5855e') for i in range(8)]; [m.viga((-1.0 + i * .28, .28 * sin(.5 + i * .33), 0), (-1.0 + i * .28, .42 * sin(.5 + i * .33), .42), .05, col='#a5855e') for i in range(8)]; m.viga((-1.15, 0, .03), (1.15, 0, .03), .07, col='#8d6c4a')
    cv2.fillPoly(oc, [caja(11.6, 22.3, 2.6, 1.4, -60)], 1)
    for i in range(75): t = m.a(0, 1); x, y = 9.0 + (5.0 - 9.0) * t + m.a(-.3, .3), 20.9 + 2.0 * t + .5 * sin(t * pi) + m.a(-.3, .3); m.en; _roca(m, x, y, -.12, m.a(.2, .42))
    with m.en(5.0, 22.9, .1): p.faro(m)

    # --- casas a lo largo de las calles y luego en los huecos -----------------------------------------------------
    def barrio(x, y): return min(BARRIOS, key=lambda b: min(hypot(x - u, y - v) for u, v in BARRIOS[b]))
    E = {'alta': ((1.05, 1.9), (.85, 1.2), (.55, .85), p.GRISES * 2 + p.ROJAS[:2], .74, 1.5), 'mercante': ((.8, 1.5), (.7, 1.02), (.5, .8), p.ROJAS * 2 + p.PARDAS + p.GRISES[2:], 1, 2), 'vieja': ((.55, 1.05), (.52, .85), (.4, .7), p.ROJAS[:4] + p.PARDAS * 2 + p.GRISES[2:], 1, 3), 'mediana': ((.6, .95), (.5, .68), (.28, .36), p.PAJAS + p.PARDAS[:1], .8, 9), 'puerto': ((.9, 1.7), (.7, .95), (.45, .6), p.PARDAS + p.GRISES[:2], .93, 2)}; n = 0
    def levanta(x, y, b, w, d, g):
        nonlocal n
        f = lambda: p.casa(m, w, d, m.a(*E[b][2]), m.uno(E[b][3]), ala=m.a(.25, .5) * min(1, w) if w > .8 and m.r.random() < .34 else None)
        if not cabe(x, y, w, d, g, holg=-.03 if b in ('vieja', 'mercante') else .1): return
        with m.en(x, y, z(x, y), g): f()
        n += 1
    lomas = 0
    for x, y in zip(r.uniform(26.5, 38, 900), r.uniform(17, 24.5, 900)):  # casas-colina de los medianos, antes que las demás
        iy, ix = int((y + M) * Q), int((x + M) * Q)
        if lomas < 9 and dentro[iy, ix] and barrio(x, y) == 'mediana' and cabe(x, y, 1.2, 1.3, 0, holg=.1):
            with m.en(x, y, z(x, y), m.a(-25, 25)): p.madriguera(m, m.a(.5, .6))
            lomas += 1
    for an, P in CALLES:
        c = curva(P, 20); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(c, axis=0).T))])
        for lado in (-1, 1):
            t = .3
            while t < L[-1] - .2:
                x, y = np.interp(t, L, c[:, 0]), np.interp(t, L, c[:, 1]); i = min(len(c) - 2, np.searchsorted(L, t)); dx, dy = c[i + 1] - c[max(0, i - 1)]; h = hypot(dx, dy) + 1e-9; dx, dy = dx / h, dy / h; j = oc.shape; iy, ix = int((y + M) * Q), int((x + M) * Q)
                if not (0 <= iy < j[0] and 0 <= ix < j[1]) or not dentro[iy, ix]: t += .6; continue
                b = barrio(x, y); W, D = m.a(*E[b][0]), m.a(*E[b][1]); D, W = (W, D) if W < D * 1.25 and m.r.random() < .5 else (D, W); antes = n
                for hol in (.13, .2, .3, .45) if not parque[iy, ix] and m.r.random() < E[b][4] else ():
                    k = lado * (an / 2 + hol + D / 2); levanta(x - dy * k, y + dx * k, b, W, D, degrees(atan2(dy, dx)) + (180 if lado > 0 else 0) + m.a(-1, 1) * E[b][5])
                    if n > antes: break
                    W, D = W * .93, D * .93
                t += (W * .5 + (.1 if b in ('vieja', 'mercante') else .35)) if n > antes else .12
    for vuelta in range(6):
        for x, y in zip(r.uniform(8, 42, 5000), r.uniform(15, 54, 5000)):
            iy, ix = int((y + M) * Q), int((x + M) * Q)
            if not dentro[iy, ix] or parque[iy, ix] or oc[iy, ix]: continue
            b = barrio(x, y); e = 1 - .1 * vuelta
            if m.r.random() > {'alta': .2, 'mercante': 1, 'vieja': 1, 'mediana': .1, 'puerto': .3}[b]: continue
            levanta(x, y, b, m.a(*E[b][0]) * e, m.a(*E[b][1]) * e, degrees(atan2(-gx[iy, ix], gy[iy, ix])) + 180 + m.a(-1, 1) * E[b][5])
    for x, y, g in ((20.6, 56.0, 10), (21.9, 55.2, 15), (43.2, 35.4, 10), (43.0, 31.9, -5), (27.9, 12.9, 90), (25.0, 13.2, 80), (28.1, 9.0, 10), (24.6, 7.9, 60), (24.4, 5.6, 80), (34.6, 9.9, 20), (35.6, 10.7, -60), (41.4, 15.9, 60), (43.9, 24.2, 90), (19.2, 9.1, 40), (19.0, 7.2, -20), (44.3, 41.8, 80), (34.6, 5.9, 90), (27.3, 1.6, 90), (43.9, 17.1, 70)):
        if cabe(x, y, 1.1, .8, g):
            with m.en(x, y, z(x, y), g): p.casa(m, 1.1, .8, .42, m.uno(p.ROJAS + p.PAJAS), ala=.5 if m.r.random() < .4 else None)
    print('casas:', n)

    # --- mina -----------------------------------------------------------------------------------------------------
    with m.en(13.0, 58.9, z(13.0, 58.6)): m.caja(-.34, -.1, -.2, .68, .5, .6, 'liso', '#100d0c', 0); [m.viga((s * .36, -.14, -.1), (s * .33, -.14, .5), .1, col='#6a4c33') for s in (-1, 1)]; m.viga((-.55, -.14, .54), (.55, -.14, .54), .13, col='#765539')
    for s in (-.07, .07): m.cuerda([(x + s, y, z(x, y) + .04) for x, y in curva([(13, 58.8), (13.1, 58.1), (14.2, 57.6), (15.6, 57.2)])], .012, '#55535a', 4, 'metal')
    for x, y in curva([(13, 58.8), (13.1, 58.1), (14.2, 57.6), (15.6, 57.2)], 7):
        with m.en(x, y, z(x, y) + .02, m.a(-20, 20)): m.caja(-.13, -.025, 0, .26, .05, .03, col='#6a4f38', bisel=.004)
    for x, y, g, w, d in ((16.1, 58.0, 8, 1.5, 1.0), (11.4, 56.9, -12, 1.2, .8), (17.1, 57.2, 80, .8, .6)):
        with m.en(x, y, z(x, y), g): p.casa(m, w, d, .45, m.uno(p.PARDAS), 'dos')
    for _ in range(70): a, d = m.a(0, 6.28), abs(r.normal(0, .55)); q = m.uno([(15.6, 56.1), (12.3, 56.2), (11.0, 58.1)]); _roca(m, q[0] + cos(a) * d, q[1] + sin(a) * d, z(q[0], q[1]) + .12 * (1 - d), m.a(.07, .2), m.uno(['#8f8a80', '#a89468', '#77736c']))
    for x, y in ((13.3, 58.1), (14.9, 57.4)):
        with m.en(x, y, z(x, y) + .04, m.a(0, 360), .3): p0.vagoneta(m)

    naturaleza(m, S, z, oc, cabe, dentro, parque, Q); S.a_blender(m); return m, S

def _roca(m, x, y, z_, e, col=None, al=.8):
    with m.en(x, y, z_): p.roca(m, e, col or m.uno(['#a3a199', '#94938c', '#aeaba0', '#8b8c88']), al * m.a(.8, 1.3), m.a(.75, 1.25))

def naturaleza(m, S, z, oc, cabe, dentro, parque, Q):
    r = m.r; en = S.en
    for x, y, l, w, a, tipo in CAMPOS:
        with m.en(x, y, z(x, y), a):
            if tipo == 'vid': p.hileras(m, l, w)
            if tipo == 'huerta': [p.hojas(m, u + m.a(-.03, .03), v, .06, m.a(.07, .1), m.uno(p.VERDES), 14, .05) for v in np.arange(-w / 2 + .2, w / 2 - .1, .26) for u in np.arange(-l / 2 + .2, l / 2 - .1, .24)]
            q = m.uno([0, 1]); P = [(-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2), (-l / 2, -w / 2)]
            for i in range(4): (p.seto(m, P[i], P[i + 1], .1) if (i + q) % 2 else p.cerca(m, P[i:i + 2])) if m.r.random() < .8 and tipo != 'barbecho' else None
    X, Y = r.uniform(-.8, 48.8, 9000), r.uniform(44, 60.8, 9000); D, A, K = en(S.dv, X, Y), en(S.da, X, Y), en(S.dm, X, Y); E = np.sort(r.uniform(.35, 1.35, 9000))[::-1]; P = np.zeros((0, 3))  # riscos
    for x, y, d, a, k, e in zip(X, Y, D, A, K, E):
        if d < .15 or a < e * .6 or k < e * .7 or e > .5 + d * .5 or (len(P) and ((P[:, 0] - x) ** 2 + (P[:, 1] - y) ** 2 < (.66 * (P[:, 2] + e)) ** 2).any()): continue
        P = np.vstack([P, (x, y, e)]); _roca(m, x, y, z(x, y) - e * .2, e, al=.95)
    X, Y = r.uniform(0, 48, 16000), r.uniform(0, 60, 16000); A, K, C = en(S.da, X, Y), en(S.dci, X, Y), en(S.dc, X, Y)  # cantos de la orilla
    for x, y, a, k, c in zip(X, Y, A, K, C):
        pu = 20.6 < y < 31.6 and x < 13
        if abs(a) < .28 and not pu and c > .2 and r.random() < .6: _roca(m, x, y, max(z(x, y), -.2), m.a(.07, .2) if r.random() < .8 else m.a(.2, .42))
        elif -1.6 < a < -.4 and not pu and r.random() < .03: _roca(m, x, y, -.2, m.a(.12, .34))
    zona = lambda x, y: (int((y + M) * Q), int((x + M) * Q)); n = 0
    def planta(x, y, f, w, *a):
        nonlocal n
        if 0 < x < 48 and 0 < y < 60 and cabe(x, y, w, w, 0, holg=-.06):
            with m.en(x, y, z(x, y)): f(m, *a)
            n += 1
    for cx, cy, s_, k in ((3, 0, 0, 0), (11.2, 54.4, 1.2, 26), (9.6, 48.6, .5, 5), (24.5, 55.6, 1.5, 22), (37, 50.4, 1.0, 16), (43.6, 44.6, 1.6, 34), (43.6, 38.2, .9, 14), (36.9, 19.0, .8, 12), (14.6, 11.0, 1.5, 24), (12.0, 13.8, 1.1, 18), (19.8, 13.6, 1.0, 14), (23.8, 9.6, .8, 9), (28.9, 8.0, 1.0, 12), (35.6, 12.6, 1.1, 16), (33.9, 15.6, .9, 14), (41.6, 9.0, 1.4, 20), (47, 16.9, 1.0, 14), (47.2, 25, .6, 8), (35.2, 1.4, 1.2, 16), (25.9, 1.0, .7, 8), (18.6, 6.2, 1.0, 14), (47, 6, 1.2, 14), (41.8, 24.6, .7, 8)):
        for _ in range(k * 2): planta(cx + r.normal(0, s_ + .01), cy + r.normal(0, s_ + .01), p.arbol if r.random() < .8 else p.abeto, .55, m.a(.34, .72))
    for x, y in zip(r.uniform(8, 48, 900), r.uniform(46, 60, 900)):
        if en(S.dv, x, y)[0] > -.6 and en(S.dm, x, y)[0] > .4 and en(S.da, x, y)[0] > .5 and r.random() < .24:
            with m.en(x, y, z(x, y) + .15): p.abeto(m, m.a(.3, .5))
    for x, y in zip(r.uniform(12, 26, 800), r.uniform(15, 24, 800)):  # parque
        if parque[zona(x, y)] and r.random() < .55: planta(x, y, *((p.arbol, .7, m.a(.42, .8)) if r.random() < .6 else (p.arbusto_, .24, 0, 0, .12)))
    for x, y in zip(r.uniform(8, 42, 9000), r.uniform(15, 54, 9000)):  # patios de la ciudad
        if dentro[zona(x, y)] and not parque[zona(x, y)]:
            q = r.random(); planta(x, y, *((p.arbol, .46, m.a(.24, .46)) if q < .34 else (p.cipres, .25) if q < .42 else (p.arbusto_, .2, 0, 0, m.a(.07, .13))))
    for x, y in zip(r.uniform(0, 48, 1500), r.uniform(0, 58, 1500)):  # campo abierto
        if not dentro[zona(x, y)]: planta(x, y, *((p.arbol, .5, m.a(.22, .4)) if r.random() < .22 else (p.arbusto_, .22, 0, 0, m.a(.08, .15))))
    print('árboles y arbustos:', n)
