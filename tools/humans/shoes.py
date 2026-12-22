"""Laceless knit trainer: an upper lofted from the sole outline to the ankle collar, on a sculpted foam midsole."""
import numpy as np
from meshlib import normals

ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def grid(nu, nv, closed=True):
    q = []
    for j in range(nv - 1):
        for i in range(nu if closed else nu - 1):
            a, b = j * nu + i, j * nu + (i + 1) % nu
            q += [[a, b, b + nu], [a, b + nu, a + nu]]
    return np.array(q)


def make_shoes(g, who, P, W, names, jt, mat, SOLE):
    fi = names.index('foot.L'); ti = names.index('toe1-1.L')
    fv = P[(W[:, fi] + W[:, ti] > .5) & (P[:, 1] < jt['foot.L'][1] + .02)]
    low = fv[fv[:, 1] < SOLE + .05]
    # foot axis from heel to ball
    d = jt['toe1-1.L'] - jt['foot.L']; d[1] = 0; d /= np.linalg.norm(d)
    c0 = low.mean(0)
    u, s, vt = np.linalg.svd((low - c0)[:, [0, 2]], full_matrices=False); ax = vt[0] * np.sign(vt[0] @ d[[0, 2]])
    f = np.array([ax[0], 0, ax[1]]); r = np.array([f[2], 0, -f[0]])  # forward, outward (+x side)
    a, b = (low - c0) @ f, (low - c0) @ r
    heel, toe = a.min() - .007, a.max() + .011; L = toe - heel
    # half-widths measured off the foot at stations, then smoothed into a last
    st = np.linspace(0, 1, 25); lo, hi = [], []
    for t in st:
        k = np.abs(a - (heel + t * L)) < L * .05
        lo.append(b[k].min() if k.any() else np.nan); hi.append(b[k].max() if k.any() else np.nan)
    lo, hi = [np.interp(st, st[~np.isnan(x)], np.array(x)[~np.isnan(x)]) for x in (np.array(lo), np.array(hi))]
    ker = np.array([1, 4, 6, 4, 1]) / 16
    lo, hi = [np.convolve(np.pad(x, 2, 'edge'), ker, 'valid') for x in (lo, hi)]
    NU = 96; th = np.arange(NU) / NU * 2 * np.pi
    # outline: superellipse in station, width from the last
    def outline(grow):
        t = .5 + .5 * np.sign(np.cos(th)) * np.abs(np.cos(th)) ** .9
        taper = np.maximum(1 - np.abs(2 * t - 1) ** 2.9, 0) ** .5
        tc = np.clip(t, .12, .80)  # past the ball the last keeps its width and the superellipse rounds the toe box
        mid = np.interp(tc, st, (lo + hi) / 2); hw = np.interp(tc, st, (hi - lo) / 2) + .004
        o = mid + np.sign(np.sin(th)) * hw * taper
        q = c0 + np.outer(heel + t * L, f) + np.outer(o, r); q[:, 1] = 0
        n = np.outer(np.cos(th), f) + np.outer(np.sin(th), r); n /= np.linalg.norm(n, axis=1, keepdims=True)
        return q + n * grow, n, t
    base, n, t = outline(0)
    ank = jt['foot.L'].copy(); yc = ank[1] + .030
    sl = P[(np.abs(P[:, 1] - yc) < .012) & (W[:, fi] + W[:, names.index('lowerleg02.L')] > .5)]
    cc = sl.mean(0); ra, rb = np.ptp((sl - cc) @ f) / 2 + .005, np.ptp((sl - cc) @ r) / 2 + .005
    cc = cc + f * (((sl - cc) @ f).max() + ((sl - cc) @ f).min()) / 2 + r * (((sl - cc) @ r).max() + ((sl - cc) @ r).min()) / 2
    col = cc + np.outer(np.cos(th) * ra, f) + np.outer(np.sin(th) * rb, r); col[:, 1] = yc + .010 * np.cos(2 * th) - .006 * np.cos(th)
    # ---- upper
    NV = 34; v = np.linspace(0, 1, NV)[:, None, None]
    y0 = SOLE + .004 + .004 * ss(.75, 1, t)
    p0 = base.copy(); p0[:, 1] = y0
    front = ss(.45, 1, t)
    p1 = p0 + n * .004; p1[:, 1] = y0 + .050 * (1 - front) + .058 * front
    p2 = col.copy(); p2[:, 1] = yc - .045 + .006 * front; p2 += np.outer(.082 * front, f)
    p3 = col
    up = (1 - v) ** 3 * p0 + 3 * v * (1 - v) ** 2 * p1 + 3 * v * v * (1 - v) * p2 + v ** 3 * p3
    lip = [col + n * k[0] + np.array([0, k[1], 0]) for k in ((.0015, .003), (-.002, .0035), (-.005, 0.), (-.006, -.02))]
    UP = np.concatenate([up.reshape(-1, 3), *lip]); NVt = NV + 4
    tU = np.tile(t, NVt); vU = np.repeat(np.r_[np.linspace(0, 1, NV), 1.02, 1.03, 1.04, 1.1], NU); aU = np.tile(th, NVt)
    fu = grid(NU, NVt)
    # ---- midsole: stacked rings with a waist, toe spring and heel flare
    rings = [(.002, SOLE + .012), (.0055, SOLE + .011), (.0085, SOLE + .005), (.0075, SOLE - .003), (.0045, SOLE - .008), (.0085, SOLE - .014), (.0095, .008), (.0075, .002), (.003, 0.0)]
    R = []
    for gr, h in rings:
        q, _, _ = outline(0); fl = 1 + .55 * ss(.35, 0, t) + .15 * ss(.6, 1, t)
        q = q + n * (gr * fl)[:, None]
        wv = .0035 * np.sin(t * 9.4 + .6) * ss(0, .3, h / SOLE)
        q[:, 1] = h * (1 + .22 * ss(.35, 0, t)) + wv + .010 * ss(.78, 1.0, t) ** 2 * (1 - .3 * h / SOLE); R.append(q)
    bot = R[-1].mean(0); bot[1] = .001
    MS = np.concatenate(R + [np.repeat(bot[None], NU, 0)]); NM = len(rings) + 1
    fm = grid(NU, NM)[:, ::-1]
    for name, V, F, part in (('upper', UP, fu, 0), ('sole', MS, fm, 1)):
        if (normals(V, F) * (V - V.mean(0))).sum() < 0: F = F[:, ::-1]
        k = len(V); tt = np.tile(t, k // NU); vv = np.repeat(np.linspace(0, 1, k // NU), NU) if part else vU; aa = np.tile(th, k // NU)
        w = np.zeros((k, len(names))); toe_w = ss(.60, .80, tt); w[:, ti] = toe_w; w[:, fi] = 1 - toe_w
        if not part:
            ll = names.index('lowerleg02.L'); h = ss(ank[1] - .005, yc + .02, V[:, 1]) * .45; w *= (1 - h)[:, None]; w[:, ll] = h
        fld = np.stack([np.full(k, .05), tt, vv, np.full(k, float(part))], 1); sa = np.where(aa > np.pi, aa - 2 * np.pi, aa); pan = np.stack([tt * L, sa, vv, np.zeros(k)], 1)
        VV, FF, WW = [V], [F], [w]
        M = V * [-1, 1, 1]; wr = np.zeros_like(w)
        for i, nm in enumerate(names):
            if nm.endswith('.L'): wr[:, names.index(nm[:-1] + 'R')] = w[:, i]
        VV.append(M); FF.append(F[:, ::-1] + k); WW.append(wr)
        V2, F2 = np.concatenate(VV), np.concatenate(FF)
        g.mesh(name, V2, normals(V2, F2), F2, np.zeros((2 * k, 2)), np.concatenate(WW), dict(_FIELD=np.tile(fld, (2, 1)), _PANEL=np.tile(pan, (2, 1)), _AO=np.ones(2 * k)), None, mat)
