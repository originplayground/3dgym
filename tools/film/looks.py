"""Film looks. Colours are sRGB hex."""
LOOKS = dict(
    male=dict(iris=0x7a4a28, hairRoot=0x0a0706, melanin=.98, redness=.2, hairRough=.34, vellus=.75, down=.95, bodyHair=9000, brow=1500, stubble=9000,
              skin=dict(gain=(1.0, 1.06, 1.12), lip=(.86, .70, .70), rough=.43, scatter=.0019, sweat=.16),
              wear=dict(tee=(0x1d1e20, 'jersey'), shorts=(0x141517, 'nylon'), crew=(0x24272b, 'interlock'), short=(0x16181a, 'interlock'), socks=(0xd8d6d0, 'knit'), shoe=(0xcfcfcb, 'foam'))),
    female=dict(scalp=3.5, hairWidth=.00011, hairRootWidth=.85, iris=0x9a7648, hairRoot=0x1c110b, melanin=.91, redness=.45, vellus=.22, down=.35, bodyHair=6000, bodyHairLength=.6, brow=1100,
                skin=dict(gain=(1.02, 1.0, .98), lip=(.92, .68, .68), rough=.42, scatter=.0034, sweat=.12),
                wear=dict(top=(0x2a2b2e, 'knit'), tank=(0x2b3036, 'interlock'), tights=(0x17191c, 'interlock'), socks=(0xd8d6d0, 'knit'), shoe=(0xd9d9d5, 'foam'))))


def dress(look, recipe):
    """The studio's colours, laid over the film look."""
    r = recipe['look']; h = lambda c: int(c[1:], 16); w = dict(look['wear']); t = r['skin']; k = (1 + .60 * t, 1 + .68 * t, 1 + .74 * t) if t < 0 else (1 + .62 * t, 1 + .78 * t, 1 + .95 * t); g = look['skin'].get('gain', (1, 1, 1))
    for names, c in ((('crew', 'tank'), r['top']), (('short', 'tights'), r['bottom']), (('shoe',), r['shoe']), (('socks',), r['socks'])):
        for n in names:
            if n in w: w[n] = (h(c), w[n][1])
    c = [x / 255 for x in bytes.fromhex(r['hair'][1:])]; lum = .3 * c[0] + .59 * c[1] + .11 * c[2]; base = {'#17100c', '#3b2114'}  # preset hair keeps its measured melanin
    out = {**look, 'wear': w, 'iris': look['iris'] if r['iris'] in ('#5a3520', '#7a5a38') else h(r['iris']), 'skin': {**look['skin'], 'gain': tuple(a * b for a, b in zip(g, k))}}
    if r['hair'] not in base: out['melanin'] = min(.99, max(.06, 1.02 - lum * 1.35)); out['redness'] = min(1, max(.1, (c[0] - c[2]) / max(c[0], .05)))
    return out
