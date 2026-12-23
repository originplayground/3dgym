"""One person in Cycles: random-walk skin with pores and vellus hair, refracting corneas, every hair a curve, woven cloth."""
import os, tempfile
import numpy as np
import bpy
from scipy.spatial import cKDTree

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lin = lambda h: tuple(((h >> s & 255) / 255) ** 2.2 for s in (16, 8, 0)) + (1,)


class Nodes:
    """Tiny helper: N('ShaderNodeX', input=value or socket, attr=...)."""
    def __init__(self, m): m.use_nodes = True; self.t = m.node_tree; self.t.nodes.clear()
    def __call__(self, kind, props=None, **inp):
        n = self.t.nodes.new(kind)
        for k, v in (props or {}).items(): setattr(n, k, v)
        for k, v in inp.items():
            s = n.inputs[int(k[1:])] if k[0] == '_' else n.inputs[k.replace('_', ' ')]
            if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, s)
            else: s.default_value = v
        return n
    def math(self, op, a, b=0.): return self('ShaderNodeMath', dict(operation=op), _0=a, _1=b).outputs[0]
    def mix(self, f, a, b, mode='MIX'):
        n = self('ShaderNodeMix', dict(data_type='RGBA', blend_type=mode)); 
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[2]
    def ramp(self, f, a, b, lo=0., hi=1.): return self('ShaderNodeMapRange', dict(interpolation_type='SMOOTHSTEP'), Value=f, From_Min=a, From_Max=b, To_Min=lo, To_Max=hi).outputs[0]
    def out(self, s, disp=None):
        o = self('ShaderNodeOutputMaterial', Surface=s)
        if disp: self.t.links.new(disp, o.inputs['Displacement'])


def picture(data, colour=True):
    b, ext = data; f = tempfile.NamedTemporaryFile(suffix='.' + ext, delete=False); f.write(b); f.close(); im = bpy.data.images.load(f.name); im.pack(); os.unlink(f.name)
    if not colour: im.colorspace_settings.name = 'Non-Color'
    return im


class Mesh:
    """A mesh whose seam duplicates are welded, so it can be subdivided; UVs live on corners."""
    def __init__(self, name, p, T, uv, mat, sub=0, attrs={}):
        key = np.round(p * 2e5).astype(np.int64); _, self.first, self.inv = np.unique(key, axis=0, return_index=True, return_inverse=True); self.inv = self.inv.ravel(); F = self.inv[T]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F = F[ok]; T = T[ok]
        me = self.me = bpy.data.meshes.new(name); me.vertices.add(len(self.first)); me.loops.add(F.size); me.polygons.add(len(F))
        me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.foreach_set('loop_start', np.arange(len(F)) * 3); me.vertices.foreach_set('co', p[self.first].astype('f4').ravel())
        if uv is not None: l = me.uv_layers.new(name='uv'); l.uv.foreach_set('vector', np.c_[uv[:, 0], 1 - uv[:, 1]][T].astype('f4').ravel())
        r = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); r.data.foreach_set('vector', p[self.first].astype('f4').ravel())
        for k, a in attrs.items(): q = me.attributes.new(k, 'FLOAT', 'POINT'); q.data.foreach_set('value', a[self.first].astype('f4'))
        me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.materials.append(mat); o = self.o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        if sub: m = o.modifiers.new('sub', 'SUBSURF'); m.levels = m.render_levels = sub; m.boundary_smooth = 'PRESERVE_CORNERS'
    def move(self, p): self.me.vertices.foreach_set('co', p[self.first].astype('f4').ravel()); self.me.update()


class Strands:
    """n curves of k points; radius tapers to the tip."""
    def __init__(self, name, n, k, radius, mat, taper=.75, root=1.):
        c = self.c = bpy.data.hair_curves.new(name); c.add_curves([k] * n); o = self.o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); c.materials.append(mat)
        s = np.linspace(0, 1, k); r = np.broadcast_to(np.asarray(radius, float).reshape(-1, 1), (n, 1)) * (1 - taper * ss(.5, 1, s)) * (root + (1 - root) * ss(0, .25, s))
        c.points.foreach_set('radius', r.astype('f4').ravel())
    def move(self, P): self.c.position_data.foreach_set('vector', P.astype('f4').ravel()); self.c.update_tag()


