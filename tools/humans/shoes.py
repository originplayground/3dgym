"""The shoe rack. Every shoe is modelled round the athlete's own foot: the foot is first set the way the shoe holds it (heel raised by the
drop, toes lifted by the toe spring), a last is taken from it, and upper, sole and laces are built on that last as separate solids.

Sizes are millimetres of a design, not of a product: they follow the kinds of shoe the research describes (src/coach/evidence.js), no brand.
"""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from meshlib import normals, adjacency
from drape import solid, smin, smax, ss
from correctives import unit

BASE = .006   # stack of the default shoe: the body is built standing on it
RACK = {
    # heel, ball: stack under the foot. spring: degrees the toes are lifted. room: space ahead of the toes. up: thickness of the upper over the skin.
    # collar: height over the ankle joint at the back, the sides and the tongue. cup: how far the sole climbs up the side. flare: how far it stands out.
    'bare':     dict(heel=0, ball=0, spring=0, flex=1.0, collar=(0, 0, 0)),
    'barefoot': dict(heel=.006, ball=.006, spring=0, room=.0045, up=.0036, collar=(.022, .002, .030), cup=.0050, flare=.0022, nose=.004, bevel=.003, apex=.86, lace=4, flex=1.0),
    'toes':     dict(heel=.006, ball=.006, spring=0, room=.0, up=.0034, collar=(.016, -.002, .024), cup=.0040, flare=.0014, nose=.002, bevel=.003, apex=.90, lace=0, flex=1.0, pockets=True),
    'trainer':  dict(heel=.036, ball=.028, spring=9, room=.008, up=.0058, collar=(.030, .002, .036), cup=.0090, flare=.0060, nose=.025, bevel=.012, apex=.70, lace=6, flex=.70),
    'racer':    dict(heel=.039, ball=.031, spring=13, room=.006, up=.0042, collar=(.027, .000, .032), cup=.0075, flare=.0050, nose=.032, bevel=.017, apex=.62, lace=5, flex=.45),
    'lifter':   dict(heel=.030, ball=.010, spring=2, room=.005, up=.0056, collar=(.028, .006, .038), cup=.0030, flare=.0050, nose=.006, bevel=.001, apex=.84, lace=5, flex=.80, strap=True),
    'court':    dict(heel=.026, ball=.020, spring=5, room=.007, up=.0062, collar=(.072, .050, .080), cup=.0090, flare=.0045, nose=.015, bevel=.006, apex=.76, lace=8, flex=.75),
    'cross':    dict(heel=.014, ball=.010, spring=3, room=.006, up=.0052, collar=(.026, .002, .034), cup=.0070, flare=.0032, nose=.010, bevel=.004, apex=.80, lace=6, flex=.90),
    'trail':    dict(heel=.028, ball=.022, spring=6, room=.008, up=.0060, collar=(.034, .008, .040), cup=.0085, flare=.0058, nose=.017, bevel=.008, apex=.76, lace=6, flex=.75, lugs=.0040),
}


def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def lasted(P, W, names, J, k):
    """The left foot as the shoe holds it. -> moved points, moved joints, how far the whole body rises, the pitch of the foot."""
    ix = {n: i for i, n in enumerate(names)}; a = J[ix['foot.L']]; toes = [n for n in names if n.startswith('toe') and n.endswith('.L')]
    sole = (W[:, [ix['foot.L']] + [ix[n] for n in toes]].sum(1) > .6) & (P[:, 1] < BASE + .02); fz = P[sole][:, 2]; z0, z1 = fz.min(), J[ix['toe1-1.L']][2]
    heel = np.where(sole & (P[:, 2] < z0 + .05))[0]; ball = np.where(sole & (np.abs(P[:, 2] - z1 + .004) < .016))[0]
    low = lambda q, i: np.sort(q[i, 1])[:12].mean(); want = k['heel'] - k['ball'] + low(P, heel) - low(P, ball); lo, hi = 0., .5
    for _ in range(40):
        th = (lo + hi) / 2; q = (P - a) @ rx(th).T + a; lo, hi = (th, hi) if low(q, heel) - low(q, ball) < want else (lo, th)
    R = rx(th) if k['heel'] > k['ball'] else np.eye(3); th = th if k['heel'] > k['ball'] else 0.
    q = (P - a) @ R.T + a; lift = k['ball'] - (low(q, ball) - low(P, ball) + BASE); up = np.array([0, lift, 0]); Rt = rx(-np.radians(k['spring']))
    JM = {n: (np.eye(3), up) for n in names}; JM['foot.L'] = (R, a - R @ a + up); J2 = J + up
    for n in toes:  # one hinge a toe, at its own knuckle; its outer phalanges go with it
        h = J[ix[n[:4] + '-1.L']]; c = R @ (h - a) + a + up; JM[n] = (Rt, c - Rt @ h); J2[ix[n]] = JM[n][0] @ J[ix[n]] + JM[n][1]
    J2[ix['foot.L']] = a + up; out = P + up; rows = np.where(W[:, [ix['foot.L']] + [ix[n] for n in toes]].sum(1) > 1e-4)[0]; acc = np.zeros((len(rows), 3))
    for n in names:
        w = W[rows, ix[n]]
        if w.max() > 0: M, t = JM[n]; acc += w[:, None] * (P[rows] @ M.T + t)
    out[rows] = acc; return out, J2, lift, th


