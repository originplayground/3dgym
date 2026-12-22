"""Draped cloth -> game mesh. Cleans the solver's output, keeps it outside the skin and on top of the pads, gives hems real
thickness, and stores every rep sample as a morph over ordinary skinning.
"""
import numpy as np
from scipy.spatial import cKDTree
from meshlib import normals, adjacency
from correctives import unit
from drape import rim, ss


def settle(x, T, body, bodyN, pad, gap, free, edge, soft=4, under=None, near=None):
    """One rep sample. free = 0 on bands that must not move, edge = (vertex, previous, next) along hems."""
    A = adjacency(T, len(x)); f = free[:, None]; ev, ep, en = edge; inner = np.ones(len(x)); inner[ev] = 0; inner = inner[:, None]
    for k in range(soft * 2):  # Taubin: removes solver chatter, keeps folds
        m = .55 if k % 2 == 0 else -.57; x = x + m * inner * ((A @ x) - x)
    for k in range(24): d = np.zeros_like(x); d[ev] = (x[ep] + x[en]) / 2 - x[ev]; x = x + (.5 if k % 2 == 0 else -.48) * d
    tr = cKDTree(body); nb = np.array([0, np.sin(pad['lean']), np.cos(pad['lean'])]); bp = np.array(pad['back'])
    for it in range(4):
        d, i = tr.query(x, 4); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1, keepdims=True); n = unit(np.einsum('nk,nkj->nj', w, bodyN[i])); h = np.einsum('nk,nk->n', w, np.einsum('nkj,nkj->nk', x[:, None] - body[i], bodyN[i]))
        close = d[:, 0] < .06; push = np.where(close, np.maximum(gap - h, 0), 0); push = np.minimum(push, .05); x = x + n * push[:, None]
        if it < 3:
            x = x + .25 * inner * f * ((A @ x) - x)
            if near is not None:  # a hem is two layers thick: it does not crumple
                for _ in range(8): x = x + .5 * near[:, None] * inner * f * ((A @ x) - x); d = np.zeros_like(x); d[ev] = (x[ep] + x[en]) / 2 - x[ev]; x = x + .45 * d * near[:, None]
    if under is not None:  # worn over another garment: stay outside that too
        U, M = under; tu = cKDTree(U)
        for it in range(3):
            d, i = tu.query(x, 6); w = 1 / (d + 1e-3); w /= w.sum(1, keepdims=True); n = unit(np.einsum('nk,nkj->nj', w, M[i])); h = np.einsum('nk,nk->n', w, np.einsum('nkj,nkj->nk', x[:, None] - U[i], M[i])); push = np.where((d[:, 0] < .035) & (h > -.03), np.maximum(.0055 - h, 0), 0)
            for _ in range(3): push = np.maximum(push, .5 * push + .5 * (A @ push))
            x = x + n * push[:, None]
    # vinyl does not give way to cloth
    kx = np.abs(x[:, 0] - pad['x']); h = (x - bp) @ nb; k = (kx < .143) & (h < .003) & (h > -.075) & (x[:, 1] > .53) & (x[:, 1] < 1.34); x[k] += nb * (.003 - h[k])[:, None]
    k = (kx < .170) & (x[:, 2] > .440) & (x[:, 2] < .760) & (x[:, 1] < pad['seat'] + .003) & (x[:, 1] > pad['seat'] - .055); x[k, 1] = pad['seat'] + .003
    return x


def loops(T):
    """Hem neighbours: (vertex, previous, next)."""
    e = rim(T); nx = dict(e.tolist()); pv = {b: a for a, b in nx.items()}; v = [a for a in nx if a in pv]
    return np.array(v), np.array([pv[a] for a in v]), np.array([nx[a] for a in v]), e


