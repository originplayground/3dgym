"""Strand hair. Roots are scattered on the scalp (density from the painted hairline of a CC0 skin), each strand is a short
polyline in head space. Him: a tapered crop of tight coils. Her: every strand is combed over the skull to a high tie;
the tail itself is a set of strand offsets around a chain that the runtime simulates.

Stored in the GLB as uint16 positions (n, k, 3) scaled to a box, plus a uint8 seed/length pair per strand.
"""
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def scalp_mask(raw, mpfb, c, P, fv, uv, jt):
    """Per (vertex, uv) hair density 0..1."""
    im = np.asarray(Image.open(f'{raw}/{c["hairline"]}').convert('L').resize((1024, 1024))).astype(float) / 255
    ear = np.asarray(Image.open(f'{mpfb}/data/textures/mpfb_ears.jpg').convert('L').resize((1024, 1024))).astype(float) / 255
    s = lambda a: a[np.clip(((1 - uv[:, 1]) * 1024).astype(int), 0, 1023), np.clip((uv[:, 0] * 1024).astype(int), 0, 1023)]
    lum, e = s(im), s(ear); p = P[fv]; eye = jt['eye.L']
    ez = p[e > .6][:, 2].mean()
    m = ss(*c.get('hairLevels', [.24, .10]), lum)
    m = np.where((p[:, 2] > ez - .002) & (p[:, 1] < eye[1] + .004), 0, m)
    m = np.where((p[:, 1] < eye[1] - .075) | (e > .4), 0, m)
    m = np.where((p[:, 2] > ez + .055) & (p[:, 1] < eye[1] + .035), 0, m)
    return m, ez


def scatter(P, N, T, den, n, rng):
    a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) * den[T].mean(1)
    t = rng.choice(len(T), n, p=a / a.sum()); r1, r2 = np.sqrt(rng.random(n)), rng.random(n)
    b = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[:, :, None]
    f = lambda A: (A[T[t]] * b).sum(1)
    d = (den[T[t]] * b[:, :, 0]).sum(1)
    return f(P), unit(f(N)), d


def coils(P, N, d, jt, ez, rng, K=9):
    """Tapered crop: skin-close at the ears, about 2.5 cm of defined coils on top."""
    eye = jt['eye.L'][1]; n = len(P)
    h = ss(eye + .012, eye + .078, P[:, 1] + .10 * np.clip(ez - .01 - P[:, 2], 0, .1))
    L = (.0016 + .021 * h ** 1.5) * (.75 + .5 * rng.random(n)) * (.35 + .65 * d)
    # clumps share a coil axis so the crop breaks into defined twists
    cen = P[rng.choice(n, 520, replace=False)]; _, ci = cKDTree(cen).query(P); cn = N[cKDTree(P).query(cen)[1]]
    tw = rng.normal(0, .34, (520, 3)); ax = unit(cn + tw)[ci]
    base = cen[ci] + ax * 0
    u = unit(np.cross(ax, [.3, 1, .2])); v = np.cross(ax, u)
    s = np.linspace(0, 1, K); ph = rng.random(520)[ci] * 6.28 + rng.normal(0, .5, n); R = (.0011 + .0011 * rng.random(n)) * h
    pull = ss(0, 1, h)[:, None] * .62
    S = np.zeros((n, K, 3)); turns = 1.6 + L / .012
    for k, t in enumerate(s):
        q = P + unit(N * (1 - h[:, None] * .5) + ax * h[:, None]) * (L * t)[:, None]
        tgt = base + ax * (L * t)[:, None]; w = pull * t ** .8
        q = q * (1 - w) + (tgt + (q - tgt) * .25) * w
        a = ph + t * 6.28 * turns; q = q + (u * np.cos(a)[:, None] + v * np.sin(a)[:, None]) * (R * min(1, t * 2.5))[:, None]
        S[:, k] = q
    return S


