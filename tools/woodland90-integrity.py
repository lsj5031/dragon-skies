"""Focused source, costs, original PNG and DIRECT89 preservation checks."""
from pathlib import Path
import hashlib
import json
import struct
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
source_dir = root / "public/forestasset63/fern_02"
source = json.loads((source_dir / "PROVENANCE.json").read_text())
assert source["license"] == "CC0-1.0"
files = []
for f in source["files"]:
    assert sha(source_dir / f["file"]) == f["sha256"]
    files.append({"file": f["file"], "sha256": f["sha256"], "bytes": f["bytes"]})
gltf = json.loads((source_dir / "fern_02_1k.gltf").read_text())
counts = []
sizes = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
widths = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
for m in gltf["meshes"]:
    counts.append(sum(gltf["accessors"][p["indices"]]["count"] // 3 for p in m["primitives"]))
accessor_bytes = sum(a["count"] * sizes[a["componentType"]] * widths[a["type"]] for a in gltf["accessors"])
receipt = json.loads((out / "direct90/captures.json").read_text())
assert receipt["pass"] and len(receipt["captures"]) == 8
prior = out.parents[1] / "parent-20261102-2038/B/final89"
checks, pngs = [], []
for c in receipt["captures"]:
    p = Path(c["file"])
    assert struct.unpack_from(">II", p.read_bytes(), 16) == (1600, 900)
    assert sha(p) == c["sha256"]
    view = c["name"].split("-")[0]
    if c["name"].endswith("before89") and view != "boundary":
        assert p.read_bytes() == (prior / (view + "-after89.png")).read_bytes()
        checks.append("DIRECT89 byte-equal retained89 " + view)
    pngs.append({"file": p.name, "sha256": sha(p)})
for view in ["whole", "ground", "root", "boundary"]:
    a, b = [c for c in receipt["captures"] if c["name"].startswith(view + "-")]
    assert a["allPasses"]["calls"] == b["allPasses"]["calls"]
    assert a["allPasses"]["triangles"] == b["allPasses"]["triangles"]
    assert a["memory"] == b["memory"]
life = json.loads((out / "lifecycle90/lifecycle.json").read_text())
assert life["pass"] and len(life["checks"]) == 16
rejected = json.loads((root / "public/asset-trial-kit23/PROVENANCE.json").read_text())
rejected_files = [f for f in rejected["models"] if f["path"] in [
    "models/grass.glb", "models/grass_large.glb", "models/grass_leafs.glb", "models/grass_leafsLarge.glb"]]
for f in rejected_files:
    assert sha(root / "public/asset-trial-kit23" / f["path"]) == f["sha256"]
provenance = {
    "trial": 90, "source": source, "verifiedSourceFiles": files,
    "acquisition": "none; existing authored CC0 Fern02, honestly ferns not grass",
    "rejectedExistingGrass": rejected_files,
    "rejection": "stylized14–25cm solid cyan-green shapes, no source PBR maps; not suitable for scanned fern/fir slice",
    "policy": "translate144existing plants; retain48instanced+48near; exact source geometry/maps/yaw/scale;89terrain/88shadows unchanged",
    "sourceVariantTriangles": counts, "sourceAccessorBytes": accessor_bytes,
    "sourceBinaryBytes": (source_dir / "fern_02.bin").stat().st_size,
    "existing192InstanceMatrixBytes": 192 * 64, "addedGeometryTextureInstanceBytes": 0,
    "addedTriangles": 0, "addedDrawCalls": 0, "totalResidentTriangles": 12387032,
    "nativeGpuMeasured": False, "defaultEnabled": False, "aestheticAcceptance": False}
target = root / "public/woodland90"
target.mkdir(exist_ok=True)
(target / "PROVENANCE.json").write_text(json.dumps(provenance, indent=2))
report = {"pass": True, "checks": checks, "verifiedSourceFiles": files, "originalPNGs": pngs,
          "focusedLifecycleChecks": 16, "sourceVariantTriangles": counts, "sourceAccessorBytes": accessor_bytes}
(out / "integrity90.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report))
