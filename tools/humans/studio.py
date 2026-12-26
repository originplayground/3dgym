"""Files that make a person editable in the browser: slider deltas on the base mesh, and per-exercise correctives.

Container: u32 header length, JSON header, then 4-byte aligned arrays the header points at as [dtype, byte offset, count].
"""
import json, struct
import numpy as np
import scipy.sparse as sp
from scipy.spatial import cKDTree


class Bin:
    def __init__(self): self.b = bytearray()
    def add(self, a):
        a = np.ascontiguousarray(a); self.b += b'\0' * (-len(self.b) % 4); o = len(self.b); self.b += a.tobytes(); return [a.dtype.name, o, a.size]
    def save(self, path, h):
        j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<I', len(j)) + j + self.b)


def pack(path, corr, used, pieces):
    """Six corrective shapes per mesh, sparse: index, position in 1/32767 m, normal in 1/127."""
    B = Bin(); h = {}; skin = corr.skin(); q = lambda a, m, t: np.clip(np.round(a * m), -m, m).astype(t)
    for n, v in used.items():
        if n in ('head', 'body'): mo = {k: (dp[v], dn[v]) for k, (dp, dn) in skin.items()}
        elif n in pieces: mo = corr.cloth(n, pieces[n])
        else: continue
        h[n] = {}
        for k, (dp, dn) in mo.items():
            i = np.where((np.abs(dp).max(1) > 1.2e-4) | (np.abs(dn).max(1) > .03))[0]; h[n][k] = [B.add(i.astype('u2' if len(dp) < 65536 else 'u4')), B.add(q(dp[i], 32767, 'i2')), B.add(q(dn[i], 127, 'i1'))]
    B.save(path, h)


def loop(P, T, W, c, n, sel):
    """Girth: crossings of the plane (c, n) with the chosen skin, ordered round c. Returns vertex pairs and mix."""
    d = (P - c) @ n; E = np.unique(np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1), axis=0); E = E[sel[E].all(1) & (d[E[:, 0]] * d[E[:, 1]] < 0)]; t = d[E[:, 0]] / (d[E[:, 0]] - d[E[:, 1]]); p = P[E[:, 0]] * (1 - t)[:, None] + P[E[:, 1]] * t[:, None]
    u = np.cross(n, [0, 0, 1.] if abs(n[2]) < .9 else [1., 0, 0]); u /= np.linalg.norm(u); o = p.mean(0); a = np.arctan2((p - o) @ np.cross(n, u), (p - o) @ u); k = np.argsort(a); E, t, p, a = E[k], t[k], p[k], a[k]
    r = np.linalg.norm(p - o, axis=1); b = np.floor((a + np.pi) / (2 * np.pi) * 40).astype(int); keep = np.array([np.where(b == q)[0][r[b == q].argmax()] for q in np.unique(b)]); return E[keep], t[keep]  # outermost point per sector: a tape measure bridges hollows