def dress(g, corr, T, pad, gap, inner=None):
    """drape() result -> rest mesh with hem thickness, normals and one morph per sample."""
    X, F = g['X'], g['T']; ev, ep, en, edges = loops(F); free = 1 - np.clip(g['pin'] * 1.0, 0, 1) * .8
    near = ss(.045, .005, g['field'][:, 0]) * free; w = inner and inner['world']; m = inner and inner['n0']
    Xs = [settle(x.copy(), F, s[2], s[3], pad, gap, free, (ev, ep, en), under=inner and (w[k][0][:m], w[k][1][:m]), near=near) for k, (x, s) in enumerate(zip(g['sim'], corr.s))]
    n0 = len(X); u = np.unique(edges); re = np.full(n0, -1); re[u] = np.arange(len(u)); a, b = edges.T; k = len(u)
    # hem: outer edge, turned under by the thickness of two layers
    def hem(x):
        n = normals(x, F); t = np.zeros((n0, 3)); np.add.at(t, a, x[b] - x[a]); np.add.at(t, b, x[b] - x[a]); t = unit(t[u]); out = unit(np.cross(t, n[u])); p = x[u]
        r1 = p + out * .0016 - n[u] * .0014; r2 = p - n[u] * .0034 - out * .0006; r3 = p - n[u] * .0036 - out * .012
        return np.r_[x, r1, r2, r3], np.r_[n, unit(out + n[u] * .1), -n[u], -n[u]]
    q = lambda i, j: np.concatenate([np.stack([i(b), i(a), j(a)], 1), np.stack([i(b), j(a), j(b)], 1)])
    R = [lambda v: v] + [lambda v, m=m: n0 + m * k + re[v] for m in range(3)]; T2 = np.r_[F, q(R[0], R[1]), q(R[1], R[2]), q(R[2], R[3])]
    ext = lambda f: np.r_[f, f[u], f[u], f[u]]
    P0, N0 = hem(X); jg, wg = ext(g['jg']), ext(g['wg']); mo = {}; world = []
    for s, x in enumerate(Xs):
        B = np.einsum('vk,vkij->vij', wg, g['poses'][s][0][jg]); bt = np.einsum('vk,vki->vi', wg, g['poses'][s][1][jg]); y, n = hem(x); world.append((y, n))
        I = np.linalg.inv(B); d = np.einsum('vij,vj->vi', I, y - bt) - P0; m = unit(np.einsum('vij,vj->vi', I, n)); mo[f'c{s}'] = (np.clip(d, -.95, .95), m - N0)
    fld = ext(g['field']).copy(); fld[n0:, 3] = 1  # zone 1 = turned hem
    W = np.zeros((len(P0), len(corr.names))); np.put_along_axis(W, jg, wg, 1)
    return dict(P=P0, N=N0, T=T2, W=W, field=fld, morphs=mo, world=world, n0=n0)


def occlusion(items, rays=20, dist=.13):
    """Shared ray-cast occlusion for several meshes in one pose. items = [(P, N, T, want)] -> [ao or None]."""
    import bpy  # noqa: F401
    from mathutils.bvhtree import BVHTree
    P = np.concatenate([i[0] for i in items]); o = np.cumsum([0] + [len(i[0]) for i in items]); T = np.concatenate([i[2] + k for i, k in zip(items, o)]); bvh = BVHTree.FromPolygons(P.tolist(), T.tolist())
    i = np.arange(rays) + .5; r = np.sqrt(i / rays); a = np.pi * (1 + 5 ** .5) * i; L = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1); out = []
    for p, n, t, want in items:
        if not want: out.append(None); continue
        up = np.where(np.abs(n[:, :1]) > .8, [[0, 1, 0]], [[1, 0, 0]]); U = unit(np.cross(up, n)); V = np.cross(n, U); ao = np.ones(len(p))
        for v in range(len(p)):
            q = (p[v] + n[v] * 1.2e-3).tolist(); s = 0.
            for d in (L @ np.stack([U[v], V[v], n[v]])).tolist():
                h = bvh.ray_cast(q, d, dist)[3]
                if h is not None: s += (1 - h / dist) ** .7
            ao[v] = 1 - s / rays
        A = adjacency(t, len(p))
        for _ in range(4): ao = .5 * ao + .5 * (A @ ao)
        out.append(ao)
    return out


def rigid(corr, W, world):
    """Morphs that carry a hard object (one position array per sample) over skinning. -> rest P, N, morphs"""
    j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w /= w.sum(1, keepdims=True); R = []
    for (x, n), (q, t) in zip(world, corr.rt):
        B = np.einsum('vk,vkij->vij', w, q[j]); bt = np.einsum('vk,vki->vi', w, t[j]); I = np.linalg.inv(B); R.append((np.einsum('vij,vj->vi', I, x - bt), unit(np.einsum('vij,vj->vi', I, n))))
    P0, N0 = R[0]; return P0, N0, {f'c{k}': (p - P0, n - N0) for k, (p, n) in enumerate(R)}