class Last:
    """Distance to the foot on a fine grid. fill: gaps narrower than this are bridged, so the toes sit in one box."""
    def __init__(s, P, T, use, fill, blur=1.0, step=.0015):
        keep = use[T].all(1); u = np.unique(T[keep]); Q = P[u]; N = normals(P, T[keep])[u]; s.step = step; s.lo = Q.min(0) - .024; hi = Q.max(0) + .024; s.lo[1] = min(s.lo[1], -.006)
        ax = [np.arange(a, b, step) for a, b in zip(s.lo, hi)]; s.shape = tuple(map(len, ax)); X = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
        # a denser cloud keeps the distance true between points
        t = T[keep]; C = np.r_[Q, P[t].mean(1)]; NC = np.r_[N, unit(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]))]
        d, i = cKDTree(C).query(X, 3, workers=-1, distance_upper_bound=.028); far = ~np.isfinite(d[:, 0]); i[i >= len(C)] = 0; w = 1 / (d + 1e-6) ** 2; w[~np.isfinite(d)] = 0; w /= np.maximum(w.sum(1, keepdims=True), 1e-12)
        side = (np.einsum('nki,nki->nk', X[:, None] - C[i], NC[i]) * w).sum(1); D = np.where(far, .028, np.where(np.abs(side) < d[:, 0] * .3, side, np.sign(side) * d[:, 0])).reshape(s.shape)
        top = Q[:, 1].max(); D[:, ax[1] > top - .001] = np.maximum(D[:, ax[1] > top - .001], .0)  # open at the shin
        s.raw = D.astype('f4')
        if fill: M = D < fill; E = nd.distance_transform_edt(M, sampling=step); O = nd.distance_transform_edt(~M, sampling=step); D = np.minimum(np.where(M, fill - E + step / 2, fill + O - step / 2), D)
        s.D = nd.gaussian_filter(D, blur).astype('f4')
    def box(s, t, r):  # one even toe box in place of the print of five toes
        B = nd.gaussian_filter(s.D, r) - .10 * s.step * r; m = ss(.52, .80, t)[:, None, :]; s.D = (s.D * (1 - m) + B * m).astype('f4')
    def __call__(s, x, raw=False): return nd.map_coordinates(s.raw if raw else s.D, ((x - s.lo) / s.step).T, order=1, mode='nearest')


def tidy(X, F, *more): u = np.unique(F); re = np.zeros(len(X), int); re[u] = np.arange(len(u)); return (X[u], re[F], *[m[u] for m in more])


def rim(F):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); _, i, c = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True); return e[i[c == 1]]


