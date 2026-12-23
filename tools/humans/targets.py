"""Stage 1b (Blender, headless): what each slider of the studio does to the base mesh and the joints.
    BLENDER_USER_RESOURCES=<dir with MPFB> python targets.py <mpfb dir> <work dir> [male female]
Writes <work>/<who>.targets.npz: lo/hi deltas (sliders, 2, base verts, 3) and joint deltas, feet kept on the floor.
"""
import sys, os, json
import numpy as np
import bpy
from meshlib import load_obj, load_target

MPFB, OUT = sys.argv[1:3]; WHO = sys.argv[3:] or ['male', 'female']; HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
CFG = json.load(open(f'{HERE}/people.json')); SL = json.load(open(f'{HERE}/sliders.json')); SL = SL['body'] + SL['face']
V, _, F, _, G = load_obj(f'{MPFB}/data/3dobjs/base.obj'); nb = len(V); rig = json.load(open(f'{MPFB}/data/rigs/standard/rig.default.json')); rig = rig.get('bones', rig)
cube = {g: np.unique(F[G == g]) for g in set(G) if g.startswith('joint')}


def mesh(c):  # full base mesh for a set of macros, metres, Y up
    m = TargetService.get_default_macro_info_dict(); m.update(c['macro']); b = HumanService.create_human(macro_detail_dict=m, scale=0.1); bpy.context.view_layer.update()
    kb = b.data.shape_keys.key_blocks; co = lambda k: (lambda a: (k.data.foreach_get('co', a), a.reshape(-1, 3))[1])(np.empty(nb * 3)); base = co(kb[0]); p = base + sum(k.value * (co(k) - base) for k in kb[1:]); M = np.array(b.matrix_world); p = p @ M[:3, :3].T + M[:3, 3]; bpy.data.objects.remove(b)
    return np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)


def joints(d, names):
    o = np.zeros((len(names), 3))
    for i, n in enumerate(names):
        h = rig[n]['head']; v = cube[h['cube_name']] if h['strategy'] == 'CUBE' else [h['vertex_index']] if h['strategy'] == 'VERTEX' else h['vertex_indices']; o[i] = d[v].mean(0)
    return o


def one(path):
    d, n = path.split('/'); f = lambda k: f'{MPFB}/data/targets/{d}/{k}.target.gz'
    if os.path.exists(f(n)): return load_target(f(n), nb)
    return load_target(f('l-' + n), nb) + load_target(f('r-' + n), nb)


for who in WHO:
    c = CFG[who]; z = np.load(f'{OUT}/{who}.npz'); P = z['pos']; names = [str(x) for x in z['names']]; foot = np.where(P[:13380, 1] < P[:13380, 1].min() + .02)[0]; base = mesh(c); D, JD = [], []
    for k, label, spec, amp in SL:
        if spec.startswith('macro:'):
            key = spec[6:]; v = c['macro'][key]; pair = [mesh(dict(c, macro=dict(c['macro'], **{key: float(np.clip(v + s * amp, .02, 1.))}))) - base for s in (-1, 1)]
        elif spec.startswith('race:'):  # -1: none of these features in the blend; +1: all of them
            key = spec[5:]; r = c['macro']['race']; rest = {q: v for q, v in r.items() if q != key}; t = sum(rest.values()) or 1; mix = lambda w: {key: w, **{q: v / t * (1 - w) for q, v in rest.items()}}
            pair = [mesh(dict(c, macro=dict(c['macro'], race=mix(w)))) - base for w in (0., 1.)]
            # the face only: height and proportions have sliders of their own, so the change is taken relative to the base of the neck and fades out there
            up = lambda n: P[:, 1][cube[rig[n]['head']['cube_name']]].mean() if rig[n]['head']['strategy'] == 'CUBE' else P[rig[n]['head'].get('vertex_index', rig[n]['head'].get('vertex_indices')), 1].mean(); lo, hi = up('neck01'), up('neck03'); ring = np.where((np.abs(P[:13380, 1] - lo) < .02) & (np.abs(P[:13380, 0]) < .08))[0]
            t = np.clip((P[:, 1] - lo) / (hi - lo), 0, 1); t = (t * t * (3 - 2 * t))[:, None]; pair = [(d - d[ring].mean(0)) * t for d in pair]
        else:
            lo, hi = spec.split('|') if '|' in spec else ('+'.join(q + '-decr' for q in spec.split('+')), '+'.join(q + '-incr' for q in spec.split('+')))
            pair = [amp * sum(one(q) for q in s.split('+')) for s in (lo, hi)]
        for d in pair: d[:, 1] -= np.median(d[foot, 1])
        D.append(pair); JD.append([joints(d, names) for d in pair]); print(who, k, [round(float(np.linalg.norm(d[:13380], axis=1).max() * 1000)) for d in pair], 'mm', flush=True)
    np.savez_compressed(f'{OUT}/{who}.targets.npz', d=np.array(D, 'f4'), j=np.array(JD, 'f4'))
