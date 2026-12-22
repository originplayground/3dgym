"""Everything that is not cloth: a sculpted one-piece foam runner, a curb chain, wraparound shields and hoops."""
import numpy as np
from scipy.spatial import cKDTree
from meshlib import normals, adjacency
from drape import solid, smin, smax, ss
from correctives import unit


def tube(path, r, sides=8, closed=True, flat=None):
    """Sweep a circle (or an ellipse: flat = (a, b) scales) along a path. -> verts, tris"""
    n = len(path); t = np.roll(path, -1, 0) - np.roll(path, 1, 0)
    if not closed: t[0], t[-1] = path[1] - path[0], path[-1] - path[-2]
    t = unit(t); u = np.zeros((n, 3)); u[0] = unit(np.cross(t[0], [.3, .9, .2]))
    for i in range(1, n): u[i] = unit(u[i - 1] - t[i] * (u[i - 1] @ t[i]))
    v = np.cross(t, u); a = np.arange(sides) / sides * 2 * np.pi; fa, fb = flat or (1, 1)
    P = (path[:, None] + r * (u[:, None] * np.cos(a)[None, :, None] * fa + v[:, None] * np.sin(a)[None, :, None] * fb)).reshape(-1, 3)
    T = []
    for i in range(n if closed else n - 1):
        for k in range(sides):
            p, q = i * sides + k, i * sides + (k + 1) % sides; j = (i + 1) % n * sides
            T += [[p, q, j + (k + 1) % sides], [p, j + (k + 1) % sides, j + k]]
    if not closed:  # caps
        c = len(P); P = np.r_[P, path[[0, -1]]]
        for k in range(sides): T += [[c, (k + 1) % sides, k], [c + 1, (n - 1) * sides + k, (n - 1) * sides + (k + 1) % sides]]
    return P, np.array(T)


def cavity(P, T):
    """Cheap occlusion from local concavity: grooves go dark."""
    A = adjacency(T, len(P)); N = normals(P, T); k = np.zeros(len(P)); q = P
    for _ in range(6): q = A @ q; k += np.maximum(((q - P) * N).sum(1), 0)
    k = .5 * k + .5 * (A @ k); return np.clip(1 - k * 190, .22, 1)