def moulded(k, name, pl, L, plan, tof, side, bot, topl, bed, wall, c0, f, r, heel, LEN, M=216):
    """The sole as a swept form: rings round the outline from the ground up, a tread below, a lip that runs in over the footbed."""
    from skimage.measure import find_contours
    C = max(find_contours(pl, 0), key=len)[:-1]; C = np.c_[C[:, 0] * L.step + L.lo[0], np.zeros(len(C)), C[:, 1] * L.step + L.lo[2]]
    for _ in range(14): C = (np.roll(C, 1, 0) + 2 * C + np.roll(C, -1, 0)) / 4
    C = C[::-1] if ((C[:, 0] * np.roll(C[:, 2], -1) - np.roll(C[:, 0], -1) * C[:, 2]).sum() > 0) else C
    s = np.r_[0, np.cumsum(np.linalg.norm(np.roll(C, -1, 0) - C, axis=1))]; cl = np.r_[C, C[:1]]; C = np.stack([np.interp(np.arange(M) / M * s[-1], s, cl[:, i]) for i in range(3)], 1)
    n = unit(np.cross(np.roll(C, -1, 0) - np.roll(C, 1, 0), [0, 1, 0])); n = n * np.sign(((C - C.mean(0)) * n).sum()); t = np.clip(tof(C), 0, 1); u, o = (C - c0) @ f - heel, side(C); lug = k.get('lugs', 0)
    # the middle line, for the rings of the tread
    tc = np.linspace(0, 1, 60); lo_ = np.array([o[np.abs(t - q) < .05].min() for q in tc]); hi_ = np.array([o[np.abs(t - q) < .05].max() for q in tc]); um = np.clip(u, .16 * LEN, .84 * LEN); cen = c0 + f * (heel + um)[:, None] + r * np.interp(um / LEN, tc, (lo_ + hi_) / 2)[:, None]
    rings = []; tall = lambda t: topl(t) - bot(t); rd = np.minimum(.0030 if k['cup'] > .006 else .0014, tall(t) * .25)
    def ring(P, y): rings.append(np.c_[P[:, 0], y, P[:, 2]])
    def ground(P, out):  # the tread: lugs stand proud of the sole between them
        tt = np.clip(tof(P), 0, 1); y = bot(tt)
        if lug: uu, oo = (P - c0) @ f - heel, side(P); p = uu / .0150 + np.abs(oo - .004) / .026; q = oo / .0165 + .5 * (np.floor(p) % 2); y = y + lug * (1 - ss(.32, .22, np.abs(p % 1 - .5)) * ss(.36, .28, np.abs(q % 1 - .5)))
        return y
    base = C + n * (wall(C, np.zeros(M), t) - rd)[:, None]
    for q in (np.linspace(1, .10, 13 if lug else 6)): P = cen + (base - cen) * q; ring(P, ground(P, q))
    rings.reverse()
    for a_ in (.35, .7, 1.0): ph = a_ * np.pi / 2; h = rd * (1 - np.cos(ph)) / tall(t); P = C + n * (wall(C, h, t) - rd * (1 - np.sin(ph)))[:, None]; g = ground(P, 1) if lug else bot(t); ring(P, np.maximum(bot(t) + rd * (1 - np.cos(ph)), g if a_ < .5 else 0))
    hs = np.linspace(0, 1, 13 if k['cup'] > .006 else 6)[1:-1]; h0 = rd / tall(t)
    for h in hs: q = h0 + (1 - h0) * h * (1 - .5 * rd / tall(t)); P = C + n * wall(C, q, t)[:, None]; ring(P, bot(t) + q * tall(t))
    for a_ in (.5, 1.0): ph = a_ * np.pi / 2; P = C + n * (wall(C, np.ones(M), t) - rd * .8 * (1 - np.cos(ph)))[:, None]; ring(P, topl(t) - rd * .5 * (1 - np.sin(ph)))
    for d in (.004, .010, .018): P = C + n * (wall(C, np.ones(M), t) - rd * .8 - d)[:, None]; P = np.where((d < .012), P, cen + (C - cen) * .72) if d > .012 else P; ring(P, topl(t) - np.minimum(d * .9, topl(t) - bed(t) + .0005))
    P = cen + (C - cen) * .10; ring(P, bed(np.clip(tof(P), 0, 1)) - .0006); X = np.concatenate(rings); F = []; m = len(rings); i = np.arange(M); j = (i + 1) % M
    for q in range(m - 1): a_, b_ = q * M, (q + 1) * M; F += [np.c_[a_ + i, a_ + j, b_ + j], np.c_[a_ + i, b_ + j, b_ + i]]
    for q, fl in ((0, 1), (m - 1, 0)): e = np.c_[np.full(M - 2, q * M), q * M + np.arange(1, M - 1), q * M + np.arange(2, M)]; F.append(e[:, ::-1] if fl else e)
    F = np.concatenate(F); v = X.mean(0); F = F if (np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]) * (X[F].mean(1) - v)).sum() > 0 else F[:, ::-1]; return X, F


