"""Stage 1 (Blender, headless): MakeHuman base mesh + MPFB targets -> fitted body, joints, targets.

    BLENDER_USER_RESOURCES=<dir with MPFB> python body.py <mpfb dir> <out dir> [male female]

Writes <out>/<who>.npz in metres, Y up, facing +Z. Base mesh and targets are CC0 (makehumancommunity.org).
"""
import sys, os, json
import numpy as np
import bpy

MPFB, OUT = sys.argv[1], sys.argv[2]
WHO = sys.argv[3:] or ['male', 'female']
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

CFG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'people.json')))
yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)

for who in WHO:
    c = CFG[who]
    bpy.ops.wm.read_homefile(use_empty=True, use_factory_startup=False) if False else None
    m = TargetService.get_default_macro_info_dict()
    m.update(c['macro'])
    b = HumanService.create_human(macro_detail_dict=m, scale=0.1)
    for path, w in c['targets'].items():
        d, n = path.split('/')
        names = ['l-' + n, 'r-' + n] if os.path.exists(f'{MPFB}/data/targets/{d}/l-{n}.target.gz') else [n]
        for k in names:
            f = f'{MPFB}/data/targets/{d}/{k}.target.gz'
            assert os.path.exists(f), f
            TargetService.load_target(b, f, weight=w)
    rig = HumanService.add_builtin_rig(b, 'default')
    bpy.context.view_layer.update()
    kb = b.data.shape_keys.key_blocks
    n = len(b.data.vertices)
    def co(k):
        a = np.empty(n * 3); k.data.foreach_get('co', a); return a.reshape(-1, 3)
    base = co(kb[0]); pos = base.copy()
    for k in kb[1:]:
        pos += k.value * (co(k) - base)
    M = np.array(b.matrix_world); pos = pos @ M[:3, :3].T + M[:3, 3]
    R = np.array(rig.matrix_world)
    names = [x.name for x in rig.data.bones]
    J = lambda v: (R[:3, :3] @ np.array(v)) + R[:3, 3]
    head = yup(np.array([J(x.head_local) for x in rig.data.bones]))
    tail = yup(np.array([J(x.tail_local) for x in rig.data.bones]))
    parent = [names.index(x.parent.name) if x.parent else -1 for x in rig.data.bones]
    np.savez(f'{OUT}/{who}.npz', pos=yup(pos), names=names, head=head, tail=tail, parent=parent)
    print(who, 'height', np.ptp(pos[:13380, 2]))
    bpy.data.objects.remove(b); bpy.data.objects.remove(rig)