def edits(path, targets, sliders, P0, FB, S, P, T, W, J, KEEP, names, used, g, jt):
    z = np.load(targets); D, JD = z['d'].astype(float), z['j'].astype(float); SL = json.load(open(sliders)); B = Bin(); h = {}
    # rows: every surface point as a mix of base vertices
    ids = np.unique(np.concatenate([v for v in used.values() if isinstance(v, np.ndarray)])); re = np.full(S.shape[0], -1); re[ids] = np.arange(len(ids)); R = [S[ids]]; at = len(ids); maps = {}
    for n, v in used.items():
        if isinstance(v, np.ndarray): maps[n] = re[v]
        else: R.append(sp.csr_matrix(v)); maps[n] = np.arange(at, at + v.shape[0]); at += v.shape[0]
    hx = g.g['extras']['hair']; o = hx['view']; v = g.g['bufferViews'][o]; q = np.frombuffer(bytes(g.b[v['byteOffset']:v['byteOffset'] + v['byteLength']]), '<u2').reshape(hx['count'], hx['points'], 4)[:, 0, :3] / 65535.; root = np.array(hx['min']) + q * (np.array(hx['max']) - np.array(hx['min'])) + jt['head']
    maps['hair'] = cKDTree(P[ids]).query(root)[1]; ti = np.stack([re[T[:, k]] for k in range(3)], 1); ti = ti[(ti >= 0).all(1)]
    girth = {}; Pi = P[ids]; Wi = W[ids]; grp = lambda *k: Wi[:, [i for i, n in enumerate(KEEP) if n.startswith(k)]].sum(1); torso = grp('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal') < .5
    mid = lambda a, b, t: jt[a] * (1 - t) + jt[b] * t; up = np.array([0, 1., 0]); un = lambda v: v / np.linalg.norm(v)
    extra = np.unique(FB); re2 = np.full(P0.shape[0], -1); re2[extra] = np.arange(len(extra)); P1 = P0[extra]; W1 = None; T1 = re2[np.r_[FB[:, [0, 1, 2]], FB[:, [0, 2, 3]]]]; tr = cKDTree(P); W1 = W[tr.query(P1)[1]]; g1 = lambda *k: W1[:, [i for i, n in enumerate(KEEP) if n.startswith(k)]].sum(1); tor = g1('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal') < .5; left = P1[:, 0] > 0
    chestY = P1[(np.abs(P1[:, 0]) < .14) & tor & (P1[:, 1] > jt['spine03'][1]) & (P1[:, 1] < jt['spine01'][1] + .03)]; chestY = chestY[chestY[:, 2].argmax(), 1]; hipY = P1[(P1[:, 1] > jt['upperleg01.L'][1] - .08) & (P1[:, 1] < jt['upperleg01.L'][1] + .10) & tor]; hipY = hipY[hipY[:, 2].argmin(), 1]
    for n, c, d, sel in (('chest', np.array([0, chestY, 0]), up, tor), ('waist', np.array([0, jt['spine04'][1] + .02, 0]), up, tor), ('hips', np.array([0, hipY, 0]), up, tor & (P1[:, 1] > jt['upperleg01.L'][1] - .12)),
                         ('thigh', mid('upperleg01.L', 'lowerleg01.L', .32), un(jt['lowerleg01.L'] - jt['upperleg01.L']), left & (g1('upperleg', 'lowerleg') > .5)), ('calf', mid('lowerleg01.L', 'foot.L', .30), un(jt['foot.L'] - jt['lowerleg01.L']), left & (g1('lowerleg') > .5)), ('arm', mid('upperarm01.L', 'lowerarm01.L', .52), un(jt['lowerarm01.L'] - jt['upperarm01.L']), left & (g1('upperarm') > .5))):
        E, t = loop(P1, T1, W1, c, d, sel); girth[n] = [B.add(extra[E].astype('u2')), B.add(t.astype('f4'))]
    # contact points: how far the back, the seat and the underside of the thigh sit from their joints
    near = lambda c, d, sel: int(np.where(sel)[0][((P0[:13380][sel] - c) @ d - 3 * np.linalg.norm((P0[:13380][sel] - c) - np.outer((P0[:13380][sel] - c) @ d, d), axis=1)).argmax()]); q = P0[:13380]
    probe = {'upperBack': [near(jt['spine02'], np.array([0, 0, -1.]), np.abs(q[:, 0]) < .1), [0, 0, -1], KEEP.index('spine02')], 'thigh': [near(mid('upperleg01.L', 'lowerleg01.L', .25), np.array([0, 0, -1.]), q[:, 0] > .02), [0, 0, -1], KEEP.index('upperleg01.L')], 'chest': [near(jt['neck01'] - np.array([0, .058, 0]), np.array([0, 0, 1.]), np.abs(q[:, 0]) < .03), [0, 0, 1], KEEP.index('neck01')]}
    R = sp.vstack(R).tocsr(); R.data[np.abs(R.data) < 1e-4] = 0; R.eliminate_zeros(); assert np.diff(R.indptr).max() < 256; act = np.zeros(P0.shape[0], bool); act[np.unique(R.indices)] = True; act[extra] = True
    h['rows'] = dict(n=R.shape[0], count=B.add(np.diff(R.indptr).astype('u1')), index=B.add(R.indices.astype('u2')), weight=B.add(np.clip(np.round(R.data * 16384), -32767, 32767).astype('i2')))
    h['skin'] = B.add(ti.astype('u4')); h['base'] = B.add(P0.astype('f4')); h['faces'] = B.add(FB.astype('u2')); h['map'] = {n: B.add(np.asarray(m).astype('u4')) for n, m in maps.items()}; h['joints'] = KEEP; h['girth'] = girth; h['probe'] = probe; h['sliders'] = []
    ji = [names.index(k) for k in KEEP]; k = 0
    for group in ('body', 'face'):
        for key, label, _, amp in SL[group]:
            e = dict(key=key, label=label, group=group, ends=[])
            for d, j in zip(D[k], JD[k]):
                i = np.where((np.linalg.norm(d, axis=1) > 1.5e-4) & act)[0]; m = float(np.abs(d[i]).max()) if len(i) else 1.; e['ends'].append(dict(scale=m / 32767, index=B.add(i.astype('u2')), delta=B.add(np.round(d[i] / m * 32767).astype('i2')), joints=B.add(j[ji].astype('f4'))))
            h['sliders'].append(e); k += 1
    B.save(path, h); return ids


def flesh(path, F, uv, ids, n):
    """The layer under the skin of trunk, neck, arms and legs: which surface points it hangs on and where it lies in the muscle maps (anatomy.py). Hands and feet keep their skin."""
    re = np.full(n, -1); re[ids] = np.arange(len(ids)); v0 = 1 - uv[..., 1]; q = (v0.max(1) < 1786 / 2048) & (uv[..., 0].max(1) < 1563 / 2048) & (re[F] >= 0).all(1) & ~((np.abs(uv[..., 0].mean(1) - .0835) < .075) & (v0.mean(1) > .35) & (v0.mean(1) < .47)); F, uv = F[q], uv[q]
    key = np.c_[F.reshape(-1), np.round(uv.reshape(-1, 2) * 65535).astype(int)]; u, inv = np.unique(key, axis=0, return_inverse=True); f = inv.reshape(-1, 4); t = np.r_[f[:, [0, 1, 2]], f[:, [0, 2, 3]]]; assert len(u) < 65536
    B = Bin(); B.save(path, dict(map=B.add(re[u[:, 0]].astype('u4')), uv=B.add(u[:, 1:].astype('u2')), index=B.add(t.astype('u2')))); print(path.split('/')[-1], len(u), 'points', len(t), 'triangles')