def runner(P, T, W, names, jt, SOLE):
    """One foam shell: contour strata wrap a rockered sole and climb into the upper; long voids show the sock."""
    fi, ti = names.index('foot.L'), names.index('toe1-1.L'); A = adjacency(T, len(P)); q = P.copy()
    toe_ = ss(.2, .8, A @ (A @ W[:, ti]))[:, None]; q = P.copy()
    for i in range(90): q = q + (.6 * (toe_ if i > 5 else 1)) * ((A @ q) - q)   # the last: a foot without separate toes
    NQ = normals(q, T); near = (W[:, fi] + W[:, ti] + W[:, names.index('lowerleg02.L')] > .4) & (P[:, 1] < jt['foot.L'][1] + .16); L0, LN = q[near], NQ[near]; tr = cKDTree(L0)
    def foot(x): d, i = tr.query(x, 4); w = 1 / (d + 1e-5); w /= w.sum(1, keepdims=True); return (np.einsum('nki,nki->nk', x[:, None] - L0[i], LN[i]) * w).sum(1)
    fv = P[(W[:, fi] + W[:, ti] > .5) & (P[:, 1] < SOLE + .05)]; d = jt['toe1-1.L'] - jt['foot.L']; c0 = fv.mean(0) * [1, 0, 1]
    _, _, vt = np.linalg.svd((fv - fv.mean(0))[:, [0, 2]], full_matrices=False); ax = vt[0] * np.sign(vt[0] @ d[[0, 2]]); f = np.array([ax[0], 0, ax[1]]); r = np.array([f[2], 0, -f[0]])
    a, b = (fv - c0) @ f, (fv - c0) @ r; heel, toe = a.min() - .016, a.max() + .018; L = toe - heel; st = np.linspace(0, 1, 21)
    lo, hi = [np.array([g(b[np.abs(a - (heel + t * L)) < L * .06]) for t in np.clip(st, .14, .80)]) for g in (np.min, np.max)]
    for _ in range(3): lo, hi = [np.convolve(np.pad(k, 1, 'edge'), [.25, .5, .25], 'valid') for k in (lo, hi)]
    ank = jt['foot.L']; s = L / .30
    def field(x):
        u, o, y = (x - c0) @ f, (x - c0) @ r, x[:, 1]; t = np.clip((u - heel) / L, 0, 1); m, hw = np.interp(t, st, (lo + hi) / 2), np.interp(t, st, (hi - lo) / 2)
        el, eo = np.abs(2 * (u - heel) / L - 1) ** 2.6, np.abs((o - m) / (hw + .001)) ** 2.6; e = el + eo + 1e-9; plan = (e ** (1 / 2.6) - 1) * (hw * eo + L / 2 * el) / e
        flare = .010 + .009 * np.exp(-((y - .012) / .014) ** 2) + .006 * ss(.35, .0, t)
        rock = .014 * ss(.72, 1.02, t) ** 1.5 + .007 * ss(.14, -.02, t); top = .046 + .016 * ss(.3, 0, t) - .010 * ss(.45, .8, t) + .018 * ss(.74, .92, t)
        slab = smax(smax(plan - flare, y - top, .014), rock - y, .006)
        up = smin(foot(x) - .0125, (np.sqrt(((t - .80) / .185) ** 2 + ((o - m) / (hw * .92 + .004)) ** 2 + ((y - .034) / .037) ** 2) - 1) * .035, .022); collar = ank[1] + .012 + .030 * ss(.40, .60, t) + .030 * ss(.26, .06, t)
        shell = smin(slab, smax(up, y - collar, .007), .020)
        # strata: contour lines that sweep up from toe to heel
        ph = (y * (1 + .25 * np.sin(t * 5)) - .034 * np.sin(t * 3.4 + .5) + .010 * np.sin(t * 8 + np.sign(o) * .8)) * 2 * np.pi / .0150
        shell = shell - .0021 * np.sin(ph) * ss(.108, .062, y) * ss(.004, .012, y) * (1 - .85 * ss(.70, .90, t) * ss(.022, .034, y)) - .0008
        # voids: three leaning petals a side and two on the instep
        side = np.abs(o - m) / np.maximum(hw, .01)
        for tc, yc, ln, wd, lean in ((.27, .072, .034, .0085, .75), (.44, .070, .036, .0095, .62), (.61, .060, .031, .0080, .48)):
            du, dy = u - (heel + tc * L), y - yc * (.8 + .2 * s); p = du * np.cos(lean) + dy * np.sin(lean); v = -du * np.sin(lean) + dy * np.cos(lean)
            shell = smax(shell, -np.where(side > .42, (np.sqrt((p / (ln * s)) ** 2 + (v / wd) ** 2) - 1) * wd, .05), .005)
        for tc in (.60, .70): shell = smax(shell, -np.where(y > .06, (np.sqrt(((u - heel - tc * L) / .0065) ** 2 + ((o - m) / .022) ** 2) - 1) * .0065, .05), .004)
        return smax(shell, -np.where(y > SOLE + .002, foot(x) - .0032, .01), .002)
    c = c0 + f * (heel + toe) / 2; h3 = np.abs(f) * (L / 2 + .045) + np.abs(r) * .095; lo3, hi3 = c - h3, c + h3; lo3[1], hi3[1] = -.004, ank[1] + .10
    X, F = solid(field, lo3, hi3, .0024, 13000); A2 = adjacency(F, len(X))
    for k in (.5, -.53) * 4: X = X + k * ((A2 @ X) - X)
    g = np.stack([field(X + d) - field(X - d) for d in np.eye(3) * .0011], 1); NX = unit(unit(g) + .6 * normals(X, F)); t = ((X - c0) @ f - heel) / L; w = np.zeros((len(X), len(names))); tw = ss(.62, .80, t); w[:, ti] = tw; w[:, fi] = 1 - tw
    return X, F, w, cavity(X, F), t, NX


