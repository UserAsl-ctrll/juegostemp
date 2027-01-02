"""Del render por capas a la lámina: luz en manchas, pincelada, tinta, niebla, papel y cuadrícula. De las mismas capas salen el día y la noche.

    python acabado.py DIR sin|con --salida CARPETA [--zona x0 y0 x1 y1]
"""
import argparse, os
import cv2, numpy as np, OpenEXR
from PIL import Image
CASILLAS = 24

def capas(ruta):
    C = {}
    for p in OpenEXR.File(ruta, separate_channels=True).parts:
        for k, v in p.channels.items(): C[k.removeprefix('ViewLayer.')] = np.nan_to_num(v.pixels.astype('f4'), posinf=100, neginf=0)
    return C
def rgb(C, n, s='RGB'): return np.stack([C[f'{n}.{k}' if f'{n}.{k}' in C else k] for k in s], -1)
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lum(c): return c @ np.array([.3, .55, .15], 'f4')
def gris(r, H, W, t, oct=3):
    o = np.zeros((H, W), 'f4')
    for i in range(oct): q = max(1.5, t / 2 ** i); o += cv2.resize(r.random((int(H / q) + 2, int(W / q) + 2)).astype('f4'), (W, H), interpolation=cv2.INTER_CUBIC) * .5 ** i
    return (o - o.mean()) / (4 * o.std()) + .5
def kuwahara(c, r):
    """Pincelada: cada píxel toma la media del cuadrante vecino más liso."""
    k = (r + 1, r + 1); l = lum(c); mejor = np.full(l.shape, 1e9, 'f4'); o = c.copy()
    for ax in (0, r):
        for ay in (0, r): f = lambda a: cv2.blur(a, k, anchor=(ax, ay), borderType=cv2.BORDER_REFLECT); m = f(l); v = f(l * l) - m * m; q = v < mejor; mejor[q] = v[q]; o[q] = f(c)[q]
    return o
def manchas(l, n=3.2, duro=.55):
    """Luz continua → escalones suaves de una mano de pintura."""
    x = np.log2(np.maximum(l, 1e-3)) * n / 2; b = np.floor(x); f = x - b; return 2 ** ((b + (1 - duro) * f + duro * paso(.32, .68, f)) * 2 / n)

def lineas(C, e, r, alto=1.):
    """Tinta que sale de la imagen: siluetas de rocas y hojas, juntas entre tablas y quiebros del relieve. `alto`: escala de alturas del mapa."""
    z, p, N = C['Depth.Z'], C['pid.X'], rgb(C, 'Normal', 'XYZ'); H, W = z.shape; d = max(1, round(1.2 * e)); mover = lambda a, x, y: cv2.warpAffine(a, np.float32([[1, 0, x], [0, 1, y]]), (W, H), borderMode=cv2.BORDER_REPLICATE); dz = np.zeros((H, W), 'f4'); dn = dz.copy(); dp = dz.copy()
    for x, y in ((d, 0), (-d, 0), (0, d), (0, -d)): dz = np.maximum(dz, mover(z, x, y) - 2 * z + mover(z, -x, -y)) if x > 0 or y > 0 else np.maximum(dz, mover(z, x, y) - z - .05 * alto); dn = np.maximum(dn, 1 - (mover(N, x, y) * N).sum(-1)); dp = np.maximum(dp, np.abs(mover(p, x, y) - p))
    pieza = p < 1.5; g = gris(r, H, W, 60 * e); k = .55 + .9 * g  # presión de la mano
    sil = paso(.05 * alto, .22 * alto, np.abs(dz)) * np.where(pieza, .75, .62) * (p < 3.5); jun = paso(.004, .02, dp) * pieza * .42; ari = paso(.22, .6, dn) * pieza * .42; return np.clip(np.maximum(np.maximum(sil, jun), ari) * k, 0, 1)

def matas(C, e, r, por_casilla=.9):
    """Hierba a plumilla: abanicos de trazos cortos donde el suelo es verde y llano."""
    alb, N = rgb(C, 'Diffuse Color'), C['Normal.Z']; H, W = N.shape; verde = (alb[..., 1] > alb[..., 0] * 1.03) & (alb[..., 1] > alb[..., 2] * 1.2) & (N > .96); verde = cv2.erode(verde.astype('u1'), np.ones((3, 3)), iterations=max(1, round(3 * e))); g = gris(r, H, W, 190 * e, 3); o = np.zeros((H, W), 'u1'); n = int(H * W / (128 * e) ** 2 * por_casilla * 9); q = lambda v: int(v * 16)
    for x, y, d in zip(r.integers(0, W, n), r.integers(0, H, n), r.random(n)):
        if not verde[y, x] or d > (g[y, x] - .25) * 1.5: continue
        for k in np.linspace(-1, 1, int(r.integers(3, 6))): l = r.uniform(7, 15) * e * (1 - .35 * abs(k)); x0 = x + k * 7 * e; cv2.line(o, (q(x0), q(y)), (q(x0 + k * 5 * e), q(y - l)), int(r.integers(120, 230)), max(1, round(1.5 * e)), cv2.LINE_AA, 4)
    return o.astype('f4') / 255 * verde
