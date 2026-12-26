"""Stage 2 (numpy): fitted body -> game-ready GLB (skin, sportswear, shoes, eyes, teeth, lashes, morphs, hair).

    python build.py <mpfb dir> <raw asset dir> <work dir> <out dir> [male female]
"""
import sys, os, io, json
import numpy as np
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree
from meshlib import *
from outfit import outfit
import hardware, shoes
from garments import dress, occlusion, rigid
from hair import make_hair
from correctives import Correctives

MPFB, RAW, WORK, OUT = sys.argv[1:5]
WHO = sys.argv[5:] or ['male', 'female']
HERE = os.path.dirname(os.path.abspath(__file__))
CFG = json.load(open(f'{HERE}/people.json'))
KIT = os.environ.get('KIT', 'campaign')  # campaign: draped looks for the press film page; studio: fitted kit, all exercises, editable body

KEEP = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head', 'jaw']
for s in 'LR':
    KEEP += [f'{b}.{s}' for b in ['eye', 'clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist',
             'metacarpal1', 'metacarpal2', 'metacarpal3', 'metacarpal4', *[f'finger{a}-{b}' for a in range(1, 6) for b in range(1, 4)],
             'pelvis', 'upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', *[f'toe{a}-{b}' for a in range(1, 6) for b in (1, 2)]]]

# runtime morph -> MakeHuman face units
FACE = {
    'blinkL': [('eye-left-closure', 1)], 'blinkR': [('eye-right-closure', 1)],
    'squint': [('eye-left-slit', 1), ('eye-right-slit', 1)], 'wide': [('eye-left-opened-up', 1), ('eye-right-opened-up', 1)],
    'browDown': [('eyebrows-left-down', 1), ('eyebrows-right-down', 1)], 'browInner': [('eyebrows-left-inner-up', 1), ('eyebrows-right-inner-up', 1)],
    'browOutL': [('eyebrows-left-extern-up', 1)], 'browOutR': [('eyebrows-right-extern-up', 1)],
    'browUp': [('eyebrows-left-up', 1), ('eyebrows-right-up', 1)],
    'sneer': [('nose-left-elevation', 1), ('nose-right-elevation', 1)], 'flare': [('nose-left-dilatation', 1), ('nose-right-dilatation', 1)],
    'smileL': [('mouth-corner-puller', 1)], 'smileR': [('mouth-corner-puller', 1)], 'press': [('mouth-compression', 1)], 'part': [('mouth-part-later', 1)], 'open': [('mouth-open', 1)],
    'stretch': [('mouth-retraction', 1)], 'purse': [('mouth-protusion', 1)], 'platysma': [('neck-platysma', 1)],
}


def jpg(im, q=88, fmt='WEBP'):
    b = io.BytesIO(); im.save(b, fmt, quality=q, method=5); return b.getvalue(), 'image/' + fmt.lower()


def uv_islands(T, n):
    import scipy.sparse as sp
    from scipy.sparse.csgraph import connected_components
    a, b = T[:, [0, 1, 2, 3]].ravel(), np.roll(T, -1, 1).ravel()
    return connected_components(sp.coo_matrix((np.ones(len(a)), (a, b)), (n, n)), False)[1]


def curvature(P, N, T):
    """Mean curvature estimate (1/m), smoothed: drives how far light bleeds under the skin."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    d = P[e[:, 1]] - P[e[:, 0]]; k = np.abs(((N[e[:, 1]] - N[e[:, 0]]) * d).sum(1)) / np.maximum((d * d).sum(1), 1e-10)
    s = np.zeros(len(P)); c = np.zeros(len(P))
    np.add.at(s, e[:, 0], k); np.add.at(c, e[:, 0], 1); np.add.at(s, e[:, 1], k); np.add.at(c, e[:, 1], 1)
    s /= np.maximum(c, 1); A = adjacency(T, len(P))
    for _ in range(6): s = .5 * s + .5 * (A @ s)
    return s


def bake_ao(P, N, T, rays=40, dist=.16):
    """Per-vertex ambient occlusion and thickness by ray casting (Blender's BVH)."""
    import bpy  # noqa: F401  (provides mathutils)
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons(P.tolist(), T.tolist())
    rng = np.random.default_rng(1)
    i = np.arange(rays) + .5; r = np.sqrt(i / rays); a = np.pi * (1 + 5 ** .5) * i
    L = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1)
    up = np.where(np.abs(N[:, :1]) > .8, [[0, 1, 0]], [[1, 0, 0]])
    U = np.cross(up, N); U /= np.linalg.norm(U, axis=1, keepdims=True); V = np.cross(N, U)
    ao, th = np.ones(len(P)), np.zeros(len(P))
    rc = bvh.ray_cast
    for v in range(len(P)):
        o = (P[v] + N[v] * 4e-4).tolist(); D = L @ np.stack([U[v], V[v], N[v]])
        occ = 0.
        for d in D.tolist():
            h = rc(o, d, dist)[3]
            if h is not None: occ += (1 - h / dist) ** .6
        ao[v] = 1 - occ / rays
        t = 0.; oi = (P[v] - N[v] * 6e-4).tolist()
        for d in (-D[::8]).tolist():
            h = rc(oi, d, .05)[3]; t += .05 if h is None else h
        th[v] = t / 5
    return ao, th


