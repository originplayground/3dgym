"""Small mesh toolkit for the human pipeline: OBJ, .mhclo fitting, Catmull-Clark as a sparse matrix, GLB writing."""
import gzip, json, struct
import numpy as np
import scipy.sparse as sp


def load_obj(path):
    v, vt, F, T, G = [], [], [], [], []
    g = ''
    for l in open(path, encoding='utf8', errors='replace'):
        s = l.split()
        if not s: continue
        if s[0] == 'v': v.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': vt.append([float(x) for x in s[1:3]])
        elif s[0] == 'g': g = s[1] if len(s) > 1 else ''
        elif s[0] == 'f':
            c = [x.split('/') for x in s[1:]]
            a = [int(x[0]) - 1 for x in c]
            t = [int(x[1]) - 1 if len(x) > 1 and x[1] else 0 for x in c]
            if len(a) == 3: a.append(a[2]); t.append(t[2])
            F.append(a[:4]); T.append(t[:4]); G.append(g)
    return np.array(v), np.array(vt) if vt else np.zeros((1, 2)), np.array(F), np.array(T), np.array(G)


def load_target(path, n):
    d = np.zeros((n, 3))
    with gzip.open(path, 'rt') as f:
        for l in f:
            if l.startswith('#') or not l.strip(): continue
            i, x, y, z = l.split()[:4]
            d[int(i)] = float(x), float(y), float(z)
    return d * 0.1


class Clo:
    """A MakeHuman asset bound to base-mesh vertices; fit() places it on any body."""

    def __init__(self, path):
        import os
        sc, rows, on = {}, [], False
        for l in open(path, encoding='utf8', errors='replace'):
            s = l.split()
            if not s or s[0].startswith('#'): continue
            if s[0] in ('x_scale', 'y_scale', 'z_scale'): sc[s[0][0]] = (int(s[1]), int(s[2]), float(s[3]))
            elif s[0] == 'obj_file': obj = s[1]
            elif s[0] == 'verts': on = True
            elif on:
                try: r = [float(x) for x in s]
                except ValueError: on = False; continue
                if len(r) == 1: rows.append([r[0], 0, 0, 1, 0, 0, 0, 0, 0])
                elif len(r) >= 9: rows.append(r[:9])
                else: on = False
        r = np.array(rows)
        self.i, self.w, self.o, self.sc = r[:, :3].astype(int), r[:, 3:6], r[:, 6:9], sc
        _, self.uv, self.F, self.T, _ = load_obj(os.path.join(os.path.dirname(path), obj))

    def matrix(self, n):
        k = len(self.i)
        return sp.csr_matrix((self.w.ravel(), (np.repeat(np.arange(k), 3), self.i.ravel())), (k, n))

    def fit(self, P):
        s = np.array([abs(P[a, k] - P[b, k]) / d for k, (a, b, d) in enumerate(self.sc[x] for x in 'xyz')])
        return self.matrix(len(P)) @ P + self.o * s