def mirror(X, F, w, names, *more):
    wr = np.zeros_like(w)
    for i, nm in enumerate(names): wr[:, names.index(nm[:-1] + 'R') if nm.endswith('.L') else i] += w[:, i]
    return (np.r_[X, X * [-1, 1, 1]], np.r_[F, F[:, ::-1] + len(X)], np.r_[w, wr], *[np.r_[m, m] for m in more])


def shield(P, HW, jt):
    """Wraparound shield. part 0 = lens, 1 = frame and arms."""
    e = jt['eye.L']; H = P[(HW > .9) & (np.abs(P[:, 1] - e[1]) < .045)]; ear = H[np.abs(H[:, 0]).argmax()]
    band = H[(np.abs(H[:, 1] - e[1]) < .02)]; k = np.abs(band[:, 2] - (e[2] - .055)) < .006; w = np.abs(band[k][:, 0]).max() + .0055
    brow = H[(np.abs(H[:, 0]) < .012) & (H[:, 1] > e[1] + .004)][:, 2].max(); zf = max(brow, e[2] + .012) + .010; ze = e[2] - .052; n, m = 61, 13
    th = np.linspace(-1, 1, n); g = th * 1.50; x = w / np.sin(1.50) * np.sin(g); z = ze + (zf - ze) * (np.cos(g) - np.cos(1.5)) / (1 - np.cos(1.5)); z = ze + (zf - ze) * ((z - ze) / (zf - ze)) ** .80
    top = e[1] + .0215 - .003 * th ** 2 - .004 * np.abs(th) ** 6; bot = e[1] - .0245 + .017 * np.abs(th) ** 3.2 + .019 * np.exp(-(th / .13) ** 2)
    v = np.linspace(0, 1, m); Y = bot[None] + (top - bot)[None] * v[:, None]; bow = .0035 * (1 - (2 * v - 1) ** 2)[:, None] + (Y - e[1]) * .10
    out = np.stack([np.sin(g), 0 * g, np.cos(g)], 1); S = np.stack([np.tile(x, (m, 1)), Y, np.tile(z, (m, 1))], 2) + out[None] * bow[..., None]
    grid = []; 
    for j in range(m - 1):
        for i in range(n - 1): p = j * n + i; grid += [[p, p + 1, p + n + 1], [p, p + n + 1, p + n]]
    grid = np.array(grid); f = S.reshape(-1, 3); bk = (S - out[None] * .0022).reshape(-1, 3); N0 = n * m; ring = np.r_[np.arange(n), np.arange(1, m) * n + n - 1, np.arange(n - 2, -1, -1) + (m - 1) * n, np.arange(m - 2, 0, -1) * n]
    edge = [[ring[i], ring[(i + 1) % len(ring)] + N0, ring[(i + 1) % len(ring)]] for i in range(len(ring))] + [[ring[i], ring[i] + N0, ring[(i + 1) % len(ring)] + N0] for i in range(len(ring))]
    X, F, part = [np.r_[f, bk]], [np.r_[grid, grid[:, ::-1] + N0, np.array(edge)]], [np.zeros(2 * N0)]
    top_line = S[-1] + out * -.0011; k0 = 2 * N0
    for path, rad, flat in [(top_line, .0016, (1, 1.5))] + [(np.array([S[7, i] + [0, .003, 0], S[7, i] + [sg * .0035, .002, -.012], [sg * (abs(ear[0]) - .010), e[1] + .010, ear[2] + .012], [sg * (abs(ear[0]) - .013), e[1] + .001, ear[2] - .018]]), .0021, (.8, 2.4)) for sg, i in ((-1, 0), (1, n - 1))]:
        if len(path) == 4: t = np.linspace(0, 3, 22); path = np.stack([np.interp(t, range(4), path[:, c]) for c in range(3)], 1); path[1:-1] = (path[:-2] + 2 * path[1:-1] + path[2:]) / 4; path[1:-1] = (path[:-2] + 2 * path[1:-1] + path[2:]) / 4
        a, b = tube(path, rad, 10, False, flat); X.append(a); F.append(b + k0); part.append(np.ones(len(a))); k0 += len(a)
    X, F, part = np.concatenate(X), np.concatenate(F), np.concatenate(part)
    return X, F, part, np.concatenate([np.tile(th, m)] * 2 + [np.zeros(len(X) - 2 * N0)])


