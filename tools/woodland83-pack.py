"""Losslessly pack original official geometry/PBR; restore original leaf alpha."""
from io import BytesIO
from pathlib import Path
import hashlib
import json
import struct
import sys
from PIL import Image

source, target = map(Path, sys.argv[1:])
target.mkdir(parents=True, exist_ok=True)
doc = json.loads((source / "island_tree_01_1k.gltf").read_text())
assert len(doc["buffers"]) == 1
geometry = (source / doc["buffers"][0]["uri"]).read_bytes()
binary = bytearray(geometry)
assert len(binary) == doc["buffers"][0]["byteLength"]
images = []
for image in doc["images"]:
    name = image.pop("uri")
    data = (source / name).read_bytes()
    if name.endswith("leaves_diff_1k.jpg"):
        color = Image.open(BytesIO(data)).convert("RGBA")
        alpha = Image.open(source / "textures/island_tree_01_leaves_alpha_1k.png").convert("L")
        assert color.size == alpha.size
        original_rgb = color.convert("RGB").tobytes()
        color.putalpha(alpha)
        assert color.convert("RGB").tobytes() == original_rgb
        assert color.getchannel("A").tobytes() == alpha.tobytes()
        blob = BytesIO()
        color.save(blob, format="PNG")
        data = blob.getvalue()
        image["mimeType"] = "image/png"
        images.append(dict(source=name,alphaRestored=True,width=color.width,height=color.height,
            alphaSHA256=hashlib.sha256(alpha.tobytes()).hexdigest(),rgbExact=True))
    while len(binary) % 4:
        binary.append(0)
    image["bufferView"] = len(doc["bufferViews"])
    doc["bufferViews"].append(dict(buffer=0,byteOffset=len(binary),byteLength=len(data)))
    binary.extend(data)
while len(binary) % 4:
    binary.append(0)
doc["buffers"] = [dict(byteLength=len(binary))]
raw = json.dumps(doc, separators=(",", ":")).encode()
raw += b" " * (-len(raw) % 4)
glb = struct.pack("<III", 0x46546C67, 2, 28+len(raw)+len(binary))
glb += struct.pack("<II", len(raw), 0x4E4F534A)+raw
glb += struct.pack("<II", len(binary), 0x004E4942)+binary
assert binary[:len(geometry)] == geometry
record = json.loads((source / "PROVENANCE.json").read_text())
record.update(derivative=dict(file="island_tree_01.glb",bytes=len(glb),
    sha256=hashlib.sha256(glb).hexdigest(),sourceGeometryBytes=len(geometry),
    sourceGeometrySHA256=hashlib.sha256(geometry).hexdigest(),sourceGeometryByteIdentical=True,
    positionsNormalsUVIndices="every original accessor and bufferView unchanged, original binary exact prefix",
    triangles=sum(doc["accessors"][p["indices"]]["count"]//3 for m in doc["meshes"] for p in m["primitives"]),
    leafAlpha=images, skins=len(doc.get("skins",[])),animations=len(doc.get("animations",[])),
    modifications="Only embed original local PBR images and restore same-resolution original leaf alpha; no mesh edits, decimation, recolor, UV or normal changes"))
(target / "island_tree_01.glb").write_bytes(glb)
(target / "PROVENANCE.json").write_text(json.dumps(record, indent=2))
print(json.dumps(record["derivative"], indent=2))