def skin(name, img, nrm, look, head):
    m = bpy.data.materials.new(name); N = Nodes(m); uv = N('ShaderNodeUVMap').outputs[0]
    at = lambda k: N('ShaderNodeAttribute', dict(attribute_name=k)); rest = at('rest').outputs['Vector']
    col = N('ShaderNodeTexImage', dict(image=img, interpolation='Cubic'), Vector=uv).outputs[0]; col = N.mix(1., col, (*look.get('gain', (1, 1, 1)), 1), 'MULTIPLY')
    # blood: slow colour drift under the skin, never uniform
    b = N('ShaderNodeTexNoise', Vector=rest, Scale=26., Detail=4., Roughness=.6).outputs[0]; col = N.mix(N.math('MULTIPLY', N.ramp(b, .42, .68), .35), col, N.mix(1., col, (1.10, .84, .80, 1), 'MULTIPLY'))
    fr = N('ShaderNodeTexNoise', Vector=rest, Scale=420., Detail=3., Roughness=.7).outputs[0]; col = N.mix(N.math('MULTIPLY', N.ramp(fr, .5, .75), .30), col, N.mix(1., col, (.72, .62, .58, 1), 'MULTIPLY'))
    # relief: pores at half a millimetre, fine lines between them, larger undulation
    v = N('ShaderNodeTexVoronoi', dict(feature='F1'), Vector=N('ShaderNodeVectorMath', dict(operation='ADD'), _0=rest, _1=N('ShaderNodeVectorMath', dict(operation='SCALE'), _0=N('ShaderNodeTexNoise', Vector=rest, Scale=700.).outputs[1], Scale=.0009).outputs[0]).outputs[0], Scale=1150. if head else 900.).outputs[0]
    pore = N.ramp(v, .0, .42); line = N('ShaderNodeTexVoronoi', dict(feature='DISTANCE_TO_EDGE'), Vector=rest, Scale=1500. if head else 1000.).outputs[0]; line = N.ramp(line, 0., .10)
    h = N.math('ADD', N.math('MULTIPLY', pore, .000055), N.math('MULTIPLY', line, .000022)); h = N.math('ADD', h, N.math('MULTIPLY', N('ShaderNodeTexNoise', Vector=rest, Scale=240., Detail=3.).outputs[0], .00016))
    n = N('ShaderNodeNormalMap', dict(uv_map='uv'), Strength=look.get('normal', .55), Color=N('ShaderNodeTexImage', dict(image=nrm), Vector=uv).outputs[0]).outputs[0] if nrm else None
    bump = N('ShaderNodeBump', Strength=look.get('pores', .75), Distance=1., Height=h, **(dict(Normal=n) if n else {})).outputs[0]
    ro = N.math('ADD', look.get('rough', .44), N.math('MULTIPLY', N.math('SUBTRACT', N('ShaderNodeTexNoise', Vector=rest, Scale=90., Detail=5., Roughness=.65).outputs[0], .5), .28))
    ro = N.math('ADD', ro, N.math('MULTIPLY', N.math('SUBTRACT', 1., pore), .12)); shine = 0.
    if head:
        lips = N('ShaderNodeSeparateColor', Color=N('ShaderNodeTexImage', dict(image=look['mask']), Vector=uv).outputs[0]).outputs[0]; lips = N.ramp(lips, .25, .7)
        ro = N('ShaderNodeMix', _0=lips, _2=ro, _3=.36).outputs[0]; col = N.mix(N.math('MULTIPLY', lips, .55), col, N.mix(1., col, (*look['lip'], 1), 'MULTIPLY'))
        oil = at('oil').outputs['Fac']; ro = N.math('SUBTRACT', ro, N.math('MULTIPLY', oil, .10)); shade = at('scalp').outputs['Fac']; col = N.mix(N.math('MINIMUM', N.math('MULTIPLY', shade, look.get('scalp', .8)), .97), col, look['root'])
    p = N('ShaderNodeBsdfPrincipled', dict(subsurface_method='RANDOM_WALK_SKIN'), Base_Color=col, Roughness=ro, IOR=1.42, Subsurface_Weight=1., Subsurface_Scale=look.get('scatter', .0032), Subsurface_Radius=look.get('radius', (1., .46, .28)), Subsurface_Anisotropy=.8, Normal=bump,
          Coat_Weight=look.get('sweat', .12), Coat_Roughness=.24, Coat_IOR=1.36)
    N.out(cut(N, p.outputs[0], N.math('GREATER_THAN', at('edge').outputs['Fac'], -.010))); return m  # skin well under cloth is never seen, and must not poke through


