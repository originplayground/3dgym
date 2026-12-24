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


def outfit(who, P, N, T, W, names, jt, kit='campaign'):
    male = who == 'male'
    w = lambda *k: W[:, [i for i, n in enumerate(names) if n.split('.')[0].split('-')[0].rstrip('0123456789') in k]].sum(1)
    arm = w('upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger'); headw = w('head', 'jaw')
    s = np.where(P[:, 0] >= 0, 1., -1.); ax = np.abs(P[:, 0]); x, y, z = P.T
    Q = np.stack([ax, y, z], 1); A = adjacency(T, len(P))
    sh, el = jt['upperarm01.L'], jt['lowerarm01.L']
    H = jt['head'][1]
    pieces = {}

    def shell(name, field, thick, smooth, zone, pipeA, pipeB, panel, bulge=None, extras=None, taut=False):
        keep = field > -.012
        tk = keep[T].any(1); v = np.unique(T[tk]); re = np.full(len(P), -1); re[v] = np.arange(len(v)); t = re[T[tk]]
        # shrink-wrap: relax the surface so cloth bridges hollows, then push it back outside the skin
        q = P.copy()
        for _ in range(smooth): q = q * .5 + (A @ q) * .5
        off = np.maximum(((q - P) * N).sum(1), 0) + thick
        if bulge is not None: off = off + bulge
        for _ in range(3): off = .5 * off + .5 * (A @ off)
        off = np.maximum(off, thick)
        if taut:  # a lined, bonded front: a membrane stretched over the body that follows none of its detail
            base = P.copy(); deep = np.clip((field - .012) / .02, 0, 1)
            for _ in range(34): base = .4 * base + .6 * (A @ base)
            NB = normals(base, T); base = P + (base - P) * deep[:, None]; q = P + N * off[:, None]
            for _ in range(160): q = .4 * q + .6 * (A @ q); h = ((q - base) * NB).sum(1); q += NB * np.maximum(thick - h, 0)[:, None]
            off = ((q - P) * N).sum(1); off = np.where(deep > 0, off, np.maximum(off, thick)); thick = np.minimum(off, thick)[v]
        p = (P + N * off[:, None])[v]
        pieces[name] = dict(verts=v, P=p, T=t, N=normals(p, t), uv=np.zeros((len(v), 2)), field=np.stack([field, pipeA, pipeB, zone], 1)[v], panel=panel[v], off=off[v], thick=thick, extras=extras)

    la = [jt[k + '.L'] for k in ('upperarm01', 'lowerarm01', 'wrist')]
    ta, La, aa = limb(Q, la)
    ll = [jt[k + '.L'] for k in ('upperleg01', 'lowerleg01', 'foot')]
    tl, Ll, al = limb(Q, ll)
    knee = jt['lowerleg01.L'][1]; ankle = jt['foot.L'][1]; hip = jt['upperleg01.L'][1]
    if kit == 'studio': return studio(male, shell, pieces, P, Q, jt, ax, y, x, z, arm, headw, w, ta, aa, al, tl, knee, ankle, hip, sh)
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
    shell('top', top, .0028 if male else .0048, 14 if male else 40, zone, vline, side, panel, taut=not male)
    # ---- compression base layer: seen at the hem of the shorts, hidden under the pants
    wl = (hip + .088) if male else (jt['spine05'][1] + .040)
    leg = np.where(arm > .3, -.05, np.minimum(wl - y, y - (knee + (.105 if male else .17))))
    shell('base', leg, .0026, 14, zone, y - (knee + .13), wl - y, np.stack([tl, al, zone, zone], 1))
    # ---- ribbed crew socks
    footw = w('foot', 'toe', 'lowerleg'); sk = np.where(footw > .4, ankle + (.125 if male else .085) - y, -.05)
    shell('socks', sk, .0019, 10, zone, sk - .03, zone + .2, np.stack([y, np.arctan2(*(Q - jt['foot.L'])[:, [0, 2]].T), zone, zone], 1))
    # ---- the tee hides the chest and back it always covers
    tee = np.minimum(np.minimum(y - (jt['spine05'][1] + .20), jt['neck01'][1] - .085 - y), np.minimum(sh[0] - .035 - ax, .5 - arm)) if male else np.full(len(P), -.05)
    if male: del pieces['top']; top = tee
    cover = -np.max(np.stack([top, leg, sk]), 0)
    return pieces, cover, leg, cover


