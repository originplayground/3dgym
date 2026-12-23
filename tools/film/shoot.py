"""Path-traces a take written by dump.mjs.
    python shoot.py <person.glb> <take dir> <hdri> <out dir> '{"shot":"face","w":720,"h":900,"spp":48,"frames":[0,1]}'
Coordinates stay Y-up exactly as in the app; the camera is simply aimed with that in mind.
"""
import sys, os, json, time, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
from mathutils import Matrix, Vector
from glb import Person
from person import Actor, Nodes, lin, unit, cloth
from looks import LOOKS, dress

GLB, TAKE, HDRI, OUT, a = sys.argv[1:6]; a = json.loads(a); os.makedirs(OUT, exist_ok=True)
take = json.load(open(f'{TAKE}/take.json')); who = take['who']; look = LOOKS[who]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
YZ = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))  # what the importer adds to turn Y up into Z up, undone below

# ---- the world: one colour for the set and the machine (src/humans/looks.js), skin and clothes are what is left
room = a.get('room', {}); COAT = room.get('world') or {}
lin = lambda h: tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in (((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255)) + (1,)

# ---- machine
METAL = {'zinc': (.62, .62, .63, .24, 1.), 'cable': (.03, .03, .03, .45, 0.)}
def paint(name, old):
    m = bpy.data.materials.new('m-' + name); N = Nodes(m); tc = N('ShaderNodeTexCoord').outputs['Object']
    c = old.diffuse_color[:]; p = old.node_tree.nodes.get('Principled BSDF') if old.use_nodes else None
    if p: c = p.inputs['Base Color'].default_value[:]
    r, me = (p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value) if p else (.5, 0); depth, sc_ = .00006, 900.
    if name == 'powder-coat': r, me, depth, sc_ = .42, 0., .00010, 1400.
    elif name == 'upholstery': r, me, depth, sc_ = .46, 0., .00022, 700.; c = tuple(max(x, .012) for x in c[:3]) + (1,)
    elif name == 'rubber': r, me, depth, sc_ = .72, 0., .00012, 1100.
    elif name in METAL: c = METAL[name][:3] + (1,); r, me = METAL[name][3:]; depth = 0.
    if COAT and name not in METAL and not me > .5: c = lin(COAT['pad' if name == 'upholstery' else 'dark' if name == 'rubber' else 'frame'])
    n = N('ShaderNodeTexNoise', Vector=tc, Scale=sc_, Detail=3.).outputs[0]; wear = N('ShaderNodeTexNoise', Vector=tc, Scale=14., Detail=8., Roughness=.7).outputs[0]
    rr = N.math('ADD', r - .10, N.math('MULTIPLY', wear, .2)); kw = dict(Normal=N('ShaderNodeBump', Strength=.7, Distance=1., Height=N.math('MULTIPLY', n, depth)).outputs[0]) if depth else {}
    N.out(N('ShaderNodeBsdfPrincipled', Base_Color=c, Roughness=rr, Metallic=me, **kw).outputs[0]); return m
bpy.ops.import_scene.gltf(filepath=f'{TAKE}/machine.glb'); parts = {}
for o in [o for o in sc.objects if o.parent is None]: parts[int(o.name.split('.')[0][1:])] = o
for o in list(sc.objects):
    if o.type == 'MESH' and o.data.users >= 1:
        for s in o.material_slots:
            k = s.material.name.split('.')[0]
            if not s.material.name.startswith('m-'): s.material = bpy.data.materials.get(f'm-{s.material.name}') or paint(k, s.material)
to = lambda e: Matrix(np.array(e).reshape(4, 4).T.tolist())
FIX = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))  # importer bakes Y-up vertices to Z-up; rotate them back
def place(i, e): parts[i].matrix_world = to(e) @ FIX
for i, e in enumerate(take['base']):
    if i in parts: place(i, e)

# cables and weight stacks: vertices rewritten per frame, as an offset [x, y, z] for the masked ones or as every vertex
BEND = {}
for i, k in zip(take['bends'], take['mask']):
    me = parts[i].data; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); BEND[i] = co.reshape(-1, 3), None if k is None else np.frombuffer(base64.b64decode(k), np.uint8).astype(bool)
    if k is None:  # a cable turns as it wraps: normals follow the shape instead of the ones it was exported with
        if 'custom_normal' in me.attributes: me.attributes.remove(me.attributes['custom_normal'])
        me.shade_smooth()
