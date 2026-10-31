"""Download only the authorized official Blend and stable arm64 Blender DMG."""
import hashlib
import json
from pathlib import Path
import sys
import time
import urllib.request

out = Path(sys.argv[1])
kind = sys.argv[2]
out.mkdir(parents=True, exist_ok=True)
if kind == 'blend':
    meta = json.loads(Path(sys.argv[3]).read_text())['blend']['1k']['blend']
    name, url, size = 'jacaranda_tree_1k.blend', meta['url'], meta['size']
    assert size == 180228496 and meta['md5'] == '1b827c7c364c6ebb2cbbff0f02b52a15'
    algorithm, expected = 'md5', meta['md5']
elif kind == 'blender':
    name = 'blender-5.2.3-macos-arm64.dmg'
    url = 'https://download.blender.org/release/Blender5.2/' + name
    size = 346295881
    algorithm, expected = 'sha256', 'acc05374485a272342d4b323c15ac01953e7f697da2f1bad8af9c3bf087267a4'
else:
    raise ValueError(kind)
path = out / name
assert not path.exists(), 'Preserve existing downloads'
sha, md5, count = hashlib.sha256(), hashlib.md5(), 0
with urllib.request.urlopen(url, timeout=60) as response, path.open('xb') as f:
    while chunk := response.read(1024 * 1024):
        count += len(chunk)
        assert count <= size
        f.write(chunk)
        sha.update(chunk)
        md5.update(chunk)
        if count % (32 * 1024 * 1024) == 0:
            with (out / 'progress.jsonl').open('a') as log:
                log.write(json.dumps({'utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'stage': 'download', 'kind': kind, 'bytes': count}) + '\n')
record = {'url': url, 'file': str(path), 'bytes': count, 'sha256': sha.hexdigest(), 'md5': md5.hexdigest(), 'expectedAlgorithm': algorithm, 'expected': expected}
assert count == size and record[algorithm] == expected, record
(out / (kind + '-download.json')).write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record), flush=True)