def subdivide(F, nv, uvc=None):
    """One Catmull-Clark step. Returns (faces, S, uv corners) with new = S @ old for any vertex data."""
    nf = len(F)
    E = np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2)
    ok = E[:, 0] != E[:, 1]
    key = np.sort(E, 1)
    k1 = key[:, 0] * nv + key[:, 1]
    uq, inv = np.unique(k1, return_inverse=True)
    ne = len(uq); ea, eb = uq // nv, uq % nv
    val = np.array([len(set(f)) for f in F]) if (F[:, 2] == F[:, 3]).any() else np.full(nf, 4)
    ff = np.repeat(np.arange(nf), 4)
    mask = np.ones(nf * 4, bool)
    mask[3::4] = val == 4
    Fc = sp.csr_matrix((1.0 / val[ff][mask], (ff[mask], F.ravel()[mask])), (nf, nv))
    A = sp.csr_matrix((np.ones(ok.sum()), (inv[ok], ff[ok])), (ne, nf))  # edge-face
    cnt = np.asarray(A.sum(1)).ravel()
    Em = sp.csr_matrix((np.full(2 * ne, .5), (np.tile(np.arange(ne), 2), np.r_[ea, eb])), (ne, nv))
    inner = cnt >= 2
    D = sp.diags(inner.astype(float))
    Ep = D @ (0.5 * Em + 0.5 * (sp.diags(1 / np.maximum(cnt, 1)) @ A @ Fc)) + sp.diags((~inner).astype(float)) @ Em
    VF = sp.csr_matrix((np.ones(mask.sum()), (F.ravel()[mask], ff[mask])), (nv, nf))
    nF = np.asarray(VF.sum(1)).ravel()
    VE = sp.csr_matrix((np.ones(2 * ne), (np.r_[ea, eb], np.tile(np.arange(ne), 2))), (nv, ne))
    nE = np.asarray(VE.sum(1)).ravel()
    B = VE @ sp.diags((~inner).astype(float)); nB = np.asarray(B.sum(1)).ravel()
    n = np.maximum(nF, 1); isb = nB > 0
    Vi = sp.diags(1 / n) @ (sp.diags(1 / n) @ VF @ Fc + 2 * sp.diags(1 / np.maximum(nE, 1)) @ VE @ Em) + sp.diags((n - 3) / n)
    Vb = sp.diags(1 / np.maximum(nB, 1)) @ B @ Em * .5 + sp.identity(nv) * .5
    V = sp.diags((~isb).astype(float)) @ Vi + sp.diags(isb.astype(float)) @ Vb
    S = sp.vstack([V, Ep, Fc]).tocsr()
    ei = inv.reshape(nf, 4) + nv
    c = np.arange(nf) + nv + ne
    out, uo, src = [], [], []
    for k in range(4):
        q = np.ones(nf, bool) if k < 3 else val == 4
        prev = np.where((val == 3) & (k == 0), 1 * 0 + 2, (k - 1) % 4)
        fk = F[q]; idx = np.arange(nf)[q]
        out.append(np.stack([F[q, k], ei[q, k], c[q], ei[idx, prev[q]]], 1)); src.append(idx)
        if uvc is not None:
            nxt = (k + 1) % 4
            um = np.where((val == 3)[:, None], uvc[:, :3].mean(1), uvc.mean(1))
            uo.append(np.stack([uvc[q, k], (uvc[q, k] + uvc[q, nxt]) / 2, um[q], (uvc[q, k] + uvc[idx, prev[q]]) / 2], 1))
    return np.concatenate(out), S, (np.concatenate(uo) if uvc is not None else None), np.concatenate(src)


def tris(F):
    t = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    return t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]


def normals(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    N = np.zeros_like(P)
    for k in range(3): np.add.at(N, T[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-20)


def adjacency(T, n):
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    A = sp.csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n))
    A.data[:] = 1
    return sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A


def split_uv(F, uvc):
    """Split shared vertices at UV seams -> (faces, source vertex per new vertex, uv)."""
    q = np.round(uvc.reshape(-1, 2) * 65535).astype(np.int64)
    k = np.stack([F.ravel(), q[:, 0], q[:, 1]], 1)
    u, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    return inv.reshape(-1, 4), u[:, 0], uvc.reshape(-1, 2)[i]


