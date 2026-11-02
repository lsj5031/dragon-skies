"""Restore source leaf topology; pack only maintained-Blender woody branch LOD."""
import copy
import hashlib
import json
import struct
import sys
from pathlib import Path

original, prior, target = map(Path, sys.argv[1:])
target.mkdir(parents=True, exist_ok=True)
def read(path):
    raw=path.read_bytes()
    n=struct.unpack_from("<I",raw,12)[0]
    return json.loads(raw[20:20+n]),raw[28+n:]
src,sbin=read(original)
old,obin=read(prior)
doc={k:copy.deepcopy(v) for k,v in src.items() if k not in
    ["buffers","bufferViews","accessors","meshes","nodes","scenes","images"]}
doc.update(bufferViews=[],accessors=[],meshes=[],nodes=[dict(mesh=0,name="IslandTree85-original-leaves")],
    scenes=[dict(nodes=[0])],scene=0)
binary=bytearray()
def block(data,target_kind=None):
    binary.extend(b"\0"*(-len(binary)%4))
    index=len(doc["bufferViews"])
    view=dict(buffer=0,byteOffset=len(binary),byteLength=len(data))
    if target_kind:view["target"]=target_kind
    doc["bufferViews"].append(view)
    binary.extend(data)
    return index
def accessor(source,buf,index):
    a=copy.deepcopy(source["accessors"][index])
    v=source["bufferViews"][a["bufferView"]]
    a["bufferView"]=block(buf[v.get("byteOffset",0):v.get("byteOffset",0)+v["byteLength"]],v.get("target"))
    if "byteStride" in v:doc["bufferViews"][a["bufferView"]]["byteStride"]=v["byteStride"]
    doc["accessors"].append(a)
    return len(doc["accessors"])-1
primitives=[]
for material in range(3):
    d,b=(src,sbin) if material<2 else (old,obin)
    p=d["meshes"][0]["primitives"][material]
    assert p["material"]==material
    primitives.append(dict(attributes={k:accessor(d,b,a) for k,a in p["attributes"].items()},
        indices=accessor(d,b,p["indices"]),material=material))
doc["meshes"]=[dict(name="Source root and leaf topology; Blender woody branches",primitives=primitives)]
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
counts=[doc["accessors"][p["indices"]]["count"]//3 for p in primitives]
assert counts==[34787,1060032,50000],counts
record=json.loads((original.parent/"PROVENANCE.json").read_text())
tool=json.loads((prior.parent/"PROVENANCE.json").read_text())["derivative84"]["tool"]
record["derivative85"]=dict(file="island_tree_original_leaves.glb",bytes=len(data),
    sha256=hashlib.sha256(data).hexdigest(),triangles=sum(counts),primitiveTriangles=counts,
    sourceSHA256=hashlib.sha256(original.read_bytes()).hexdigest(),
    branchDerivativeSHA256=hashlib.sha256(prior.read_bytes()).hexdigest(),
    originalRootAndLeafPrimitivesExact=True,originalPBRMaterialAndImageBytesExact=True,
    branchTool={**tool,"records":[r for r in tool["records"] if "branches" in r["material"]]},
    policy="Original source leaf alpha topology and root unchanged, no triangle cap. Only woody branches from maintained Blender84 collapse. No custom decimator, materials, textures, normals or UV edits to source leaves/root.")
(target/"island_tree_original_leaves.glb").write_bytes(data)
(target/"PROVENANCE.json").write_text(json.dumps(record,indent=2)+"\n")
print(json.dumps(record["derivative85"],indent=2))