def hair_mat(name, melanin, redness=.35, rough=.26, radial=.35, jitter=.35):
    m = bpy.data.materials.new(name); N = Nodes(m); h = N('ShaderNodeBsdfHairPrincipled', dict(model='CHIANG', parametrization='MELANIN'), Melanin=melanin, Melanin_Redness=redness, Roughness=rough, Radial_Roughness=radial, Coat=.1, Random_Color=jitter, Random_Roughness=.2)
    N.out(h.outputs[0]); return m


def eye_mats(img, iris):
    m = bpy.data.materials.new('eye'); N = Nodes(m); uv = N('ShaderNodeUVMap').outputs[0]; c = N('ShaderNodeTexImage', dict(image=img, interpolation='Cubic'), Vector=uv).outputs[0]
    rr = N('ShaderNodeAttribute', dict(attribute_name='white')).outputs['Fac']; shade = N.ramp(rr, .55, .95)
    # iris: the sheet's fibres, tinted, with a dark limbal ring and a true black pupil
    g = N('ShaderNodeHueSaturation', Saturation=0., Value=2.4, Color=c).outputs[0]; ir = N.mix(1., g, iris, 'MULTIPLY'); ir = N.mix(N.ramp(rr, .36, .435), ir, (.008, .005, .004, 1)); ir = N.mix(N.ramp(rr, .135, .155), (.0005, .0005, .0005, 1), ir); c = N.mix(N.ramp(rr, .415, .465), ir, c); c = N.mix(shade, c, N.mix(1., c, (.80, .74, .70, 1), 'MULTIPLY'))
    N.out(N('ShaderNodeBsdfPrincipled', Base_Color=c, Roughness=.32, Subsurface_Weight=.35, Subsurface_Scale=.002, Subsurface_Radius=(1., .5, .4)).outputs[0])
    k = bpy.data.materials.new('cornea'); N = Nodes(k); fr = N('ShaderNodeFresnel', IOR=1.38).outputs[0]; lp = N('ShaderNodeLightPath'); f = N.math('MULTIPLY', fr, lp.outputs['Is Camera Ray'])
    N.out(N('ShaderNodeMixShader', _0=f, _1=N('ShaderNodeBsdfTransparent').outputs[0], _2=N('ShaderNodeBsdfGlossy', Roughness=.03).outputs[0]).outputs[0]); return m, k


def cut(N, shader, keep):
    return N('ShaderNodeMixShader', _0=keep, _1=N('ShaderNodeBsdfTransparent').outputs[0], _2=shader).outputs[0]