def strip(path, nrm, w, h, sides=8):
    """A flat lace along a path: rounded section, w wide and h thick, lying on nrm."""
    t = unit(np.gradient(path, axis=0)); u = unit(np.cross(nrm, t)); n = np.cross(t, u); a = np.arange(sides) / sides * 2 * np.pi; m = len(path); c, s = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .7, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .7
    P = (path[:, None] + u[:, None] * (c * w / 2)[None, :, None] + n[:, None] * (s * h / 2)[None, :, None]).reshape(-1, 3); T = []
    for i in range(m - 1):
        for k in range(sides): p, q = i * sides + k, i * sides + (k + 1) % sides; T += [[p, q, q + sides], [p, q + sides, p + sides]]
    return P, np.array(T)


def shoe(name, P, T, W, names, J):
    """-> dict of one left shoe: X, F, N, w, field, panel, ao and the way the foot sits in it."""
    k = RACK[name]; ix = {n: i for i, n in enumerate(names)}; ft = [i for i, n in enumerate(names) if n.startswith(('foot', 'toe')) and n.endswith('.L')]; tt = [i for i, n in enumerate(names) if n.startswith('toe') and n.endswith('.L')]
    Q, J2, lift, pitch = lasted(P, W, names, J, k); a = J2[ix['foot.L']]; low = [ix[n] for n in names if n.startswith('lowerleg') and n.endswith('.L')]
    use = (W[:, ft + low].sum(1) > .5) & (P[:, 0] > 0) & (Q[:, 1] < a[1] + .13); L = Last(Q, T, use, 0 if k.get('pockets') else .0085, 1.35 if k.get('pockets') else 1.6)
    # ---- the foot from above: its own axis, heel to toe, and the outline of the sole
    s0 = use & (Q[:, 1] < k['heel'] + .03) & (W[:, ft].sum(1) > .6); ball = J2[ix['toe2-1.L']]; f = np.array([ball[0] - a[0], 0, ball[2] - a[2]]); f /= np.linalg.norm(f); r = np.array([f[2], 0, -f[0]]); c0 = a * [1, 0, 1]
    u_, o_ = (Q[s0] - c0) @ f, (Q[s0] - c0) @ r; heel, toe = u_.min() - .004, u_.max() + k['room']; LEN = toe - heel; tof = lambda x: ((x - c0) @ f - heel) / LEN
    g = L.shape; ax = [L.lo[i] + np.arange(g[i]) * L.step for i in range(3)]; Y = ax[1]; foot2 = np.zeros((g[0], g[2]), bool); fb = lambda t: np.interp(t, [0, .14, .66, 1], [k['heel'], k['heel'], k['ball'], k['ball']])
    XX, ZZ = np.meshgrid(ax[0], ax[2], indexing='ij'); tg = ((np.stack([XX, 0 * XX, ZZ], -1) - c0) @ f - heel) / LEN; D = L.D
    if not k.get('pockets'): L.box(tg, 4.0 if k['up'] < .005 else 5.5); D = L.D
    for j, y in enumerate(Y): foot2 |= (D[:, j] < 0) & (y < fb(tg) + (.020 if not k.get('pockets') else .012)) & (y > -.004)
    pl = nd.distance_transform_edt(~foot2, sampling=L.step) - nd.distance_transform_edt(foot2, sampling=L.step); pl = nd.gaussian_filter(pl, 1.3 if k.get('pockets') else 2.4)
    if k['room']: # room ahead of the toes, blunt and even
        sh = nd.shift(pl, (f[0] * k['room'] / L.step, f[2] * k['room'] / L.step), order=1, mode='nearest'); m = ss(.72, .90, tg); pl = np.minimum(pl, sh) * m + pl * (1 - m); pl = nd.gaussian_filter(pl, 1.5)
    pf = pl; look = lambda a_: lambda x: nd.map_coordinates(a_, [(x[:, 0] - L.lo[0]) / L.step, (x[:, 2] - L.lo[2]) / L.step], order=1, mode='nearest'); foot0 = look(pf); side = lambda x: (x - c0) @ r
    # ---- profile of the sole: bevelled heel, flat, then the rocker
    bot = lambda t: k['nose'] * ss(k['apex'], 1.06, t) ** 1.35 * 1.25 + k['bevel'] * ss(.17, -.03, t) ** 1.6
    rise = lambda t: np.sin(np.radians(k['spring'])) * np.maximum(t - .73, 0) * LEN
    bed = lambda t: fb(t) + rise(t); cup = lambda t: k['cup'] * (1 + .70 * ss(.34, .02, t) - .45 * ss(.74, .96, t) - .40 * np.exp(-((t - .50) / .14) ** 2)); topl = lambda t: bed(t) + cup(t)
    big = k['heel'] > .02 and name != 'lifter'
    # ---- the upper
    cb, cs, cf = k['collar']; tk = tof(a[None])[0]; pocket = bool(k.get('pockets'))
    def brim(x): t = tof(x) - tk; return a[1] + cs + (cb - cs) * ss(.02, -.20, t) + (cf - cs) * ss(.05, .20, t)
    wide = lambda t: .0100 + .0075 * ss(.36, .60, t) * ss(.70, .58, t)
    row0, row1 = (tk + .175, tk + .39) if not pocket else (0, 0)
    mid = lambda t: .0035 * ss(.3, .7, t)
    def gap(x):  # < 0 in the throat, between the eyestays
        t = tof(x); return np.maximum(np.abs(side(x) - mid(t)) - wide(t), (np.maximum(t - row1, tk + .05 - t)) * LEN)
    def skin_(x):  # outer face of the upper, before the hollow
        t, y = tof(x), x[:, 1]; th = k['up'] + (.0012 if k['up'] > .005 else 0) * ss(.80, .95, t); c = brim(x) - y
        pad = (.0030 if k['up'] > .005 else .0) * np.exp(-((c - .010) / .010) ** 2) * ss(.62, .45, t) + (.0012 if k['up'] > .005 else .0004) * ss(.22, .05, t) * ss(.07, .03, y - bed(t))
        d = L(x) - th - pad
        if not pocket: d = smin(d, smax(foot0(x) - .0005, y - bed(t) - .020, .012), .012)   # the side of the shoe stands straight where the arch leaves the ground
        if k['room']: e = L(x - f * k['room'] * .8) - th; d = smin(d, e + .02 * ss(.86, .72, t), .004)
        if k['lace']: d = d + .0016 * ss(.0012, -.0012, gap(x)) * (y > bed(t) + .02)
        return d
    if not pocket:  # the sole reaches just past the finished upper
        cells = np.where((pf < .012).ravel())[0]; q = np.stack([XX.ravel()[cells], 0 * cells, ZZ.ravel()[cells]], 1); tq = tof(q); m = np.full(len(cells), 9.)
        for h in np.linspace(0, 1, 6): q[:, 1] = topl(tq) + .001 - h * (topl(tq) - bed(tq)); m = np.minimum(m, skin_(q))
        ins = np.zeros(pf.size, bool); ins[cells] = m < 0; ins = ins.reshape(pf.shape); pl = nd.gaussian_filter(nd.distance_transform_edt(~ins, sampling=L.step) - nd.distance_transform_edt(ins, sampling=L.step), 1.8) - .0008
    plan = look(pl)
    def wall(x, h, t):
        """How far the side of the sole stands out from the outline at height h, 0 the ground and 1 the top line."""
        fl = k['flare'] * (1 + .55 * ss(.30, .0, t)) * (1 - .92 * ss(.0, 1.0, h) ** 1.2)
        if big: fl = fl - .0030 * np.exp(-((h - .60) / .16) ** 2) * ss(1.02, .80, t) + .0012 * np.exp(-((h - .84) / .08) ** 2)     # a drawn-in line under a lip
        if name == 'racer': fl = fl - .0075 * np.exp(-((t - .43) / .11) ** 2) * ss(.85, .1, h)                             # cut away under the arch
        if name == 'court': fl = fl + .0050 * np.exp(-((t - .66) / .10) ** 2) * ss(.6, .1, h) * (side(x) > 0)               # outrigger under the little toe
        return fl
    def sole(x):
        t, y = tof(x), x[:, 1]; h = np.clip((y - bot(t)) / np.maximum(topl(t) - bot(t), .004), 0, 1); s = smax(smax(plan(x) - k['flare'], y - topl(t), .0030), bot(t) - y, .0020); return smax(s, -(L(x) - .0004), .0008)
    def upper(x): return smax(smax(skin_(x), x[:, 1] - brim(x), .0026), topl(tof(x)) - .0075 - x[:, 1], .0004)
    lo, hi = L.lo + .002, L.lo + (np.array(L.shape) - 2) * L.step; lo[1], hi[1] = -.003, min(hi[1], a[1] + max(k['collar']) + .008); out = []
    def settle(X, F, fn, part, n=3):
        """Put the vertices on the surface they came from."""
        for _ in range(n):
            e = .0006; d = fn(X); G = np.stack([fn(X + v) - fn(X - v) for v in np.eye(3) * e], 1) / (2 * e); X = X - np.clip(d, -.001, .001)[:, None] * G / np.maximum((G ** 2).sum(1), .25)[:, None]
        G = np.stack([fn(X + v) - fn(X - v) for v in np.eye(3) * .0011], 1); return X, F, unit(unit(G) + .5 * normals(X, F)), np.full(len(X), part)
    if pocket: X, F = solid(sole, lo, [hi[0], .032, hi[2]], .0013, 5600); out.append(settle(X, F, sole, 1.))
    else: X, F = moulded(k, name, pl, L, plan, tof, side, bot, topl, bed, lambda x, h, t: wall(x, h, t), c0, f, r, heel, LEN); out.append((X, F, normals(X, F), np.full(len(X), 1.)))
    X, F = solid(upper, lo, hi, .0017, 8600 if pocket else 7000); X, F, NX, part = settle(X, F, upper, 0.)
    # open the collar: only a rim is left of the lid, and a lining goes down from it
    lid = (skin_(X) < -.0026) & (X[:, 1] > brim(X) - .004) | (X[:, 1] < topl(tof(X)) - .0070); F = F[~lid[F].any(1)]; X, F, NX, part = tidy(X, F, NX, part); Fr = rim(F); top = X[Fr].mean(1); Fr = Fr[top[:, 1] > brim(top) - .010]
    ids, inv = np.unique(Fr, return_inverse=True); inv = inv.reshape(-1, 2); m = len(ids); nb = np.zeros((m, m), 'f4') if m < 900 else None; nb[inv[:, 0], inv[:, 1]] = nb[inv[:, 1], inv[:, 0]] = 1; nb /= np.maximum(nb.sum(1, keepdims=True), 1); ring = X[ids]
    for _ in range(12): ring = .4 * ring + .6 * nb @ ring; ring[:, 1] = brim(ring) - .0006
    X[ids] = ring; hood = np.where((X[:, 1] > brim(X) - .010))[0]; hood = hood[~np.isin(hood, ids)]; AA = adjacency(F, len(X))
    for _ in range(8): X[hood] = (.5 * X + .5 * (AA @ X))[hood]
    NX = unit(NX + 1.5 * normals(X, F)); rows_ = [ring]
    for d in (.003, .008, .015, .024, .034):
        p = ring - [0, d, 0]
        for _ in range(12): e = .001; g = np.stack([L(p + v) - L(p - v) for v in np.eye(3) * [e, 0, e]], 1) / (2 * e); p = p - np.clip(L(p) - .0009, -.004, .004)[:, None] * g / np.maximum((g ** 2).sum(1), .3)[:, None]
        rows_.append(p)
    XL = np.concatenate(rows_); FL = np.concatenate([np.r_[np.c_[inv[:, 1] + j * m, inv[:, 0] + j * m, inv[:, 0] + (j + 1) * m], np.c_[inv[:, 1] + j * m, inv[:, 0] + (j + 1) * m, inv[:, 1] + (j + 1) * m]] for j in range(5)]); out += [(X, F, NX, part), (XL, FL, normals(XL, FL), np.full(len(XL), 4.))]
    # ---- laces, a strap
    def lay(uo, off):
        """Points on the upper over ( along, across ), and its normal."""
        b = c0 + f * uo[:, :1] + r * uo[:, 1:]; y = np.full(len(b), a[1] + .09)
        for _ in range(70): p = b + np.c_[0 * y, y, 0 * y]; y = np.maximum(y - np.clip(skin_(p) * .8, -.002, .01), 0)
        G = np.stack([skin_(p + v) - skin_(p - v) for v in np.eye(3) * .003], 1); n = unit(G); return p + n * off, n
    n = k['lace']; lw = .0044 if k['up'] < .005 else .0052; rows = np.linspace(row1 - .012, row0, max(n, 1))
    if n:
        at = lambda i, sg, more=.0035: np.array([heel + rows[i] * LEN, mid(rows[i]) + sg * (wide(rows[i]) + more)]); ways = [(at(0, -1), at(0, 1))]
        for i in range(n - 1): ways += [(at(i, -1), at(i + 1, 1)), (at(i, 1), at(i + 1, -1))]
        for j, (p, q) in enumerate(ways):
            v = np.linspace(0, 1, 12)[:, None]; pa, na = lay(p + (q - p) * v, 0)
            for _ in range(5): pa[1:-1] = .5 * pa[1:-1] + .25 * (pa[:-2] + pa[2:]); na = unit(np.r_[na[:1], .5 * na[1:-1] + .25 * (na[:-2] + na[2:]), na[-1:]])
            e = np.minimum(v[:, 0], 1 - v[:, 0]); pa = pa + na * (.0014 + .0011 * (j % 2) * ss(.2, .45, e) - .0030 * ss(.10, .0, e))[:, None]
            X, F = strip(pa, na, lw, .0016); out.append((X, F, normals(X, F), np.full(len(X), 2.)))
    if k.get('strap'):
        u0 = heel + (tk + .22) * LEN; ph = np.linspace(-1.9, 1.9, 72); d = r * np.sin(ph)[:, None] + np.array([0, 1, 0]) * np.cos(ph)[:, None]; b = c0 + f * u0 + r * mid(tk + .22) + np.array([0, float(bed(tk + .22)) + .026, 0]) + f * (.006 * ph)[:, None]; h = np.full(72, .070)
        for _ in range(90): h = h - np.clip(skin_(b + d * h[:, None]) * .7, -.002, .008)
        pa = b + d * h[:, None]
        for _ in range(8): pa[1:-1] = .5 * pa[1:-1] + .25 * (pa[:-2] + pa[2:])
        G = np.stack([skin_(pa + v) - skin_(pa - v) for v in np.eye(3) * .004], 1); na = unit(G); on = pa[:, 1] > topl(tof(pa)) - .004; pa, na = (pa + na * (.0018 + .0030 * ss(1.1, .5, np.abs(ph)))[:, None])[on], na[on]; X, F = strip(pa, na, .026, .0026, 14); out.append((X, F, normals(X, F), np.full(len(X), 3.)))
    X = np.concatenate([o[0] for o in out]); N = np.concatenate([o[2] for o in out]); part = np.concatenate([o[3] for o in out]); at_ = np.cumsum([0] + [len(o[0]) for o in out]); F = np.concatenate([o[1] + b for o, b in zip(out, at_)])
    # ---- weights: taken from the foot inside, evened out along the material
    fi = np.where(use)[0]; d, i = cKDTree(Q[fi]).query(X, 6); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); wl = W[fi].copy(); keepshin = .85 if name == 'court' else .45 if k['up'] < .005 else .15; wl[:, ix['foot.L']] += wl[:, low].sum(1) * (1 - keepshin); wl[:, low] *= keepshin
    w = np.einsum('nk,nkj->nj', w, wl[i]); A = adjacency(F, len(X)); it = {0.: 8 if pocket else 34, 1.: 6 if pocket else 46}; lone = part >= 2
    S = w.copy()
    for s in range(46): S = np.where((((part == 0) | (part == 4)) & (s < it[0.]) | (part == 1) & (s < it[1.]))[:, None], .45 * S + .55 * (A @ S), S)
    # sole, upper and laces bend as one: what lies together takes the weights of the upper
    if not pocket: up = part == 0; d, i = cKDTree(X[up]).query(X[~up], 5); m = 1 / (d + .003); m /= m.sum(1, keepdims=True); S[~up] = np.einsum('nk,nkj->nj', m, S[up][i])
    S[part == 1, :][:, low] = 0; w = S; w[w < .004] = 0; w /= w.sum(1, keepdims=True)
    # ---- what the shader needs: along, height over the ground side of the sole, part, distance to the nearest edge; and the point in the shoe's own axes
    t = tof(X); hgt = np.where(part == 1, X[:, 1] - bot(t), np.where((part == 0) | (part == 4), brim(X) - X[:, 1], 0)); edge = np.where(part == 1, topl(t) - X[:, 1], gap(X) if n else np.full(len(X), .05))
    field = np.stack([t, hgt, part, np.clip(edge, -.05, .05)], 1); panel = np.stack([(X - c0) @ f - heel, X[:, 1] - bed(t), side(X), np.full(len(X), LEN)], 1)
    ao = occl(X, N, part, L, topl(t), t)
    return dict(X=X, F=F, N=N, w=w, field=field, panel=panel, ao=ao, last=Q, joints=J2, lift=lift, pitch=pitch, bottom=(bot, heel, toe, c0, f, r, plan))