def rayado(C, L, e, r, paso_=9.):
    """Sombra rayada a plumilla (diagonal, con pulso) y punteado en lo construido: el grano de un mapa dibujado a mano."""
    luz = cv2.GaussianBlur(lum(np.maximum(rgb(L, 'sol'), 0) / np.clip(rgb(C, 'Diffuse Color'), .004, 1)), (0, 0), 1.5 * e); H, W = luz.shape; y, x = np.mgrid[0:H, 0:W].astype('f4'); f = ((x + y * .8) / (paso_ * e) + gris(r, H, W, 50 * e, 3) * 1.6) % 1; raya = paso(.34, .12, np.abs(f - .5)) * paso(.3, .6, gris(r, H, W, 34 * e, 2)); return raya * paso(.5, .12, luz) * (C['pid.X'] < 3.5), paso(.70, .86, gris(r, H, W, max(2.2, 4.2 * e), 1)) * (C['pid.X'] < 1.5)

def compone(ruta, zona=None, semilla=3):
    """Devuelve día y noche (sRGB 0-1, sin cuadrícula)."""
    C = capas(ruta + '.exr'); L = capas(ruta + '_luz_.exr'); H, W = C['pid.X'].shape; ancho = W * CASILLAS / (zona[2] - zona[0]) if zona else W; e = ancho / 3072; r = np.random.default_rng(semilla); p_ = C['pid.X']; sol, cielo, cal = (np.maximum(rgb(L, k), 0) for k in ('sol', 'cielo', 'calido')); emite = lum(cal) > 1.6 * (1 + 3 * (C['pid.X'] < 3.5)); brillo = lum(cal)[..., None]; cal = np.where(emite[..., None], cal / np.maximum(brillo, 1e-3) * np.minimum(brillo, 2.2), cal); fuego = (p_ > 3.5) & (rgb(C, 'Diffuse Color').max(-1) < .01); alb = np.clip(rgb(C, 'Diffuse Color'), .004, 1); ao = C['Ambient Occlusion.R']; p = C['pid.X']
    corta = lambda a: a if not zona or a.shape == (H, W) else a[int(round((30 - zona[3]) * a.shape[1] / 24)):int(round((30 - zona[1]) * a.shape[1] / 24)), int(round(zona[0] * a.shape[1] / 24)):int(round(zona[2] * a.shape[1] / 24))]; enc = lambda a: cv2.resize(corta(a), (W, H), interpolation=cv2.INTER_AREA if corta(a).shape[1] > W else cv2.INTER_CUBIC)
    t = lineas(C, e, r)
    if os.path.exists(ruta + '_tinta.exr'): T = capas(ruta + '_tinta.exr'); fa = enc(T['FreeStyle.A'] if 'FreeStyle.A' in T else T['Freestyle.A']); vis = cv2.dilate((p < 1.5).astype('f4'), np.ones((3, 3))); t = np.maximum(t, np.clip(fa, 0, 1) * vis)
    t = np.maximum(t, matas(C, e, r) * .55); raya, punto = rayado(C, L, e, r); t = np.maximum(t, np.maximum(raya * .2, punto * .12))
    nb = None; base = ruta.rsplit('/', 1)[0] + '/sin_niebla.exr'
    if os.path.exists(base): Q = capas(base); nb = cv2.GaussianBlur(enc(Q['Combined.A']), (0, 0), 9 * e)
    hoja = p > 1.5; tono = gris(r, H, W, 420 * e, 4)[..., None]; papel = gris(r, H, W, 3.2 * max(e, .5), 2); aguada = gris(r, H, W, 90 * e, 4); sale = []
    for noche in (False, True):
        if noche: c = sol * (.030, .043, .080) + cielo * (.040, .055, .102) + cal * (1.25, 1.02, .85); expo = 2.15
        else: c = sol * (1.16, 1.02, .80) + cielo * (.74, .78, .86) + cal * (.95, .80, .62); expo = 1.34
        luz = lum(c / alb); m = manchas(luz * (1 + (aguada - .5) * .22)); c = c * (m / np.maximum(luz, 1e-3))[..., None] * (.38 + .62 * np.clip(ao * 1.25, 0, 1) ** 1.2)[..., None] * expo
        bri = cv2.GaussianBlur(np.minimum(cal, 6) * (lum(cal) > 1.2)[..., None], (0, 0), 26 * e) * (.5 if noche else .22) + cv2.GaussianBlur(np.minimum(cal, 6), (0, 0), 90 * e) * (.10 if noche else .03); c = c + bri * (1, .8, .6)
        c = c * (1 + c * .06) / (1 + c * .62) * 1.38; c = np.clip(c, 0, 1) ** (1 / 2.2); g = lum(c)[..., None]; c = g + (c - g) * (1.14 if not noche else 1.06)
        c = c * (1 + (tono - .5) * (.16, .10, .02)); c = c + (paso(.55, 0, g) * (.018, .004, .03) if not noche else paso(.4, 0, g) * (.0, .006, .035)) + paso(.45, 1, g) * (.025, .012, -.03)  # sombras malva, luces cálidas
        c = c.astype('f4'); k = kuwahara(c, max(2, round(4 * e))); q = np.where(hoja, .74, .36).astype('f4')[..., None]; c = k * q + c * (1 - q); c = c + (c - cv2.GaussianBlur(c, (0, 0), 2.2 * e)) * .55
        tin = np.array([.085, .052, .045]) if not noche else np.array([.022, .018, .035]); c = c + (tin - c) * (t * (.9 if not noche else .85))[..., None]
        nuc = np.clip(cv2.GaussianBlur(fuego.astype('f4'), (0, 0), 5 * e) * 1.9 - .75, 0, 1)[..., None]; lla = np.array([.96, .40, .07]) * (1 - nuc) + np.array([1, .90, .50]) * nuc; f_ = np.clip(cv2.GaussianBlur(fuego.astype('f4'), (0, 0), max(.8, 2.4 * e)) * 2.6, 0, 1)[..., None]; c = c + (lla - c) * f_
        if nb is not None: v = np.array([.80, .82, .84]) if not noche else np.array([.20, .25, .37]); c = c + (v + bri * .25 - c) * np.clip(nb * .85, 0, .78)[..., None]
        y, x = np.mgrid[0:H, 0:W].astype('f4'); X, Y = (x / W, y / H) if not zona else ((zona[0] + x / W * (zona[2] - zona[0])) / 24, (30 - zona[3] + y / H * (zona[3] - zona[1])) / 30); vi = 1 - .34 * paso(.42, .78, np.hypot(X - .5, Y - .5)); c = c * vi[..., None] * (1 + (papel - .5) * .10)[..., None] * (1 + (aguada - .5) * .07)[..., None]; sale.append(np.clip(c, 0, 1).astype('f4'))
    return sale

