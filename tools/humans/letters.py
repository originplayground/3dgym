"""Set lettering: glyph outlines from Archivo (OFL), condensed and black, for the extruded words behind the athletes.

    python letters.py <archivo wght+wdth .woff2> <out.json>
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

f = instantiateVariableFont(TTFont(sys.argv[1]), dict(wdth=62, wght=900)); gs, cm = f.getGlyphSet(), f.getBestCmap(); em = f['OS/2'].sCapHeight; out = {}
for ch in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ3':
    pen = DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(pen); c = []
    for op, a in pen.value:
        p = [[round(x / em, 4), round(y / em, 4)] for x, y in a]
        if op == 'moveTo': c.append(['M', *p[0]])
        elif op == 'lineTo': c.append(['L', *p[0]])
        elif op == 'qCurveTo':  # implied on-curve points
            for i, q in enumerate(p[:-1]): e = p[-1] if i == len(p) - 2 else [(q[0] + p[i + 1][0]) / 2, (q[1] + p[i + 1][1]) / 2]; c.append(['Q', *q, *e])
        elif op == 'curveTo': c.append(['C', *p[0], *p[1], *p[2]])
    out[ch] = dict(w=round(gs[cm[ord(ch)]].width / em, 4), c=c)
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'))
print({k: v['w'] for k, v in out.items()})
