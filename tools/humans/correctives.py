"""Pose correctives. The runtime's own solved poses (tools/humans/export-poses.mjs) are skinned here, repaired with delta
mush, clothed with a small cloth relaxation, and the difference to plain skinning is stored as morph targets in rest space.
At run time that costs one morph blend and gives film-style shoulders, hips and fabric folds.
"""
import json, os
import numpy as np
from meshlib import normals, adjacency

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def qmat(q):
    x, y, z, w = np.array(q).T
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                     np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], 1)


class Correctives:
    def __init__(self, path, P, N, T, W, names, J):
        self.P, self.N, self.T = P, N, T; self.s = []; self.rt = []; self.names = names
        self.collar = J[names.index('neck01')][1] - .035
        if not os.path.exists(path): return
        A = adjacency(T, len(P)); d = json.load(open(path))
        grp = lambda *k: W[:, [i for i, n in enumerate(names) if n.startswith(k)]].sum(1)
        keep = np.clip(1 - 1.0 * grp('head', 'jaw', 'eye', 'finger', 'metacarpal', 'toe') * 1.6, 0, 1)
        for _ in range(10): keep = .5 * keep + .5 * (A @ keep)
        # neighbour used to build a tangent on every vertex
        nb = np.asarray(A.argmax(1)).ravel()
        def frames(X):
            n = normals(X, T); t = X[nb] - X; t = unit(t - n * (t * n).sum(1, keepdims=True)); return np.stack([t, np.cross(n, t), n], 2)
        def smooth(X, k=26):
            for _ in range(k): X = .4 * X + .6 * (A @ X)
            return X
        R0 = smooth(P); F0 = frames(R0); D = np.einsum('nji,nj->ni', F0, P - R0)
        # W is quantised to four influences on export: use the same here
        j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w /= w.sum(1, keepdims=True)
        arm = grp('upperarm', 'lowerarm'); sh = [J[names.index(f'upperarm01.{s}')] for s in 'LR']; el = [J[names.index(f'lowerarm01.{s}')] for s in 'LR']
        flex = np.zeros(len(P))
        kind = d.get('exercise', 'press'); leg = grp('upperleg', 'pelvis'); hp = [J[names.index(f'upperleg01.{s}')] for s in 'LR']; kn = [J[names.index(f'lowerleg01.{s}')] for s in 'LR']; load = {'press': lambda u: .35 + .65 * u, 'pulldown': lambda u: .25 + .75 * u, 'squat': lambda u: 1 - .75 * u}[kind]
        def swell(a, b, t0, w_, side, amt, mask, width=.11):  # a muscle belly between two joints, on the side given
            ax = unit(b - a); L = np.linalg.norm(b - a); q = P - a; t = (q @ ax) / L; r = q - np.outer(q @ ax, ax); return np.exp(-(np.linalg.norm(r, axis=1) / width) ** 4) * mask * np.exp(-((t - t0) / w_) ** 2) * np.clip(unit(r) @ unit(np.array(side, float)), 0, 1) * amt
        for a, b, h, k in zip(sh, el, hp, kn):
            o = np.sign(a[0])
            if kind == 'press': flex += swell(a, b, .18, .20, [o, .6, 0], 1., arm) + swell(a, b, .52, .22, [0, 0, -1], .8, arm)   # deltoid cap, triceps
            if kind == 'pulldown': flex += swell(a, b, .55, .20, [0, 0, 1], .95, arm) + swell(a, b, .15, .16, [o * .3, 0, -1], .5, arm)  # biceps, rear deltoid
            if kind == 'squat': flex += swell(h, k, .55, .26, [o * .25, 0, 1], 1.1, leg, .16)  # quadriceps
        old = [i for i, n in enumerate(names) if not n.startswith('toe') or n.startswith('toe1-1')]; src = [old.index(names.index('toe1-1' + n[-2:]) if n.startswith('toe') else i) for i, n in enumerate(names)]  # poses solved with one bone for all the toes
        for smp in d['samples']:
            Q = qmat(smp['q']); k = len(Q); own = k == len(names); at = J if own else J[old]; t = np.array(smp['p']) - np.einsum('nij,nj->ni', Q, at); Q, t = (Q, t) if own else (Q[src], t[src]); self.rt.append((Q, t))
            B = np.einsum('vk,vkij->vij', w, Q[j]); bt = np.einsum('vk,vki->vi', w, t[j])
            X = np.einsum('vij,vj->vi', B, P) + bt
            S = smooth(X); M = S + np.einsum('nij,nj->ni', frames(S), D)
            Y = X + (M - X) * keep[:, None]
            Y = Y + normals(Y, T) * (flex * .0045 * load(smp['u']))[:, None]
            self.s.append((B, bt, Y, normals(Y, T)))

    def back(self, B, bt, p, n, P0, N0):
        I = np.linalg.inv(B); r = np.einsum('vij,vj->vi', I, p - bt); m = unit(np.einsum('vij,vj->vi', I, n))
        d = r - P0; big = np.linalg.norm(d, axis=1); d *= np.minimum(1, .09 / np.maximum(big, 1e-9))[:, None]
        return d, m - N0

    def skin(self):
        return {f'c{k}': self.back(B, bt, Y, n, self.P, self.N) for k, (B, bt, Y, n) in enumerate(self.s)}

    def cloth(self, name, p):
        v, T, out = p['verts'], p['T'], {}
        e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); a, b = e.T
        L0 = np.linalg.norm(p['P'][a] - p['P'][b], axis=1); deg = np.maximum(np.bincount(np.r_[a, b], minlength=len(v)), 1)[:, None]
        A = adjacency(T, len(v)); loose = dict(top=.8, base=.45, socks=.5, crew=1.35, short=1.2, tank=.55, tights=.40).get(name, .3)
        rng = np.random.default_rng(3); seed = rng.normal(0, 1, len(v))
        for _ in range(9): seed = .4 * seed + .6 * (A @ seed)
        seed /= seed.std()
        # no buckling in the collar: it is bonded and stays put
        fold = np.ones(len(v))
        if name == 'top': fold = np.clip((self.collar - p['P'][:, 1]) / .05, 0, 1)
        for k, (B, bt, Y, n) in enumerate(self.s):
            y, m = Y[v], n[v]; x = y + m * p['off'][:, None]; tgt = x.copy()
            cap = p['off'] + .013 * loose * fold
            x += m * (np.abs(seed) * .0010 * loose * fold)[:, None]
            for it in range(46):
                d = x[b] - x[a]; l = np.linalg.norm(d, axis=1); s = (l - L0) / np.maximum(l, 1e-9)
                s = np.where(s > 0, s * .30, s * .6 * loose * (fold[a] + fold[b]) / 2)[:, None] * d * .5   # gives when stretched, buckles when squeezed
                c = np.zeros_like(x)
                for ax in range(3): c[:, ax] = np.bincount(a, s[:, ax], len(v)) - np.bincount(b, s[:, ax], len(v))
                x += c / deg * 2.2
                if it % 3 == 2: x = .6 * x + .4 * (A @ x)
                q = x - y; h = (q * m).sum(1); tan = q - m * h[:, None]
                x = y + tan * .9 + m * np.clip(h, p['thick'], cap)[:, None]
            nn = normals(x, T); out[f'c{k}'] = self.back(B[v], bt[v], x, nn, p['P'], p['N'])
        return out
