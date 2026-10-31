"""Acquire public CC0 model resources from saved official metadata, never execute them."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OUT = Path('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/asset-env1')
ASSETS = ROOT / 'public/asset-trial-env1'
pages = json.loads((OUT / 'official-pages.jsonl').read_text().splitlines()[0])['results']
files = json.loads((OUT / 'official-files.jsonl').read_text().splitlines()[0])['results']
tasks = []
metadata = {}
for row in files:
    asset = row['url'].rsplit('/', 1)[1]
    body = row['text'].replace('\\_', '_').strip()
    body = body[body.index('{'):body.rindex('}') + 1]
    data = json.loads(body)
    (OUT / (asset + '-files.json')).write_text(json.dumps(data, indent=2))
    metadata[asset] = data
    gltf = data.get('gltf', {}).get('2k', {}).get('gltf')
    print(asset, 'formats', [k for k in data if k in ['gltf', 'blend', 'fbx', 'usd']], 'gltf', bool(gltf), flush=True)
    if gltf:
        tasks.append((ASSETS / asset / (asset + '_2k.gltf'), gltf))
        if asset in ['coast_rocks_02', 'namaqualand_boulder_02']:
            tasks.extend((ASSETS / asset / name, spec) for name, spec in gltf.get('include', {}).items())
for row in pages:
    asset = row['url'].rsplit('/', 1)[1]
    if asset == 'license':
        continue
    preview = next(url for url in row['image_links'] if '/primary/' in url)
    tasks.append((OUT / (asset + '-official-preview.png'), {'url': preview, 'evidenceOnly': True}))

def download(task):
    path, spec = task
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        raw = path.read_bytes()
    else:
        request = urllib.request.Request(spec['url'], headers={'User-Agent': 'DragonSkies-LocalAssetTrial/1.0'})
        with urllib.request.urlopen(request, timeout=70) as response:
            raw = response.read()
        path.write_bytes(raw)
    md5 = hashlib.md5(raw).hexdigest()
    if spec.get('md5') and md5.zfill(32) != spec['md5'].zfill(32):
        raise RuntimeError('MD5 mismatch: ' + str(path))
    result = {'path': str(path), 'url': spec['url'], 'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(), 'upstreamMd5': spec.get('md5'), 'md5Verified': bool(spec.get('md5')), 'evidenceOnly': spec.get('evidenceOnly', False)}
    print(json.dumps(result), flush=True)
    return result

with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    results = list(pool.map(download, tasks))
(OUT / 'downloads.json').write_text(json.dumps(results, indent=2))
for asset in metadata:
    path = ASSETS / asset / (asset + '_2k.gltf')
    if path.exists():
        doc = json.loads(path.read_text())
        print(asset, json.dumps({'meshes': len(doc.get('meshes', [])), 'materials': len(doc.get('materials', [])), 'animations': len(doc.get('animations', [])), 'skins': len(doc.get('skins', [])), 'images': doc.get('images'), 'accessors': doc.get('accessors')}), flush=True)
