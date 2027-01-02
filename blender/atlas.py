"""De la lámina de piezas (modulos.py) a lo que carga el juego:

    color.webp    pintura entintada con transparencia, sin sol: la luz la pone el juego
    relieve.webp  R, G = hacia dónde mira cada píxel · B = a qué altura está (255 = ALTURA casillas)
    atlas.json    dónde está cada pieza, su punto de apoyo y sus luces

    suelo.webp, suelo_relieve.webp   las baldosas continuas del terreno (baldosas.py), una debajo de otra

    python atlas.py CAPAS colonia/assets [piezas|suelos]
"""
import json, sys
from math import cos, radians, sin
import cv2, numpy as np
from PIL import Image
import modulos as q
from acabado import capas, kuwahara, lineas, lum, manchas, paso, rgb

ALTURA = 4.        # casillas de alto que caben en el canal B
TINTA = np.array([.105, .062, .05])

def rellena(a, m, n=10):
    """Extiende el color más allá del borde, para que al reducir no asome un halo."""
    m = m.astype('f4'); a = a * m[..., None]
    for _ in range(n):
        k = cv2.blur(m, (3, 3)); b = cv2.blur(a, (3, 3)); nuevo = (m < .5) & (k > .01); a[nuevo] = (b / np.maximum(k, 1e-4)[..., None])[nuevo]; m[nuevo] = 1
    return a

def altura(C):
    """La distancia a la cámara, en casillas sobre el suelo."""
    i = radians(q.INCLINA); z = C['Depth.Z']; H, W = z.shape; v = (H / 2 - np.arange(H)[:, None] - .5) / q.PX * cos(i); return v * sin(i) - (z - 50) * cos(i)

def pinta(C, L, fa, r, dentro, z):
    """Pintura + tinta. `dentro`: dónde hay pieza; `z`: altura de cada píxel; `fa`: trazo de Freestyle o None."""
    H, W = z.shape; e = q.PX / 128; N = rgb(C, 'Normal', 'XYZ'); alb = np.clip(rgb(C, 'Diffuse Color'), .004, 1); hoja = (C['pid.X'] > 1.5) & dentro
    cielo = lum(np.maximum(rgb(L, 'cielo'), 0) / alb); cielo = cielo / np.percentile(cielo[dentro], 96); ao = np.clip(C['Ambient Occlusion.R'] * 1.2, 0, 1)
    sombra = np.clip(.30 + .70 * manchas(np.clip(cielo, .02, 1.1), 4) * (.45 + .55 * ao), 0, 1.1)  # volumen propio de la pieza; el sol lo añade el juego
    c = np.clip(alb * sombra[..., None] * 1.12, 0, 1) ** (1 / 2.2); g = lum(c)[..., None]; c = g + (c - g) * 1.18; c = c + paso(.5, 0, g) * (.022, .0, .03)
    c = rellena(c.astype('f4'), dentro); k = kuwahara(c, max(2, round(4 * e))); w = np.where(hoja, .7, .34).astype('f4')[..., None]; c = k * w + c * (1 - w); c = c + (c - cv2.GaussianBlur(c, (0, 0), 1.6)) * .6
    D = dict(C); D['Depth.Z'] = 50 - z; D['pid.X'] = np.where(dentro, C['pid.X'], 9); t = lineas(D, e, r) * dentro * np.where(hoja, .55, 1)
    if fa is not None: t = np.maximum(t, fa)
    return c + (TINTA - c) * (t * .93)[..., None], rellena(np.where(dentro[..., None], N, 0).astype('f4'), dentro, 4)

u = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype('u1')
def relieve(N, z, alto=ALTURA): return u(np.stack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, np.clip(z / alto, 0, 1)], -1)) & np.array([0xf8, 0xf8, 0xff], 'u1')
def guarda(a, ruta): Image.fromarray(a).save(ruta, lossless=True, quality=60, method=4)

def piezas(dir_, sal):
    C, L, T = (capas(f'{dir_}/sin{s}.exr') for s in ('', '_luz_', '_tinta')); al = np.clip(C['Combined.A'], 0, 1); dentro = al > .5; z = np.where(dentro, altura(C), 0).astype('f4')
    fa = np.clip(T['FreeStyle.A'] if 'FreeStyle.A' in T else T['Freestyle.A'], 0, 1); blando = cv2.erode(((C['pid.X'] > 1.5) & dentro).astype('u1'), np.ones((3, 3))); fa = fa * (1 - blando)  # Freestyle no ve las hojas: lo que tapan no se traza
    c, N = pinta(C, L, fa, np.random.default_rng(4), dentro, z); a = np.maximum(al, np.clip(fa * 1.15, 0, 1)); z = np.where(dentro, z, cv2.dilate(z, np.ones((5, 5))))  # la tinta que sobresale toma la altura de al lado
    Image.fromarray(np.dstack([u(rellena(np.clip(c, 0, 1).astype('f4'), a > .25, 8)), u(np.where(a < .03, 0, a))])).save(sal + '/color.webp', quality=88, method=5, alpha_quality=90, exact=True); guarda(relieve(N, z), sal + '/relieve.webp')
    json.dump(dict(px=q.PX, ancho=c.shape[1], alto=c.shape[0], altura=ALTURA, inclina=q.INCLINA, piezas=q.INDICE), open(sal + '/atlas.json', 'w'), separators=(',', ':'))

def suelos(dir_, sal):
    """Las baldosas continuas, una debajo de otra. Se pintan con el borde repetido para que no haya costura."""
    import baldosas as b
    col, rel = [], []
    for n in b.NOMBRES:
        C, L = capas(f'{dir_}/{n}.exr'), capas(f'{dir_}/{n}_luz_.exr'); z = altura(C).astype('f4'); z -= z.min(); d = 48; env = lambda a: np.pad(a, d, 'wrap'); C, L = ({k: env(v) for k, v in X.items()} for X in (C, L)); z = env(z)
        c, N = pinta(C, L, None, np.random.default_rng(4), np.ones(z.shape, bool), z); s = slice(d, -d); col.append(u(c)[s, s]); rel.append(relieve(N, z / b.ALTO_MAX, 1)[s, s])
    Image.fromarray(np.vstack(col)).save(sal + '/suelo.webp', quality=86, method=5); guarda(np.vstack(rel), sal + '/suelo_relieve.webp')

if __name__ == '__main__':
    dir_, sal, *que = sys.argv[1:]
    if not que or 'piezas' in que: q.crea(); piezas(dir_, sal)
    if not que or 'suelos' in que: suelos(dir_, sal)
