"""Verify genuine source geometry/maps, direct90 originals and focused91 evidence."""
from pathlib import Path
import hashlib
import json
import struct
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
folder = root / "public/woodland91/dead_tree_trunk_02"
source = json.loads((folder / "PROVENANCE.json").read_text())
assert source["license"] == "CC0-1.0"
for f in source["files"]:
    data = (folder / f["file"]).read_bytes()
    assert hashlib.md5(data).hexdigest() == f["md5"]
    assert hashlib.sha256(data).hexdigest() == f["sha256"]
doc = json.loads((folder / "dead_tree_trunk_02_1k.gltf").read_text())
binary = (folder / "dead_tree_trunk_02.bin").read_bytes()
names = ["position", "normal", "uv", "index"]
hashes = {}
for name, view in zip(names, doc["bufferViews"]):
    data = binary[view["byteOffset"]:view["byteOffset"] + view["byteLength"]]
    hashes[name] = hashlib.sha256(data).hexdigest()
life = json.loads((out / "lifecycle91-final/lifecycle.json").read_text())
assert life["pass"] and len(life["checks"]) == 16
assert life["owner"]["litter"]["geometryHashes"] == hashes
receipt = json.loads((out / "direct91/captures.json").read_text())
assert receipt["pass"] and len(receipt["captures"]) == 8
prior = out.parents[1] / "parent-20261102-2108/B/direct90"
checks, pngs, costs = [], [], []
for c in receipt["captures"]:
    p = Path(c["file"])
    data = p.read_bytes()
    assert struct.unpack_from(">II", data, 16) == (1600, 900)
    assert hashlib.sha256(data).hexdigest() == c["sha256"]
    view = c["name"].split("-")[0]
    if c["name"].endswith("before90") and view != "asset":
        assert data == (prior / (view + "-after90.png")).read_bytes()
        checks.append("DIRECT90 byte-equal retained90 " + view)
    pngs.append({"name": c["name"], "sha256": c["sha256"]})
    costs.append({"name": c["name"], "allPasses": c["allPasses"], "memory": c["memory"]})
rejected = json.loads((root / "public/asset-trial-kit23/PROVENANCE.json").read_text())
rejected_files = [f for f in rejected["models"] if f["path"] in [
    "models/log.glb", "models/log_large.glb", "models/campfire_logs.glb"]]
for f in rejected_files:
    assert hashlib.sha256((root / "public/asset-trial-kit23" / f["path"]).read_bytes()).hexdigest() == f["sha256"]
provenance = {"trial": 91, "source": source, "sourceGeometryHashes": hashes,
              "sourceTriangles": 83128, "modules": 2, "addedResidentTriangles": 166256,
              "sharedGeometryBytes": 1974352, "textures": 3, "textureDimensions": [1024, 1024],
              "textureRgbaBytesWithFullMips": 16777212, "sourceFilesUnmodified": True,
              "transforms": "rigid native-scale terrain-normal/yaw/support seating only",
              "rejectedExistingSources": rejected_files,
              "rejection": "small stylized flat-color untextured Kenney logs/campfire, not suitable physical scanned litter",
              "rejectedLookup": "wooden_log_02 official API404; nonexistent candidate, no acquisition",
              "collision": "original unchanged; new logs passable inspection art",
              "defaultEnabled": False, "nativeGpuMeasured": False, "aestheticAcceptance": False}
(root / "public/woodland91/PROVENANCE.json").write_text(json.dumps(provenance, indent=2))
report = {"pass": True, "checks": checks, "sourceGeometryHashes": hashes,
          "originalPNGs": pngs, "costs": costs, "focusedLifecycleChecks": 16}
(out / "integrity91.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report))
