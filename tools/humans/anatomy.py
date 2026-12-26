"""The muscles under the skin, as maps on the body's own texture layout: which muscle, how its fibres run, where it turns to tendon, and its relief.

  python tools/humans/anatomy.py <raw dir> <mpfb dir> [preview.png]     -> src/humans/assets/anatomy-{id,look,relief}.webp and src/humans/anatomy.json

The relief is the muscle normal map that comes with a CC0 MakeHuman skin (mindfront, "skin male african middleage"). The outlines below are drawn by hand along it, muscle by
muscle, from origin to insertion as anatomy atlases give them; the grooves of the relief then settle the exact border. It is a drawing of the surface muscles for teaching: deep
muscles are not in it, and no body was scanned.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt, binary_erosion, map_coordinates, binary_dilation
from skimage.segmentation import watershed

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = f'{HERE}/../../src/humans/assets'
N = 2048; MID = 781.5  # the middle line of the trunk in the sheet: one half is drawn, the other mirrored
W, H, Y0 = 1563, 1792, 0  # the part of the sheet with trunk and limbs

# name: (key the exercises use, outline, origin, insertion, fan: fibres all run to the insertion, tendon at the origin, tendon at the insertion). Pixels of the 2048 sheet.
M = {
 'Trapezius, upper': ('upperTraps', [(500,95),(560,80),(595,50),(632,88),(655,115),(642,170),(625,230),(600,290),(560,296),(512,286),(500,250),(505,190),(500,140)], (610,70), (520,285), 0, .04, .06),
 'Trapezius, middle': ('traps', [(428,82),(500,95),(500,140),(505,190),(497,215),(480,182),(455,168),(430,165),(420,130)], (520,95), (455,175), 1, .06, .10),
 'Trapezius, lower': ('lowerTraps', [(240,662),(288,618),(312,680),(330,780),(322,790),(300,740)], (328,790), (290,620), 1, .05, .12),
 'Infraspinatus and teres': ('rotatorCuff', [(418,166),(442,172),(445,192),(415,218),(385,215),(400,190)], (440,175), (392,212), 0, .05, .10),
 'Teres major': ('teres', [(288,618),(335,556),(352,565),(350,600),(350,640),(316,672)], (300,640), (350,566), 0, .05, .08),
 'Latissimus dorsi': ('lats', [(354,572),(420,550),(478,548),(495,610),(502,700),(495,782),(455,846),(400,868),(376,832),(342,762),(318,700),(352,642)], (380,860), (440,545), 1, .16, .04),
 'Erector spinae': ('erectors', [(331,770),(343,768),(376,836),(396,870),(390,902),(350,934),(322,946),(332,870)], (340,945), (335,770), 0, .25, .04),
 'Deltoid, rear': ('rearDelts', [(417,216),(442,195),(455,215),(430,270),(396,310),(366,336),(352,330),(366,290),(400,240)], (440,200), (358,335), 1, .05, .10),
 'Deltoid, side': ('sideDelts', [(456,200),(476,186),(494,212),(499,246),(507,278),(480,302),(430,331),(386,350),(368,339),(400,308),(432,270),(458,216)], (495,240), (372,344), 1, .05, .10),
 'Deltoid, front': ('frontDelts', [(508,288),(540,297),(590,302),(600,340),(550,367),(490,396),(450,401),(415,390),(396,366),(386,352),(430,333),(482,304)], (590,320), (390,356), 1, .04, .10),
 'Pectoralis major, upper': ('pecs', [(600,348),(690,343),(768,352),(770,400),(650,405),(545,440),(503,440),(482,410),(550,374)], (770,370), (478,425), 1, .05, .10),
 'Pectoralis major, lower': ('pecs', [(770,402),(770,622),(745,645),(690,651),(640,646),(600,620),(560,566),(522,500),(503,442),(545,442),(650,407)], (775,560), (492,440), 1, .04, .08),
 'Serratus anterior': ('serratus', [(502,612),(530,582),(560,590),(596,636),(640,668),(640,690),(592,706),(572,756),(530,770),(502,782),(506,700)], (620,690), (505,640), 0, .10, .02),
 'External oblique': ('obliques', [(642,692),(652,760),(660,900),(672,960),(620,926),(560,906),(500,900),(462,882),(472,846),(500,786),(532,772),(574,760),(594,708)], (505,790), (670,930), 0, .04, .16),
 'Rectus abdominis': ('abs', [(772,655),(700,662),(655,690),(650,760),(662,830),(662,900),(680,960),(717,1050),(757,1150),(773,1200)], (765,1200), (715,650), 0, .06, .04),
 'Biceps brachii': ('biceps', [(250,385),(300,354),(350,348),(385,362),(420,400),(455,440),(484,488),(440,514),(396,505),(340,470),(280,450),(246,440),(230,412)], (490,500), (225,412), 0, .08, .14),
 'Brachialis': ('brachialis', [(252,383),(264,350),(300,317),(340,327),(357,345),(300,350)], (357,342), (250,384), 0, .02, .06),
 'Triceps, long and lateral heads': ('triceps', [(400,217),(396,245),(366,290),(350,325),(300,314),(290,302),(290,250),(330,232),(392,208)], (400,222), (245,288), 0, .06, .20),
 'Triceps, inner head': ('triceps', [(246,457),(300,470),(350,491),(400,516),(440,517),(400,530),(335,545),(330,520),(290,495),(226,488)], (430,520), (225,475), 0, .05, .16),
 'Brachioradialis': ('brachioradialis', [(40,337),(120,331),(200,331),(240,311),(287,304),(298,317),(264,350),(247,390),(226,402),(160,372),(40,360)], (295,312), (30,350), 0, .02, .42),
 'Wrist and finger extensors': ('wristExtensors', [(25,296),(100,288),(180,268),(250,258),(288,250),(288,300),(240,309),(200,329),(120,329),(30,335)], (288,280), (25,315), 0, .05, .40),
 'Wrist and finger flexors': ('wristFlexors', [(25,362),(60,364),(160,376),(225,405),(236,440),(245,456),(225,487),(190,480),(100,438),(25,408)], (240,460), (25,385), 0, .05, .40),
 'Gluteus maximus': ('glutes', [(318,960),(355,937),(396,960),(430,1000),(441,1040),(456,1080),(440,1110),(400,1102),(300,1112),(236,1118),(262,1080),(300,1030)], (310,985), (450,1105), 0, .06, .10),
 'Gluteus medius': ('gluteMed', [(354,932),(395,900),(450,890),(500,901),(482,940),(470,985),(442,1001),(428,995),(396,955)], (430,892), (460,1015), 1, .10, .16),
 'Tensor fasciae latae': ('tfl', [(502,903),(530,925),(533,980),(525,1040),(505,1078),(490,1060),(480,990),(484,940)], (515,905), (498,1085), 0, .06, .16),
 'Vastus lateralis': ('quads', [(507,1092),(528,1102),(538,1200),(531,1290),(507,1350),(481,1390),(462,1396),(446,1372),(458,1290),(484,1180)], (505,1090), (482,1408), 0, .05, .10),
 'Rectus femoris': ('quads', [(541,948),(560,965),(590,1045),(610,1150),(601,1250),(570,1330),(530,1387),(508,1396),(510,1350),(535,1290),(542,1200),(533,1100),(532,1000)], (545,945), (508,1400), 0, .08, .16),
 'Vastus medialis': ('quads', [(614,1165),(640,1180),(646,1270),(621,1350),(590,1420),(561,1450),(541,1430),(531,1394),(571,1336),(603,1256)], (632,1170), (528,1425), 0, .03, .08),
 'Sartorius': ('sartorius', [(550,938),(575,952),(622,1030),(656,1118),(674,1200),(662,1300),(637,1382),(601,1452),(570,1492),(558,1482),(590,1430),(622,1358),(648,1278),(652,1200),(633,1120),(601,1045),(566,965)], (553,940), (560,1490), 0, .04, .10),
 'Adductors': ('adductors', [(585,962),(640,960),(700,1030),(750,1130),(780,1255),(700,1345),(640,1435),(590,1510),(575,1494),(605,1452),(640,1384),(665,1300),(677,1200),(660,1118),(626,1030)], (752,1190), (585,1500), 0, .06, .10),
 'Biceps femoris': ('hams', [(395,1112),(434,1114),(436,1200),(427,1300),(426,1420),(416,1452),(396,1420),(372,1392),(362,1300),(367,1200),(376,1128)], (350,1110), (420,1470), 0, .05, .16),
 'Semitendinosus and semimembranosus': ('hams', [(222,1122),(372,1126),(362,1200),(357,1300),(352,1380),(310,1416),(262,1436),(262,1200)], (345,1112), (280,1450), 0, .05, .14),
 'Gastrocnemius, inner head': ('calves', [(252,1442),(300,1432),(336,1450),(341,1520),(336,1572),(300,1582),(252,1568)], (310,1425), (318,1600), 0, .06, .12),
 'Gastrocnemius, outer head': ('calves', [(350,1450),(385,1430),(411,1450),(417,1520),(401,1562),(370,1576),(344,1572),(345,1510)], (390,1425), (345,1600), 0, .06, .12),
 'Gastrocnemius, inner edge': ('calves', [(520,1520),(566,1484),(585,1500),(530,1610),(482,1640),(491,1580)], (565,1480), (482,1655), 0, .05, .14),
 'Soleus': ('soleus', [(252,1572),(336,1586),(396,1569),(420,1532),(425,1570),(401,1650),(367,1702),(341,1652),(310,1642),(252,1652)], (415,1530), (320,1700), 0, .05, .16),
 'Soleus, inner edge': ('soleus', [(492,1572),(482,1642),(470,1690),(435,1706),(456,1640),(471,1580)], (490,1565), (430,1720), 0, .05, .16),
 'Peroneals': ('peroneals', [(418,1480),(431,1480),(438,1550),(421,1640),(386,1722),(370,1704),(402,1652),(427,1570)], (425,1478), (376,1725), 0, .05, .36),
 'Tibialis anterior': ('shins', [(437,1475),(463,1490),(471,1530),(451,1600),(411,1700),(391,1742),(378,1736),(421,1642),(441,1560)], (452,1478), (384,1745), 0, .05, .36),
 'Sternocleidomastoid': ('neckTurn', [(680,85),(702,110),(745,200),(757,300),(735,300),(716,290),(690,232),(676,150)], (690,88), (748,302), 0, .06, .14),
 'Front of the neck': ('neckFlexors', [(704,108),(790,100),(790,330),(772,325),(759,298),(747,200)], (745,104), (770,325), 0, .04, .08),
 'Side of the neck': ('scalenes', [(657,117),(675,130),(689,235),(715,293),(700,300),(610,296),(644,190)], (665,120), (650,298), 0, .04, .06),
}
# what is not muscle: bone near the surface, tendon sheets
PALE = {
 'Collarbone': [(600,302),(700,305),(768,330),(768,346),(690,339),(603,342)], 'Breastbone': [(775,345),(790,345),(790,1230),(777,1205),(774,650)],
 'Back sheet': [(396,872),(455,850),(465,884),(445,888),(395,897)], 'Belly sheet': [(675,962),(715,1052),(755,1152),(768,1200),(750,1130),(684,992),(622,928)],
 'Iliotibial band': [(446,1062),(488,1066),(503,1090),(481,1180),(455,1290),(443,1374),(458,1400),(440,1440),(429,1440),(430,1300),(440,1200),(440,1114)],
 'Kneecap': [(480,1402),(508,1399),(528,1398),(539,1432),(552,1455),(556,1482),(520,1492),(497,1502),(480,1478),(464,1486),(438,1470),(442,1440),(462,1402)], 'Shin bone': [(480,1482),(500,1504),(556,1486),(518,1518),(488,1570),(468,1578),(452,1640),(430,1706),(420,1732),(400,1744),(414,1700),(454,1602),(474,1530)],
 'Achilles tendon': [(252,1656),(310,1645),(339,1655),(364,1704),(384,1724),(376,1745),(300,1745),(252,1722)], 'Behind the knee': [(262,1438),(312,1419),(352,1384),(372,1396),(396,1424),(384,1428),(350,1446),(336,1446),(300,1429)], 'Elbow': [(288,302),(290,250),(262,256),(262,300)],
}


def smooth(p, n=12):
    """A closed curve through the points."""
    p = np.array(p, float); a, b, c, d = np.roll(p, 1, 0), p, np.roll(p, -1, 0), np.roll(p, -2, 0); t = np.linspace(0, 1, n, endpoint=False)[None, :, None]; a, b, c, d = [q[:, None] for q in (a, b, c, d)]
    return (.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)).reshape(-1, 2)


def poisson(gx, gy):
    h, w = gx.shape; FX, FY = np.meshgrid(np.fft.fftfreq(w) * 2j * np.pi, np.fft.fftfreq(h) * 2j * np.pi); d = np.abs(FX) ** 2 + np.abs(FY) ** 2; d[0, 0] = 1
    F = (np.conj(FX) * np.fft.fft2(gx) + np.conj(FY) * np.fft.fft2(gy)) / d; F[0, 0] = 0; return np.real(np.fft.ifft2(F))


def main(raw, mpfb, preview=None):
    n = np.asarray(Image.open(f'{raw}/skins/mindfront_skin_male_african_middleage/skin_male_african_middleage_NRM.png').convert('RGB')).astype(float) / 127.5 - 1
    n = gaussian_filter(n, (1.6, 1.6, 0)); nz = np.clip(n[..., 2], .25, 1); gx, gy = -n[..., 0] / nz, n[..., 1] / nz; h = poisson(gx, gy)
    sys.path.insert(0, HERE); from meshlib import load_obj
    V, vt, F, Tx, G = load_obj(f'{mpfb}/data/3dobjs/base.obj'); im = Image.new('L', (N, N)); dr = ImageDraw.Draw(im)
    for t in Tx[G == 'body']: dr.polygon([(a * N, (1 - b) * N) for a, b in vt[t]], fill=255)
    isle = np.asarray(im) > 0
    hw = int(MID) + 1; sl = (slice(0, H), slice(0, hw)); h, isle = h[sl], isle[sl]; Yg, Xg = np.mgrid[0:H, 0:hw]
    names = list(M) + list(PALE); mark = np.zeros((H, hw), int); soft = np.zeros((H, hw), int)
    for i, k in enumerate(names):
        p = smooth(M[k][1] if k in M else PALE[k]); im = Image.new('L', (hw, H)); ImageDraw.Draw(im).polygon([tuple(q) for q in p], fill=1); m = np.asarray(im) > 0; soft[m] = i + 1
        d = distance_transform_edt(m); core = d > min(9, .45 * d.max()); mark[core] = i + 1
    # the groove between two muscles is where the relief is low: flood from the middle of every outline until the floods meet there
    rel = h - gaussian_filter(h, 30); rel = rel / rel[isle].std(); far = distance_transform_edt(mark == 0); lab = watershed(-gaussian_filter(rel, 1.5) + .05 * far, mark, mask=binary_dilation(isle, iterations=10)); lab[(far > 46)] = 0
    # fibres: noise smeared along the way they run
    dx, dy, along, tend = [np.zeros((H, hw)) for _ in range(4)]
    for i, k in enumerate(names):
        m = lab == i + 1
        if k not in M: tend[m] = 1; dx[m], dy[m] = (0, 1) if k != 'Collarbone' else (1, .1); continue
        key, pts, o, e, fan, t0, t1 = M[k]; o, e = np.array(o, float), np.array(e, float); x, y = Xg[m], Yg[m]; a = np.stack([x - o[0], y - o[1]], 1); b = np.stack([e[0] - x, e[1] - y], 1); la, lb = np.linalg.norm(a, axis=1) + 1e-6, np.linalg.norm(b, axis=1) + 1e-6
        q = b / lb[:, None] if fan else a / la[:, None] * (lb / (la + lb))[:, None] * .8 + b / lb[:, None] * (la / (la + lb))[:, None] * .8 + (e - o) / np.linalg.norm(e - o) * .45
        q /= np.linalg.norm(q, axis=1)[:, None] + 1e-9; dx[m], dy[m] = q[:, 0], q[:, 1]; s = la / (la + lb); jag = gaussian_filter(np.random.default_rng(i).standard_normal((H, hw)), (2.2, 2.2))[m] * .22
        ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); tend[m] = np.maximum(ss(t0 + .04, t0 * .3, s + jag * t0 * 2), ss(1 - t1 - .05, 1 - t1 * .35, s + jag * t1 * 2)); along[m] = s
    rng = np.random.default_rng(3); noise = gaussian_filter(rng.standard_normal((H, hw)), .8); noise /= noise.std(); fib = noise.copy(); cnt = 1
    for sg in (1, -1):
        x, y = Xg.astype(float), Yg.astype(float)
        for _ in range(26):
            u, v = map_coordinates(dx, [y, x], order=0, mode='nearest'), map_coordinates(dy, [y, x], order=0, mode='nearest'); x += sg * u * 1.2; y += sg * v * 1.2; fib += map_coordinates(noise, [y, x], order=1, mode='nearest')
        cnt += 26
    fib /= fib[isle].std(); coarse = gaussian_filter(fib, 2.2); coarse /= coarse[isle].std(); fib = np.clip(.5 + .13 * fib + .14 * coarse, 0, 1)
    edge = np.zeros((H, hw), bool); edge[:, 1:] |= lab[:, 1:] != lab[:, :-1]; edge[1:] |= lab[1:] != lab[:-1]; edge[:, hw - 3:] = False; d = distance_transform_edt(~edge); groove = np.exp(-(d / 3.2) ** 2); deep = np.clip(.5 - .22 * rel, 0, 1)
    tend = gaussian_filter(tend, 1.2); shade = np.clip(1 - .85 * groove * (1 - .5 * tend) - .45 * np.clip(deep - .5, 0, 1), 0, 1)
    # relief: the sculpted form, each belly swelling between its grooves, and the fibres on it
    belly = np.minimum(d, 26); belly = np.sqrt(1 - (1 - belly / 26) ** 2) * (1 - tend * .8); full = h * .9 + gaussian_filter(belly, 1.2) * 3.2 * (lab > 0) + (fib - .5) * 1.7 * (1 - .6 * tend)
    mir = lambda a: np.concatenate([a, a[:, ::-1]], 1)[:, :W]; L = mir(lab); FULL = mir(full); gx = (np.roll(FULL, -1, 1) - np.roll(FULL, 1, 1)) / 2; gy = (np.roll(FULL, -1, 0) - np.roll(FULL, 1, 0)) / 2
    nn = np.stack([-gx, gy, np.ones_like(gx)], 2); nn /= np.linalg.norm(nn, axis=2, keepdims=True); rgb = lambda *c: Image.fromarray((np.clip(np.stack(c, 2), 0, 1) * 255).astype('u1'))
    keys = []; ids = np.zeros(len(names) + 1, int)
    for i, k in enumerate(names):
        key = M[k][0] if k in M else 'tendon'; key in keys or keys.append(key); ids[i + 1] = keys.index(key) + 1
    I = ids[L] * 5; Image.fromarray(np.stack([I, I, I], 2).astype('u1')).save(f'{OUT}/anatomy-id.webp', lossless=True, method=6)
    look = rgb(mir(tend), mir(fib), mir(shade)); look.save(f'{OUT}/anatomy-look.webp', quality=82, method=6); Image.fromarray(((nn * .5 + .5) * 255).astype('u1')).save(f'{OUT}/anatomy-relief.webp', quality=86, method=6)
    json.dump(dict(size=[W / N, H / N], step=5, keys=keys, names={k: v[0] for k, v in M.items()}), open(f'{HERE}/../../src/humans/anatomy.json', 'w'), indent='\t')
    print(len(M), 'muscles,', len(keys), 'keys', {f: os.path.getsize(f'{OUT}/anatomy-{f}.webp') // 1024 for f in ('id', 'look', 'relief')}, 'KB')
    if preview:
        c = np.random.default_rng(5).uniform(.35, 1, (len(names) + 1, 3)); c[0] = .1; c[len(M) + 1:] = .85; T = mir(tend)[..., None]; light = np.clip(.35 + .9 * (nn @ np.array([-.4, .5, .75])), 0, 1.3)[..., None]
        a = np.array([.50, .07, .05]) * (.55 + .9 * mir(fib)[..., None]); a = (a * (1 - T) + np.array([.78, .70, .60]) * T) * mir(shade)[..., None] * light; b = c[L] * (.4 + .6 * mir(shade)[..., None])
        Image.fromarray((np.clip(np.concatenate([a[:, :hw], b[:, :hw]], 1), 0, 1) ** .8 * 255).astype('u1')).save(preview)


if __name__ == '__main__': main(*sys.argv[1:])
