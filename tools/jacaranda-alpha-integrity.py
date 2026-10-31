"""Check scoped source, original asset hashes, protected refs and retained failures."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import time

root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]).resolve()
base = "969a991d8ef1b74d1a182117d8ae2b53ddaeb946"
git = lambda *args: subprocess.check_output(["git", "-C", str(root), *args]).decode().strip()
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert git("branch", "--show-current") == "cg/alpha13-20261031"
changed = git("diff", "--name-only", base, "--", "src", "public", "reference", "package.json", "package-lock.json").splitlines()
allowed = {"src/world/coastal-vegetation.js",
           "src/world/assets/jacaranda_tree_author_material/PROVENANCE.json",
           "src/world/assets/jacaranda_tree_author_material/jacaranda_tree_leaves_alpha_1k.png"}
assert "src/world/coastal-vegetation.js" in changed and set(changed) <= allowed, changed
refs = {r: git("rev-parse", r) for r in ["main", "refs/tags/1.0"]}
assert refs == {"main": "f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25",
                "refs/tags/1.0": "24039b57e67cf7d2cb592a51236e09bbe862c430"}
assets = {}
for folder, manifest in [("jacaranda_tree", "provenance.json"), ("jacaranda_tree_author_lod1", "PROVENANCE.json"), ("jacaranda_tree_author_material", "PROVENANCE.json")]:
    directory = root / "src/world/assets" / folder
    record = json.loads((directory / manifest).read_text())
    for item in record["files"]:
        path = directory / item["file"]
        assert path.stat().st_size == item["bytes"] and sha(path) == item["sha256"], str(path)
        assets[str(path.relative_to(root))] = sha(path)
source = out.parent / "authorlod11/jacaranda_tree_1k.blend"
assert sha(source) == "e28e9ea0deb782a830420126b3c5536bde44d1b532cbfb4dccbcc0e46119a0ce"
retained = json.loads((out.parent / "foliage8/retained-red-evidence.json").read_text())
for name, expected in retained.items():
    assert sha(out.parent / name) == expected, name
gates = ["tools/foldtest.mjs", "tools/fold-fixture-regression.mjs",
         "tools/vegetation-foliage-evidence.mjs", "tools/vegetation-collision-checks.mjs",
         "src/world/collision.js", "src/main.js", "src/dragon/dragon.js"]
for name in gates:
    assert not git("diff", "--name-only", base, "--", name), name
report = {"base": base, "branch": git("branch", "--show-current"),
          "trust": "authorized trusted local continuation, no remote or fetch",
          "refs": refs, "originalBlendSHA256": sha(source), "assetHashes": assets,
          "gateHashes": {p: sha(root / p) for p in gates}, "retainedSouthLaneFailures": retained,
          "foldStatus": "Parent2038 CURRENT exact12 fold 0/0 verified; historical392/373 archived expectedFAIL; broader coverage bounded",
          "landingAndFlight": "Parent2108 landing>=21.9m now22m; dense3268/artpass28/build PASS; exact flight membrane29/124blocked retained FAIL",
          "forestRepetition": "Not added", "cgAcceptance": "Not awarded"}
(out / "integrity.json").write_text(json.dumps(report, indent=2) + "\n")
with (out / "progress.jsonl").open("a") as stream:
    stream.write(json.dumps({"utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "stage": "integrity-pass"}) + "\n")
print(json.dumps({"status": "PASS", "assets": len(assets), "refs": refs}))