def hoops(P, HW, jt, R=.0115, r=.00125):
    H = P[HW > .9]; e = jt['eye.L']; k = (H[:, 0] > .9 * H[:, 0].max()) & (np.abs(H[:, 1] - e[1] + .02) < .06); lobe = H[k][np.argsort(H[k][:, 1])[:6]].mean(0)
    a = np.linspace(0, 2 * np.pi, 48, False); c = lobe + [.0005, -R + .0035, .001]; X, F = tube(c + np.stack([.12 * R * np.sin(a), R * np.cos(a), R * np.sin(a)], 1), r, 10); return np.r_[X, X * [-1, 1, 1]], np.r_[F, F[:, ::-1] + len(X)]


def curb(surface, neck, drop=.125, n=None):
    """Lay a curb chain round the neck and down the chest of the dressed, seated body. surface = (P, T)."""
    import bpy  # noqa: F401
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    bvh = BVHTree.FromPolygons(surface[0].tolist(), surface[1].tolist()); path = []; rx, rz = .097, .080; c = neck + np.array([0, 0, -.012])
    def cast(o, d, far, miss): h = bvh.ray_cast(Vector(o), Vector(d), far); return np.array(h[0]) if h[0] else np.array(miss)
    side = [cast([c[0] + sg * rx, c[1] + .10, c[2]], [0, -1, 0], .3, [c[0] + sg * rx, c[1], c[2]])[1] for sg in (1, -1)]
    for a in np.linspace(0, np.pi, 90, False):  # over the shoulders and behind the neck: it rests on what is below it
        q = [c[0] + rx * np.cos(a), c[1] + .10, c[2] - rz * np.sin(a)]; p = cast(q, [0, -1, 0], .3, [q[0], c[1], q[2]]); p[1] = min(p[1], c[1] + .055) + .003; path.append(p)
    for a in np.linspace(0, np.pi, 130, False):  # down the chest: a hanging curve pressed on to the front
        x, y = c[0] - rx * np.cos(a), (side[1] * (1 + np.cos(a)) + side[0] * (1 - np.cos(a))) / 2 - drop * np.sin(a) ** .85; p = cast([x, y, c[2] + .40], [0, 0, -1], .42, [x, y, c[2] + .05]); p[2] += .0032; path.append(p)
    path = np.array(path)
    for _ in range(14): path = (np.roll(path, 1, 0) + 2 * path + np.roll(path, -1, 0)) / 4
    for _ in range(40):  # pulled taut, it bridges the folds and only ever rests on top of them
        path = (np.roll(path, 1, 0) + 2 * path + np.roll(path, -1, 0)) / 4; path[80:, 1] -= .00025
        for i, p in enumerate(path):
            h = bvh.find_nearest(Vector(p.tolist()), .03)
            if h[0]: n_ = np.array(h[1]); g = (p - np.array(h[0])) @ n_; path[i] = p + n_ * max(.0034 - g, 0) if g > -.02 else p
    s = np.r_[0, np.cumsum(np.linalg.norm(np.roll(path, -1, 0) - path, axis=1))]; n = n or int(s[-1] / .0072) // 2 * 2; t = np.arange(n) / n * s[-1]; cl = np.r_[path, path[:1]]; C = np.stack([np.interp(t, s, cl[:, i]) for i in range(3)], 1)
    tan = unit(np.roll(C, -1, 0) - np.roll(C, 1, 0)); out = unit(C - neck * [1, 0, 1] - C * [0, 1, 0]); out = unit(out - tan * (out * tan).sum(1, keepdims=True)); side = np.cross(tan, out); X, F, own = [], [], []
    for i in range(n):  # each link leans on the next
        a = np.linspace(0, 2 * np.pi, 16, False); tw = .62; e1 = side[i] * np.cos(tw) + out[i] * np.sin(tw)
        X0, F0 = tube(C[i] + np.outer(np.cos(a) * .0062, tan[i]) + np.outer(np.sin(a) * .0043, e1), .00165, 8); F.append(F0 + sum(map(len, X))); X.append(X0); own.append(np.full(len(X0), i))
    return np.concatenate(X), np.concatenate(F), np.concatenate(own), C