def cuadricula(c, noche, zona=None, semilla=5):
    H, W = c.shape[:2]; n = W / (zona[2] - zona[0]) if zona else W / CASILLAS; g = max(1.1, n / 72); y, x = np.mgrid[0:H, 0:W].astype('f4'); d = lambda v: np.abs((v + n / 2) % n - n / 2); m = np.maximum(paso(g, g * .35, d(x + .5)), paso(g, g * .35, d(y + .5))) * (.55 + .6 * gris(np.random.default_rng(semilla), H, W, n * .6))
    m = np.clip(m, 0, 1)[..., None]; return np.clip(c * (1 - m * .34) if not noche else c + (np.array([.62, .68, .85]) - c) * m * .20, 0, 1)

def guarda(c, ruta): im = Image.fromarray((c * 255 + .5).astype('u1')); im.save(ruta + '.png'); im.save(ruta + '.webp', quality=92, method=5)

if __name__ == '__main__':
    A = argparse.ArgumentParser(); A.add_argument('dir'); A.add_argument('cual'); A.add_argument('--salida', required=True); A.add_argument('--zona', type=float, nargs=4); a = A.parse_args(); os.makedirs(a.salida, exist_ok=True); tej = {'sin': 'sin-tejados', 'con': 'con-tejados'}[a.cual]
    for h, c in zip(('dia', 'noche'), compone(f'{a.dir}/{a.cual}', a.zona)): guarda(c, f'{a.salida}/{h}_{tej}'); guarda(cuadricula(c, h == 'noche', a.zona), f'{a.salida}/{h}_{tej}_cuadricula')