def cloth(name, c, kind, trim=False, look_free=1.):
    m = bpy.data.materials.new('cloth-' + name); N = Nodes(m); r = N('ShaderNodeAttribute', dict(attribute_name='rest')).outputs['Vector']; S = N('ShaderNodeSeparateXYZ', Vector=r).outputs
    freq, depth, rough, sheen = dict(interlock=(1500., .00005, .92, .10), jersey=(1500., .00010, .92, .25), nylon=(2600., .00003, .46, .05), knit=(1100., .00012, .78, .15), foam=(300., .00006, .62, 0.))[kind]
    ang = N.math('ARCTAN2', S[0], S[2]); wave = lambda s, f: N.math('SINE', N.math('MULTIPLY', s, f * 6.283))
    if kind == 'foam': h = N('ShaderNodeTexNoise', Vector=r, Scale=900., Detail=2.).outputs[0]
    else: h = N.math('MULTIPLY', wave(N.math('MULTIPLY', ang, .14), freq), wave(S[1], freq * .8)); h = N.math('ADD', h, N('ShaderNodeTexNoise', Vector=r, Scale=500., Detail=3.).outputs[0])
    wrk = N('ShaderNodeTexNoise', Vector=r, Scale=70., Detail=5., Roughness=.55).outputs[0]; b = N('ShaderNodeBump', Strength=.6, Distance=1., Height=N.math('ADD', N.math('MULTIPLY', h, depth), N.math('MULTIPLY', wrk, .0006 if kind == 'nylon' else .00003 if kind == 'interlock' else .00035))).outputs[0]
    if kind == 'interlock':  # real folds: soft diagonal drag lines, stronger where the cloth hangs free
        w1 = N('ShaderNodeTexNoise', Vector=N('ShaderNodeMapping', Vector=r, Rotation=(0, 0, .6), Scale=(5., 12., 5.)).outputs[0], Scale=1., Detail=1., Roughness=.35, Distortion=.35).outputs[0]; w2 = N('ShaderNodeTexNoise', Vector=N('ShaderNodeMapping', Vector=r, Rotation=(0, 0, -.7), Scale=(8., 17., 8.)).outputs[0], Scale=1., Detail=1., Distortion=.8).outputs[0]
        fold = N.math('ADD', N.math('MULTIPLY', N.ramp(w1, .38, .72), .0070), N.math('MULTIPLY', N.ramp(w2, .42, .70), .0022)); fold = N.math('MULTIPLY', fold, look_free); b = N('ShaderNodeBump', Strength=.85, Distance=1., Height=fold, Normal=b).outputs[0]
    dye = N.mix(N.ramp(N('ShaderNodeTexNoise', Vector=r, Scale=1400., Detail=2.).outputs[0], .3, .7), tuple(x * .80 for x in c[:3]) + (1,), tuple(min(1, x * 1.15) for x in c[:3]) + (1,))
    s = N('ShaderNodeBsdfPrincipled', Base_Color=dye, Roughness=rough, Sheen_Weight=sheen, Sheen_Roughness=.4, Normal=b, Specular_IOR_Level=.14 if kind == 'interlock' else .35).outputs[0]
    if trim:  # patterns are cut at the zero line of the stored edge distance; the last centimetres are the folded, stitched hem
        f = N('ShaderNodeAttribute', dict(attribute_name='edge')).outputs['Fac']; s = cut(N, s, N.math('GREATER_THAN', f, 0.))
    N.out(s); return m