def top4(W):
    """Dense weights (n, joints) -> 4 joints + 4 uint8 weights summing to 255."""
    j = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, j, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    q = np.floor(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    j[q == 0] = 0
    return j.astype(np.uint8), q.astype(np.uint8)


class Glb:
    CT = {np.dtype('i2'): 5122, np.dtype('i1'): 5120, np.dtype('f4'): 5126, np.dtype('u4'): 5125, np.dtype('u2'): 5123, np.dtype('u1'): 5121}

    def __init__(self):
        self.b = bytearray()
        self.g = dict(asset=dict(version='2.0', generator='GYM3D humans'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[],
                      accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987)])

    def view(self, data, target=None):
        while len(self.b) % 4: self.b.append(0)
        v = dict(buffer=0, byteOffset=len(self.b), byteLength=len(data))
        if target: v['target'] = target
        self.b += data; self.g['bufferViews'].append(v)
        return len(self.g['bufferViews']) - 1

    def acc(self, a, kind, target=None, norm=False, minmax=False):
        a = np.ascontiguousarray(a)
        d = dict(bufferView=self.view(a.tobytes(), target), componentType=self.CT[a.dtype], count=len(a), type=kind)
        if norm: d['normalized'] = True
        if minmax: d['min'], d['max'] = np.atleast_1d(a.min(0)).tolist(), np.atleast_1d(a.max(0)).tolist()
        self.g['accessors'].append(d)
        return len(self.g['accessors']) - 1

    def morph(self, dp, dn, eps=1.2e-4):
        """Sparse, quantised morph target: positions int16 (0.03 mm steps), normals int8, one shared index list."""
        i = np.where((np.abs(dp).max(1) > eps) | (np.abs(dn).max(1) > .03))[0]
        q = lambda a, m, t: np.clip(np.round(a * m), -m, m).astype(t)
        P, N = q(dp, 32767, 'i2'), q(dn, 127, 'i1'); it = 'u2' if len(dp) < 65535 else 'u4'
        iv = self.view(i.astype(it).tobytes()) if len(i) else None; out = {}
        for k, a in (('POSITION', P), ('NORMAL', N)):
            d = dict(componentType=self.CT[a.dtype], normalized=True, count=len(a), type='VEC3', min=np.minimum(a.min(0), 0).tolist(), max=np.maximum(a.max(0), 0).tolist())
            if len(i): d['sparse'] = dict(count=len(i), indices=dict(bufferView=iv, componentType=self.CT[np.dtype(it)]), values=dict(bufferView=self.view(a[i].tobytes())))
            self.g['accessors'].append(d); out[k] = len(self.g['accessors']) - 1
        return out

    def image(self, data, mime):
        self.g['images'].append(dict(bufferView=self.view(data), mimeType=mime))
        self.g['textures'].append(dict(source=len(self.g['images']) - 1, sampler=0))
        return len(self.g['textures']) - 1

    def skeleton(self, names, head, parent):
        base = len(self.g['nodes']); self.jbase = base
        for i, n in enumerate(names):
            t = head[i] - (head[parent[i]] if parent[i] >= 0 else 0)
            self.g['nodes'].append(dict(name=n, translation=[float(x) for x in t]))
        for i, p in enumerate(parent):
            if p >= 0: self.g['nodes'][base + p].setdefault('children', []).append(base + i)
            else: self.g['scenes'][0]['nodes'].append(base + i)
        ibm = np.tile(np.eye(4, dtype='f4'), (len(names), 1, 1)); ibm[:, 3, :3] = -head
        self.g['skins'] = [dict(joints=[base + i for i in range(len(names))], inverseBindMatrices=self.acc(ibm.reshape(-1, 16), 'MAT4'))]

    def mesh(self, name, P, N, T, uv=None, W=None, fields=None, morphs=None, material=None, extras=None):
        A = dict(POSITION=self.acc(P.astype('f4'), 'VEC3', 34962, minmax=True), NORMAL=self.acc(N.astype('f4'), 'VEC3', 34962))
        if uv is not None: A['TEXCOORD_0'] = self.acc(np.stack([uv[:, 0], 1 - uv[:, 1]], 1).astype('f4'), 'VEC2', 34962)
        if W is not None:
            j, w = top4(W); A['JOINTS_0'] = self.acc(j, 'VEC4', 34962); A['WEIGHTS_0'] = self.acc(w, 'VEC4', 34962, norm=True)
        for k, a in (fields or {}).items(): A[k] = self.acc(a.astype('f4'), {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[a.shape[1] if a.ndim > 1 else 1], 34962)
        p = dict(attributes=A, indices=self.acc(T.ravel().astype('u4'), 'SCALAR', 34963))
        if material is not None: p['material'] = material
        m = dict(name=name, primitives=[p], extras=extras or {})
        if morphs:
            p['targets'] = [self.morph(d, n) for d, n in morphs.values()]; self.g['extensionsUsed'] = ['KHR_mesh_quantization']
            m['weights'] = [0.0] * len(morphs); m['extras']['targetNames'] = list(morphs)
        self.g['meshes'].append(m)
        nd = dict(name=name, mesh=len(self.g['meshes']) - 1)
        if W is not None: nd['skin'] = 0
        self.g['nodes'].append(nd); self.g['scenes'][0]['nodes'].append(len(self.g['nodes']) - 1)

    def save(self, path):
        while len(self.b) % 4: self.b.append(0)
        g = {k: v for k, v in self.g.items() if v != []}
        g['buffers'] = [dict(byteLength=len(self.b))]
        j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(self.b)))
            f.write(struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(self.b), 0x004E4942) + self.b)