def draped(who, P, N, T, W, J, jp, corr, S, FB):
    """Simulated garments, cached: the solver takes a minute or two and depends only on the body, the poses and drape.py."""
    import hashlib, pickle
    from drape import drape
    f = f'{WORK}/{who}.drape.pkl'; key = hashlib.sha1(P.tobytes() + open(f'{WORK}/{who}.pose.json', 'rb').read() + open(f'{HERE}/drape.py', 'rb').read()).hexdigest()
    if os.path.exists(f):
        k, r = pickle.load(open(f, 'rb'))
        if k == key or os.environ.get('KEEP_DRAPE'): return r
    else: r = {}
    u = np.unique(FB); re = np.full(FB.max() + 1, -1)
    # each cage vertex -> the subdivided vertex it moved to
    m = S.tocsc()[:, u]; ids = np.asarray(m.argmax(0)).ravel(); re[u] = np.arange(len(u))
    # one process per garment (fork: they share the body)
    import multiprocessing as mp
    jobs = {'male': ['tee', 'shorts'], 'female': ['pants']}[who]; jobs = [j for j in jobs if j in os.environ.get('SIM', ' '.join(jobs)).split()]; ctx = mp.get_context('fork'); q = ctx.Queue()
    def job(n): q.put((n, drape(who, f'{WORK}/{who}.pose.json', P, N, T, W, J, jp, corr, (ids, tris(re[FB])), WORK, n)))
    ps = [ctx.Process(target=job, args=(n,)) for n in jobs]; [p.start() for p in ps]
    for _ in jobs: r.update(q.get(timeout=1500)[1])
    [p.join() for p in ps]; pickle.dump((key, r), open(f, 'wb')); return r


