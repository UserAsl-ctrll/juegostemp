"""Construye la escena en Blender y la renderiza por capas (sol, cielo y fuego por separado): de un render salen el día y la noche.

    python render.py --ancho 3072 --muestras 64 --salida DIR [--tejados] [--zona x0 y0 x1 y1] [--tinta]
"""
import argparse, importlib, math, sys, time
import bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from malla import SIN_TINTA
from materiales import N, crea as materiales
INCLINA = math.radians(12)  # la cámara mira 12° por debajo de la vertical: se ve la cara sur de todo

escena = None  # el módulo del mapa: escena (campamento) o ciudad

def prepara(ancho, muestras, mapa='escena'):
    global escena, INCLINA; escena = importlib.import_module(mapa); INCLINA = math.radians(getattr(escena, 'INCLINA', 12))
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; t = time.time()
    m, suelo = escena.crea(); print(f'piezas {time.time() - t:.0f} s', flush=True); M = materiales((escena.ANCHO + 2, escena.ALTO + 2)); n = m.vuelca(M); print(f'{n / 1e6:.2f} M caras, {len(m.luces)} luces, {time.time() - t:.0f} s', flush=True)
    for o in bpy.data.objects: o.is_holdout = getattr(escena, 'TRANSPARENTE', False) and o.name.startswith('suelo.')  # piezas sueltas: el suelo tapa y rebota luz, pero no sale
    v = s.view_layers[0]
    for g in ('sol', 'cielo', 'calido'): v.lightgroups.add(name=g)
    w = bpy.data.worlds.new('cielo'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .76, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1; w.lightgroup = 'cielo'
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 4; l.angle = math.radians(2.2); o = bpy.data.objects.new('sol', l); o.rotation_euler = (math.radians(-28), math.radians(-38), 0); o.lightgroup = 'sol'; s.collection.objects.link(o)
    for i, (p, e, c, r, g) in enumerate(m.luces): l = bpy.data.lights.new(f'f{i}', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new(l.name, l); o.location = p; o.lightgroup = 'calido'; s.collection.objects.link(o)
    # cámara ortográfica inclinada; el píxel se ensancha 1/cos para que el suelo siga siendo una cuadrícula exacta
    W, H = escena.ANCHO, escena.ALTO; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.sensor_fit = 'HORIZONTAL'; c.ortho_scale = W; c.clip_end = 200; o = bpy.data.objects.new('c', c); o.location = (W / 2, H / 2 - 50 * math.sin(INCLINA), 50 * math.cos(INCLINA)); o.rotation_euler = (INCLINA, 0, 0); s.collection.objects.link(o); s.camera = o
    R = s.render; R.engine = 'CYCLES'; R.resolution_x = ancho; R.resolution_y = round(ancho * H / W); R.film_transparent = getattr(escena, 'TRANSPARENTE', False); R.pixel_aspect_x = 1 / math.cos(INCLINA); R.use_persistent_data = True; C = s.cycles; C.device = 'CPU'; C.samples = muestras; C.use_adaptive_sampling = True; C.adaptive_threshold = .03; C.use_denoising = False; C.max_bounces = 3; C.diffuse_bounces = 2; C.glossy_bounces = 1; C.transmission_bounces = 0; C.caustics_reflective = C.caustics_refractive = False; C.sample_clamp_indirect = 3; C.use_light_tree = True; s.view_settings.view_transform = 'Raw'
    v.use_pass_z = v.use_pass_normal = v.use_pass_diffuse_color = v.use_pass_ambient_occlusion = True; w.light_settings.distance = .9; a = v.aovs.add(); a.name = 'pid'; a.type = 'VALUE'; w.light_settings.distance = getattr(escena, 'SOMBRA', .9)
    I = R.image_settings; hasattr(I, 'media_type') and setattr(I, 'media_type', 'MULTI_LAYER_IMAGE'); I.file_format = 'OPEN_EXR_MULTILAYER'; I.color_depth = '16'; I.exr_codec = 'ZIP'
    return s

def tejados(si):
    c = bpy.data.collections.get('tejados')
    if c: c.hide_render = not si

def limpia(s, ruta):
    """Quita el ruido de cada luz con OIDN guiado por color y relieve, y guarda un EXR por capa junto al principal."""
    g = bpy.data.node_groups.new('limpia', 'CompositorNodeTree'); s.compositing_node_group = g; s.render.compositor_device = 'CPU'; R = g.nodes.new('CompositorNodeRLayers'); F = g.nodes.new('CompositorNodeOutputFile'); F.directory, F.file_name = ruta.rsplit('/', 1); F.file_name += '_luz_'; F.format.media_type = 'MULTI_LAYER_IMAGE'; F.format.color_depth = '16'; F.format.exr_codec = 'ZIP'; F.file_output_items.clear()
    for k in ('sol', 'cielo', 'calido'):
        d = g.nodes.new('CompositorNodeDenoise'); g.links.new(R.outputs[f'Combined_{k}'], d.inputs['Image']); g.links.new(R.outputs['Diffuse Color'], d.inputs['Albedo']); g.links.new(R.outputs['Normal'], d.inputs['Normal']); F.file_output_items.new('RGBA', k); g.links.new(d.outputs[0], F.inputs[k])

def saca(s, ruta, zona=None):
    R = s.render; W, H = escena.ANCHO, escena.ALTO; x0, y0, x1, y1 = zona or (0, 0, W, H); R.use_border = R.use_crop_to_border = bool(zona); R.border_min_x, R.border_max_x, R.border_min_y, R.border_max_y = x0 / W, x1 / W, y0 / H, y1 / H; t = time.time(); limpia(s, ruta); R.filepath = ruta + '.exr'; bpy.ops.render.render(write_still=True); print(f'{ruta} {time.time() - t:.0f} s', flush=True)

def tinta(s, ruta, zona=None):
    """Freestyle: contornos y aristas de lo construido y de las rocas, con trazo marrón oscuro que tiembla y cambia de grosor."""
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.split('.')[1] in SIN_TINTA: o.hide_render = True
        if o.type == 'LIGHT': o.hide_render = True
    R = s.render; R.use_freestyle = True; R.film_transparent = True; s.cycles.samples = 1; s.cycles.max_bounces = 0; v = s.view_layers[0]; f = v.freestyle_settings; f.as_render_pass = True; f.use_culling = True; f.crease_angle = math.radians(118); R.line_thickness_mode = 'ABSOLUTE'; e = R.resolution_x / 3072
    for l in list(f.linesets): f.linesets.remove(l)
    for nombre, grueso, sil, ari, alfa in getattr(escena, 'TRAZOS', (('contorno', 3.3, True, False, .95), ('aristas', 1.5, False, True, .6))):
        l = f.linesets.new(nombre); l.select_silhouette = sil; l.select_border = sil; l.select_crease = ari; l.select_contour = sil; l.linestyle = k = bpy.data.linestyles.new(nombre); k.color = (.035, .018, .012); k.alpha = alfa; k.thickness = grueso * e; k.caps = 'ROUND'
        q = k.geometry_modifiers.new('tiembla', 'PERLIN_NOISE_1D'); q.amplitude = 2.2 * e; q.frequency = 6; q.octaves = 3; q = k.thickness_modifiers.new('presion', 'ALONG_STROKE'); q.value_min, q.value_max = .45, 1.25; q.blend = 'MULTIPLY'; c = q.curve.curves[0]; c.points[0].location = (0, .2); c.points[1].location = (1, .1); c.points.new(.4, 1); q.curve.update()
    saca_ = s.compositing_node_group; s.compositing_node_group = None; W, H = escena.ANCHO, escena.ALTO; x0, y0, x1, y1 = zona or (0, 0, W, H); R.use_border = R.use_crop_to_border = bool(zona); R.border_min_x, R.border_max_x, R.border_min_y, R.border_max_y = x0 / W, x1 / W, y0 / H, y1 / H
    t = time.time(); R.filepath = ruta + '_tinta.exr'; bpy.ops.render.render(write_still=True); print(f'tinta {time.time() - t:.0f} s', flush=True)

def niebla(s, ruta):
    """Un volumen real de niebla baja: se posa al sur, sobre el río y al pie de los riscos. Todo lo demás recorta (holdout)."""
    s.compositing_node_group = None; R = s.render; R.film_transparent = True; R.resolution_x //= 4; R.resolution_y //= 4; s.cycles.samples = 24; s.cycles.volume_bounces = 0; s.world.node_tree.nodes['Background'].inputs[1].default_value = 1
    for o in bpy.data.objects:
        if o.type == 'MESH': o.is_holdout = True; o.hide_render = o.hide_render or 'hoja' in o.name
        if o.type == 'LIGHT': o.hide_render = True
    bpy.ops.mesh.primitive_cube_add(size=1, location=(12, 15, .9)); c = bpy.context.object; c.scale = (28, 34, 2.6); m = bpy.data.materials.new('niebla'); n = N(m); pos = n('NewGeometry'); x = n('SeparateXYZ', pos).node; r = n.ruido(n.esc(pos, 1, 1, .6), .32, 5, 1.2); f = n.ruido(pos, 1.1, 4, .6)
    sur = n.rango(x.outputs[1], 7.5, 0, 0, 1); oeste = n.rango(x.outputs[0], 4, .5, 0, .8); este = n.rango(x.outputs[0], 21.2, 24, 0, .75); norte = n.rango(x.outputs[1], 26, 30, 0, .6); borde = n('Math', n('Math', sur, oeste, operation='MAXIMUM'), n('Math', este, norte, operation='MAXIMUM'), operation='MAXIMUM'); alto = n.rango(x.outputs[2], 0, 2.1, 1, 0)
    d = n.mul(n.mul(n.mul(borde, alto), n.rango(r, .38, .6, 0, 1)), n.rango(f, .3, .7, .4, 1.3)); v = n.t.nodes.new('ShaderNodeVolumeScatter'); n.t.links.new(n.mul(d, 1.5), v.inputs['Density']); o = n.t.nodes.new('ShaderNodeOutputMaterial'); n.t.links.new(v.outputs[0], o.inputs['Volume']); c.data.materials.append(m)
    t = time.time(); R.filepath = ruta + '_niebla.exr'; bpy.ops.render.render(write_still=True); print(f'niebla {time.time() - t:.0f} s', flush=True)

if __name__ == '__main__':
    A = argparse.ArgumentParser(); A.add_argument('--mapa', default='escena'); A.add_argument('--ancho', type=int, default=3072); A.add_argument('--muestras', type=int, default=64); A.add_argument('--salida', required=True); A.add_argument('--tejados', action='store_true'); A.add_argument('--tinta', action='store_true'); A.add_argument('--niebla', action='store_true'); A.add_argument('--zona', type=float, nargs=4); a = A.parse_args(); s = prepara(a.ancho, a.muestras, a.mapa); tejados(a.tejados); r = a.salida + ('/con' if a.tejados else '/sin'); niebla(s, r) if a.niebla else (tinta if a.tinta else saca)(s, r, a.zona)