def occl(X, N, part, L, top, t):
    """Dark where the upper dips into the sole, under the laces and inside the collar."""
    q = X + N * .004; inner = np.clip((L(q) + .0005) / .004, 0, 1); wall = np.where(part == 0, ss(-.001, .007, X[:, 1] - top), 1); under = np.where(part == 1, ss(-.9, -.2, N[:, 1]) * .25 + .75, 1); return np.clip(.25 + .75 * inner, 0, 1) * (.45 + .55 * wall) * under


def flip(names): return [names.index(n[:-1] + ('R' if n[-1] == 'L' else 'L')) if n.endswith(('.L', '.R')) else i for i, n in enumerate(names)]


def pair(s, names):
    """Left and right in one mesh."""
    m = [-1, 1, 1]; n = len(s['X']); return (np.r_[s['X'], s['X'] * m], np.r_[s['F'], s['F'][:, ::-1] + n], np.r_[s['N'], s['N'] * m], np.r_[s['w'], s['w'][:, flip(names)]], *[np.r_[s[k], s[k]] for k in ('field', 'panel', 'ao')])


def one(a):
    name, path, P, T, W, names, J, ids = a; from studio import Bin; from meshlib import top4
    k = RACK[name]; s = shoe(name, P, T, W, names, J) if name != 'bare' else None; B = Bin(); h = {}; q = lambda a, m, t: np.clip(np.round(a * m), -m, m).astype(t); fl = flip(names); m = np.array([-1, 1, 1])
    if s:
        j, w = top4(s['w']); big = .4; h['mesh'] = dict(n=len(s['X']), scale=big / 32767, position=B.add(q(s['X'] / big, 32767, 'i2')), normal=B.add(q(s['N'], 127, 'i1')), index=B.add(s['F'].astype('u2')), joints=B.add(j), weights=B.add(w), field=B.add(q(s['field'] * [.8, 4, .2, 16], 32767, 'i2')), panel=B.add(q(s['panel'] / big, 32767, 'i2')), ao=B.add(q(s['ao'], 255, 'u1')))
        L, JL, lift, pitch = s['last'], s['joints'], s['lift'], s['pitch']
    else: L, JL, lift, pitch = lasted(P, W, names, J, k)
    R, JR, _, _ = lasted(P * m, W[:, fl], names, J[fl] * m, k); up = np.array([0, lift, 0]); D = (L - P - up) + (R * m - P - up); DJ = (JL - J - up) + (JR[fl] * m - J - up)
    # what the last changes, over and above lifting the whole body; the packs are read by row
    d = D[ids]; i = np.where(np.abs(d).max(1) > 2e-5)[0]; h['last'] = dict(scale=.1 / 32767, rows=B.add(i.astype('u4')), delta=B.add(q(d[i] / .1, 32767, 'i2')), joints=B.add(DJ.astype('f4')))
    h['facts'] = dict(heel=k['heel'], ball=k['ball'], lift=float(lift), pitch=float(np.degrees(pitch)), spring=k['spring'], flex=k['flex'], collar=k['collar']); h['bones'] = names; B.save(f'{path}-{name}.bin', h); return name


def rack(path, P, T, W, names, J, ids):
    """One file for every other shoe, and one for the bare foot. Each is made by a process of its own."""
    import subprocess, sys, os
    f = f'{path}-last.npz'; np.savez(f, P=P, T=T, W=W.astype('f4'), names=names, J=J, ids=ids)
    todo = [n for n in RACK if n != 'barefoot']; n = int(os.environ.get('PROCS', 2))
    for i in range(0, len(todo), n): [p.wait() for p in [subprocess.Popen([sys.executable, __file__, f, path, k]) for k in todo[i:i + n]]]
    if not os.environ.get('KEEP_LAST'): os.remove(f)


if __name__ == '__main__':
    import sys
    z = np.load(sys.argv[1]); d = [z[k] for k in ('P', 'T', 'W')], [str(n) for n in z['names']], z['J'], z['ids']
    for k in sys.argv[3:]: one((k, sys.argv[2], *d[0], *d[1:])); print(sys.argv[2].split('/')[-1], k, flush=True)
