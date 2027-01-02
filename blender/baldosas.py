"""Las texturas continuas del terreno del juego: hierba, tierra, roca, grava y hojarasca. Se repiten sin costura.

    python baldosas.py CAPAS [muestras]      # deja CAPAS/<nombre>.exr; después, atlas.py las pinta
"""
from math import cos, pi, sin
import numpy as np
import modulos as q
import piezas as p
from malla import Malla, lin

NOMBRES = ['hierba', 'tierra', 'roca', 'grava', 'hojarasca']
INCLINA, ANCHO, ALTO, SOMBRA = q.INCLINA, 8, 8, .35
ALTO_MAX = .6           # casillas: 255 en el canal de altura
QUE = 'hierba'

def ruido(r, n, escala, caida=1.6):
    """Ruido que casa por los bordes: se dibuja en frecuencias enteras. `escala`: manchas por lado."""
    f = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)); a = np.where(f > 0, 1 / (1 + (f / escala) ** 2) ** caida, 0); v = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * a).real; return (v - v.mean()) / v.std()

def suelo(m, r, tonos, bultos, n=256):
    """Malla ondulada con color por vértice: `tonos` = del oscuro al claro."""
    a, b = ruido(r, n, 3), ruido(r, n, 14, 1.2); k = np.clip(.5 + .2 * a + .13 * b, 0, 1); T = np.array([lin(t) for t in tonos]); i = k * (len(T) - 1); j = np.minimum(i.astype(int), len(T) - 2); f = (i - j)[..., None]; C = T[j] * (1 - f) + T[j + 1] * f; h = bultos * (.5 * a + .35 * b + .25 * ruido(r, n, 40, 1))
    I = np.arange(-n // 8, n + n // 8 + 1); X, Y = np.meshgrid(I, I, indexing='ij'); v = np.stack([X * 8 / n, Y * 8 / n, h[X % n, Y % n]], -1).reshape(-1, 3); k = len(I); q0 = (np.arange(k - 1)[:, None] * k + np.arange(k - 1)).ravel()
    m.pon(v, np.stack([q0, q0 + k, q0 + k + 1, q0 + 1], 1), 'trazo', C[X % n, Y % n].reshape(-1, 3), loc=np.zeros_like(v), suave=True, orienta='arriba', var=0)
    return lambda x, y: h[int(x / 8 * n) % n, int(y / 8 * n) % n]

def reparte(r, n, sep):
    """Puntos separados entre sí, también a través del borde."""
    P = []
    for _ in range(n * 30):
        c = r.uniform(0, 8, 2)
        if all(np.hypot(*((c - o + 4) % 8 - 4)) > sep for o in P): P.append(c)
        if len(P) == n: break
    return P

def crea():
    M = Malla(1); m = Malla(50 + NOMBRES.index(QUE)); r = m.r
    if QUE == 'hierba':
        z = suelo(M, r, ['#4f6a30', '#62803a', '#7a9748', '#93a856'], .03)
        for x, y in reparte(r, 120, .4):
            with m.en(x, y, z(x, y)): q.manojo(m, m.uno(['#5f7d37', '#8ba551', '#73913f']), int(r.integers(4, 8)), .1, .1, .07)
        for x, y in reparte(r, 34, .8):
            with m.en(x, y, z(x, y) - .01): p.roca(m, m.a(.03, .065), m.uno(['#98978c', '#87867e']), .6)
    elif QUE == 'tierra':
        z = suelo(M, r, ['#775a40', '#8d6e50', '#a5845f', '#b59670'], .045)
        for x, y in reparte(r, 190, .3):
            with m.en(x, y, z(x, y) - .03): p.roca(m, m.a(.04, .14) if r.random() < .3 else m.a(.025, .06), m.uno(['#a29684', '#8f8475', '#b3a58e']), .42)
    elif QUE == 'roca':
        suelo(M, r, ['#4b4746', '#5a5552'], .02)
        for k, (x, y) in enumerate(reparte(r, 330, .34)):
            with m.en(x, y, m.a(-.02, .1)): p.roca(m, m.a(.24, .40), m.uno(['#8f8a84', '#817d7a', '#9b958c', '#77736f', '#a29a8d']), m.a(.5, .85))
        for x, y in reparte(r, 150, .2):
            with m.en(x, y, .14): p.roca(m, m.a(.05, .13), m.uno(['#8f8a84', '#a29a8d']))
    elif QUE == 'grava':
        z = suelo(M, r, ['#8d7c62', '#a8957a', '#bda98a', '#cbb996'], .04)
        for x, y in reparte(r, 620, .17):
            with m.en(x, y, z(x, y) - .01): p.roca(m, m.a(.04, .1), m.uno(['#9a9488', '#b0a897', '#857f78', '#a08c72']), .55)
    else:
        z = suelo(M, r, ['#4a4429', '#5d5632', '#6f6a3b', '#7b7a45'], .05)
        for x, y in reparte(r, 900, .05):
            a = m.a(0, 2 * pi); L = m.a(.05, .1); c, s = cos(a), sin(a); w = L * .45; h = z(x, y) + m.a(.012, .05); m.pon([(x, y, h), (x + c * L * .5 - s * w, y + s * L * .5 + c * w, h + .015), (x + c * L, y + s * L, h), (x + c * L * .5 + s * w, y + s * L * .5 - c * w, h + .01)], np.array([[0, 1, 2, 3]]), 'trazo', m.uno(['#8a6a35', '#9b7a3c', '#6d5a30', '#7f8040', '#a5843f', '#70402a']), orienta='arriba', var=.15)
        for x, y in reparte(r, 46, .6): a = m.a(0, 2 * pi); L = m.a(.2, .5); h = z(x, y) + .03; m.tronco((x, y, h), (x + cos(a) * L, y + sin(a) * L, h + .03), .016, .5, col='#5b4633', seg=6)
        for x, y in reparte(r, 40, .7):
            with m.en(x, y, z(x, y)): q.manojo(m, '#6f8a3e', 6, .13, .1, .08)
    for lote in list(m.lotes): 
        if lote[1] == 'roca': m.lotes[(lote[0], 'piedra', lote[2])] = m.lotes.pop(lote)  # la veta de `piedra` viaja con la pieza, así las copias del borde son iguales
    for i in (-1, 0, 1):
        for j in (-1, 0, 1): q.funde(M, m, i * 8, j * 8)
    return M, None

if __name__ == '__main__':
    import sys
    import render
    yo = sys.modules['baldosas'] = sys.modules['__main__']
    for n in NOMBRES: yo.QUE = n; render.saca(render.prepara(ANCHO * q.PX, int((sys.argv + [16])[2]), 'baldosas'), f'{sys.argv[1]}/{n}')
