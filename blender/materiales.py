"""Materiales pintados: todos leen el color y la veta que trae cada parte, y añaden grano, grietas, manchas y relieve."""
import bpy
from malla import lin

class N:
    """Atajo para encadenar nodos."""
    def __init__(s, mat): mat.use_nodes = True; s.t = mat.node_tree; s.t.nodes.clear()
    def __call__(s, tipo, *ent, sal=0, **prop):
        n = s.t.nodes.new('ShaderNode' + tipo)
        for k, v in prop.items(): setattr(n, k, v)
        for i, e in enumerate(ent):
            if e is None: continue
            if isinstance(e, bpy.types.NodeSocket): s.t.links.new(e, n.inputs[i])
            else: n.inputs[i].default_value = e
        return n.outputs[sal]
    def ruido(s, vec, esc, det=4, dist=0): n = s.t.nodes.new('ShaderNodeTexNoise'); s.t.links.new(vec, n.inputs['Vector']); n.inputs['Scale'].default_value = esc; n.inputs['Detail'].default_value = det; n.inputs['Distortion'].default_value = dist; return n.outputs[0]
    def rango(s, v, a, b, c, d): return s('MapRange', v, a, b, c, d)
    def esc(s, vec, x, y, z): return s('VectorMath', vec, (x, y, z), operation='MULTIPLY')
    def por(s, col, v): n = s.t.nodes.new('ShaderNodeVectorMath'); n.operation = 'SCALE'; s.t.links.new(col, n.inputs[0]); s.t.links.new(v, n.inputs['Scale']); return n.outputs[0]
    def mul(s, a, b): return s('Math', a, b, operation='MULTIPLY')
    def mezcla(s, k, a, b):
        n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; E = [e for e in n.inputs if e.enabled]
        for e, v in zip(E, (k, a, b)): s.t.links.new(v, e) if isinstance(v, bpy.types.NodeSocket) else setattr(e, 'default_value', v)
        return [o for o in n.outputs if o.enabled][0]