def bend(f):
    up = lambda e: np.stack([e[:, 0], -e[:, 2], e[:, 1]], 1)
    for i, e in zip(take['bends'], f['b']):
        co, k = BEND[i]
        if isinstance(e, str): new = up(np.frombuffer(base64.b64decode(e), np.float32).reshape(-1, 3)); assert new.shape == co.shape, f'part {i}: the importer changed the vertices'
        else: new = co if e is None else co + k[:, None] * up(np.array([e], np.float32))
        parts[i].data.vertices.foreach_set('co', new.astype(np.float32).ravel()); parts[i].data.update()

# ---- person
person = Person(GLB); person.edit(take['shape']); look = dress(look, take['recipe'])
actor = Actor(person, who, look, None, vellus=a.get('vellus', 26000))

# ---- set: a seamless cove poured in one colour, as in src/humans/stage.js. Without a world: a photographed gym over a real floor
w = bpy.data.worlds.new('w'); sc.world = w; N = Nodes(w)
def cove():
    c = lin(COAT['set']); N.out(N('ShaderNodeBackground', Color=(1, .985, .965, 1), Strength=room.get('light', .5)).outputs[0])
    prof = [(.001, 0), (3, 0), (5.4, 0)] + [(5.4 + 2.8 * np.sin(t), 2.8 - 2.8 * np.cos(t)) for t in np.linspace(0, np.pi / 2, 33)[1:]] + [(8.2, 11)]; n = 160
    vs = [(r * np.cos(t), y, r * np.sin(t) + .6) for r, y in prof for t in np.linspace(0, 2 * np.pi, n, endpoint=False)]; fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]
    me = bpy.data.meshes.new('cove'); me.from_pydata(vs, [], fs); me.shade_smooth(); o = bpy.data.objects.new('cove', me); sc.collection.objects.link(o)
    m = bpy.data.materials.new('cove'); M = Nodes(m); tc = M('ShaderNodeTexCoord').outputs['Object']; y = M('ShaderNodeSeparateXYZ', Vector=tc).outputs[1]; grain = M('ShaderNodeTexNoise', Vector=tc, Scale=160., Detail=3.).outputs[0]; wash = M('ShaderNodeTexNoise', Vector=tc, Scale=.9, Detail=2.).outputs[0]
    col = M.mix(M.math('ADD', M.math('MULTIPLY', wash, .10), M.math('MULTIPLY', grain, .05)), c, tuple(min(1, x * 1.35 + .004) for x in c[:3]) + (1,))
    M.out(M('ShaderNodeBsdfPrincipled', Base_Color=col, Roughness=.78, Emission_Color=c, Emission_Strength=M.math('MULTIPLY', M.ramp(y, 0., 1., 0., 1.), room.get('glow', .3)), Normal=M('ShaderNodeBump', Strength=.35, Distance=1., Height=M.math('MULTIPLY', grain, .0005)).outputs[0]).outputs[0]); me.materials.append(m)
def gym():
    co = N('ShaderNodeTexCoord').outputs['Generated']
    m = N('ShaderNodeMapping', dict(vector_type='POINT'), Vector=co, Rotation=(np.pi / 2, 0, 0)); m2 = N('ShaderNodeMapping', Vector=m.outputs[0], Rotation=(0, 0, np.radians(room.get('turn', 0))))
    env = N('ShaderNodeTexEnvironment', dict(image=bpy.data.images.load(HDRI)), Vector=m2.outputs[0]); bg = N('ShaderNodeBackground', Color=env.outputs[0], Strength=room.get('light', 1.)); bg2 = N('ShaderNodeBackground', Color=env.outputs[0], Strength=room.get('back', room.get('light', 1.)))
    o = N.t.nodes.new('ShaderNodeOutputWorld'); N.t.links.new(N('ShaderNodeMixShader', _0=N('ShaderNodeLightPath').outputs[0], _1=bg.outputs[0], _2=bg2.outputs[0]).outputs[0], o.inputs[0])
    fl = bpy.data.materials.new('floor'); N = Nodes(fl); tc = N('ShaderNodeTexCoord').outputs['Object']; sp = N('ShaderNodeTexVoronoi', Vector=tc, Scale=260.); fleck = N.ramp(N('ShaderNodeSeparateColor', Color=sp.outputs[1]).outputs[0], .93, .95)
    wear = N('ShaderNodeTexNoise', Vector=tc, Scale=2.2, Detail=8., Roughness=.62).outputs[0]; base = N.mix(fleck, tuple(room.get('floor', (.018, .018, .019))) + (1,), (.09, .10, .12, 1)); base = N.mix(N.ramp(wear, .4, .75, 0, .35), base, (.05, .048, .045, 1))
    fs = N('ShaderNodeBsdfPrincipled', Base_Color=base, Roughness=N.math('ADD', .42, N.math('MULTIPLY', wear, .3)), Normal=N('ShaderNodeBump', Strength=.6, Distance=1., Height=N.math('MULTIPLY', N('ShaderNodeTexNoise', Vector=tc, Scale=420., Detail=4.).outputs[0], .0006)).outputs[0]).outputs[0]
    R = room.get('floorSize', 5.); from person import cut  # the floor dissolves into the photographed one
    N.out(cut(N, fs, N.ramp(N('ShaderNodeVectorMath', dict(operation='LENGTH'), _0=tc).outputs[1], R * .35, R * .98, 1., 0.)))
    bpy.ops.mesh.primitive_circle_add(vertices=96, radius=R, fill_type='NGON', rotation=(-np.pi / 2, 0, 0)); bpy.context.object.data.materials.append(fl)
