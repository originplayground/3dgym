"""Fetch only the CC0 MakeHuman files people.json uses (about 40 MB) out of the ~440 MB community packs.

  python tools/humans/fetch-assets.py <work dir>      -> <work dir>/raw/...
"""
import json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from remotezip import RemoteZip

OUT = os.path.join(sys.argv[1], 'raw'); BASE = 'https://files2.makehumancommunity.org/asset_packs/'
cfg = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'people.json')))
skins = {os.path.dirname(p[k]) for p in cfg.values() for k in ('skin', 'normal', 'bodySkin', 'hairline') if k in p} | {os.path.dirname(f) for p in cfg.values() for f in p.get('skins', {}).values()}
want = '|'.join([re.escape(s) + '/' for s in sorted(skins)] + ['eyes/high-poly/', 'teeth/teeth_base/', 'tongue/tongue01/']
                + [f'eyes/materials/{p["eyes"]}[._]' for p in cfg.values()] + [f'eyelashes/{p["lashes"]}/' for p in cfg.values()] + [f'eyebrows/{p["brows"]}/' for p in cfg.values()])


def get(job):
    pack, name = job
    if not os.path.exists(os.path.join(OUT, name)):
        with RemoteZip(BASE + pack) as z: z.extract(name, OUT)


jobs = []
for pack in ('makehuman_system_assets/makehuman_system_assets_cc0.zip', 'skins01/skins01_cc0.zip', 'skins02/skins02_cc0.zip'):
    with RemoteZip(BASE + pack) as z: jobs += [(pack, i.filename) for i in z.infolist() if re.match(want, i.filename) and not i.is_dir() and not i.filename.endswith('.thumb')]
with ThreadPoolExecutor(6) as ex: list(ex.map(get, jobs))
print(len(jobs), 'files in', OUT)
