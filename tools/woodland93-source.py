"""Extract six complete connected leaf surfaces, preserving original attribute bytes."""
import collections
import copy
import hashlib
import json
import struct
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root / "public/woodland87/tree_small_02.glb"
raw = source.read_bytes()
sha = lambda b: hashlib.sha256(b).hexdigest()
assert sha(raw) == "352322cfe7d73a024e8b121848a7e974697a47a6dac89ff6e0742ba9912d4184"
size = struct.unpack_from("<I", raw, 12)[0]
j = json.loads(raw[20:20+size])
offset = 20+size
binary = raw[offset+8:offset+8+struct.unpack_from("<I", raw, offset)[0]]
primitive = j["meshes"][0]["primitives"][1]

def accessor(i):
    a = j["accessors"][i]
    view = j["bufferViews"][a["bufferView"]]
    start = view.get("byteOffset", 0)+a.get("byteOffset", 0)
    width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]*{5123: 2, 5125: 4, 5126: 4}[a["componentType"]]
    assert not view.get("byteStride")
    return binary[start:start+a["count"]*width], width

positions = list(struct.iter_unpack("<fff", accessor(5)[0]))
indices = [v[0] for v in struct.iter_unpack("<I", accessor(9)[0])]
parents = list(range(len(positions)))
def find(i):
    while parents[i] != i:
        parents[i] = parents[parents[i]]
        i = parents[i]
    return i
for k in range(0, len(indices), 3):
    r = find(indices[k])
    for v in indices[k+1:k+3]:
        q = find(v)
        if r != q:
            parents[q] = r
groups = collections.defaultdict(list)
for k in range(0, len(indices), 3):
    groups[find(indices[k])].append(k)
chosen = [(key, triangles) for key, triangles in groups.items() if len(triangles) == 170][:6]
assert len(chosen) == 6
out = root / "public/woodland93/native-leaves"
out.mkdir(parents=True, exist_ok=True)
g = {"asset": {"version": "2.0", "generator": "woodland93 exact-source component extraction"},
     "scene": 0, "scenes": [{"nodes": list(range(6))}], "nodes": [], "meshes": [],
     "materials": [copy.deepcopy(j["materials"][1])], "textures": [], "images": [],
     "accessors": [], "bufferViews": [], "buffers": []}
material = g["materials"][0]
references = [material["normalTexture"], material["pbrMetallicRoughness"]["baseColorTexture"],
              material["pbrMetallicRoughness"]["metallicRoughnessTexture"]]
files = []
for i, reference in enumerate(references):
    texture = copy.deepcopy(j["textures"][reference["index"]])
    image = j["images"][texture["source"]]
    view = j["bufferViews"][image["bufferView"]]
    start = view.get("byteOffset", 0)
    data = binary[start:start+view["byteLength"]]
    name = ["normal", "diffuse", "arm"][i]+(".png" if image["mimeType"] == "image/png" else ".jpg")
    (out/name).write_bytes(data)
    files.append({"file": name, "bytes": len(data), "sha256": sha(data), "sourceImage": texture["source"]})
    reference["index"] = i
    texture["source"] = i
    texture.pop("sampler", None)
    g["textures"].append(texture)
    g["images"].append({"uri": name})
payload = bytearray()
records = []
def append(data, template):
    while len(payload) % 4:
        payload.append(0)
    view = len(g["bufferViews"])
    g["bufferViews"].append({"buffer": 0, "byteOffset": len(payload), "byteLength": len(data)})
    payload.extend(data)
    a = copy.deepcopy(template)
    a["bufferView"] = view
    a.pop("byteOffset", None)
    result = len(g["accessors"])
    g["accessors"].append(a)
    return result
for number, (component, triangles) in enumerate(chosen):
    source_indices = [i for k in triangles for i in indices[k:k+3]]
    vertices = list(dict.fromkeys(source_indices))
    remap = {v: i for i, v in enumerate(vertices)}
    attributes = {}
    hashes = {}
    for name, ai in primitive["attributes"].items():
        data, width = accessor(ai)
        selected = b"".join(data[v*width:(v+1)*width] for v in vertices)
        a = copy.deepcopy(j["accessors"][ai])
        a["count"] = len(vertices)
        a.pop("min", None); a.pop("max", None)
        attributes[name] = append(selected, a)
        hashes[name] = sha(selected)
    idx = struct.pack("<"+"H"*len(source_indices), *(remap[v] for v in source_indices))
    ix = append(idx, {"componentType": 5123, "count": len(source_indices), "type": "SCALAR"})
    g["meshes"].append({"name": "native-leaf-"+str(number), "primitives": [{"attributes": attributes, "indices": ix, "material": 0}]})
    p = [positions[v] for v in vertices]
    lower = [min(v[c] for v in p) for c in range(3)]
    upper = [max(v[c] for v in p) for c in range(3)]
    normal_data = accessor(6)[0]
    normals = [struct.unpack_from("<fff", normal_data, v*12) for v in vertices]
    normal = [sum(v[c] for v in normals) for c in range(3)]
    length = sum(v*v for v in normal)**.5
    assert length > .001
    record = {"sourceComponent": component, "sourceTriangleOffsets": triangles, "sourceVertexIndices": vertices,
              "triangles": 170, "center": [(a+b)/2 for a,b in zip(lower,upper)],
              "normal": [v/length for v in normal], "bounds": [lower,upper], "attributeHashes": hashes,
              "indexHash": sha(idx)}
    records.append(record)
    g["nodes"].append({"mesh": number, "name": "native-leaf-"+str(number)})
g["buffers"] = [{"uri": "leaves.bin", "byteLength": len(payload)}]
(out/"leaves.bin").write_bytes(payload)
files.append({"file": "leaves.bin", "bytes": len(payload), "sha256": sha(payload)})
(out/"leaves.gltf").write_text(json.dumps(g, separators=(",", ":")))
files.append({"file": "leaves.gltf", "bytes": (out/"leaves.gltf").stat().st_size, "sha256": sha((out/"leaves.gltf").read_bytes())})
provenance = {"asset": "Tree Small02 six intact connected leaf surfaces", "author": "Rico Cilliers",
              "source": "https://polyhaven.com/a/tree_small_02", "license": "CC0-1.0",
              "licenseURL": "https://polyhaven.com/license", "sourceFile": "/woodland87/tree_small_02.glb",
              "sourceSHA256": sha(raw), "sourceBytes": len(raw), "files": files, "leaves": records,
              "modification": "Select six complete connected170triangle leaf surfaces; exact original POSITION/NORMAL/UV0/UV1 bytes; index remap only; original embedded PBR images/material; no warp, tint, scale or decimation",
              "scope": "fresh native green leaves, not dead humus; bounded small patch only"}
(out/"PROVENANCE.json").write_text(json.dumps(provenance, indent=2))
print(json.dumps({"pass": True, "variants": 6, "trianglesPerLeaf": 170, "geometryBytes": len(payload),
                  "files": files, "centers": [v["center"] for v in records]}))
