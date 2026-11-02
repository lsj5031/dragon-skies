"""Pack maintained-tool geometry with original materials and image bytes."""
import copy
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

original, generated, target = map(Path, sys.argv[1:])
target.mkdir(parents=True, exist_ok=True)
def read(path):
    raw=path.read_bytes()
    size=struct.unpack_from("<I",raw,12)[0]
    return json.loads(raw[20:20+size]),raw[28+size:]
src,sbin=read(original)
doc={k:copy.deepcopy(v) for k,v in src.items() if k not in
    ["buffers","bufferViews","accessors","meshes","nodes","scenes","images"]}
doc.update(bufferViews=[],accessors=[],meshes=[],nodes=[dict(mesh=0,name="IslandTree84-realtime")],
    scenes=[dict(nodes=[0])],scene=0)
binary=bytearray()
def block(data,target_kind=None):
    binary.extend(b"\0"*(-len(binary)%4))
    index=len(doc["bufferViews"])
    view=dict(buffer=0,byteOffset=len(binary),byteLength=len(data))
    if target_kind: view["target"]=target_kind
    doc["bufferViews"].append(view)
    binary.extend(data)
    return index
def accessor(source,buf,index):
    a=copy.deepcopy(source["accessors"][index])
    v=source["bufferViews"][a["bufferView"]]
    a["bufferView"]=block(buf[v.get("byteOffset",0):v.get("byteOffset",0)+v["byteLength"]],v.get("target"))
    if "byteStride" in v: doc["bufferViews"][a["bufferView"]]["byteStride"]=v["byteStride"]
    doc["accessors"].append(a)
    return len(doc["accessors"])-1
primitives=[]
for material in range(3):
    d,b= (src,sbin) if material==0 else read(generated/("leaves.glb" if material==1 else "branches.glb"))
    p=src["meshes"][0]["primitives"][0] if material==0 else d["meshes"][0]["primitives"][0]
    assert all(k in p["attributes"] for k in ["POSITION","NORMAL","TEXCOORD_0"])
    primitives.append(dict(attributes={k:accessor(d,b,a) for k,a in p["attributes"].items()},
        indices=accessor(d,b,p["indices"]),material=material))
doc["meshes"]=[dict(name="Complete simplified Island Tree",primitives=primitives)]
doc["images"]=[]
for image in src["images"]:
    v=src["bufferViews"][image["bufferView"]]
    doc["images"].append({**image,"bufferView":block(sbin[v.get("byteOffset",0):v.get("byteOffset",0)+v["byteLength"]])})
binary.extend(b"\0"*(-len(binary)%4))
doc["buffers"]=[dict(byteLength=len(binary))]
header=json.dumps(doc,separators=(",",":")).encode()
header+=b" "*(-len(header)%4)
data=struct.pack("<III",0x46546c67,2,28+len(header)+len(binary))
data+=struct.pack("<II",len(header),0x4e4f534a)+header
data+=struct.pack("<II",len(binary),0x004e4942)+binary
triangles=sum(doc["accessors"][p["indices"]]["count"]//3 for p in primitives)
assert triangles<=200000,triangles
record=json.loads((original.parent/"PROVENANCE.json").read_text())
record["derivative84"]=dict(file="island_tree_realtime.glb",bytes=len(data),
    sha256=hashlib.sha256(data).hexdigest(),triangles=triangles,
    rootTriangles=34787,sourceSHA256=hashlib.sha256(original.read_bytes()).hexdigest(),
    originalRootPrimitiveExact=True,originalPBRMaterialAndImageBytesExact=True,
    tool=json.loads((generated/"decimation.json").read_text()),
    policy="Complete 3-material tree; original root geometry intact; installed Blender collapse simplification of branches/leaves, no custom decimator; no texture/material/recolor changes")
(target/"island_tree_realtime.glb").write_bytes(data)
(target/"PROVENANCE.json").write_text(json.dumps(record,indent=2))
print(json.dumps(record["derivative84"],indent=2))