cove() if COAT else gym()
def area(pos, at, size, power, col, spread=2.6):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = col; l.spread = spread; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.matrix_world = Matrix.Translation(pos) @ (Vector(pos) - Vector(at)).to_track_quat('Z', 'Y').to_matrix().to_4x4(); o.visible_camera = False
for l in a.get('lights', []): area(*l)

# ---- camera
f0 = take['frames'][0]; at = lambda n: np.array(f0['p'][take['names'].index(n)]); H = at('head')
SH = dict(face=(H + [0, .048, .05], .95, .30, .03, 85), three=(H + [0, .035, .03], 1.05, .72, .02, 85), torso=(H + [0, -.16, 0], 2.3, .55, .04, 70), full=(np.array([H[0], .82, .12]), 5.0, .60, .05, 60))
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.sensor_width = 36; cam.sensor_height = 36; cam.clip_start = .02
def aim(tgt, dist, az, el, roll=0.):
    d = np.array([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)]); p = tgt + d * dist; z = d; x = unit(np.cross([0, 1, 0], z)); y = np.cross(z, x); co.matrix_world = Matrix(np.r_[np.c_[x, y, z, p], [[0, 0, 0, 1]]].tolist())
cam.dof.use_dof = True
r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = a.get('spp', 48); c.use_adaptive_sampling = True; c.adaptive_threshold = a.get('noise', .03); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
c.max_bounces = 8; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.use_light_tree = True; sc.cycles_curves.shape = 'RIBBONS'
r.use_persistent_data = True; r.threads_mode = 'FIXED'; r.threads = a.get('threads', 4); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = a.get('grade', 'AgX - Medium High Contrast'); sc.view_settings.exposure = a.get('exposure', 0.)
r.image_settings.file_format = 'PNG'; r.film_transparent = False
if a.get('blur'): r.use_motion_blur = True; r.motion_blur_shutter = .5
def shot(b, k):  # one frame through one camera
    f = take['frames'][k]; t0 = time.time(); P = actor.move(f); H = np.array(f0['p'][take['names'].index('head')])
    for i, e in zip(take['moving'], f['m']):
        if i in parts: place(i, e)
    bend(f)
    tgt, dist, az, el, lens = SH[b.get('shot', 'full')]; tgt = np.array(b.get('at', tgt)); dist, az, el, lens = b.get('dist', dist), b.get('az', az), b.get('el', el), b.get('lens', lens); mv = b.get('cam', [0, 0]); n = k - a.get('frames', [0])[0]
    if 'drift' in b: q = 2 * np.pi * k / b['drift'][1]; az += b['drift'][0] * np.sin(q); el += .4 * b['drift'][0] * np.cos(q)  # a hand-held camera breathes, and comes back to where it began
    cam.lens = lens; cam.dof.aperture_fstop = b.get('fstop', 2.8); r.resolution_x, r.resolution_y = b['w'], b['h']; cam.sensor_fit = 'VERTICAL' if b['h'] > b['w'] else 'HORIZONTAL'
    if 'crop' in b: x0, y0, x1, y1 = b['crop']; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0
    else: r.use_border = False
    aim(tgt, dist * (1 + mv[1] * n), az + mv[0] * n, el); e = P['cornea']; s = e[:, 0] * np.sin(az) > 0; e = e[s] if s.any() else e; c = np.array(co.matrix_world.translation); d = np.array(co.matrix_world.col[2][:3])
    cam.dof.focus_distance = b.get('focus') or float((c - e.mean(0)) @ d) if b.get('shot') != 'full' else dist
    r.filepath = f"{OUT}/{b.get('name', '')}{k:04d}.png"; bpy.ops.render.render(write_still=True); print('frame', b.get('name', ''), k, round(time.time() - t0, 1), 's', flush=True)
for k in a.get('frames', [0]):
    for b in a.get('shots', [{}]): shot({**a, **b}, k)
