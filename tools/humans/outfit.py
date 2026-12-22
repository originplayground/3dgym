"""Futuristic training wear, grown from the body surface.

Each piece is an offset shell over the subdivided skin. Hems are not mesh edges: every vertex carries a signed
distance to the hem (metres, + = cloth), and the shader cuts the cloth where it crosses zero, so hems and piping stay
smooth curves at any zoom.  _FIELD = (hem distance, signed seam A, signed seam B, zone), _PANEL = (limb t, angle, mesh zone, stretch).
"""
import numpy as np
from meshlib import normals, adjacency

unit = lambda v: v / np.linalg.norm(v)


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def limb(P, pts):
    """Distance along a joint polyline (m), total length, and angle round it (0 = front +Z, + toward the outside)."""
    pts = np.array(pts); best = np.full(len(P), 1e9); t = np.zeros(len(P)); rad = np.zeros((len(P), 3)); acc = 0
    for a, b in zip(pts[:-1], pts[1:]):
        L = np.linalg.norm(b - a); d = (b - a) / L; s = np.clip((P - a) @ d, 0, L); q = P - a - s[:, None] * d
        r = np.linalg.norm(q, axis=1); k = r < best
        best[k], t[k], rad[k] = r[k], acc + s[k], q[k]; acc += L
    return t, acc, np.arctan2(rad[:, 0], rad[:, 2])


def outfit(who, P, N, T, W, names, jt):
    male = who == 'male'
    w = lambda *k: W[:, [i for i, n in enumerate(names) if n.split('.')[0].split('-')[0].rstrip('0123456789') in k]].sum(1)
    arm = w('upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger'); headw = w('head', 'jaw')
    s = np.where(P[:, 0] >= 0, 1., -1.); ax = np.abs(P[:, 0]); x, y, z = P.T
    Q = np.stack([ax, y, z], 1); A = adjacency(T, len(P))
    sh, el = jt['upperarm01.L'], jt['lowerarm01.L']
    H = jt['head'][1]
    pieces = {}

    def shell(name, field, thick, smooth, zone, pipeA, pipeB, panel, bulge=None, extras=None):
        keep = field > -.012
        tk = keep[T].any(1); v = np.unique(T[tk]); re = np.full(len(P), -1); re[v] = np.arange(len(v)); t = re[T[tk]]
        # shrink-wrap: relax the surface so cloth bridges hollows, then push it back outside the skin
        q = P.copy()
        for _ in range(smooth): q = q * .5 + (A @ q) * .5
        off = np.maximum(((q - P) * N).sum(1), 0) + thick
        if bulge is not None: off = off + bulge
        for _ in range(3): off = .5 * off + .5 * (A @ off)
        off = np.maximum(off, thick)
        p = (P + N * off[:, None])[v]
        pieces[name] = dict(verts=v, P=p, T=t, N=normals(p, t), uv=np.zeros((len(v), 2)), field=np.stack([field, pipeA, pipeB, zone], 1)[v], panel=panel[v], off=off[v], thick=thick, extras=extras)

    la = [jt[k + '.L'] for k in ('upperarm01', 'lowerarm01', 'wrist')]
    ta, La, aa = limb(Q, la)
    ll = [jt[k + '.L'] for k in ('upperleg01', 'lowerleg01', 'foot')]
    tl, Ll, al = limb(Q, ll)
    knee = jt['lowerleg01.L'][1]; ankle = jt['foot.L'][1]; hip = jt['upperleg01.L'][1]
    # ---- top: sleeveless, mock neck
    nA, nB = jt['neck01'], jt['neck03']; nd = unit(nB - nA + np.array([0, .0, -.004]))
    neck = ((nA + (nB - nA) * (.42 if male else .5)) - P) @ nd
    neck = np.where(headw > .6, -.05, neck)
    na = unit(np.array([.95, -.31, 0.]))
    plane = (sh - na * (.040 if male else .034) - Q) @ na
    pit = sh[1] - (.105 if male else .088)  # below the armpit the whole flank is covered
    hole = -smin(-plane, -(pit - y), .05)
    hole = np.minimum(hole, (.5 - arm) * .12)
    waist = jt['spine05'][1] + (.045 if male else .125)
    bust = jt['spine02'][1]
    if male: hem = y - (waist - .05)
    else: hem = y - (jt['spine03'][1] + .078 + .015 * np.cos(np.clip(ax / .13, 0, 1) * np.pi))
    top = smin(smin(neck, hole, .012), hem, .006)
    top = np.where(arm > .85, np.minimum(top, -.02), top)
    # piping: a V from shoulder to sternum + side seam sweep
    ch = jt['spine01'][1]
    vline = (y - (ch - (.02 if male else .01))) - .62 * (ax - .02)
    side = ax - (.105 if male else .083) - .32 * np.abs(y - (waist + .12)) * (1 if male else .9)
    zone = np.zeros_like(x)
    panel = np.stack([y, np.arctan2(x, z), np.zeros_like(x), np.zeros_like(x)], 1)
    shell('top', top, .0028, 14 if male else 34, zone, vline, side, panel)
    # ---- leggings
    wl = waist + .012 * np.cos(np.arctan2(x, z)) * (-1 if male else 1)
    leg = np.minimum(wl - y, y - (ankle + (.075 if male else .05)))
    leg = np.where(arm > .3, -.05, leg)
    # spiral sweep from outer hip across the thigh to the inner knee, continues down the shin
    sweep = (al - 1.25 + 2.3 * np.clip((hip - y) / (hip - knee), -.3, 1.05)) * .07
    calf = (al - .9 * np.cos((knee - y) / (knee - ankle) * 2.6)) * .045
    ln = np.where(y > knee, sweep, calf); k = (lambda t: t * t * (3 - 2 * t))(np.clip((y - knee + .07) / .14, 0, 1)); ln = sweep * k + calf * (1 - k)
    band = wl - y - (.036 if male else .06)
    pan = np.stack([tl, al, np.clip(1 - np.abs(y - knee) / .07, 0, 1), np.zeros_like(x)], 1)
    shell('leggings', leg, .0034 if male else .0030, 16, zone, ln, band, pan)
    if male:  # split-hem training shorts over the tights
        cut = knee + .135 + .035 * np.cos(al - 1.6)
        sho = np.where(arm > .3, -.05, np.minimum(wl + .004 - y, y - cut))
        fl = np.clip((hip + .02 - y) / (hip - cut), 0, 1)
        stripe = np.abs(al - 1.55) * .085 - .012
        shell('shorts', sho, .0068, 60, zone, stripe, wl - y - .034, np.stack([tl, al, fl, np.zeros_like(x)], 1), bulge=.010 * fl ** 1.2)
    # ---- one compression sleeve (his left, her right): upper forearm band to wrist
    sd = 1 if male else -1
    lo, hi = np.linalg.norm(el - sh) + .035, La - .012
    sl = np.where((s == sd) & (arm > .5), np.minimum(ta - lo, hi - ta), -.05)
    pip = (aa - 1.1 * np.sin((ta - lo) / (hi - lo) * 3.1)) * .035
    shell('sleeve', sl, .0021, 3, np.clip((ta - lo) / (hi - lo), 0, 1), pip, np.minimum(ta - lo - .022, hi - ta - .022), np.stack([ta, aa, np.zeros_like(x), np.zeros_like(x)], 1))
    # ---- feet live inside the shoes
    footw = w('foot', 'toe'); shoe = np.where((footw > .5) & (y < ankle + .02), -.05, .05)
    cover = -np.max(np.stack([top, leg, sl, np.where(shoe < 0, .05, -.05)]), 0)
    return pieces, cover, leg