def studio(male, shell, pieces, P, Q, jt, ax, y, x, z, arm, headw, w, ta, aa, al, tl, knee, ankle, hip, sh):
    """Training kit cut close to the body, so every line of the movement can be read and it follows any exercise and any body."""
    o = np.zeros_like(x); ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); wl = jt['spine05'][1] + (.030 if male else .048); band = np.where(arm > .3, -.05, wl + (0 if male else .010 * np.cos(np.arctan2(x, z)) * -1) - y)
    nA, nB = jt['neck01'], jt['neck03']; nd = unit(nB - nA + np.array([0, .0, -.004])); neck = np.where(headw > .6, -.05, ((nA + (nB - nA) * (-.10 if male else .10)) - P) @ unit(nd + np.array([0, .0, .30 if male else .22])))
    # the least any garment of the studio covers (src/humans/tailor.js cuts them): skin below this is never seen, so it is left out of the mesh and blank in the texture
    if male: na = unit(np.array([.95, -.31, 0.])); plane = (sh - na * .040 - Q) @ na; hole = np.minimum(-smin(-plane, -(sh[1] - .125 - y), .05), (.5 - arm) * .12); scoop = ((nA + (nB - nA) * -.75) - P) @ unit(nd + np.array([0, 0, .45])); least = np.where(arm > .85, -.02, smin(np.where(headw > .6, -.05, scoop), hole, .012)); least = np.minimum(least, np.where(arm > .3, .2, y - (wl - .012))); lower = knee + .255
    else: lower = knee + .205
    if male:  # fitted crew-neck tee
        hem = np.where(arm > .3, .2, y - (wl - .058)); top = smin(np.minimum(neck, .165 - ta * np.where(arm > .02, 1, 0)), hem, .006); low = ss(jt['spine02'][1], wl, y); ease = .0035 * ss(.02, .15, ta * (arm > .3)) + .0075 * low
        seam = np.where(arm > .1, (ta - .018), 1.) ; shell('crew', top, .0046, 34, o, seam, neck, np.stack([y, np.arctan2(x, z), np.zeros_like(x), o], 1), bulge=ease)
        cut = knee + .175 + .012 * np.cos(al - 1.6); sho = np.minimum(band, y - cut); fl = np.clip((hip + .02 - y) / (hip - cut), 0, 1); shell('short', sho, .0052, 40, o, np.abs(al - 1.57) * .085, band, np.stack([tl, al, fl, o], 1), bulge=.0072 * fl ** 1.1); legs = sho
    else:  # square-neck training tank, high-waisted tights
        na = unit(np.array([.96, -.28, 0.])); plane = (sh - na * .036 - Q) @ na; pit = sh[1] - .090; hole = np.minimum(-smin(-plane, -(pit - y), .05), (.5 - arm) * .12); hem = np.where(arm > .3, .2, y - (wl - .012)); top = np.where(arm > .85, -.02, smin(smin(neck, hole, .012), hem, .006))
        shell('tank', top, .0046, 40, o, ax - .078 - .25 * np.abs(y - (wl + .11)), neck, np.stack([y, np.arctan2(x, z), np.zeros_like(x), o], 1), taut=True)
        legs = np.minimum(band, y - (ankle + .052)); shell('tights', legs, .0027, 44, o, (al - 1.45 + .9 * ss(hip, knee, y)) * .07, band, np.stack([tl, al, np.clip(1 - np.abs(y - knee) / .07, 0, 1), o], 1), bulge=.0024 * (1 - ss(ankle + .078, ankle + .110, y)))  # over the sock
    footw = w('foot', 'toe', 'lowerleg'); sk = np.where(footw > .4, ankle + (.105 if male else .070) - y, -.05); shell('socks', sk, .0019, 10, o, sk - .03, o + .2, np.stack([y, np.arctan2(*(Q - jt['foot.L'])[:, [0, 2]].T), o, o], 1))
    bare = -np.maximum(least if male else top, np.minimum(band, y - lower)); return pieces, -np.max(np.stack([top, legs, sk]), 0), legs, bare
