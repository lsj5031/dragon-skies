"""Read the acquired Blender 2.76 DNA, export only its actual rest mesh/UV.

No Blender installation, code execution from the file, invented rig or actions.
This deliberately does NOT evaluate modifiers or export animation.
"""
import hashlib
import json
import math
from pathlib import Path
import re
import struct

ROOT = Path(__file__).resolve().parents[1] / "public/dragontrial62"
source = ROOT / "guiea-dragon.blend"
raw = source.read_bytes()
assert raw[:12] == b"BLENDER-v276", "Only inspected little-endian 64-bit 2.76 format"
blocks = []
offset = 12
while offset < len(raw):
    code, size, address, dna, count = struct.unpack_from("<4sIQII", raw, offset)
    offset += 24
    blocks.append((code, address, dna, count, raw[offset:offset + size]))
    offset += size
    if code == b"ENDB":
        break
d = next(b[4] for b in blocks if b[0] == b"DNA1")
offset = 4


def tag(value):
    global offset
    assert d[offset:offset + 4] == value
    offset += 4


def integer():
    global offset
    value = struct.unpack_from("<I", d, offset)[0]
    offset += 4
    return value


def strings():
    global offset
    result = []
    for _ in range(integer()):
        end = d.index(0, offset)
        result.append(d[offset:end].decode())
        offset = end + 1
    offset = (offset + 3) & ~3
    return result


tag(b"NAME")
names = strings()
tag(b"TYPE")
types = strings()
tag(b"TLEN")
lengths = struct.unpack_from("<" + "H" * len(types), d, offset)
offset = (offset + 2 * len(types) + 3) & ~3
tag(b"STRC")
schemas = []
for _ in range(integer()):
    kind, count = struct.unpack_from("<HH", d, offset)
    offset += 4
    fields, position = {}, 0
    for _ in range(count):
        t, n = struct.unpack_from("<HH", d, offset)
        offset += 4
        name = names[n]
        fields[name] = position
        number = math.prod(map(int, re.findall(r"\[(\d+)\]", name)))
        position += (8 if "*" in name else lengths[t]) * number
    assert position == lengths[kind], (types[kind], position, lengths[kind])
    schemas.append((types[kind], fields))


def pointed(address):
    for _, start, _, _, data in blocks:
        if start <= address < start + len(data):
            return data[address - start:]
    raise ValueError(f"Unresolved pointer {address}")


mesh = next(b for b in blocks if schemas[b[2]][0] == "Mesh")
fields = schemas[mesh[2]][1]


def field(name, fmt):
    return struct.unpack_from("<" + fmt, mesh[4], fields[name])[0]


verts = pointed(field("*mvert", "Q"))
polys = pointed(field("*mpoly", "Q"))
loops = pointed(field("*mloop", "Q"))
uvs = pointed(field("*mloopuv", "Q"))
positions, normals, uv, indices = [], [], [], []
for i in range(field("totloop", "i")):
    vertex = struct.unpack_from("<i", loops, i * 8)[0]
    assert 0 <= vertex < field("totvert", "i")
    x, y, z = struct.unpack_from("<3f", verts, vertex * 20)
    nx, ny, nz = struct.unpack_from("<3h", verts, vertex * 20 + 12)
    # Blender Z-up to glTF/Three Y-up, proper rotation, no reflection.
    positions.extend([x, z, -y])
    normals.extend([nx / 32767, nz / 32767, -ny / 32767])
    u, v = struct.unpack_from("<2f", uvs, i * 12)
    uv.extend([u, v])
for i in range(field("totpoly", "i")):
    start, count = struct.unpack_from("<2i", polys, i * 12)
    assert count in (3, 4), "Do not silently fan-triangulate arbitrary polygons"
    for j in range(1, count - 1):
        indices.extend([start, start + j, start + j + 1])
result = {
    "source": "guiea-dragon.blend", "sourceSha256": hashlib.sha256(raw).hexdigest(),
    "presentation": "Actual source rest mesh, unevaluated modifiers, no skin/actions exported",
    "sourceVertices": field("totvert", "i"), "sourcePolygons": field("totpoly", "i"),
    "triangles": len(indices) // 3, "positions": positions, "normals": normals,
    "uv": uv, "indices": indices,
    "changes": "Z-up to Y-up rotation; UV seam expansion; triangle/quad triangulation only",
}
(ROOT / "guiea-rest.json").write_text(json.dumps(result, separators=(",", ":")))
print(json.dumps({k: v for k, v in result.items() if k not in ("positions", "normals", "uv", "indices")}, indent=2))
