import hashlib
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]).resolve()
sha = lambda data: hashlib.sha256(data).hexdigest()
source = root / "public/woodland92/bark_debris_01"
provenance = json.loads((source / "PROVENANCE.json").read_text())
for item in provenance["files"]:
    data = (source / item["file"]).read_bytes()
    assert len(data) == item["bytes"]
    assert sha(data) == item["sha256"]
    assert hashlib.md5(data).hexdigest() == item["md5"]

def attributes(folder, filename, mesh_index):
    model = json.loads((folder / filename).read_text())
    binary = (folder / model["buffers"][0]["uri"]).read_bytes()
    primitive = model["meshes"][mesh_index]["primitives"][0]
    names = {"POSITION": "position", "NORMAL": "normal", "TEXCOORD_0": "uv"}
    result = {}
    for name, index in {**primitive["attributes"], "index": primitive["indices"]}.items():
        accessor = model["accessors"][index]
        view = model["bufferViews"][accessor["bufferView"]]
        start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        assert not view.get("byteStride")
        result[names.get(name, name)] = sha(binary[start:start + view["byteLength"]])
    return result

expected = [
    attributes(root / "public/woodland91/dead_tree_trunk_02", "dead_tree_trunk_02_1k.gltf", 0),
    attributes(source, "bark_debris_01_1k.gltf", 0),
    attributes(source, "bark_debris_01_1k.gltf", 3),
]
lifecycle = json.loads((out / "lifecycle92/lifecycle.json").read_text())
assert lifecycle["pass"] and len(lifecycle["checks"]) == 16
assert lifecycle["owner"]["source"]["geometryHashes"] == expected
resources = json.loads((out / "resources92/resources.json").read_text())
assert resources["pass"] and not resources["liveAfterDispose"]
capture = json.loads((out / "final92/captures.json").read_text())
assert capture["pass"] and len(capture["checks"]) == 4
images = []
for entry in capture["captures"]:
    path = Path(entry["file"])
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) > 100000
    assert int.from_bytes(data[16:20], "big") == 1600
    assert int.from_bytes(data[20:24], "big") == 900
    images.append({"name": entry["name"], "sha256": sha(data), "bytes": len(data)})
    if entry["name"].endswith("before91"):
        assert data == (out / "direct92" / path.name).read_bytes()
assert (out / "lifecycle92/whole-final92.png").read_bytes() == (out / "final92/whole-after92.png").read_bytes()
report = {"pass": True, "sourceFilesVerified": len(provenance["files"]),
          "sourceGeometryHashes": expected, "originalPNGs": images,
          "allFourBaseline91PNGsExact": True, "finalLifecycleWholeExact": True,
          "lifecycleChecks": len(lifecycle["checks"]),
          "resourcePass": resources["pass"], "aestheticAcceptance": False,
          "leafHumusTransitionSolved": False, "releaseReady": False}
(out / "integrity92.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report))
