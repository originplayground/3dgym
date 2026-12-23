"""Minimal GLB reader for the people built by tools/humans: plain numpy arrays, morphs dense, textures as bytes."""
import json, struct
import numpy as np

CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
N = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)


class Person:
    def __init__(self, path):
        d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; self.j = j = json.loads(d[20:20 + n]); self.b = d[28 + n:]
        nodes = j['nodes']; sk = j['skins'][0]; self.bones = [nodes[i]['name'] for i in sk['joints']]
        self.rest = -np.linalg.inv(np.eye(4))[:3, 3] - self.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4)[:, 3, :3]
        self.mesh = {}
        for m in j['meshes']:
            p = m['primitives'][0]; a = p['attributes']; q = {k: self.acc(i) for k, i in a.items()}
            q['T'] = self.acc(p['indices']).astype(int).reshape(-1, 3); q['material'] = p.get('material'); ex = m.get('extras', {}); q['extras'] = ex
            q['morphs'] = dict(zip(ex.get('targetNames', []), [t['POSITION'] for t in p.get('targets', [])])); self.mesh[m['name']] = q

    def view(self, i):
        v = self.j['bufferViews'][i]; o = v.get('byteOffset', 0); return self.b[o:o + v['byteLength']]

    def acc(self, i):
        a = self.j['accessors'][i]; k = N[a['type']]; t = np.dtype(CT[a['componentType']])
        if 'bufferView' in a: r = np.frombuffer(self.view(a['bufferView']), t, a['count'] * k).reshape(-1, k)
        else: r = np.zeros((a['count'], k), t)
        if 'sparse' in a:
            s = a['sparse']; r = r.copy(); ix = np.frombuffer(self.view(s['indices']['bufferView']), CT[s['indices']['componentType']], s['count'])
            r[ix] = np.frombuffer(self.view(s['values']['bufferView']), t, s['count'] * k).reshape(-1, k)
        if a.get('normalized'): r = np.maximum(r / np.iinfo(t).max, -1)
        return r

    def image(self, mat, slot='baseColorTexture'):
        m = self.j['materials'][mat]; t = m['pbrMetallicRoughness'].get(slot) or m.get(slot); im = self.j['images'][self.j['textures'][t['index']]['source']]
        return self.view(im['bufferView']), im['mimeType'].split('/')[1]

    def pose(self, f):
        """Per-bone rotation and translation for one frame of take.json."""
        from_q = np.array(f['q']); x, y, z, w = from_q.T
        R = np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                      np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], 1)
        return R, np.array(f['p']) - np.einsum('nij,nj->ni', R, self.rest)

    def skin(self, name, f, Rt=None):
        m = self.mesh[name]; p = m['POSITION'].astype(float); R, t = Rt or self.pose(f)
        for k, w in f['w'].items():
            if k in m['morphs']: d = m['morphs'][k]; p = p + w * (d if isinstance(d, np.ndarray) else self.acc(d))
        if 'JOINTS_0' not in m: return p
        j, w = m['JOINTS_0'].astype(int), m['WEIGHTS_0']; w = w / w.sum(1, keepdims=True)
        return np.einsum('vk,vkij,vj->vi', w, R[j], p) + np.einsum('vk,vki->vi', w, t[j])

    def edit(self, shape):
        """Take on the edited body from take.json: rest positions, joints, strands and the correctives of the lift."""
        import base64; f = lambda t, d='<f4': np.frombuffer(base64.b64decode(t), d); self.rest = np.array(shape['rest'])
        for n, e in shape['mesh'].items(): m = self.mesh[n]; m['POSITION'] = f(e['p']).reshape(-1, 3); m['morphs'] = {**{k: v for k, v in m['morphs'].items() if k[0] != 'c' or not k[1:].isdigit()}, **{k: f(c).reshape(-1, 3) for k, c in e['c'].items()}}
        self.strands = f(shape['hair']['data'], '<u2').reshape(-1, 4) if 'hair' in shape else None; self.tie = shape.get('tie'); self.length = shape.get('length', 1); self.cut = shape.get('hair', {})