def build(who):
    c = CFG[who]; d = np.load(f'{WORK}/{who}.npz')
    P0 = d['pos'].copy(); names = [str(x) for x in d['names']]; par = d['parent']; head = d['head'].copy()
    foot_y = P0[:13380, 1].min(); P0[:, 1] -= foot_y; head[:, 1] -= foot_y
    # soles add height
    SOLE = shoes.BASE; P0[:, 1] += SOLE; head[:, 1] += SOLE
    V, vt, F, Tx, G = load_obj(f'{MPFB}/data/3dobjs/base.obj'); nb = len(V)
    # ---- skeleton
    idx = {n: i for i, n in enumerate(KEEP)}
    def kept(n):
        if n.startswith('toe') and n not in idx: return n[:4] + '-2' + n[-2:]  # the last two bones of a small toe move as one
        while n not in idx: n = names[par[names.index(n)]]
        return n
    J = np.array([head[names.index(k)] for k in KEEP])
    jp = []
    for k in KEEP:
        p = par[names.index(k)]; jp.append(-1 if p < 0 else idx[kept(names[p])])
    W0 = np.zeros((nb, len(KEEP)))
    for n, l in json.load(open(f'{MPFB}/data/rigs/standard/weights.default.json'))['weights'].items():
        if not l: continue
        a = np.array(l); np.add.at(W0, (a[:, 0].astype(int), idx[kept(n)]), a[:, 1])
    W0 /= np.maximum(W0.sum(1, keepdims=True), 1e-9)
    jt = {k: J[i] for i, k in enumerate(KEEP)}
    # ---- body surface, one Catmull-Clark level
    B = G == 'body'; FB, TB = F[B], Tx[B]
    isl = uv_islands(TB, len(vt))[TB[:, 0]]
    Fs, S, uvc, src = subdivide(FB, nb, vt[TB])
    used = np.unique(Fs); re = np.full(S.shape[0], -1); re[used] = np.arange(len(used))
    Fs = re[Fs]; S = S[used]; P = S @ P0; W = S @ W0; T = tris(Fs)
    if who == 'female':  # she trains in a lined top: the chest under it is a smooth form, with no surface detail to show through
        A = adjacency(T, len(P)); soft = np.zeros(len(P)); q = P.copy()
        for sd in (1, -1):
            k = np.where((P[:, 0] * sd > .03) & (P[:, 0] * sd < .15) & (P[:, 1] > jt['spine03'][1]) & (P[:, 1] < jt['spine01'][1] + .02))[0]; apex = P[k[P[k, 2].argmax()]]
            soft = np.maximum(soft, np.clip(1.35 - np.linalg.norm(P - apex, axis=1) / .055, 0, 1))
        # blur by surface area, not by vertex: the source mesh is much denser at the centre
        cr = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); area = sum(np.bincount(T[:, i], cr, len(P)) for i in range(3)); reg = np.where(soft > 0)[0]
        for _ in range(3):
            tr = cKDTree(q); r = q.copy()
            for i, m in zip(reg, tr.query_ball_point(q[reg], .034)): w = area[m] * np.exp(-((q[m] - q[i]) ** 2).sum(1) / (2 * .015 ** 2)); r[i] = w @ q[m] / w.sum()
            q = r
        for _ in range(6): soft = .5 * soft + .5 * (A @ soft)
        P = P + (q - P) * soft[:, None]
    N = normals(P, T); P = P + N * knees(P, N, W, KEEP, jt, .8 if who == 'female' else 1.)[:, None]; N = normals(P, T)  # the kneecap and what lies round it
    units = {k: sum(w * load_target(f'{MPFB}/data/targets/expression/units/{c.get("faceUnits", "caucasian")}/{u}.target.gz', nb) for u, w in l) for k, l in FACE.items()}
    side = np.clip(.5 + P0[:nb, 0] / .016, 0, 1)[:, None]; units['smileL'] *= side; units['smileR'] *= 1 - side  # each corner of the mouth by itself: nobody smiles evenly
    # head = UV islands that sit on the head skin
    cent = P0[FB].mean(1); hw = W0[:, [idx['head'], idx['jaw']]].sum(1)[FB].mean(1)
    ishead = np.array([np.mean(hw[isl == i]) for i in range(isl.max() + 1)])[isl] > .3
    fhead = ishead[src]
    # ---- sportswear
    pieces, cover, pants, bare = outfit(who, P, N, T, W, KEEP, jt, KIT)
    rays = int(os.environ.get('RAYS', 40)); cache = f'{WORK}/{who}.ao{rays}.npz'; key = float(np.abs(P).sum())
    if os.path.exists(cache) and np.load(cache)['key'] == key: ao, thick = [np.load(cache)[k] for k in ('ao', 'th')]
    else: ao, thick = bake_ao(P, N, T, rays); np.savez(cache, ao=ao, th=thick, key=key)
    A = adjacency(T, len(P)); ao = .5 * ao + .5 * (A @ ao)
    # the mouth is worn shut: where the pressed lips meet, no light gets in (the bake above saw them slightly apart)
    dp = S @ units['press']; k = np.where(np.linalg.norm(dp, axis=1) > .0004)[0]; q = P[k] + .56 * dp[k]; n = normals(P + .56 * dp, T)[k]; tr = cKDTree(q); shut = np.zeros(len(P))
    for i, m in enumerate(tr.query_ball_point(q, .0065)):
        m = np.array(m); d = q[m] - q[i]; h = d @ n[i]; face = -(n[m] @ n[i]); near = np.where((face > .3) & (h > -.004), np.clip((.0050 - np.linalg.norm(d, axis=1)) / .0036, 0, 1), 0); shut[k[i]] = near.max()
    shut = .6 * shut + .4 * (A @ shut); ao = ao * (1 - .93 * shut); print(who, 'lip contact', int((shut > .5).sum()))
    curv = curvature(P, N, T)
    skinf = np.stack([np.clip(cover, -.05, .05), np.clip(curv, 0, 400), thick, ao], 1)
    studio = KIT == 'studio'; corr = Correctives('' if studio else f'{WORK}/{who}.pose.json', P, N, T, W, KEEP, J); used = {}
    loose = {} if studio else draped(who, P, N, T, W, J, jp, corr, S, FB)
    g = Glb(); g.skeleton(KEEP, J, jp)

    hf, hv, huv = split_uv(Fs[fhead], uvc[fhead])
    hairden = make_hair(g, who, c, P, N, T, hv, huv, jt, RAW, MPFB)
    # ---- textures
    im = Image.open(f'{RAW}/{c["skin"]}').convert('RGB')
    X0, Y0, X1, Y1 = c.get('headCrop', [.632, .165, 1.0, .875])
    def crop(i): w, h = i.size; return i.crop((int(X0 * w), int(Y0 * h), int(X1 * w), int(Y1 * h)))
    # one tone from face to body: match the body sheet to the head sheet around the neck, then blank whatever clothing hides
    footed = W[:, [i for i, n in enumerate(KEEP) if n.startswith(('foot', 'toe'))]].sum(1) > .02; sock = footed | (W[:, [i for i, n in enumerate(KEEP) if n.startswith('lowerleg')]].sum(1) > .5) & (P[:, 1] < jt['foot.L'][1] + .16)
    hidden = (least(P, W, KEEP, jt, who == 'male') > .022) & ~sock if studio else (bare < -.014) & ~sock  # feet are always there: some stand barefoot, and a shoe can be looked into
    neck = np.abs(P[Fs].mean(1)[:, 1] - jt['neck02'][1]) < .03
    def mean_at(a, q):
        u = uvc[q].mean(1); h, w = a.shape[:2]
        return np.median(a[np.clip(((1 - u[:, 1]) * h).astype(int), 0, h - 1), np.clip((u[:, 0] * w).astype(int), 0, w - 1)] ** 2.2, 0)
    chest = (P[Fs].mean(1)[:, 1] > jt['spine01'][1]) & ~fhead & (cover[Fs].max(1) > 0)
    from PIL import ImageDraw
    seen = Image.new('L', (2048, 2048)); dr = ImageDraw.Draw(seen)
    for t in uvc[~fhead & ~hidden[Fs].all(1)]: dr.polygon([(a * 2048, (1 - b) * 2048) for a, b in t], fill=255)
    seen = seen.filter(ImageFilter.MaxFilter(17))
    def solid(im):
        """The face and neck islands grow outwards into the empty sheet, so that no background colour bleeds in along a seam."""
        from scipy.ndimage import distance_transform_edt
        m = 2048; k = Image.new('L', (m, m)); d = ImageDraw.Draw(k)
        for t in uvc[fhead]: d.polygon([(a * m, (1 - b) * m) for a, b in t], fill=255)
        s = im.size[0] / m; dist = lambda a, **q: distance_transform_edt(a, **q); core = dist(np.asarray(k) > 127) > 2.5; i = dist(~core, return_indices=True, return_distances=False); far = dist(~core) * s; yy, xx = np.mgrid[0:im.size[1], 0:im.size[0]]; y, x = np.minimum((yy / s).astype(int), m - 1), np.minimum((xx / s).astype(int), m - 1); a = np.asarray(im); f = far[y, x]; out = f > 0
        r = a.copy(); q = out & (f < 60); r[q] = a[np.clip((i[0][y, x][q] * s).astype(int), 0, a.shape[0] - 1), np.clip((i[1][y, x][q] * s).astype(int), 0, a.shape[1] - 1)]; return Image.fromarray(r)
    def sheets(im, path):
        """Head sheet and body sheet of one skin."""
        bim = np.asarray(Image.open(f'{RAW}/{path}').convert('RGB')).astype(float) / 255; gain = mean_at(np.asarray(im).astype(float) / 255, neck & fhead) / mean_at(bim, chest); bim = np.clip((bim ** 2.2) * gain, 0, 1) ** (1 / 2.2)
        k = np.asarray(seen.resize((bim.shape[1], bim.shape[0]))) > 0; bim[~k] = np.median(bim[k], 0); bim = seam(even(bim, k, at), np.asarray(im.resize((2048, 2048))).astype(float) / 255, P, Fs, uvc, fhead, at) if studio else bim; print(who, path.split('/')[1], 'body tone gain', np.round(gain, 2))
        return crop(solid(im)).resize((1536, 2944), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 60, 2)), Image.fromarray((bim * 255).astype('u1'))
    at = where3d(P0, FB, vt[TB], jt) if studio else None
    hd, bim = sheets(im, c.get('bodySkin', c['skin']))
    for k, f in (c.get('skins', {}) if KIT == 'studio' else {}).items():  # other complexions to choose from, fetched when chosen
        a, b = sheets(Image.open(f'{RAW}/{f}').convert('RGB'), f); a.resize((1152, 2208), Image.LANCZOS).save(f'{OUT}/{who}-skin-{k}-head.webp', quality=82, method=6); b.resize((1536, 1536), Image.LANCZOS).save(f'{OUT}/{who}-skin-{k}-body.webp', quality=80, method=6)
    if os.environ.get('SKINS'): raise SystemExit  # only the other complexions were asked for
    nr = height_normal(bim, 5.)
    if studio: nr = relief(nr, f'{RAW}/skins/mindfront_skin_male_african_middleage/skin_male_african_middleage_NRM.png', at, .62 if who == 'male' else .34)
    nh = crop(Image.open(f'{RAW}/{c["normal"]}').convert('RGB')).resize((1024, 1964), Image.LANCZOS) if c.get('normal') else height_normal(crop(im).resize((1024, 1964), Image.LANCZOS), 5.)
    tex = dict(headColor=g.image(*jpg(hd, 86)), bodyColor=g.image(*jpg(bim, 86)), headNormal=g.image(*jpg(nh, 88)), bodyNormal=g.image(*jpg(nr if studio else nr.resize((1024, 1024), Image.LANCZOS), 86 if studio else 84)))
    masks = [np.asarray(crop(Image.open(f'{MPFB}/data/textures/mpfb_{n}.jpg').convert('L')).resize((384, 736))) for n in ('lips', 'ears', 'eyelids')]
    tex['headMask'] = g.image(*jpg(Image.fromarray(np.stack(masks, 2)), 90))
    eye = Image.open(f'{RAW}/eyes/materials/{c["eyes"]}_eye.png').convert('RGB'); tex['eye'] = g.image(*jpg(eye, 92))
    tex['teeth'] = g.image(*jpg(Image.open(f'{RAW}/teeth/teeth_base/teeth.png').convert('RGB').resize((512, 512)), 85))
    tex['lash'] = g.image(*jpg(Image.open(f'{RAW}/eyelashes/{c["lashes"]}/{c["lashes"]}.png').convert('RGBA'), 90))
    tex['brow'] = g.image(*jpg(Image.open(f'{RAW}/eyebrows/{c["brows"]}/{c["brows"]}.png').convert('RGBA'), 92))
    mats = {}
    for k, col, nm in (('head', 'headColor', 'headNormal'), ('body', 'bodyColor', 'bodyNormal'), ('eye', 'eye', None), ('teeth', 'teeth', None), ('lash', 'lash', None), ('brow', 'brow', None), ('cloth', None, None), ('hair', None, None)):
        m = dict(name=k, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.5))
        if col: m['pbrMetallicRoughness']['baseColorTexture'] = dict(index=tex[col])
        if nm: m['normalTexture'] = dict(index=tex[nm])
        if k == 'head': m['emissiveTexture'] = dict(index=tex['headMask'])  # lips / ears / eyelids mask, read by the skin shader
        if k in ('lash', 'brow'): m['alphaMode'] = 'BLEND'
        g.g['materials'].append(m); mats[k] = len(g.g['materials']) - 1

    # ---- skin
    for part in ('head', 'body'):
        q = fhead if part == 'head' else ~fhead
        q = q & ~hidden[Fs].all(1)
        f, sv, uv = split_uv(Fs[q], uvc[q])
        if part == 'head':
            uv = np.stack([(uv[:, 0] - X0) / (X1 - X0), 1 - ((1 - uv[:, 1]) - Y0) / (Y1 - Y0)], 1)
        mo = {}
        if part == 'head':
            for k, u in units.items():
                dp = S @ u; mo[k] = (dp[sv], (normals(P + dp, T) - N)[sv])
        for k, (dp, dn) in corr.skin().items(): mo[k] = (dp[sv], dn[sv])
        used[part] = sv; g.mesh(part, P[sv], N[sv], tris(f), uv, W[sv], dict(_FIELD=skinf[sv], **(dict(_SCALP=hairden[sv]) if part == 'head' else {})), mo, mats[part])
    # ---- garments
    for name, p in pieces.items():
        v = p['verts']; mo = {} if studio else corr.cloth(name, p); used[name] = v
        g.mesh(name, p['P'], p['N'], p['T'], p['uv'], W[v], dict(_FIELD=p['field'], _PANEL=p['panel'], _AO=ao[v]), mo, mats['cloth'], p.get('extras'))
    pad = loose.pop('_pad', None); kit = {}
    for n in sorted(loose): kit[n] = dress(loose[n], corr, T, pad, .0062 if n == 'tee' else .0058, kit.get('shorts'))  # inner layers first
    # occlusion from the garments as worn, averaged over two points of the rep
    for s in (1, 4) if kit else ():
        worn = [(corr.s[s][2], corr.s[s][3], T, False)] + [(*q['world'][s], q['T'], True) for q in kit.values()]
        for q, a in zip(kit.values(), occlusion(worn, max(12, rays // 3))[1:]): q['ao'] = q.get('ao', 0) + a / 2
    for n, q in kit.items(): g.mesh(n, q['P'], q['N'], q['T'], None, q['W'], dict(_FIELD=q['field'], _PANEL=np.c_[q['P'], np.zeros(len(q['P']))], _AO=q['ao']), q['morphs'], mats['cloth'])
    hard = lambda n: np.eye(len(KEEP))[np.full(n, idx['head'])]; HW = W[:, [idx['head'], idx['jaw']]].sum(1); z4 = lambda *c: np.stack([np.broadcast_to(np.asarray(q, float), len(c[0])) for q in c], 1)
    first = shoes.shoe('barefoot', P, T, W, KEEP, J); X, F, NX, w, fl, pa, ao1 = shoes.pair(first, KEEP); g.mesh('shoe', X, NX, F, None, w, dict(_FIELD=fl, _PANEL=pa, _AO=ao1), None, mats['cloth'])
    X, F, part, th = hardware.shield(P, HW, jt); g.mesh('shield', X, normals(X, F), F, None, hard(len(X)), dict(_FIELD=z4(part, th, X[:, 1] - jt['eye.L'][1], 0)), None, mats['cloth'])
    X, F = hardware.hoops(P, HW, jt); g.mesh('hoops', X, normals(X, F), F, None, hard(len(X)), None, None, mats['cloth'])
    if 'tee' in kit:  # the chain lies on the tee in every sample
        q = kit['tee']; world = []; n = None; c0 = J[idx['neck01']]
        for k, st in enumerate(corr.s):
            R_, t_ = corr.rt[k]; y = np.r_[st[2], q['world'][k][0]]; X, F, own, C = hardware.curb((y, np.r_[T, q['T'] + len(P)]), R_[idx['neck01']] @ c0 + t_[idx['neck01']], .115, n); n = len(C); world.append((X, normals(X, F)))
        w = np.zeros((len(X), len(KEEP))); w[:, idx['spine01']] = 1; ao2 = occlusion([(*world[1], F, True), (*q['world'][1], q['T'], False)], 24, .011)[0]; X, NX, mo = rigid(corr, w, world); g.mesh('chain', X, NX, F, None, w, dict(_AO=ao2[:, None]), mo, mats['cloth'])
    # ---- fitted parts
    for name, path, mat, sub in (('eyes', f'{RAW}/eyes/high-poly/high-poly.mhclo', 'eye', 1), ('teeth', f'{RAW}/teeth/teeth_base/teeth_base.mhclo', 'teeth', 0),
                                 ('tongue', f'{RAW}/tongue/tongue01/tongue01.mhclo', 'teeth', 0),
                                 ('lashes', f'{RAW}/eyelashes/{c["lashes"]}/{c["lashes"]}.mhclo', 'lash', 1), ('brows', f'{RAW}/eyebrows/{c["brows"]}/{c["brows"]}.mhclo', 'brow', 1)):
        a = Clo(path); M = a.matrix(nb); p = a.fit(P0); w = M @ W0; f = a.F; uvq = a.uv[a.T]; SS = None
        if sub:
            f, SS, uvq, _ = subdivide(f, len(p), uvq); p = SS @ p; w = SS @ w
        t = tris(f); n = normals(p, t); mo = {}
        if name == 'eyes':  # the outer shell is mapped to a flat disc in the sheet's corner: a separate clear cornea
            shell = (uvq[:, :, 0].mean(1) > .86) & (uvq[:, :, 1].mean(1) < .14)
            fc, cv, cu = split_uv(f[shell], uvq[shell]); used['cornea'] = (SS @ M)[cv]; g.mesh('cornea', p[cv], n[cv], tris(fc), cu, w[cv], None, None, mats['eye'])
            f, uvq = f[~shell], uvq[~shell]
        f2, sv, uv = split_uv(f, uvq)
        if name != 'eyes':
            for k, u in units.items():
                dp = M @ u; dp = SS @ dp if sub else dp
                if np.abs(dp).max() > 1e-4: mo[k] = (dp[sv], (normals(p + dp, t) - n)[sv])
        ex = {}
        if name == 'eyes':  # eye centres for gaze and the cornea shader
            e = {s: jt[f'eye.{s}'] for s in 'LR'}
            p_ = p[sv]; sd = p_[:, 0] > 0
            ex = dict(centre={'L': ((p_[sd].max(0) + p_[sd].min(0)) / 2).tolist(), 'R': ((p_[~sd].max(0) + p_[~sd].min(0)) / 2).tolist()}, radius=float(np.ptp(p_[sd][:, 1]) / 2))
        used[name] = (SS @ M if sub else M)[sv]
        g.mesh(name, p[sv], n[sv], tris(f2), uv, w[sv], None, mo, mats[mat], ex)
    if studio:
        from studio import edits, pack
        g.save(f'{OUT}/{who}-studio.glb'); ids = edits(f'{OUT}/{who}-edit.bin', f'{WORK}/{who}.targets.npz', f'{HERE}/sliders.json', P0, FB, S, P, T, W, J, KEEP, names, used, g, jt)
        from studio import flesh
        flesh(f'{OUT}/{who}-flesh.bin', Fs[~fhead], uvc[~fhead], ids, len(P)); shoes.rack(f'{OUT}/{who}-shoe', P, T, W, KEEP, J, ids)
        for ex in ('press', 'pulldown', 'squat'): pack(f'{OUT}/{who}-{ex}.bin', Correctives(f'{WORK}/{who}.{ex}.pose.json', P, N, T, W, KEEP, J), used, pieces)
        print(who, 'studio', {f: round(os.path.getsize(f'{OUT}/{who}-{f}') / 1e6, 1) for f in ('studio.glb', 'edit.bin', 'press.bin', 'pulldown.bin', 'squat.bin')}); return
    g.save(f'{OUT}/{who}.glb')
    print(who, 'verts', len(P), 'glb MB', round(os.path.getsize(f'{OUT}/{who}.glb') / 1e6, 2))


def knees(P, N, W, KEEP, jt, much):
    """How far the skin stands out round the knee, in metres: kneecap, its tendon down to the bump of the shin bone, the hollows beside it, the inner thigh muscle that ends above it, and behind it the two hamstring cords with the soft hollow between."""
    k = jt['lowerleg01.L']; x = np.abs(P[:, 0]) - k[0]; y = P[:, 1] - k[1]; leg = W[:, [i for i, n in enumerate(KEEP) if n.startswith(('upperleg', 'lowerleg'))]].sum(1); ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    f = ss(.15, .6, N[:, 2]) * leg; b = ss(.15, .6, -N[:, 2]) * leg; g = lambda cx, cy, rx, ry: np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2); band = lambda cx, rx, a, c: np.exp(-((x - cx) / rx) ** 2) * ss(a - .012, a + .012, y) * ss(c + .012, c - .012, y); cap = np.exp(-(((x + .002) / .024) ** 2 + ((y - .014) / .029) ** 2) ** 2)
    front = .0050 * cap - .0026 * g(-.034, 0, .014, .022) - .0022 * g(.032, 0, .013, .022) + .0022 * band(0, .010, -.055, -.018) + .0032 * g(.001, -.064, .013, .015) + .0032 * g(-.030, .062, .020, .026) + .0018 * g(.030, .078, .020, .030) - .0016 * g(0, .058, .012, .012)
    back = .0026 * band(-.036, .010, -.010, .075) + .0026 * band(.036, .010, -.010, .075) - .0022 * g(0, .004, .020, .030)
    return (front * f + back * b) * much


def least(P, W, KEEP, jt, male):
    """How deep the skin lies inside the smallest outfit the studio cuts: the fitted tank and the short shorts (src/humans/tailor.js). What is always under cloth is left out of the mesh."""
    from outfit import unit, smin
    arm = W[:, [i for i, n in enumerate(KEEP) if n.startswith(('upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger'))]].sum(1); headw = W[:, [i for i, n in enumerate(KEEP) if n.startswith(('head', 'jaw'))]].sum(1); ax, y = np.abs(P[:, 0]), P[:, 1]; sh, nA, nB = jt['upperarm01.L'], jt['neck01'], jt['neck03']
    d = unit(nB - nA - np.array([0, 0, .004])); e = d + np.array([0, 0, .42]); at = nA + (nB - nA) * (-.62 if male else -.34); q = ax - .050; neck = np.where(headw > .6, -.05, ((at - P) @ e) / np.linalg.norm(e) + .5 * (q + np.hypot(q, .030)))
    na = unit(np.array([.95, -.31])); plane = (sh[:2] - na * .036 - np.stack([ax, y], 1)) @ na; hole = np.minimum(-smin(-plane, -(sh[1] - .120 - y), .05), (.5 - arm) * .12); top = np.where(arm > .85, -.05, np.minimum(neck, hole)); hip = jt['upperleg01.L'][1]
    return np.where(y > hip, top, np.where(arm > .3, -.05, y - (hip - .150)))


def where3d(P0, FB, uv, jt, n=2048):
    """For every pixel of the body sheet: the point of the skin it colours, and how many metres a pixel spans."""
    out = np.full((n, n, 3), np.nan, 'f4')
    for f, t in zip(FB, uv):
        for k in ([0, 1, 2], [0, 2, 3]):
            q = t[k] * [n, -n] + [0, n]; p = P0[f[k]]; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 2, n); X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); a, b, c = q; D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(D) < 1e-9: continue
            u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / D; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / D; m = (u >= -.04) & (v >= -.04) & (u + v <= 1.04)
            if m.any(): out[Y[m].astype(int), X[m].astype(int)] = p[0] + (p[1] - p[0]) * u[m][:, None] + (p[2] - p[0]) * v[m][:, None]
    return dict(p=out, on=~np.isnan(out[..., 0]), jt=jt)