class Actor:
    def __init__(self, person, who, look, world, vellus=26000):
        g = self.g = person; self.parts = {}; M = g.mesh; self.look = look; rng = np.random.default_rng(4)
        root = tuple(lin(look['hairRoot'])); hm = M['head']; hp = hm['POSITION'].astype(float); eye = g.rest[g.bones.index('eye.L')]
        # sebum: brow, nose and cheekbones shine first
        oil = np.exp(-((hp[:, 0] / .028) ** 2)) * ss(eye[1] - .075, eye[1] - .01, hp[:, 1]) * (hp[:, 2] > eye[2] - .03) + .6 * np.exp(-(((np.abs(hp[:, 0]) - .045) / .02) ** 2 + ((hp[:, 1] - eye[1] + .03) / .015) ** 2)) * (hp[:, 2] > eye[2] - .03)
        sk = dict(look['skin'], root=root, mask=picture(g.image(hm['material'], 'emissiveTexture'), False))
        self.parts['head'] = Mesh('head', hp, hm['T'], hm['TEXCOORD_0'], skin('skin-head', picture(g.image(hm['material'])), picture(g.image(hm['material'], 'normalTexture'), False), sk, True), 1, dict(edge=hm['_FIELD'][:, 0], oil=np.clip(oil, 0, 1), scalp=hm['_SCALP'].ravel() if '_SCALP' in hm else np.zeros(len(hp))))
        bm = M['body']; self.parts['body'] = Mesh('body', bm['POSITION'].astype(float), bm['T'], bm['TEXCOORD_0'], skin('skin-body', picture(g.image(bm['material'])), None, sk, False), 1, dict(edge=bm['_FIELD'][:, 0]))
        em, cm = eye_mats(picture(g.image(M['eyes']['material'])), lin(look['iris'])); e = M['eyes']; ep = e['POSITION'].astype(float); c = np.array([e['extras']['centre'][s] for s in 'LR']); r = e['extras']['radius']; k = (ep[:, 0] < 0).astype(int)
        self.parts['eyes'] = Mesh('eyes', ep, e['T'], e['TEXCOORD_0'], em, 1, dict(white=np.hypot(*(ep - c[k])[:, :2].T) / r)); q = M['cornea']; self.parts['cornea'] = Mesh('cornea', q['POSITION'].astype(float), q['T'], None, cm, 1)
        tm = bpy.data.materials.new('teeth'); N = Nodes(tm); N.out(N('ShaderNodeBsdfPrincipled', Base_Color=(.55, .50, .42, 1), Roughness=.3, Subsurface_Weight=.4, Subsurface_Scale=.002).outputs[0]); q = M['teeth']; self.parts['teeth'] = Mesh('teeth', q['POSITION'].astype(float), q['T'], None, tm)
        for n, (col, kind) in look['wear'].items():
            if n in M: q = M[n]; self.parts[n] = Mesh(n, q['POSITION'].astype(float), q['T'], None, col if isinstance(col, bpy.types.Material) else cloth(n, lin(col), kind, n != 'shoe', {'tights': .22, 'short': .8, 'tank': .55}.get(n, 1.)), 1, dict(edge=q['_FIELD'][:, 0]))
        # hair curves
        h = g.j['extras']['hair']; K = h['points']; raw = getattr(g, 'strands', None); raw = np.frombuffer(g.view(h['view']), '<u2') if raw is None else raw.ravel(); a = raw[:h['count'] * K * 4].reshape(h['count'], K, 4)[:, :, :3] / 65535.; cut = getattr(g, 'cut', {}); lo, hi = np.array(cut.get('min') or h['min']), np.array(cut.get('max') or h['max']); self.along = (np.linspace(0, 1, K) ** 2)[None, :, None]; self.hair = lo + a * (hi - lo)
        hr = hair_mat('hair', look['melanin'], look.get('redness', .35), rough=look.get('hairRough', .28)); fine = hair_mat('fine', min(1, look['melanin']), .4, .35)
        self.hs = Strands('hair', len(a), K, look.get('hairWidth', .000040), hr, root=look.get('hairRootWidth', .6 if look.get('stubble') else .22)); self.tail = None
        if 'tail' in h and cut.get('shown', True):
            t = np.frombuffer(g.view(h['tail']['view']), '<u2').reshape(-1, 4) / 65535.; self.tail = t; self.ts = Strands('tail', len(t), 24, .000036, hr); self.tie, self.outw = np.array(getattr(g, 'tie', None) or h['tie']), np.array(cut.get('out') or h['out']); self.mode = cut.get('tail') or 'pony'
            bpy.ops.mesh.primitive_torus_add(major_radius=.0125, minor_radius=.0042); self.band = bpy.context.object; self.band.data.materials.append(cloth('band', lin(0x15181d), 'knit')); self.band.rotation_mode = 'QUATERNION'
        self.groom(rng, vellus, fine)

    # short facial and body hair: each fibre is bound to a triangle, so it rides the skin
    def bind(self, mesh, tri, bc, vec): return dict(mesh=mesh, tri=tri, bc=bc, vec=vec)
    def groom(self, rng, vellus, fine):
        g = self.g; M = g.mesh; self.fur = []; hm = M['head']; P, T = hm['POSITION'].astype(float), hm['T']; e = g.rest[g.bones.index('eye.L')]
        def scatter(P, T, den, n):
            a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) * den[T].mean(1); t = rng.choice(len(T), n, p=a / a.sum()); r1, r2 = np.sqrt(rng.random(n)), rng.random(n); return t, np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)
        def normals(P, T): fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n = np.zeros_like(P); [np.add.at(n, T[:, i], fn) for i in range(3)]; return unit(n)
        def add(name, mesh, t, bc, d, L, w, mat, k=5, bend=0., taper=.85):
            Pm, Tm = M[mesh]['POSITION'].astype(float), M[mesh]['T']; tri = Pm[Tm[t]]; root = (tri * bc[:, :, None]).sum(1); s = np.linspace(0, 1, k)[None, :, None]; b = np.asarray(bend)
            pts = root[:, None] + d[:, None] * (L[:, None, None] * s) + (b[:, None] if b.ndim == 2 else b) * L[:, None, None] * s ** 2 if b.ndim == 2 else root[:, None] + d[:, None] * (L[:, None, None] * s)
            # express every point in its triangle's frame
            e1 = unit(tri[:, 1] - tri[:, 0]); n = unit(np.cross(e1, tri[:, 2] - tri[:, 0])); F = np.stack([e1, np.cross(n, e1), n], 2); loc = np.einsum('nji,nkj->nki', F, pts - root[:, None])
            self.fur.append(dict(s=Strands(name, len(t), k, w, mat, taper), mesh=mesh, t=t, bc=bc, loc=loc))
        Nh = normals(P, T); down = np.array([0, -1., .15]); lk = self.look
        # vellus over the face, longer at the cheeks and jaw: what makes a real cheek glow at its edge
        soft = np.clip(1 - hm['_SCALP'].ravel() * 3, 0, 1) if '_SCALP' in hm else np.ones(len(P)); mouth = np.exp(-((P[:, 0] / .024) ** 2 + ((P[:, 1] - (e[1] - .066)) / .010) ** 2)); lid = np.exp(-(((np.abs(P[:, 0]) - e[0]) / .022) ** 2 + ((P[:, 1] - e[1]) / .014) ** 2)); den = soft * (1 - .98 * mouth * (P[:, 2] > e[2] - .01)) * (1 - .98 * lid) * (P[:, 1] > e[1] - .17)
        t, bc = scatter(P, T, np.maximum(den, 0), vellus); n = (Nh[T[t]] * bc[:, :, None]).sum(1); d = unit(down - n * (n @ down)[:, None] + rng.normal(0, .25, n.shape)); add('vellus', 'head', t, bc, unit(d * .8 + n * .62), .0011 + .0013 * rng.random(vellus), .000007, hair_mat('vellus', lk.get('vellus', .18), .5, .35), 4)
        B = M['body']; Pb, Tb = B['POSITION'].astype(float), B['T']; Nb = normals(Pb, Tb); w = B['WEIGHTS_0']; w = w / w.sum(1, keepdims=True); names = np.array(g.bones); arm = np.isin(B['JOINTS_0'], [i for i, x in enumerate(names) if x.startswith(('lowerarm', 'upperarm', 'lowerleg'))]); arm = (w * arm).sum(1)
        nb = lk.get('bodyHair', 9000); t, bc = scatter(Pb, Tb, arm + .02, nb); n = (Nb[Tb[t]] * bc[:, :, None]).sum(1); d = unit(rng.normal(0, .35, n.shape) + np.array([0, -.6, -.5])); d = unit(d - n * (d * n).sum(1, keepdims=True)); add('down', 'body', t, bc, unit(d * .85 + n * .5), (.003 + .005 * rng.random(nb)) * lk.get('bodyHairLength', 1.), .000010, hair_mat('down', lk.get('down', .5), .4, .35), 5)
        # brows: grown where the painted brow is opaque, in the direction real brows grow
        from PIL import Image; import io
        q = M['brows']; im = np.asarray(Image.open(io.BytesIO(g.image(q['material'])[0])).convert('RGBA')).astype(float)[:, :, 3] / 255; Pq, Tq, uv = q['POSITION'].astype(float), q['T'], q['TEXCOORD_0']; tr = cKDTree(P); want = lk.get('brow', 1500); a = np.linalg.norm(np.cross(Pq[Tq[:, 1]] - Pq[Tq[:, 0]], Pq[Tq[:, 2]] - Pq[Tq[:, 0]]), axis=1); t = rng.choice(len(Tq), 60000, p=a / a.sum()); r1, r2 = np.sqrt(rng.random(60000)), rng.random(60000); bc = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[:, :, None]
        u = (uv[Tq[t]] * bc).sum(1); al = im[np.clip((u[:, 1] * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((u[:, 0] * im.shape[1]).astype(int), 0, im.shape[1] - 1)]; x = (Pq[Tq[t]] * bc).sum(1); x = x[rng.random(60000) < ss(.15, .75, al)][:want * 2]
        cen = P[T].mean(1); tf = cKDTree(cen); c = np.zeros((len(x), 3)) + 1 / 3; t = tf.query(x)[1]; tri = P[T[t]]  # barycentric of the projection on the nearest triangle
        v0, v1, v2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0], x - tri[:, 0]; d00, d01, d11, d20, d21 = [(a * b).sum(1) for a, b in ((v0, v0), (v0, v1), (v1, v1), (v2, v0), (v2, v1))]; dn = d00 * d11 - d01 ** 2; b1, b2 = (d11 * d20 - d01 * d21) / dn, (d00 * d21 - d01 * d20) / dn; bc = np.clip(np.stack([1 - b1 - b2, b1, b2], 1), -.3, 1.3); bc /= bc.sum(1, keepdims=True)
        sd = np.sign(x[:, 0]); lo = np.abs(x[:, 0]); s = np.clip((lo - lo.min()) / np.ptp(lo), 0, 1); mid = np.poly1d(np.polyfit(lo, x[:, 1], 3))(lo); up = (x[:, 1] - mid) / .004
        d = np.stack([sd * (.25 + .85 * ss(0, .35, s)), 1.0 - 1.15 * ss(0, .5, s) - .35 * np.clip(up, -1, 1), np.full(len(x), .05)], 1) + rng.normal(0, .14, (len(x), 3)); n = (Nh[T[t]] * bc[:, :, None]).sum(1); d = unit(d - n * (d * n).sum(1, keepdims=True)); add('brows', 'head', t, bc, unit(d + n * .30), (.0052 + .004 * rng.random(len(x))) * (1 - .35 * s), .000028, fine, 6, -n * .22)
        # lashes: from the lid edge of the lash card out to its free edge, fanned and curled
        ep, eT = M['cornea']['POSITION'].astype(float), None; rows = []
        for side in (1, -1):
            c = np.array(M['eyes']['extras']['centre']['L' if side > 0 else 'R']); R = M['eyes']['extras']['radius']; k = np.where((np.abs(P - c).max(1) < R * 1.9) & (P[:, 2] > c[2]))[0]
            # the lid margin: skin that just touches the eyeball's front
            for up in (1, -1):
                xs = np.linspace(-1, 1, 41); edge = []
                for x in xs:
                    q = k[np.abs((P[k, 0] - c[0]) / R - x * 1.05) < .10]; r = np.linalg.norm(P[q] - c, axis=1); q = q[(r < R * 1.16) & (r > R * .97)]
                    if not len(q): edge.append([np.nan] * 3); continue
                    y = P[q, 1]; mid = c[1]; s_ = y[y > mid] if up > 0 else y[y < mid]
                    if not len(s_): edge.append([np.nan] * 3); continue
                    j = q[np.abs(y - (s_.min() if up > 0 else s_.max())).argmin()]; edge.append(P[j])
                e_ = np.array(edge); ok = ~np.isnan(e_[:, 0]); e_ = e_[ok]
                if len(e_) < 8: continue
                t0 = np.linspace(0, 1, len(e_)); cf = [np.polyfit(t0, e_[:, i], 5) for i in range(3)]; nl = lk.get('lash', 150) if up > 0 else 70
                for lay in range(nl): t_ = rng.random(); p0 = np.array([np.polyval(z, t_) for z in cf]) + [0, .0002 * up, .0006]; rows.append((p0, up, side, t_ if side > 0 else 1 - t_))
        x = np.array([r[0] for r in rows]); up = np.array([r[1] for r in rows]); sd = np.array([r[2] for r in rows]); u = np.array([r[3] for r in rows]); t = tf.query(x)[1]
        fan = (u - .42) * 1.25; d = unit(np.stack([sd * fan, np.where(up > 0, .05, -.45), np.full(len(x), 1.)], 1) + rng.normal(0, .07, (len(x), 3))); L = np.where(up > 0, .0062 + .0036 * np.sin(np.pi * np.clip(u * 1.1, 0, 1)), .0040) * (.75 + .4 * rng.random(len(x))) * lk.get('lashLength', 1.)
        tri = P[T[t]]; bc = np.tile([1 / 3, 1 / 3, 1 / 3], (len(x), 1)); off = x - tri.mean(1); add('lashes', 'head', t, bc, d, L, .000034, fine, 7, np.stack([sd * .15 * fan, np.where(up > 0, .75, -.18), np.zeros(len(x))], 1)); q = self.fur[-1]
        e1 = unit(tri[:, 1] - tri[:, 0]); n = unit(np.cross(e1, tri[:, 2] - tri[:, 0])); q['loc'] = q['loc'] + np.einsum('nji,nj->ni', np.stack([e1, np.cross(n, e1), n], 2), off)[:, None]
        if lk.get('stubble'):
            jaw = np.exp(-((P[:, 1] - (e[1] - .095)) / .034) ** 2) * (P[:, 2] > e[2] - .085) * (P[:, 1] < e[1] - .035) * (1 - .97 * np.exp(-((P[:, 0] / .025) ** 2 + ((P[:, 1] - (e[1] - .066)) / .0075) ** 2))) * (1 - np.exp(-((np.abs(P[:, 0]) - .0) / .012) ** 2) * (P[:, 1] > e[1] - .045)); cheek = ss(e[1] - .045, e[1] - .062, P[:, 1] + .35 * np.maximum(0, .05 - np.abs(P[:, 0]))); ns = lk['stubble']; t, bc = scatter(P, T, jaw * cheek + 1e-9, ns); n = (Nh[T[t]] * bc[:, :, None]).sum(1); d = unit(down - n * (n @ down)[:, None] + rng.normal(0, .35, n.shape)); add('stubble', 'head', t, bc, unit(d * .7 + n * .7), (.0007 + .0012 * rng.random(ns)), .000030, fine, 3)

    def move(self, f):
        g = self.g; Rt = g.pose(f); P = {}
        for n, m in self.parts.items(): P[n] = g.skin(n, f, Rt); m.move(P[n])
        i = g.bones.index('head'); R, p = Rt[0][i], np.array(f['p'][i]); self.hs.move((self.hair + self.along * np.array(f['hang']) if f.get('hang') else self.hair) @ R.T + p)  # loose ends hang towards the floor
        for q in self.fur:
            T = g.mesh[q['mesh']]['T'][q['t']]; tri = P[q['mesh']][T]; root = (tri * q['bc'][:, :, None]).sum(1); e1 = unit(tri[:, 1] - tri[:, 0]); n = unit(np.cross(e1, tri[:, 2] - tri[:, 0])); F = np.stack([e1, np.cross(n, e1), n], 2); q['s'].move(root[:, None] + np.einsum('nij,nkj->nki', F, q['loc']))
        if self.tail is not None:
            from mathutils import Vector
            self.ts.move(self.tail_points(np.array(f['tail']), np.array(f['sides']))); o = R @ self.outw; self.band.location = R @ self.tie + p + o * .002; self.band.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector(o))
        return P

    def tail_points(self, nodes, sides, K=24):  # the runtime's own ponytail formula, see src/humans/hair.js
        d = self.tail; n = len(nodes); s = np.linspace(0, 1, K)[None] * d[:, 2:3]; f = np.clip(s, 0, .9999) * (n - 1); i = f.astype(int); t = (f - i)[..., None]
        a, b, c, e = nodes[np.maximum(i - 1, 0)], nodes[i], nodes[i + 1], nodes[np.minimum(i + 2, n - 1)]
        q = .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t ** 2 + (3 * b - a - 3 * c + e) * t ** 3); T = unit(c - b); S = unit(sides[i] * (1 - t) + sides[i + 1] * t); S = unit(S - T * (T * S).sum(-1, keepdims=True)); B = np.cross(T, S)
        R = (.010 + .019 * ss(0, .28, s)) * (1 - .86 * ss(.45, 1, s)); an = d[:, 1:2] * 6.2832; w = .0045 * ss(.1, .5, s); wk = np.zeros(s.shape + (2,))
        if self.mode == 'bun': R = .0128 * ss(-.05, .10, s); w = .0012 * np.ones_like(s)
        if self.mode == 'braid':
            m = lambda x, y, t: x + (y - x) * t; ph = s * 26 + np.floor(d[:, 1:2] * 3) * 2.0944; tied = 1 - ss(.80, .86, s); st = ss(0, .08, s); wk = np.stack([np.sin(ph) * .0118, np.sin(2 * ph) * .0062], -1) * (tied * st * (1 - .35 * s))[..., None]
            R = m(m(.010, .0078 * (1 - .35 * s), st), .0035 + .010 * ss(.86, .93, s) * (1 - ss(.94, 1, s)), 1 - tied); w = np.zeros_like(s); an = (d[:, 1:2] * 3 % 1) * 6.2832
        o = S * np.cos(an)[..., None] + B * np.sin(an)[..., None]; k = np.floor(d[:, 1:2] * 14)
        return q + S * wk[..., :1] + B * wk[..., 1:] + o * (d[:, 0:1] * R)[..., None] + (S * np.sin(s * 13 + k * 1.7 + d[:, 3:4])[..., None] + B * np.cos(s * 11 + k * 2.3 + d[:, 3:4])[..., None]) * w[..., None]
