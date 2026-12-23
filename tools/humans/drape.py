"""Loose garments: cut as oversized solids around the body, then draped by Blender's cloth solver while the body sits down and
presses. Each rep sample is stored as a morph over skinning, so real folds play back for the price of a morph blend.
"""
import json
import numpy as np
from scipy.spatial import cKDTree
from meshlib import normals, adjacency
from correctives import qmat, unit

ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k): return -smin(-a, -b, k)


def solid(field, lo, hi, step, n):
    """Isosurface of field(points) < 0 as an even triangle mesh of about n vertices."""
    from skimage.measure import marching_cubes
    import pyvista as pv, pyacvd
    ax = [np.arange(a, b, step) for a, b in zip(lo, hi)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); f = field(G.reshape(-1, 3)).reshape(G.shape[:3])
    v, t, _, _ = marching_cubes(f, 0, spacing=(step,) * 3); v += np.array(lo)
    m = pv.PolyData(v, np.c_[np.full(len(t), 3), t].ravel()); c = pyacvd.Clustering(m)
    while c.mesh.n_points < n * 6: c.subdivide(2)
    c.cluster(n); m = c.create_mesh(); T = m.faces.reshape(-1, 4)[:, 1:]; P = np.asarray(m.points).astype(float)
    if (normals(P, T) * (P - P.mean(0))).sum() < 0: T = T[:, ::-1]
    return P, T


def clip(P, T, edge):
    """Keep edge(points) > 0. Whole triangles are kept or dropped and the border is then pulled onto the line, so no slivers are left
    along a hem (the solver tears those into rags)."""
    from scipy.sparse.csgraph import connected_components
    T = T[edge(P)[T].mean(1) > 0]
    for _ in range(4):  # drop ears: triangles that hang on by one edge
        e = rim(T); on = np.zeros(len(P), int); np.add.at(on, e[:, 0], 1); b = set(map(tuple, np.sort(e, 1))); k = sum(np.array([tuple(sorted((t[i], t[(i + 1) % 3]))) in b for t in T.tolist()]).astype(int) for i in range(3)); T = T[k < 2]
    _, lab = connected_components(adjacency(T, len(P)), False); T = T[lab[T[:, 0]] == np.bincount(lab[T[:, 0]]).argmax()]
    u = np.unique(T); re = np.full(len(P), -1); re[u] = np.arange(len(u)); T = re[T]; P = P[u].copy(); A = adjacency(T, len(P)); e = rim(T); nx = dict(e.tolist()); pv = {b: a for a, b in nx.items()}
    b = np.array([a for a in nx if a in pv]); p_, n_ = np.array([pv[a] for a in b]), np.array([nx[a] for a in b]); free = np.ones(len(P), bool); free[b] = False; h = 5e-4
    for _ in range(30):
        N = normals(P, T); x = P[b]; g = np.stack([edge(x + d) - edge(x - d) for d in np.eye(3) * h], 1) / (2 * h); g -= N[b] * (g * N[b]).sum(1, keepdims=True); g2 = np.maximum((g * g).sum(1), .2)
        P[b] = x - g * np.clip(edge(x), -.006, .006)[:, None] / g2[:, None]; t = (P[p_] + P[n_]) / 2 - P[b]; P[b] += .4 * t
        d = (A @ P) - P; d -= N * (d * N).sum(1, keepdims=True); P[free] += .4 * d[free]
    return P, T


