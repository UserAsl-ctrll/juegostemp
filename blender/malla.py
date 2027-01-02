"""Constructor de mallas: cada tabla, tronco o piedra es una parte con su color, su veta (loc) y su identidad (pid).

Las partes se acumulan en lotes (grupo, material, suave) y se vuelcan a Blender de una vez: millones de caras en segundos.
"""
from contextlib import contextmanager
from math import cos, pi, radians, sin
import numpy as np

def lin(c):
    """'#rrggbb' o terna sRGB 0-1 → color lineal."""
    c = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]) if isinstance(c, str) else np.asarray(c, float)
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

DIFUSO = ('agua', 'espuma', 'llama', 'brasa')  # ni contorno ni nada: agua y fuego (pid + 4)
SIN_TINTA = ('trazo', 'hoja', 'paja', 'tierra', *DIFUSO)  # lo que no lleva contorno por pieza (en la capa pid suman 2)

class Malla:
    def __init__(s, semilla=1):
        s.r = np.random.default_rng(semilla); s.pila = [np.eye(4)]; s.lotes = {}; s.grupo = 'base'; s.luces = []

    # --- azar y posición ---------------------------------------------------------------------------------
    def a(s, x, y): return float(s.r.uniform(x, y))
    def uno(s, lista): return lista[int(s.r.integers(len(lista)))]

    @contextmanager
    def en(s, x=0, y=0, z=0, g=0, e=1, gx=0, gy=0):
        """Coloca lo de dentro en (x, y, z), girado g grados (gx, gy: inclinación) y a escala e."""
        cz, sz, cx, sx, cy, sy = cos(radians(g)), sin(radians(g)), cos(radians(gx)), sin(radians(gx)), cos(radians(gy)), sin(radians(gy))
        R = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
        M = np.eye(4); M[:3, :3] = R * e; M[:3, 3] = x, y, z; s.pila.append(s.pila[-1] @ M)
        try: yield s
        finally: s.pila.pop()

    @contextmanager
    def capa(s, grupo):
        antes, s.grupo = s.grupo, grupo
        try: yield s
        finally: s.grupo = antes

    def mundo(s, p): M = s.pila[-1]; return np.asarray(p, float) @ M[:3, :3].T + M[:3, 3]

    def luz(s, x, y, z, fuerza, color=(1, .5, .18), radio=.12):
        s.luces.append((s.mundo([[x, y, z]])[0], fuerza, color, radio, s.grupo))

    # --- lo básico ---------------------------------------------------------------------------------------
    def pon(s, v, caras, mat, col, loc=None, suave=False, orienta='fuera', var=.1):
        """v: vértices; caras: lista de matrices (m, 3|4) de índices; col: color o uno por vértice; var: variación de tono."""
        v = np.asarray(v, float); loc = v if loc is None else np.asarray(loc, float); w = s.mundo(v); caras = [np.asarray(c, int) for c in (caras if isinstance(caras, list) else [caras])]
        if orienta:
            out = []
            for c in caras:
                n = np.cross(w[c[:, 1]] - w[c[:, 0]], w[c[:, 2]] - w[c[:, 0]]); mal = (n * (w[c].mean(1) - w.mean(0))).sum(1) < 0 if orienta == 'fuera' else n[:, 2] < 0
                c = c.copy(); c[mal] = c[mal][:, ::-1]; out.append(c)
            caras = out
        k = lin(col) if isinstance(col, (str, tuple)) else np.asarray(col, float); k = np.broadcast_to(k, (len(v), 3)) * (1 + s.r.uniform(-var, var)) * (1 + s.r.uniform(-var, var, 3) * .22)
        L = s.lotes.setdefault((s.grupo, mat, suave), dict(v=[], c=[], k=[], l=[], p=[], n=0))
        L['c'] += [c + L['n'] for c in caras]; L['n'] += len(v); L['v'].append(w); L['k'].append(k); L['l'].append(loc + s.r.uniform(-50, 50, 3)); L['p'].append(np.full(len(v), s.r.random()))

    def loft(s, aros, mat, col, tapas=True, suave=False, loc=None, var=.1, testa=None):
        """Une una serie de aros (n, k, 3). `testa` = color de corte: las tapas salen como madera cortada, con anillos."""
        A = np.asarray(aros, float); n, k, _ = A.shape; i, j = np.meshgrid(np.arange(n - 1), np.arange(k), indexing='ij'); q = np.stack([i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j], -1).reshape(-1, 4)
        v, caras, l = A.reshape(-1, 3), [q], None if loc is None else np.asarray(loc, float).reshape(-1, 3)
        if tapas and testa is None:
            j = np.arange(k); m = len(v); v = np.vstack([v, A[0].mean(0), A[-1].mean(0)]); caras.append(np.vstack([np.stack([np.full(k, m), j, (j + 1) % k], 1), np.stack([np.full(k, m + 1), (n - 1) * k + j, (n - 1) * k + (j + 1) % k], 1)]))
            if l is not None: l = np.vstack([l, l[:k].mean(0), l[-k:].mean(0)])
        s.pon(v, caras, mat, col, l, suave, var=var)
        if tapas and testa is not None:
            j = np.arange(k)
            for a, o in ((A[0], A[min(1, n - 1)]), (A[-1], A[-2])):
                c = a.mean(0); d = c - o.mean(0); d /= np.linalg.norm(d) + 1e-9; r = a - c; u = r[0] / (np.linalg.norm(r[0]) + 1e-9); w = np.cross(d, u); pl = np.stack([r @ u, r @ w, np.zeros(k)], 1)
                s.testa(np.vstack([a + d * .004, c + d * .006]), np.stack([np.full(k, k), j, (j + 1) % k], 1), np.vstack([pl, [[0, 0, 0]]]), testa)
    def testa(s, v, c, pl, col):
        """Corte de un tronco: `pl` son coordenadas centradas en el corazón, para los anillos."""
        antes = s.r; s.pon(v, c, 'testa', col, pl, orienta=None, var=.08); s.lotes[(s.grupo, 'testa', False)]['l'][-1] = pl + np.array([0, 0, antes.uniform(-9, 9)])

    # --- formas ------------------------------------------------------------------------------------------
    def caja(s, x, y, z, lx, ly, lz, mat='madera', col='#7a5c40', bisel=.02, tosco=.0, var=.1, suave=False):
        """Caja biselada con origen en la esquina; `tosco` mueve las esquinas para que nada quede perfecto."""
        b = min(bisel, lx * .45, ly * .45, lz * .45); q = []
        for sx in (0, 1):
            for sy in (0, 1):
                for sz in (0, 1):
                    p = np.array([sx * lx, sy * ly, sz * lz]) + s.r.uniform(-tosco, tosco, 3); d = np.array([1 - 2 * sx, 1 - 2 * sy, 1 - 2 * sz]) * b
                    for e in range(3): h = d.copy(); h[e] = 0; q.append(p + h)
        I = lambda a, b_, c, e: (a * 4 + b_ * 2 + c) * 3 + e; f = []; t = []
        for k in (0, 1): f += [[I(k, 0, 0, 0), I(k, 1, 0, 0), I(k, 1, 1, 0), I(k, 0, 1, 0)], [I(0, k, 0, 1), I(1, k, 0, 1), I(1, k, 1, 1), I(0, k, 1, 1)], [I(0, 0, k, 2), I(1, 0, k, 2), I(1, 1, k, 2), I(0, 1, k, 2)]]
        for a in (0, 1):
            for c in (0, 1): f += [[I(a, c, 0, 0), I(a, c, 1, 0), I(a, c, 1, 1), I(a, c, 0, 1)], [I(a, 0, c, 0), I(a, 1, c, 0), I(a, 1, c, 2), I(a, 0, c, 2)], [I(0, a, c, 1), I(1, a, c, 1), I(1, a, c, 2), I(0, a, c, 2)]]
        for a in (0, 1):
            for c in (0, 1):
                for e in (0, 1): t.append([I(a, c, e, 0), I(a, c, e, 1), I(a, c, e, 2)])
        v = np.array(q); eje = int(np.argmax([lx, ly, lz])); l = np.roll(v, -eje, 1); s.pon(v + [x, y, z], [np.array(f), np.array(t)], mat, col, l, suave, var=var)

    def tabla(s, x, y, z, L, A, G=.05, col='#75593f', vieja=.5, rota=False, mat='madera', var=.16):
        """Tablón a lo largo de x: ancho irregular, cantos romos, puntas desiguales y, si está rota, acabada en astillas."""
        n = max(3, int(L / .35) + 1); t = np.linspace(0, 1, n); b = min(.018, G * .4); d = .012 + .02 * vieja; iz, de = s.r.uniform(-d, d, n) * .6, A + s.r.uniform(-d, d, n) * .6; al = np.cumsum(s.r.normal(0, .004 * (1 + vieja), n)); al -= al.mean(); X = x + t * L; X[0] += s.a(-.03, .05) * vieja; X[-1] += s.a(-.06, .04) * vieja; gi = s.a(-.03, .03) * vieja
        aros = [[[X[i], y + iz[i] + b, z + al[i]], [X[i], y + de[i] - b, z + al[i] + gi * A], [X[i], y + de[i], z + al[i] + b + gi * A], [X[i], y + de[i], z + al[i] + G - b + gi * A], [X[i], y + de[i] - b, z + al[i] + G + gi * A], [X[i], y + iz[i] + b, z + al[i] + G], [X[i], y + iz[i], z + al[i] + G - b], [X[i], y + iz[i], z + al[i] + b]] for i in range(n)]; aros = np.array(aros)
        if rota:
            c = aros[-1].copy(); m = y + A * s.a(.25, .75); aros[-1][:, 0] -= s.a(.05, .15); p = c.copy(); p[:, 1] = m + (p[:, 1] - m) * .18; p[:, 0] += s.a(.08, .25); aros = np.concatenate([aros, p[None]])
        s.loft(aros, mat, col, var=var)
        if L > .5 and mat == 'madera' and s.r.random() < .8:
            for q in (x + .07, x + L - .08):
                for w in (.3, .72): s.clavo(q, y + A * w, z + G + .012)
    def clavo(s, x, y, z): a = np.arange(5) * 2 * pi / 5; s.pon(np.stack([x + cos(0) * np.cos(a) * .014, y + np.sin(a) * .014, np.full(5, z)], 1), np.array([[0, 1, 2], [0, 2, 3], [0, 3, 4]]), 'metal', '#2c2a2e', orienta='arriba')

    def viga(s, p, q, a=.12, b=None, mat='madera', col='#6d5138', var=.12):
        """Madero escuadrado entre dos puntos."""
        p, q = np.asarray(p, float), np.asarray(q, float); b = b or a; d = q - p; L = np.linalg.norm(d); d /= L; u = np.cross(d, [0, 0, 1.]); u = np.array([1., 0, 0]) if np.linalg.norm(u) < 1e-3 else u / np.linalg.norm(u); w = np.cross(u, d); n = max(2, int(L / .5) + 1); c = .2; per = [(-1 + c, -1), (1 - c, -1), (1, -1 + c), (1, 1 - c), (1 - c, 1), (-1 + c, 1), (-1, 1 - c), (-1, -1 + c)]
        aros, loc = [], []
        for t in np.linspace(0, 1, n):
            e = s.r.uniform(.93, 1.05); aros.append([p + d * L * t + u * i * a / 2 * e + w * j * b / 2 * e for i, j in per]); loc.append([[L * t, i * a / 2, j * b / 2] for i, j in per])
        s.loft(aros, mat, col, loc=loc, var=var, testa='#a98a62' if mat == 'madera' else None)

    def tronco(s, p, q, r=.1, punta=0, col='#6a4c35', seg=11, corte='#c9a878', var=.14):
        """Tronco entre dos puntos; `punta` > 0 lo afila en q a lo largo de esa longitud, dejando la madera clara al aire."""
        p, q = np.asarray(p, float), np.asarray(q, float); d = q - p; L = np.linalg.norm(d); d /= L; u = np.cross(d, [0, 0, 1.]); u = np.array([1., 0, 0]) if np.linalg.norm(u) < 1e-3 else u / np.linalg.norm(u); w = np.cross(u, d); a = np.arange(seg) * 2 * pi / seg; F = 1 + s.r.uniform(-.09, .09, seg); fin = L - punta; n = max(2, int(fin / .45) + 1)
        aro = lambda t, k: p + d * t + np.outer(np.cos(a) * F * r * k, u) + np.outer(np.sin(a) * F * r * k, w); lo = lambda t, k: np.stack([np.full(seg, t), np.cos(a) * r * k, np.sin(a) * r * k], 1)
        t = np.linspace(0, fin, n); k = s.r.uniform(.94, 1.06, n); A, l = [aro(i, j) for i, j in zip(t, k)], [lo(i, j) for i, j in zip(t, k)]
        if punta: s.loft(A, 'madera', col, loc=l, tapas=False, var=var); B = [aro(fin, k[-1]), aro(L - punta * .25, .42), aro(L, .2)]; s.loft(B, 'madera', corte, loc=[lo(fin, 1), lo(L - .1, .42), lo(L, .2)], var=var)
        else: s.loft(A, 'madera', col, loc=l, var=var, testa=corte)

    def torno(s, x, y, z, perfil, mat='liso', col='#8a6a4a', seg=16, suave=True, var=.1, ruido=0.):
        """Pieza torneada: perfil = [(radio, altura), …]."""
        a = np.arange(seg) * 2 * pi / seg; f = 1 + s.r.uniform(-ruido, ruido, (len(perfil), seg)); s.loft([np.stack([x + np.cos(a) * r * f[i], y + np.sin(a) * r * f[i], np.full(seg, z + h)], 1) for i, (r, h) in enumerate(perfil)], mat, col, suave=suave, var=var)

    def manto(s, f, nu, nv, mat, col, suave=True, var=.05, grosor=0, colores=None, orienta='arriba'):
        """Superficie f(u, v) → (x, y, z) con u, v en matrices 0-1."""
        U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); P = np.stack(np.broadcast_arrays(*f(U, V)), -1).reshape(-1, 3).astype(float); i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); q = np.stack([i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1], -1).reshape(-1, 4); s.pon(P, q, mat, col if colores is None else colores(U, V).reshape(-1, 3), suave=suave, orienta=orienta, var=var)

    def cuerda(s, pts, r=.022, col='#b39a6a', seg=6, mat='liso'):
        P = np.asarray(pts, float); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; u = np.cross(d, [0, 0, 1.]); m = np.linalg.norm(u, axis=1) < 1e-3; u[m] = [1, 0, 0]; u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(u, d); a = np.arange(seg) * 2 * pi / seg
        s.loft(P[:, None] + np.cos(a)[None, :, None] * r * u[:, None] + np.sin(a)[None, :, None] * r * w[:, None], mat, col, suave=True)

    # --- a Blender ---------------------------------------------------------------------------------------
    def vuelca(s, materiales):
        import bpy
        for (grupo, mat, suave), L in s.lotes.items():
            col = bpy.data.collections.get(grupo) or bpy.data.collections.new(grupo)
            if grupo not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(col)
            v = np.vstack(L['v']).astype('f4'); tam = np.concatenate([np.full(len(c), c.shape[1]) for c in L['c']]); idx = np.concatenate([c.ravel() for c in L['c']]).astype('i4'); me = bpy.data.meshes.new(f'{grupo}.{mat}'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(idx)); me.loops.foreach_set('vertex_index', idx); me.polygons.add(len(tam)); me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(tam)[:-1]]).astype('i4')); me.update(calc_edges=True)
            me.polygons.foreach_set('use_smooth', np.full(len(tam), suave)); k = np.ones((len(v), 4), 'f4'); k[:, :3] = np.vstack(L['k']); me.attributes.new('col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', k.ravel()); me.attributes.new('loc', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.vstack(L['l']).astype('f4').ravel()); me.attributes.new('pid', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(L['p']).astype('f4') + 2 * (mat in SIN_TINTA) + 2 * (mat in DIFUSO))
            o = bpy.data.objects.new(me.name, me); me.materials.append(materiales[mat]); col.objects.link(o); o.lightgroup = 'calido' if mat in ('llama', 'brasa') else ''
        return sum(len(c) for L in s.lotes.values() for c in L['c'])
