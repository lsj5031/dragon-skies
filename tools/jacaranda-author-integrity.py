"""Verify native bundle and protected continuation bytes, without network."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import time

root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]).resolve()
base = "c50c4d1d9d5ca418b05fa1acbcce7915fc09aa6f"
git = lambda *args: subprocess.check_output(["git", "-C", str(root), *args])
sha = lambda b: hashlib.sha256(b).hexdigest()
changed, protected = [], {}
for name in git("ls-tree", "-r", "--name-only", base).decode().splitlines():
    path = root / name
    old = git("show", f"{base}:{name}")
    if path.is_file() and path.read_bytes() == old:
        protected[name] = sha(old)
    else:
        changed.append(name)
assert changed == ["src/world/coastal-vegetation.js"], changed
asset = root / "src/world/assets/jacaranda_tree"
provenance = json.loads((asset / "provenance.json").read_text())
for record in provenance["files"]:
    data = (asset / record["file"]).read_bytes()
    assert len(data) == record["bytes"]
    assert sha(data) == record["sha256"]
    assert hashlib.md5(data).hexdigest() == record["md5"]
author = root / "src/world/assets/jacaranda_tree_author_lod1"
derived = json.loads((author / "PROVENANCE.json").read_text())
for record in derived["files"]:
    data = (author / record["file"]).read_bytes()
    assert len(data) == record["bytes"] and sha(data) == record["sha256"]
doc = json.loads((author / "jacaranda_tree_author_lod1.gltf").read_text())
native = json.loads((asset / "jacaranda_tree_1k.gltf").read_text())
for key in ["materials", "textures", "samplers"]:
    assert doc[key] == native[key], key
assert [i["uri"].removeprefix("../jacaranda_tree/") for i in doc["images"]] == [i["uri"] for i in native["images"]]
assert derived["authoredTrianglesByMaterial"] == derived["exportedTrianglesByMaterial"]
source = (out / "jacaranda_tree_1k.blend").read_bytes()
assert len(source) == 180228496 and sha(source) == derived["sourceSHA256"]
assert hashlib.md5(source).hexdigest() == derived["sourceMD5"]
inspection = json.loads((out / "authored-inspection.json").read_text())
leaf_collection = next(c for c in inspection["collections"] if c["name"] == "jacaranda_tree_leaves_LOD1")
assert len(leaf_collection["objects"]) == 5
evidence = out.parent
old_red = json.loads((evidence / "foliage8/retained-red-evidence.json").read_text())
for name, expected in old_red.items():
    assert sha((evidence / name).read_bytes()) == expected, name
refs = {ref: git("rev-parse", ref).decode().strip() for ref in ["main", "refs/tags/1.0"]}
assert refs == {"main": "f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25", "refs/tags/1.0": "24039b57e67cf7d2cb592a51236e09bbe862c430"}
report = {
    "base": base, "trust": "authorized trusted local continuation, no canonical remote",
    "branch": git("branch", "--show-current").decode().strip(),
    "protectedFiles": protected, "changedExistingFiles": changed, "refs": refs,
    "retainedOriginalSouthLaneRed": old_red,
    "expandedFold": "Original RED remains RED. Gate source protected byte-for-byte; not rerun, fixed or retired.",
    "sourceFiles": {str(p.relative_to(root)): sha(p.read_bytes()) for p in asset.rglob("*") if p.is_file()},
    "gateSources": {str(p.relative_to(root)): sha(p.read_bytes()) for p in [
        root / "tools/foldtest.mjs", root / "tools/vegetation-foliage-evidence.mjs",
        root / "tools/vegetation-collision-checks.mjs", root / "src/world/collision.js",
        root / "src/dragon/dragon.js", root / "src/main.js"]},
}
(out / "integrity.json").write_text(json.dumps(report, indent=2) + "\n")
with (out / "progress.jsonl").open("a") as f:
    f.write(json.dumps({"utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "stage": "integrity-verified", "protectedFiles": len(protected), "nativeFiles": len(provenance["files"])}) + "\n")
print(json.dumps({"protectedFiles": len(protected), "nativeFiles": len(provenance["files"]), "refs": refs, "retainedRed": old_red}))