def rim(T):
    """Boundary edges, ordered as the triangles see them."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); k = np.sort(e, 1); _, i, c = np.unique(k, axis=0, return_index=True, return_counts=True)
    return e[i[c == 1]]


def patterns(who, P, N, jt):
    """[(name, P, T, field, pin 0..1, cloth settings)] in the rest pose. field = (edge distance, seam, rib distance, zone)."""
    male = who == 'male'; tree = cKDTree(P); s = 1. if male else jt['head'][1] / 1.701
    def body(q):
        d, i = tree.query(q, 4); w = 1 / (d + 1e-5); w /= w.sum(1, keepdims=True); return (np.einsum('nki,nki->nk', q[:, None] - P[i], N[i]) * w).sum(1)
    ax = lambda q: np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1)
    out = []
    hip, knee, ank = (jt[f'{k}.L'] for k in ('upperleg01', 'lowerleg01', 'foot'))
    def section(y, x0=0.12):  # depth range of the torso at a height
        k = (np.abs(P[:, 1] - y) < .012) & (np.abs(P[:, 0]) < x0); return P[k][:, 2].min(), P[k][:, 2].max()
    if male:
        sh, el = jt['upperarm01.L'], jt['lowerarm01.L']; d = unit(el - sh); neck = jt['neck01']; hem = jt['spine05'][1] - .105
        ys = np.linspace(hem - .08, sh[1] + .02, 12); zr = np.array([section(y) for y in ys]); mid, dep = zr.mean(1), (zr[:, 1] - zr[:, 0]) / 2
        dep = np.maximum(np.maximum.accumulate(dep[::-1])[::-1], dep.max() * .93)
        LEN = .165
        na = unit(jt['neck03'] - neck); nf = unit(np.cross([1, 0, 0], na)); o = P - neck; k = (np.abs(o @ na - .045) < .008) & (np.abs(P[:, 0]) < .09); nd = np.ptp(o[k] @ nf) / 2; nw = np.ptp(P[k, 0]) / 2; nc = neck + nf * (o[k] @ nf).min() + nf * nd; print('neck', nd, nw, nc - neck, nf)
        def tee(q):
            a = ax(q); y = a[:, 1]; hw = np.interp(y, ys, np.linspace(sh[0] + .030, sh[0] + .022, 12)); hd = np.interp(y, ys, dep) + .030; c = np.interp(y, ys, mid)
            r = ((a[:, 0] / hw) ** 3 + (np.abs(a[:, 2] - c) / hd) ** 3) ** (1 / 3); tube = (r - 1) * hd
            top = y - (neck[1] + .010 - (a[:, 0] - .07) * .42); torso = smax(tube, top * .9, .05)
            t = (a - sh) @ d; rad = np.linalg.norm(a - sh - np.outer(t, d), axis=1); arm = np.maximum(rad - (.102 + .085 * np.clip(t, -.05, .4)), -.05 - t)
            return smin(smin(torso, arm, .085), np.where(a[:, 1] > sh[1] - .12, body(q) - .008, .1), .02)
        def edges(q):
            a = ax(q); t = (a - sh) @ d; hemd = a[:, 1] - hem; slv = LEN - t; slv = np.where((a[:, 0] < sh[0] + .045) | (t < .08), .3, slv)
            o = q - nc; h = o @ na; r = o - np.outer(h, na); f = r @ nf  # crew neck: a ring round the measured neck, scooped at the front
            rr = np.sqrt((r[:, 0] / nw) ** 2 + (f / nd) ** 2); e = (rr - 1) * nw; fr = np.clip(f / nd / np.maximum(rr, 1e-6), -1, 1)
            nk = np.where(h > -.02, e, np.hypot(np.maximum(e + nw, 0), h + .02) - nw) - .016 - .012 * np.clip(fr, 0, 1); nk = np.minimum(nk, .050 - .030 * fr - h); return hemd, slv, nk, t
        p, t = solid(tee, (-.62, hem - .05, -.32), (.62, neck[1] + .14, .34), .010, 15000)
        p, t = clip(p, t, lambda q: np.min(edges(q)[:3], 0)); h, sl, nk, along = edges(p)
        a = ax(p); seam = np.where((along > -.05) & (a[:, 0] > sh[0] - .06), along - .045, .2)
        side = np.where(a[:, 0] > .12, p[:, 2] - np.interp(p[:, 1], ys, mid), .2)
        out.append(('tee', p, t, np.stack([np.minimum(np.minimum(h, sl), nk), np.where(np.abs(seam) < np.abs(side), seam, side), nk, np.zeros(len(p))], 1), np.maximum(ss(.030, .0, nk), .5 * ss(-.03, -.07, p[:, 2] - np.interp(p[:, 1], ys, mid)) * ss(.15, .11, a[:, 0]) * ss(sh[1] - .04, sh[1] - .10, p[:, 1])), dict(mass=.36, tension=26, bend=4., damp=8)))
    # ---- trousers / shorts
    wb = (hip[1] + .100) if male else (jt['spine05'][1] + .050)
    end = knee[1] + .045 if male else ank[1] + .040
    zh = [section(y, .2) for y in (hip[1] + .06, hip[1] - .02)]; zc, zd = np.mean(zh), max(b - a for a, b in zh) / 2
    hwd = np.abs(P[(np.abs(P[:, 1] - hip[1] + .02) < .012) & (np.abs(P[:, 0]) < .3 * s)][:, 0]).max()
    d1, d2 = unit(knee - hip), unit(ank - knee); L1 = np.linalg.norm(knee - hip); L2 = np.linalg.norm(ank - knee)
    if male: rad = lambda t: .102 + .055 * ss(0, L1, t)
    else: rad = lambda t: (.092 + .040 * ss(0, L1, t)) - .058 * ss(L1 + L2 * .74, L1 + L2 * .97, t)
    def leg(a):
        t1 = np.clip((a - hip) @ d1, -.03, L1); r1 = np.linalg.norm(a - hip - np.outer(t1, d1), axis=1); t2 = np.clip((a - knee) @ d2, 0, L2 + .1); r2 = np.linalg.norm(a - knee - np.outer(t2, d2), axis=1)
        k = r1 < r2; return np.where(k, t1, L1 + t2), np.where(k, r1, r2)
    out_x = np.array([.010 if male else .018, 0, 0])
    def pants(q):
        a = ax(q); t, r = leg(a - out_x * ss(hip[1], hip[1] - .25, a[:, 1])[:, None]); y = a[:, 1]
        g = ss(wb, hip[1] - .02, y); hw = hwd + .004 + .020 * g; hd = zd + .004 + .018 * g
        rr = ((a[:, 0] / hw) ** 2.3 + (np.abs(a[:, 2] - zc) / hd) ** 2.3) ** (1 / 2.3); pel = smax((rr - 1) * hd, (hip[1] - .055) - y, .03)
        cap = np.where(y < hip[1] + .09, body(q) - .007, .1)
        return smin(smin(r - rad(t), pel, .045), cap, .015)
    def ped(q): a = ax(q); t, _ = leg(a); return wb + .010 * (q[:, 2] < zc) - q[:, 1], (a[:, 1] - end) if male else (L1 + L2 * .985 - t), t
    p, t = solid(pants, (-.42, end - .06, -.30), (.42, wb + .05, .34), .010, 13000 if male else 17000)
    p, t = clip(p, t, lambda q: np.minimum(*ped(q)[:2])); w, e, along = ped(p); a = ax(p)
    outer = np.where(a[:, 1] < wb - .04, (p[:, 2] - (hip + (knee - hip) * np.clip((hip[1] - a[:, 1]) / (hip[1] - knee[1]), 0, 1)[:, None])[:, 2]) * np.where(a[:, 0] > (hip[0] + .02), 1, 9), .2)
    pin = ss(.045, .025, w)
    d, i = tree.query(p, 1); p = p - N[i] * ((body(p) - .0075) * ss(.075, .035, w))[:, None]  # the waistband is elastic: it hugs the skin
    if not male: pin = np.maximum(pin, ss(.05, .02, e))
    out.append(('shorts' if male else 'pants', p, t, np.stack([np.minimum(w, e), outer, w, along], 1), pin, dict(mass=.20, tension=18, bend=1.6 if male else 1.1, damp=6)))
    return out


def slerp(q, t):  # from identity
    q = np.where(q[:, 3:] < 0, -q, q); a = np.arccos(np.clip(q[:, 3], -1, 1)); s = np.maximum(np.sin(a), 1e-9)
    return np.c_[q[:, :3] / s[:, None] * np.sin(a * t)[:, None], np.cos(a * t)]


def drape(who, posefile, P, N, T, W, J, parent, corr, coll, work, only=None, log=print):
    """coll = (vertex ids, triangles) of a light collision body. Returns {name: dict(P, N, T, W, field, morphs)}."""
    import bpy, tempfile, os, struct
    J = np.asarray(J); d = json.load(open(posefile)); pad = d['pad']; S = d['samples']; names_ = patterns(who, P, N, dict(zip(corr.names, J)))
    root_p = np.array(S[0]['p'][0]); q0 = np.array(S[0]['q'])
    j4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, j4, 1); w4 /= w4.sum(1, keepdims=True)
    A = adjacency(T, len(P)); tree = cKDTree(P)
    def pose(q, p):
        R = qmat(q); t = p - np.einsum('nij,nj->ni', R, J); return R, t
    def between(u):
        q = slerp(q0, u); R = qmat(q); p = np.zeros((len(J), 3)); p[0] = J[0] * (1 - u) + root_p * u
        for i in range(1, len(J)): p[i] = p[parent[i]] + R[parent[i]] @ (J[i] - J[parent[i]])
        return R, p - np.einsum('nij,nj->ni', R, J)
    def skin(X, j, w, Rt): R, t = Rt; return np.einsum('vk,vkij,vj->vi', w, R[j], X) + np.einsum('vk,vki->vi', w, t[j])
    ci, ct = coll; REST, SIT, HOLD, STEP = 8, 34, 16, 15  # frames
    path = [between(ss(0, 1, f / SIT)) for f in range(SIT + 1)]
    seq = [skin(P[ci], j4[ci], w4[ci], path[0])] * REST + [skin(P[ci], j4[ci], w4[ci], r) for r in path]
    seq[-1] = corr.s[0][2][ci]; seq[-2] = (seq[-2] + seq[-1]) / 2; seq += [seq[-1]] * HOLD; marks = [len(seq) - 1]
    for k in range(1, len(S)):
        a, b = corr.s[k - 1][2][ci], corr.s[k][2][ci]; seq += [a + (b - a) * ss(0, 1, i / (STEP - 8)) for i in range(1, STEP - 7)] + [b] * 8; marks.append(len(seq) - 1)
    n = len(seq); tmp = tempfile.mkdtemp(dir=work)
    def pc2(name, frames):
        f = f'{tmp}/{name}.pc2'
        with open(f, 'wb') as h: h.write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, len(frames[0]), 1., 1., len(frames))); h.write(np.asarray(frames, 'f4').tobytes())
        return f
    def cache(o, f):
        m = o.modifiers.new('move', 'MESH_CACHE'); m.cache_format = 'PC2'; m.filepath = f; m.frame_start = 1; m.forward_axis = 'POS_Y'; m.up_axis = 'POS_Z'
    result = {}
    whole_i, whole_t = coll; body_seq = np.array(seq, 'f4')
    for name, X, F, field, pin, k in names_:
        if only and name != only: continue
        # only the skin this garment can touch
        lo, hi = X.min(0) - .10, X.max(0) + .10; near = (tree.query(P[whole_i])[0] < 1) & (P[whole_i] > lo).all(1) & (P[whole_i] < hi).all(1); near &= cKDTree(X).query(P[whole_i])[0] < .13
        ct = whole_t[near[whole_t].all(1)]; u = np.unique(ct); re = np.full(len(whole_i), -1); re[u] = np.arange(len(u)); ct = re[ct]; seq = body_seq[:, u]
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, -9.81, 0); sc.frame_start = 1; sc.frame_end = n; sc.render.fps = 30
        def add(nm, V, Fc):
            me = bpy.data.meshes.new(nm); me.from_pydata(V.tolist(), [], Fc.tolist()); o = bpy.data.objects.new(nm, me); sc.collection.objects.link(o); return o
        bo = add('body', seq[0], ct); cache(bo, pc2('body', seq)); cm = bo.modifiers.new('hit', 'COLLISION'); bo.collision.thickness_outer = .004; bo.collision.cloth_friction = 3; bo.collision.damping = .4
        # garment weights: nearest skin, then spread so folds bend smoothly
        dd, ii = tree.query(X, 8); ww = 1 / (dd + .004) ** 2; ww /= ww.sum(1, keepdims=True); GW = np.einsum('vk,vkj->vj', ww, W[ii]); Ag = adjacency(F, len(X))
        for _ in range(24): GW = .4 * GW + .6 * (Ag @ GW)
        pk = ss(.3, .9, pin)[:, None] * (name != 'tee'); GW = GW * (1 - pk) + W[ii[:, 0]] * pk  # bands move with the skin they grip
        jg = np.argsort(-GW, 1)[:, :4]; wg = np.take_along_axis(GW, jg, 1); wg /= wg.sum(1, keepdims=True)
        gseq = [skin(X, jg, wg, path[0])] * REST + [skin(X, jg, wg, r) for r in path]; gseq += [gseq[-1]] * HOLD
        poses = [pose(np.array(s['q']), np.array(s['p'])) for s in S]
        for a, b in zip(poses[:-1], poses[1:]):
            Xa, Xb = skin(X, jg, wg, a), skin(X, jg, wg, b); gseq += [Xa + (Xb - Xa) * ss(0, 1, i / (STEP - 8)) for i in range(1, STEP - 7)] + [Xb] * 8
        go = add('cloth', gseq[0], F); cache(go, pc2('cloth', gseq)); vg = go.vertex_groups.new(name='pin')
        for i in np.where(pin > .02)[0]: vg.add([int(i)], float(pin[i]), 'REPLACE')
        # seat and backrest, sliding in as the body sits down
        Y = corr.s[0][2]; nb = np.array([0, np.sin(pad['lean']), np.cos(pad['lean'])]); bp = np.array(pad['back']); vb = np.array([0, nb[2], -nb[1]]); kx = np.abs(Y[:, 0] - pad['x'])
        pen = min(((Y - bp) @ nb)[(kx < .14) & (Y[:, 1] > .62)].min(), 0) - .007; sink = min(Y[(kx < .17) & (Y[:, 2] > .46) & (Y[:, 2] < .76)][:, 1].min(), pad['seat']) - .007
        cube = np.array([[i, j, k] for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], float); quad = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
        slab = [np.array([pad['x'], sink - .04, .602]) + cube * [.172, .04, .158], bp + nb * (pen - .03) + vb * .22 + cube[:, :1] * [.14, 0, 0] + cube[:, 1:2] * vb * .42 + cube[:, 2:] * nb * .03]
        for q_, (V0, away) in enumerate(zip(slab, (np.array([0, -.7, 0]), -nb * .7))):
            fr = [V0 + away * (1 - ss(REST + SIT * .55, REST + SIT + 6, f)) for f in range(n)]; po = add(f'pad{q_}', fr[0], quad); cache(po, pc2(f'pad{q_}', fr)); po.modifiers.new('hit', 'COLLISION'); po.collision.thickness_outer = .003; po.collision.cloth_friction = 8
        c = go.modifiers.new('cloth', 'CLOTH'); st = c.settings; st.quality = 6; st.mass = k['mass'] * .5; st.tension_stiffness = st.compression_stiffness = k['tension']; st.shear_stiffness = k['tension'] * .5; st.bending_stiffness = k['bend']
        st.tension_damping = st.compression_damping = st.shear_damping = k['damp']; st.bending_damping = .6; st.air_damping = 1.5; st.vertex_group_mass = 'pin'; st.pin_stiffness = 3; st.use_dynamic_mesh = False
        cs = c.collision_settings; cs.collision_quality = 2; cs.distance_min = .005; cs.use_self_collision = True; cs.self_distance_min = .004; cs.self_friction = 4
        c.point_cache.frame_start = 1; c.point_cache.frame_end = n; got = []
        import time; t0 = time.time()
        for f in range(1, n + 1):
            sc.frame_set(f)
            if f in (5, 20, 45, 70, 100): log(who, name, 'frame', f, round(time.time() - t0, 1), 's', flush=True)
            if f - 1 in marks:
                e = go.evaluated_get(bpy.context.evaluated_depsgraph_get()); a = np.empty(len(X) * 3, 'f4'); e.data.vertices.foreach_get('co', a); got.append(a.reshape(-1, 3).astype(float))
        result[name] = dict(X=X, T=F, W=GW, jg=jg, wg=wg, field=field, pin=pin, sim=np.array(got), poses=poses); log(who, name, len(X), 'verts', len(u), 'skin', round(time.time() - t0), 's, move', np.round([np.linalg.norm(b - a, axis=1).max() for a, b in zip(got[:-1], got[1:])], 3))
    result['_pad'] = pad
    return result
