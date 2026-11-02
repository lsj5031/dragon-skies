import hashlib
import json
import struct
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]).resolve()
folder = root / "public/woodland93/native-leaves"
provenance = json.loads((folder/"PROVENANCE.json").read_text())
sha = lambda b: hashlib.sha256(b).hexdigest()
original = (root/"public/woodland87/tree_small_02.glb").read_bytes()
assert sha(original) == provenance["sourceSHA256"]
length = struct.unpack_from("<I", original, 12)[0]
native = json.loads(original[20:20+length])
offset = 20+length
blob = original[offset+8:offset+8+struct.unpack_from("<I", original, offset)[0]]
for item in provenance["files"]:
    data = (folder/item["file"]).read_bytes()
    assert len(data) == item["bytes"] and sha(data) == item["sha256"]
    if "sourceImage" in item:
        view = native["bufferViews"][native["images"][item["sourceImage"]]["bufferView"]]
        start = view.get("byteOffset", 0)
        assert data == blob[start:start+view["byteLength"]]
model = json.loads((folder/"leaves.gltf").read_text())
binary = (folder/"leaves.bin").read_bytes()
expected = []
names = {"POSITION": "position", "NORMAL": "normal", "TEXCOORD_0": "uv", "TEXCOORD_1": "uv1"}
for mesh, record in zip(model["meshes"], provenance["leaves"]):
    primitive = mesh["primitives"][0]
    hashes = {}
    for name, index in primitive["attributes"].items():
        a = model["accessors"][index];view = model["bufferViews"][a["bufferView"]]
        start = view.get("byteOffset", 0);selected = binary[start:start+view["byteLength"]]
        original_accessor = native["accessors"][native["meshes"][0]["primitives"][1]["attributes"][name]]
        original_view = native["bufferViews"][original_accessor["bufferView"]]
        original_start = original_view.get("byteOffset", 0)+original_accessor.get("byteOffset", 0)
        width = 12 if original_accessor["type"] == "VEC3" else 8
        reference = b"".join(blob[original_start+i*width:original_start+(i+1)*width] for i in record["sourceVertexIndices"])
        assert selected == reference
        hashes[names[name]] = sha(selected)
    index = model["accessors"][primitive["indices"]]
    view = model["bufferViews"][index["bufferView"]];start = view.get("byteOffset", 0)
    hashes["index"] = sha(binary[start:start+view["byteLength"]])
    assert hashes["index"] == record["indexHash"]
    source_index = native["accessors"][native["meshes"][0]["primitives"][1]["indices"]]
    source_view = native["bufferViews"][source_index["bufferView"]]
    source_start = source_view.get("byteOffset", 0)+source_index.get("byteOffset", 0)
    remap = {value:i for i,value in enumerate(record["sourceVertexIndices"])}
    reference_indices = [remap[value] for offset in record["sourceTriangleOffsets"]
                         for value in struct.unpack_from("<III",blob,source_start+offset*4)]
    assert binary[start:start+view["byteLength"]] == struct.pack("<"+"H"*len(reference_indices),*reference_indices)
    expected.append(hashes)
lifecycle = json.loads((out/"lifecycle93/lifecycle.json").read_text())
assert lifecycle["pass"] and len(lifecycle["checks"]) == 16
assert lifecycle["owner"]["source"]["geometryHashes"][1:] == expected
resources = json.loads((out/"resources93/resources.json").read_text())
assert resources["pass"] and not resources["liveAfterDispose"]
capture = json.loads((out/"direct93/captures.json").read_text())
assert capture["pass"] and len(capture["checks"]) == 3 and len(capture["captures"]) == 6
pngs = []
old = out.parents[1]/"parent-20261102-2208/B/final92"
for entry in capture["captures"]:
    path = Path(entry["file"]);data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n" and len(data)>100000
    assert int.from_bytes(data[16:20],"big") == 1600 and int.from_bytes(data[20:24],"big") == 900
    if entry["name"].endswith("before92"):
        before = old/(path.name.replace("before92","after92"))
        assert data == before.read_bytes()
    pngs.append({"name":entry["name"],"sha256":sha(data)})
assert (out/"lifecycle93/whole-final93.png").read_bytes() == (out/"direct93/whole-after93.png").read_bytes()
report = {"pass":True,"sourceVertexAttributeBytesExact":True,"sourceImageBytesExact":True,
          "runtimeGeometryHashes":expected,"sourceImages":3,"variants":6,"lifecycleChecks":16,
          "originalPNGs":pngs,"threeBaseline92PNGsExact":True,"finalLifecycleWholeExact":True,
          "resourcePass":True,"leafKind":"fresh green native leaves, not dead humus",
          "aestheticAcceptance":False,"releaseReady":False}
(out/"integrity93.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report))