def crea(marco=(26, 32)):
    """marco: casillas que cubren las imágenes pintadas del suelo."""
    M = {}; fx, fy = 1 / marco[0], 1 / marco[1]
    def nuevo(nombre, f, rug=.9, relieve=.0, brillo=.15):
        m = bpy.data.materials.new(nombre); n = N(m); at = lambda a, sal: n('Attribute', attribute_name=a, sal=sal); col, loc, pos = at('col', 0), at('loc', 1), n('NewGeometry'); c, h = f(n, col, loc, pos); b = n.t.nodes.new('ShaderNodeBsdfPrincipled'); n.t.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug; b.inputs['Specular IOR Level'].default_value = brillo
        if h is not None: q = n.t.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = relieve; q.inputs['Distance'].default_value = .03; n.t.links.new(h, q.inputs['Height']); n.t.links.new(q.outputs[0], b.inputs['Normal'])
        o = n.t.nodes.new('ShaderNodeOutputMaterial'); n.t.links.new(b.outputs[0], o.inputs[0]); aov = n.t.nodes.new('ShaderNodeOutputAOV'); aov.aov_name = 'pid'; n.t.links.new(at('pid', 2), aov.inputs[1]); M[nombre] = m; return b, n

    def madera(n, col, loc, pos):
        g = n.ruido(n.esc(loc, 1.1, 15, 15), 1.5, 5, .7); f = n.ruido(n.esc(loc, 1.6, 42, 42), 1.5, 3, .3); raja = n.rango(n.ruido(n.esc(loc, .9, 24, 24), 1.3, 2, .5), .32, .39, .3, 1); nudo = n('TexVoronoi', n.esc(loc, 1.5, 5.5, 5.5), None, 1., sal=0); nudo = n.rango(nudo, .05, .15, .42, 1); mancha = n.rango(n.ruido(pos, 1.1, 3), .3, .7, .74, 1.22); gris = n.rango(n.ruido(pos, 2.3, 2), .42, .66, 0, .55)
        k = n.mul(n.mul(n.rango(g, .3, .7, .5, 1.42), n.rango(f, .3, .7, .84, 1.14)), n.mul(raja, n.mul(nudo, mancha))); viejo = n.mezcla(gris, col, (*lin('#7d766c'), 1)); return n.por(viejo, k), n.mul(n.mul(g, raja), nudo)
    nuevo('madera', madera, .85, .8)

    def testa(n, col, loc, pos):
        s = n('SeparateXYZ', loc); nn = s.node; r = n('Math', n.mul(nn.outputs[0], nn.outputs[0]), n.mul(nn.outputs[1], nn.outputs[1]), operation='ADD'); r = n('Math', r, .5, operation='POWER'); w = n.ruido(loc, 9, 2); t = n('Math', n.mul(r, 250.), n.mul(w, 9.), operation='ADD'); an = n.rango(n('Math', t, operation='SINE'), -1, 1, .62, 1.12); bor = n.rango(r, .05, .17, 1.12, .78); raja = n.rango(n.ruido(loc, 26, 2, 1), .34, .4, .45, 1)
        return n.por(col, n.mul(n.mul(an, bor), raja)), an
    nuevo('testa', testa, .9, .4)

    def roca(n, col, loc, pos):
        g = n.ruido(pos, 1.3, 5, .4); f = n.ruido(n.esc(pos, 1, 1, 2.2), 7, 6, .5); v = n.t.nodes.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = 1.25; ro = n.ruido(pos, 2.5, 3); va = n('VectorMath', pos, n.por(n('CombineXYZ', ro, ro, ro), n('Value')), operation='ADD'); va.node.inputs[1].links[0].from_node.inputs['Scale'].links[0].from_node.outputs[0].default_value = .9; n.t.links.new(va, v.inputs['Vector']); raja = n.rango(v.outputs[0], .0, .022, .34, 1)
        musgo = n.mul(n.rango(n('SeparateXYZ', n('NewGeometry', sal=1), sal=2), .72, .95, 0, 1), n.rango(n.ruido(pos, .85, 4), .54, .64, 0, .8)); k = n.mul(n.mul(n.rango(g, .3, .7, .74, 1.24), n.rango(f, .3, .7, .78, 1.2)), raja); c = n.mezcla(musgo, n.por(col, k), (*lin('#65743a'), 1)); return c, n.mul(f, raja)
    nuevo('roca', roca, .95, .55)

    def simple(a, b, fr, det=4, pos_=False): return lambda n, col, loc, pos: (lambda g: (n.por(col, n.rango(g, .3, .7, a, b)), g))(n.ruido(pos if pos_ else loc, fr, det, .3))
    nuevo('liso', simple(.76, 1.2, 7), .8, .25); nuevo('metal', simple(.6, 1.35, 9), .42, .2, .6)[0].inputs['Metallic'].default_value = .55; nuevo('hoja', simple(.72, 1.3, 2.2, 3, True), .8, 0); nuevo('trazo', simple(.9, 1.1, 5), 1, 0); nuevo('tejido', simple(.82, 1.14, 16), .95, .3); nuevo('hierba', simple(.8, 1.18, 9, 4, True), .95, .2); nuevo('piedra', simple(.66, 1.24, 6, 6), .95, .6)
    nuevo('paja', lambda n, col, loc, pos: (lambda g, h: (n.por(col, n.mul(n.rango(g, .3, .7, .7, 1.25), n.rango(h, .3, .7, .78, 1.18))), g))(n.ruido(n.esc(loc, 1, 20, 20), 2, 3), n.ruido(pos, 1.4, 3)), .9, .5)
    nuevo('espuma', simple(.9, 1.08, 5, 3, True), .6, 0)
    def lona(n, col, loc, pos):
        g = n.ruido(loc, 1.7, 5, .6); t = n.ruido(n.esc(loc, 60, 60, 60), 1, 1); man = n.rango(n.ruido(loc, 2.6, 6, .8), .5, .68, 0, .55); return n.mezcla(man, n.por(col, n.mul(n.rango(g, .3, .7, .82, 1.13), n.rango(t, .3, .7, .95, 1.04))), (*lin('#8d7f66'), 1)), g
    nuevo('lona', lona, .95, .35)
    def teja(n, col, loc, pos):
        """Hiladas de teja o pizarra en coordenadas de faldón (x a lo largo del alero, y cuesta abajo), con musgo y hollín."""
        b = n.t.nodes.new('ShaderNodeTexBrick'); n.t.links.new(loc, b.inputs['Vector']); b.offset = .5; E = b.inputs; E['Color1'].default_value = (.72, .72, .72, 1); E['Color2'].default_value = (1.28, 1.28, 1.28, 1); E['Mortar'].default_value = (.34, .34, .34, 1); E['Scale'].default_value = 1; E['Mortar Size'].default_value = .011; E['Mortar Smooth'].default_value = .4; E['Brick Width'].default_value = .125; E['Row Height'].default_value = .105
        g = n.ruido(pos, 1.7, 4); return n.por(n('VectorMath', col, b.outputs[0], operation='MULTIPLY'), n.rango(g, .3, .7, .78, 1.2)), b.outputs[1]
    nuevo('teja', teja, .9, .2)
    for nombre, col, f in (('llama', (1, .36, .07), 16), ('brasa', (1, .18, .03), 7)):
        m = bpy.data.materials.new(nombre); n = N(m); e = n.t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = f; o = n.t.nodes.new('ShaderNodeOutputMaterial'); n.t.links.new(e.outputs[0], o.inputs[0]); v = n.t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'pid'; n.t.links.new(n('Attribute', attribute_name='pid', sal=2), v.inputs[1]); M[nombre] = m
    for nombre, rug in (('tierra', .97), ('agua', .22)):  # pintados aparte (suelo.py): imagen de color y de relieve en coordenadas de mapa
        if f'{nombre}.color' not in bpy.data.images: continue
        def f(n, col, loc, pos, q=nombre):
            im = lambda s: n('TexImage', n('VectorMath', n.esc(pos, fx, fy, 0), (fx, fy, 0), operation='ADD'), image=bpy.data.images[f'{q}.{s}'], interpolation='Cubic', extension='EXTEND')
            return im('color'), im('relieve')
        nuevo(nombre, f, rug, .7 if nombre == 'tierra' else .35, .15 if nombre == 'tierra' else .5)
    return M
