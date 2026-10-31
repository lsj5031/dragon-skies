"""Verify this exact trusted continuation, immutable material, assets and red gates."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]).resolve()
base = 'a1769cdd9e3c9f1967b9fb3a920bfc064e4071a2'
git = lambda *args: subprocess.check_output(['git', '-C', str(root), *args]).decode().strip()
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
assert git('branch', '--show-current') == 'cg/composite15-20261031'
changed = git('diff', '--name-only', base, '--', 'src', 'public', 'reference', 'package.json', 'package-lock.json').splitlines()
assert changed == ['src/main.js'], changed
refs = {ref: git('rev-parse', ref) for ref in ['main', 'refs/tags/1.0']}
assert refs == {'main': 'f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25', 'refs/tags/1.0': '24039b57e67cf7d2cb592a51236e09bbe862c430'}
assets = {}
for folder, manifest in [('jacaranda_tree', 'provenance.json'), ('jacaranda_tree_author_lod1', 'PROVENANCE.json'), ('jacaranda_tree_author_material', 'PROVENANCE.json')]:
    directory = root / 'src/world/assets' / folder
    for record in json.loads((directory / manifest).read_text())['files']:
        path = directory / record['file']
        assert path.stat().st_size == record['bytes'] and sha(path) == record['sha256']
        assets[str(path.relative_to(root))] = sha(path)
source = out.parent / 'authorlod11/jacaranda_tree_1k.blend'
assert sha(source) == 'e28e9ea0deb782a830420126b3c5536bde44d1b532cbfb4dccbcc0e46119a0ce'
retained = json.loads((out.parent / 'foliage8/retained-red-evidence.json').read_text())
for name, expected in retained.items():
    assert sha(out.parent / name) == expected
gates = ['src/world/coastal-vegetation.js', 'src/world/collision.js', 'src/dragon/dragon.js', 'tools/foldtest.mjs', 'tools/fold-fixture-regression.mjs', 'tools/vegetation-foliage-evidence.mjs', 'tools/vegetation-collision-checks.mjs']
for name in gates:
    assert not git('diff', '--name-only', base, '--', name), name
record = {'base': base, 'head': git('rev-parse', 'HEAD'), 'branch': git('branch', '--show-current'), 'trust': 'authorized trusted local continuation; no remote or fetch', 'refs': refs, 'sourceBlendSHA256': sha(source), 'assetHashes': assets, 'unchangedGates': {name: sha(root / name) for name in gates}, 'retainedSouthLaneFailures': retained, 'sourceHashes': {name: sha(root / name) for name in ['src/main.js', 'node_modules/three/src/renderers/WebGLRenderer.js', 'node_modules/three/src/renderers/webgl/WebGLBackground.js']}, 'fold': 'Parent2038 CURRENT exact12 0/0; historical392/373 archived expectedFAIL; broader coverage bounded', 'otherGates': 'Parent2108 landing>=21.9m now22m, dense3268/artpass28/build PASS, flight membrane29/124blocked retained FAIL', 'cgAcceptance': 'not awarded', 'forestRepetition': 'none'}
(out / 'integrity.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({'status': 'PASS', 'assets': len(assets), 'refs': refs}))