def combed(P, N, dens, jt, tie, C, surf, rng, K=16):
    """Pulled back: each strand rides the skull from its root to the tie."""
    n = len(P); a = P - C; ra = np.linalg.norm(a, axis=1); a = a / ra[:, None]; b = unit(tie - C)
    b = unit(b + rng.normal(0, .028, (n, 3)))
    w = np.arccos(np.clip((a * b).sum(1), -1, 1)); s = np.linspace(0, 1, K)
    lay = (.0006 + .0056 * rng.random(n) ** 1.5) * (.3 + .7 * ss(.0, .8, dens)); fly = rng.random(n) < .025; lay[fly] += rng.random(fly.sum()) * .006
    clump = rng.integers(0, 260, n); cp = rng.random(260) * 6.28; ca = rng.normal(0, .0016, 260)
    S = np.zeros((n, K, 3)); side = unit(np.cross(a, b))
    for k, t in enumerate(s):
        t2 = t * .97 + .03 * t * t
        d = (np.sin((1 - t2) * w)[:, None] * a + np.sin(t2 * w)[:, None] * b) / np.maximum(np.sin(w), 1e-4)[:, None]
        R = surf(d); lift = lay * ss(0, .22, t) + .0055 * ss(.72, 1, t) * np.minimum(w / .8, 1)
        q = C + d * (R + lift + .0004)[:, None]
        wob = (ca[clump] * np.sin(cp[clump] + t * 5) + rng.normal(0, .00025, n)) * np.sin(np.pi * t)
        S[:, k] = q + side * wob[:, None]
    # everything converges inside the band
    e = ss(.86, 1, s)[None, :, None]; tgt = tie + unit(S[:, -1] - tie) * .010
    return S * (1 - e) + (S - S[:, -1:] + tgt[:, None]) * e


def make_hair(g, who, c, P, N, T, hv, huv, jt, raw, mpfb):
    rng = np.random.default_rng(5)
    m, ez = scalp_mask(raw, mpfb, c, P, hv, huv, jt)
    den = np.zeros(len(P)); np.maximum.at(den, hv, m)
    if c['hair'] == 'combed':  # soften and advance the hairline a few millimetres so it feathers out
        from meshlib import adjacency
        A = adjacency(T, len(P)); den = np.where(den > 0, den, 0)
        for _ in range(14): den = .4 * den + .6 * (A @ den)
        ears = (np.abs(P[:, 0]) > .058) & (P[:, 1] < jt['eye.L'][1] + .012) & (P[:, 2] > ez - .022); den = np.where(ears, 0, ss(.02, .95, den) ** 1.5)
        # the painted line sits high for this skull: bring it down to a natural brow-to-hair distance, falling away at the temples
        line = jt['eye.L'][1] + c['hairlineHeight'] - 4 * P[:, 0] ** 2 - .5 * np.maximum(ez + .065 - P[:, 2], 0); front = ss(-.003, .022, P[:, 1] - line + rng.normal(0, .002, len(P))) * (P[:, 1] > jt['eye.L'][1] + .012) * (P[:, 2] > ez - .01); den = np.maximum(den, np.where(ears, 0, front))
        for _ in range(4): den = .5 * den + .5 * (A @ den)
    root, nor, d = scatter(P, N, T, np.where(den > .03, den, 0), c['strands'], rng)
    J = jt['head']; ex = {}
    if c['hair'] == 'coils': S = coils(root, nor, d, jt, ez, rng)
    else:
        top = P[den > .3]; C = np.array([0, jt['eye.L'][1] + .025, ez - .012])
        hp = P[P[:, 1] > jt['eye.L'][1] - .09]; dirs = unit(hp - C); R = np.linalg.norm(hp - C, axis=1); tr = cKDTree(dirs)
        def surf(q):
            dd, i = tr.query(q, 10); w = 1 / (dd + .02) ** 2; return (R[i] * w).sum(1) / w.sum(1)
        td = unit(np.array([0, .60, -.80])); tie = C + td * (surf(td[None])[0] + .012)
        S = combed(root, nor, d, jt, tie, C, surf, rng)
        # tail: (radius, angle, length, curl phase) per strand
        nt = c['tail']; r = np.sqrt(rng.random(nt)); tl = np.stack([r, rng.random(nt), .70 + .30 * rng.random(nt) ** .6, rng.random(nt)], 1)
        ex = dict(tie=(tie - J).tolist(), out=td.tolist(), tail=dict(view=g.view((tl * 65535).astype('<u2').tobytes()), count=nt), length=c['tailLength'])
    # tangent frames need an outward direction: distance from the skull centre is enough
    S = S - J; lo, hi = S.min((0, 1)), S.max((0, 1)); q = np.round((S - lo) / (hi - lo) * 65535).astype('<u2')
    q = np.concatenate([q, np.broadcast_to((rng.random(len(S)) * 65535).astype('<u2')[:, None, None], (len(S), S.shape[1], 1))], 2)
    g.g['extras'] = dict(hair=dict(view=g.view(q.tobytes()), count=len(S), points=S.shape[1], min=lo.tolist(), max=hi.tolist(), **ex))
    if c['hair'] == 'coils':  # an even shadow under the crop; the painted fade already carries the detail
        from meshlib import adjacency
        A = adjacency(T, len(P)); m = den
        for _ in range(6): m = .4 * m + .6 * (A @ m)
        den = ss(.08, .55, m)
    return den