def joints3d(at):
    """Where skin is thicker and folds: front of the knees, points of the elbows. 0 to 1 per pixel of the sheet."""
    p, jt = at['p'], at['jt']; x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; k, e, w = jt['lowerleg01.L'], jt['lowerarm01.L'], jt['wrist.L']; knee = np.exp(-(((x - k[0]) / .034) ** 2 + ((y - k[1] - .006) / .046) ** 2) ** 1.5) * (z > k[2] + .012)
    bend = (e - w) / np.linalg.norm(e - w) + (e - jt['upperarm01.L']) / np.linalg.norm(e - jt['upperarm01.L']); tip = e + bend / (np.linalg.norm(bend) + 1e-9) * .045; elbow = np.exp(-((((x - tip[0]) ** 2 + (y - tip[1]) ** 2 + (z - tip[2]) ** 2) ** .5 / .034) ** 3)); return np.nan_to_num(knee), np.nan_to_num(elbow)


def upneck(at):
    """Towards the seam with the head sheet, which has neither the relief nor the evened tone."""
    a, b = at['jt']['neck01'][1] - .005, at['jt']['neck02'][1] + .015; t = np.clip((np.nan_to_num(at['p'][..., 1]) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def seam(b, h, P, F, uv, head, at):
    """The neck is where the head sheet meets the body sheet. Point by point along that line the body sheet takes the colour the head sheet has there, and gives it up again over 7 cm."""
    from scipy.ndimage import gaussian_filter
    from scipy.spatial import cKDTree
    from PIL import ImageDraw
    n = b.shape[0]; line = np.intersect1d(np.unique(F[head]), np.unique(F[~head]))
    def side(q, a, m):
        im = Image.new('L', (m, m)); d = ImageDraw.Draw(im)
        for t in uv[q]: d.polygon([(x * m, (1 - y) * m) for x, y in t], fill=255)
        k = np.asarray(im) > 127; s = m * .0022; lin = np.clip(a, 0, 1) ** 2.2; w = gaussian_filter(k.astype(float), s) + 1e-6; lo = np.stack([gaussian_filter(lin[..., c] * k, s) for c in range(3)], 2) / w[..., None]; at_ = {}
        for f, t in zip(F[q], uv[q]):
            for v, (x, y) in zip(f, t):
                if v in ls: at_.setdefault(v, []).append(lo[min(m - 1, int((1 - y) * m)), min(m - 1, int(x * m))])
        return {v: np.mean(c, 0) for v, c in at_.items()}
    ls = set(line.tolist()); A, B = side(head, h, h.shape[0]), side(~head, b, n); ids = [v for v in line if v in A and v in B]; r = np.log(np.maximum([A[v] for v in ids], 1e-4) / np.maximum([B[v] for v in ids], 1e-4)); q = P[ids]; keep = q[:, 1] > at['jt']['neck01'][1] - .03; r, q = np.clip(r[keep], -1.2, 1.2), q[keep]
    p = at['p']; m = p.shape[0]; sel = at['on'] & (np.nan_to_num(p[..., 1], nan=-9) > q[:, 1].min() - .09); d, i = cKDTree(q).query(p[sel], k=min(24, len(q))); w = np.exp(-(d / (d[:, :1] + .008)) ** 2 * 2); g = (w[..., None] * r[i]).sum(1) / w.sum(1)[:, None]; t = np.clip(1 - d[:, 0] / .07, 0, 1); f = np.zeros((m, m, 3)); f[sel] = g * (t * t * (3 - 2 * t))[:, None]
    ok = at['on'].astype(float); s = m * .0015; f = np.stack([gaussian_filter(f[..., c] * ok, s) for c in range(3)], 2) / (gaussian_filter(ok, s) + 1e-6)[..., None]; near = gaussian_filter(ok, 3) > .01; f *= near[..., None]
    if m != n: f = np.stack([np.asarray(Image.fromarray(f[..., c].astype('f4')).resize((n, n), Image.BILINEAR)) for c in range(3)], 2)
    print('seam', len(q), 'points, the body sheet was off by', np.round(np.exp(np.abs(r).mean(0)), 2)); return np.clip(np.clip(b, 0, 1) ** 2.2 * np.exp(f), 0, 1) ** (1 / 2.2)


def even(b, seen, at):
    """One tone from chest to ankle, as on a real body: the painted sheets have reddish or streaked legs. Then the places where every skin is deeper: knees and elbows, red-brown on light skin, plain darker on dark skin."""
    from scipy.ndimage import gaussian_filter
    from scipy.ndimage import distance_transform_edt
    lin = np.clip(b, 0, 1) ** 2.2; k = np.asarray(Image.fromarray(seen).resize((2048, 2048))) if seen.shape[0] != 2048 else seen; n = b.shape[0]; k = np.asarray(Image.fromarray((k * 255).astype('u1')).resize((n, n))) > 127; on = np.asarray(Image.fromarray((at['on'] * 255).astype('u1')).resize((n, n))) > 127; limb = (np.arange(n)[:, None] < .845 * n) & on & k
    def low(s): m = gaussian_filter(limb.astype(float), s) + 1e-6; return np.stack([gaussian_filter(lin[..., c] * limb, s) for c in range(3)], 2) / m[..., None]
    lo = low(n * .0034); y = np.arange(n)[:, None] / n; tone = np.median(lin[limb & (y < .30)], 0); fade = np.clip((.845 - y) / .06, 0, 1)[..., None] * (1 - np.asarray(Image.fromarray((upneck(at) * 255).astype('u1')).resize((n, n)))[..., None] / 255.); out = lin * np.clip(tone / np.maximum(lo, 1e-4), .40, 2.4) ** (.94 * fade * limb[..., None])
    lum = float(tone @ [.3, .6, .1]); light = np.clip((lum - .06) / .30, 0, 1); deep = np.array([.74, .70, .68]) * (1 - light) + np.array([.96, .83, .79]) * light; knee, elbow = [np.asarray(Image.fromarray((v * 255).astype('u1')).resize((n, n))) / 255. for v in joints3d(at)]
    # the front of the chest is plain skin on every sheet
    p, jt = at['p'], at['jt']; ch = (np.abs(p[..., 0]) < .19) & (p[..., 1] < jt['spine01'][1] + .045) & (p[..., 1] > jt['spine03'][1] - .03) & (p[..., 2] > .02); ch = np.asarray(Image.fromarray((np.nan_to_num(ch) * 255).astype('u1')).resize((n, n))) / 255.; ch = gaussian_filter(ch, n * .006)[..., None]; out = out * (1 - ch) + tone * ch
    kz = gaussian_filter(np.clip((knee + elbow) * 2, 0, 1), n * .008)[..., None]; kz = np.clip(kz * 1.6, 0, 1); grey = (out @ np.array([.3, .6, .1])) / lum; out = out * (1 - kz) + tone * np.clip(grey, .80, 1.12)[..., None] * kz  # some sheets have scraped-red knees painted in: only light and dark are kept there
    rng = np.random.default_rng(2); mott = gaussian_filter(rng.standard_normal((n, n)), n * .004); mott = np.clip(.8 + .35 * mott / mott.std(), .3, 1.3); a = np.clip((knee * .75 + elbow * .8) * mott, 0, 1)[..., None]; out = out * (1 - a) + out * deep * a
    blot = np.stack([sum(v / v.std() for v in [gaussian_filter(rng.standard_normal((n, n)), n * k) for k in (.010, .0035, .0014)]) / 1.7 for _ in range(2)], 2); out *= 1 + np.stack([blot[..., 0] * .012, blot[..., 0] * .012 - blot[..., 1] * .018, blot[..., 0] * .012 - blot[..., 1] * .020], 2) * limb[..., None]  # blood under the skin is never even
    core = distance_transform_edt(on) > 3.5; i = distance_transform_edt(~core, return_indices=True, return_distances=False); out = out[i[0], i[1]]  # no background colour bleeds in at the seams
    return np.clip(out, 0, 1) ** (1 / 2.2)


def relief(fine, path, at, much):
    """Relief of the body: the sculpted muscles that come with the CC0 skin, the folds of knees and elbows, and the fine grain of this skin on top."""
    from scipy.ndimage import gaussian_filter
    n = np.asarray(Image.open(path).convert('RGB')).astype(float) / 127.5 - 1; nz = np.clip(n[..., 2], .3, 1); hand = (np.arange(2048)[:, None] > 1715) * 1.; a = n[..., 0] / nz * (much + (.8 - much) * hand); b = n[..., 1] / nz * (much + (.8 - much) * hand)
    kn, _ = joints3d(at); kn = gaussian_filter(np.clip(kn * 1.6, 0, 1), 12); kn = np.maximum(kn, upneck(at)); a, b = a * (1 - .9 * kn), b * (1 - .9 * kn)  # the kneecap is in the mesh itself
    p = at['p']; k = at['jt']['lowerleg01.L']; knee, elbow = joints3d(at); y = np.nan_to_num(p[..., 1]); x = np.nan_to_num(np.abs(p[..., 0])); warp = gaussian_filter(np.random.default_rng(4).standard_normal((2048, 2048)), 9); warp /= warp.std()
    px, py = np.nan_to_num(np.linalg.norm(np.gradient(np.where(np.isnan(p), 0, p), axis=1), axis=2)), np.nan_to_num(np.linalg.norm(np.gradient(np.where(np.isnan(p), 0, p), axis=0), axis=2)); px = np.clip(px, 2e-4, 2e-3); py = np.clip(py, 2e-4, 2e-3)
    fold = np.sin((y - k[1]) * 2 * np.pi / .0062 + warp * 1.3 + 9 * (x - k[0]) ** 2 / .002) * .00016 * knee + np.sin(y * 2 * np.pi / .0055 + warp * 1.6) * .00020 * elbow; f = np.asarray(fine.resize((2048, 2048))).astype(float) / 127.5 - 1
    m = np.stack([a + f[..., 0] - np.gradient(fold, axis=1) / px, b + f[..., 1] + np.gradient(fold, axis=0) / py, np.ones_like(a)], 2); m /= np.linalg.norm(m, axis=2, keepdims=True); return Image.fromarray(((m * .5 + .5) * 255).astype('u1'))


def height_normal(im, k):
    """Fine relief from albedo: dark creases and pores read as dips."""
    g = np.asarray(im.convert('L')).astype(float) / 255
    a = Image.fromarray((g * 255).astype('u1'))
    lo = np.asarray(a.filter(ImageFilter.GaussianBlur(9))).astype(float) / 255
    h = np.clip(np.asarray(a.filter(ImageFilter.GaussianBlur(.8))).astype(float) / 255 - lo, -.06, .06)
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.stack([-gx, gy, np.ones_like(h)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((n * .5 + .5) * 255).astype('u1'))


for w in WHO: build(w)
