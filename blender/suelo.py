"""El terreno: a partir de trazados (cañón, caminos, agua) calcula alturas y pinta hierba, barro, orillas y espuma pincelada a pincelada."""
import cv2, numpy as np
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gauss, map_coordinates
from malla import lin
M = 1  # margen, en casillas, alrededor del mapa

def ruido(r, forma, tam, oct=4):
    """Ruido suave 0-1 (media .5) con manchas de `tam` píxeles."""
    o = np.zeros(forma, 'f4'); k = 1.
    for i in range(oct):
        t = max(2, tam / 2 ** i); g = r.random((int(forma[0] / t) + 4, int(forma[1] / t) + 4)).astype('f4'); o += k * cv2.resize(g, (int(g.shape[1] * t), int(g.shape[0] * t)), interpolation=cv2.INTER_CUBIC)[:forma[0], :forma[1]]; k *= .5
    return (o - o.mean()) / (o.std() * 5) + .5
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def curva(p, n=14):
    """Catmull-Rom por los puntos."""
    p = np.array(p, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); t = np.linspace(0, 1, n, endpoint=False)[:, None]; o = [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p, p[1:], p[2:], p[3:])]; return np.vstack([*o, p[-2:-1]])

class Suelo:
    PX, AN, AL = 96, 26, 32  # píxeles por casilla; la imagen cubre x −1…25, y −1…31

    def __init__(s, traza, semilla=1):
        s.r = r = np.random.default_rng(semilla); H, W = s.AL * s.PX, s.AN * s.PX; s.forma = (H, W); k = 4; h, w = H // k, W // k; q = s.PX // k
        a = lambda p: np.round((np.asarray(p, float) + M) * q * 16).astype('i4'); lienzo = lambda: np.zeros((h, w), 'u1'); dist = lambda m: (edt(m == 0) - edt(m)).astype('f4') / q
        v = lienzo(); cv2.fillPoly(v, [a(traza['valle'])], 1, shift=4); c = lienzo()
        for p, an in traza['caminos']: cv2.polylines(c, [a(curva(p))], False, 1, max(1, int(an * q)), shift=4)
        for x, y, rx, ry in traza['claros']: cv2.ellipse(c, (int((x + M) * q), int((y + M) * q)), (int(rx * q), int(ry * q)), 0, 0, 360, 1, -1)
        g = lienzo(); 
        for p, an in traza['rios']: cv2.polylines(g, [a(curva(p))], False, 1, int(an * q), shift=4)
        for x, y, rx, ry in traza['pozas']: cv2.ellipse(g, (int((x + M) * q), int((y + M) * q)), (int(rx * q), int(ry * q)), 0, 0, 360, 1, -1)
        n1, n2 = ruido(r, (h, w), 2.2 * q, 5) - .5, ruido(r, (h, w), .6 * q, 4) - .5; gr = lambda m: cv2.resize(m, (W, H), interpolation=cv2.INTER_CUBIC)
        s.dv, s.dc, s.da = gr(dist(v) + n1 * .9), gr(dist(c) + n1 * 1.3 + n2 * .6), gr(dist(g) + n1 * .7 + n2 * .25); d = np.maximum(s.dv, 0); norte = gr(np.broadcast_to(np.linspace(-1, 31, h, dtype='f4')[:, None], (h, w)).copy()); n3 = ruido(r, (H, W), 1.3 * s.PX, 4) - .5
        s.h = (1.0 * paso(0, .5, d) + 1.0 * paso(.9, 1.5, d + n3) + (1.0 + .5 * paso(20, 27, norte)) * paso(2, 2.7, d + n3) + .5 * d / 4 + n3 * .25 * paso(-.5, .5, s.dv) + (n3 * .12 - .05 * paso(.1, -.3, s.dc)) ) * paso(-.1, .9, s.da) - .42 * paso(.12, -.35, s.da)
        Xg, Yg = np.meshgrid(np.linspace(-M, s.AN - M, W, dtype='f4'), np.linspace(-M, s.AL - M, H, dtype='f4'))
        for x0, x1, y0, y1 in traza.get('tuneles', []): s.h *= 1 - paso(.25, -.05, np.maximum(np.maximum(x0 - Xg, Xg - x1), np.maximum(y0 - Yg, Yg - y1)))
        s.pinta()

    def en(s, campo, x, y): return map_coordinates(campo, [(np.atleast_1d(y) + M) * s.PX, (np.atleast_1d(x) + M) * s.PX], order=1, mode='nearest')
    def z(s, x, y): return float(s.en(s.h, x, y)[0])

    def pinta(s):
        r, (H, W) = s.r, s.forma; rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], 'f4'); n = [ruido(r, (H, W), t * s.PX, 5) for t in (4, 1.2, .35)]; mez = lambda a, b, k: a + (b - a) * k[..., None]
        base = mez(np.broadcast_to(rgb('#6e7540'), (H, W, 3)), rgb('#8c9150'), paso(.3, .7, n[0])); base = mez(base, rgb('#586032'), paso(.5, .75, n[1]) * .7); base = mez(base, rgb('#a09a58'), paso(.6, .8, n[2]) * .35); al = np.full((H, W), .5, 'f4')
        # hierba: pinceladas cortas que siguen un campo de viento, de oscura a clara
        cam = ruido(r, (H, W), 5 * s.PX, 3); img, rel = base.astype('f4').copy(), al.copy(); N = 95000; x, y = r.integers(0, W, N), r.integers(0, H, N)
        for i in range(N):
            X, Y = int(x[i]), int(y[i]); ang = 1.2 + (cam[Y, X] - .5) * 5 + r.normal(0, .45); L = r.uniform(5, 15); k = (i / N) * .5 + r.uniform(.62, 1.02); c = base[Y, X] * k + (6 * k, 8 * k, 0); p = (X, Y), (int(X + np.cos(ang) * L * .5 + r.normal(0, 1.5)), int(Y + np.sin(ang) * L * .5)), (int(X + np.cos(ang) * L), int(Y + np.sin(ang) * L)); g = 1 + (r.random() < .45); cv2.polylines(img, [np.array(p)], False, tuple(map(float, c)), g, cv2.LINE_AA); cv2.polylines(rel, [np.array(p)], False, .45 + k * .25, g, cv2.LINE_AA)
        # barro: tono cálido, charcos, piedrecitas, rodadas y huellas
        b = mez(np.broadcast_to(rgb('#6f5744'), (H, W, 3)), rgb('#8a705a'), paso(.35, .7, n[1])); b = mez(b, rgb('#4f3c31'), paso(.55, .8, n[0]) * .6); b = b * (.86 + .28 * n[2][..., None]); rb = .32 + .2 * n[2] + .12 * n[1]; bo = np.ascontiguousarray(b.astype('f4')); rb = np.ascontiguousarray(rb.astype('f4'))
        for i in range(5200): X, Y = int(r.integers(W)), int(r.integers(H)); t = r.uniform(1, 4.6) * (1 if r.random() < .93 else 2.2); c = rgb('#9a8a78') * r.uniform(.6, 1.15); cv2.ellipse(bo, (X + 1, Y - 2), (int(t) + 1, int(t * .8) + 1), 0, 0, 360, tuple(map(float, c * .35)), -1, cv2.LINE_AA); cv2.ellipse(bo, (X, Y), (int(t), max(1, int(t * .75))), r.uniform(0, 90), 0, 360, tuple(map(float, c)), -1, cv2.LINE_AA); cv2.circle(rb, (X, Y), int(t), .8, -1, cv2.LINE_AA)
        for i in range(2600): X, Y, ang, L = r.integers(W), r.integers(H), r.normal(1.4, .8), r.uniform(6, 26); cv2.line(bo, (int(X), int(Y)), (int(X + np.cos(ang) * L), int(Y + np.sin(ang) * L)), tuple(map(float, rgb('#3f2f28') * r.uniform(.9, 1.7))), 1, cv2.LINE_AA)
        s.huellas(bo, rb)
        # cada camino se funde con la hierba por un borde deshilachado
        q = paso(.07, -.05, s.dc + (n[2] - .5) * .5); mezcla = q[..., None]; img = img * (1 - mezcla) + bo * mezcla; rel = rel * (1 - q) + rb * q; img *= 1 - .30 * np.exp(-((s.dc - .07) / .1) ** 2)[..., None]
        # roca madre bajo los riscos y orilla de guijarros
        ro = mez(np.broadcast_to(rgb('#5d6066'), (H, W, 3)), rgb('#85878a'), n[1]) * (.8 + .4 * n[2][..., None]); q = paso(-.25, .25, s.dv + (n[2] - .5) * .5); img = img * (1 - q[..., None]) + ro * q[..., None]; o = paso(.55, .1, s.da + (n[2] - .5) * .5) * (1 - q * .5); img = img * (1 - o[..., None]) + (mez(np.broadcast_to(rgb('#7a7060'), (H, W, 3)), rgb('#a39a86'), n[2]) * .92) * o[..., None]; rel = rel * (1 - o) + n[2] * o
        img *= (1 - .35 * paso(.35, .0, s.da))[..., None]  # tierra mojada
        # agua: del turquesa claro de la orilla al azul profundo, con ondas de espuma paralelas a la costa
        p = -s.da; ag = mez(np.broadcast_to(rgb('#9dbab0'), (H, W, 3)), rgb('#55878a'), paso(.05, .4, p)); ag = mez(ag, rgb('#335a67'), paso(.4, 1.2, p + (n[1] - .5) * .5)); ag = ag * (.88 + .24 * n[2][..., None]); esp = np.zeros((H, W), 'f4'); t = p + (n[2] - .5) * .2 + (n[1] - .5) * .1
        for d, an, k in ((.05, .05, 1.), (.17, .016, .7), (.3, .013, .45), (.47, .011, .3)): esp += k * np.exp(-((t - d) / an) ** 2) * (paso(.34, .52, n[1]) if d > .1 else 1)
        vet = ruido(r, (H // 5, W), .5 * s.PX, 4); vet = cv2.resize(vet, (W, H)); esp += .35 * paso(.62, .7, n[2] * .5 + vet * .5) * paso(.1, .3, p); ag = mez(ag, rgb('#eef4ee'), np.clip(esp, 0, .95)); s.espuma = esp
        s.imagenes = {'tierra': (img, rel), 'agua': (ag, .5 + .4 * (n[2] - .5) + .3 * esp)}

    def huellas(s, b, rb):
        r = s.r; osc = (78., 60., 49.)
        for _ in range(46):  # pasos de gente por los caminos
            for _ in range(40):
                x, y = r.uniform(1, 23), r.uniform(0, 26)
                if s.en(s.dc, x, y)[0] < -.3: break
            ang = r.uniform(0, 6.28)
            for i in range(int(r.integers(5, 11))):
                l = .09 if i % 2 else -.09; X, Y = x + np.cos(ang) * i * .3 - np.sin(ang) * l, y + np.sin(ang) * i * .3 + np.cos(ang) * l
                if s.en(s.dc, X, Y)[0] > -.12: break
                for d, k in ((0, (5, 3)), (.075, (3, 2))): c = (int((X - np.cos(ang) * d + M) * s.PX), int((Y - np.sin(ang) * d + M) * s.PX)); cv2.ellipse(b, c, k, np.degrees(ang), 0, 360, osc, -1, cv2.LINE_AA); cv2.ellipse(rb, c, k, np.degrees(ang), 0, 360, .1, -1, cv2.LINE_AA)
                ang += r.normal(0, .08)
    def rodada(s, puntos, sep=.5):
        """Dos surcos de carro a lo largo de la curva."""
        c = curva(puntos, 20); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); n = np.stack([-d[:, 1], d[:, 0]], 1); img, rel = s.imagenes['tierra']
        for l in (-sep / 2, sep / 2):
            q = ((c + n * (l + .03 * np.sin(np.arange(len(c)) * .5)[:, None]) + M) * s.PX).astype('i4'); m = np.zeros(s.forma, 'f4'); cv2.polylines(m, [q], False, 1., 9, cv2.LINE_AA); m = gauss(m, 1.5) * paso(.0, -.2, s.dc) * (.5 + .5 * ruido(s.r, s.forma, 40, 2)); img *= 1 - .42 * m[..., None]; rel -= .45 * m

    def a_blender(s, m):
        """Crea las imágenes y añade a la malla el relieve del terreno y la lámina de agua."""
        import bpy
        for k, (img, rel) in s.imagenes.items():
            for nom, v in (('color', img / 255), ('relieve', np.repeat(rel[..., None], 3, 2))):
                im = bpy.data.images.new(f'{k}.{nom}', s.forma[1], s.forma[0], float_buffer=nom == 'relieve'); a = np.ones((*s.forma, 4), 'f4'); a[..., :3] = np.clip(v, 0, 1); im.pixels.foreach_set(a.ravel()); im.update()
                if nom == 'relieve': im.colorspace_settings.name = 'Non-Color'
        pas = .0625; nx, ny = int(s.AN / pas) - 2, int(s.AL / pas) - 2; f = lambda U, V: (-1 + pas + U * (s.AN - 2 * pas), -1 + pas + V * (s.AL - 2 * pas)); m.manto(lambda U, V: (*f(U, V), s.en(s.h, f(U, V)[0].ravel(), f(U, V)[1].ravel()).reshape(U.shape)), nx, ny, 'tierra', '#808080', var=0)
        m.manto(lambda U, V: (*f(U, V), np.full(U.shape, -.11)), 40, 40, 'agua', '#808080', var=0)
