import bpy,hashlib,json,struct,sys,math
from collections import defaultdict
from pathlib import Path

folder=Path(sys.argv[sys.argv.index("--")+1]).resolve()
data=(folder/"searsia_lucida_author_LOD2.glb").read_bytes()
size=struct.unpack_from("<I",data,12)[0];gltf=json.loads(data[20:20+size]);binary=data[28+size:]
def accessor(index):
    a=gltf["accessors"][index];v=gltf["bufferViews"][a["bufferView"]]
    code,width={5123:("H",2),5125:("I",4),5126:("f",4)}[a["componentType"]]
    count={"SCALAR":1,"VEC2":2,"VEC3":3}[a["type"]];start=v.get("byteOffset",0)+a.get("byteOffset",0)
    stride=v.get("byteStride",width*count)
    return [struct.unpack_from("<"+code*count,binary,start+i*stride) for i in range(a["count"])]
def canonical(triangles):
    def corner(p):return struct.pack("<fff",*(0.0 if x==0 else x for x in p))
    return hashlib.sha256(b"".join(sorted(b"".join(sorted(corner(p) for p in triangle)) for triangle in triangles))).hexdigest()
records={}
for node in gltf["nodes"]:
    if "mesh" not in node:continue
    source=bpy.data.objects[node["name"]];source.data.calc_loop_triangles();by_material=defaultdict(list)
    for tri in source.data.loop_triangles:
        points=[source.data.vertices[i].co for i in tri.vertices]
        by_material[tri.material_index].append([(p.x,p.z,-p.y) for p in points])
    source_parts={canonical(triangles):{"material":source.material_slots[slot].material.name,"triangles":len(triangles)} for slot,triangles in by_material.items()}
    parts=[]
    for primitive in gltf["meshes"][node["mesh"]]["primitives"]:
        positions=accessor(primitive["attributes"]["POSITION"]);indices=[i[0] for i in accessor(primitive["indices"])]
        triangles=[[positions[i] for i in indices[j:j+3]] for j in range(0,len(indices),3)]
        digest=canonical(triangles);assert digest in source_parts,(node["name"],digest,list(source_parts))
        source_part=source_parts[digest];assert len(triangles)==source_part["triangles"]
        area=0.0
        for a,b,c in triangles:
            u=[b[i]-a[i] for i in range(3)];v=[c[i]-a[i] for i in range(3)]
            cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
            area+=math.sqrt(sum(x*x for x in cross))*.5
        parts.append({**source_part,"sourceTrianglePositionSHA256":digest,"exportTrianglePositionSHA256":digest,"surfaceAreaSquareMeters":area})
    records[node["name"]]={"primitives":parts}
alpha=bpy.data.images.load(str(folder/"textures/searsia_lucida_alpha_1k.png"),check_existing=False)
pixels=list(alpha.pixels);coverage=sum(pixels[i] for i in range(1,len(pixels),4))/(len(pixels)//4)
report={"sourceBlendSHA256":hashlib.sha256((folder/"searsia_lucida_1k.blend").read_bytes()).hexdigest(),
 "geometryGLBSHA256":hashlib.sha256(data).hexdigest(),"method":"Per-material canonical triangle-position multiset equals unchanged author LOD2 Blender source after glTF Y-up conversion; no inferred primitive ordering",
 "variants":records,"wholeAtlasMeanAlpha":coverage,
 "alphaLimitation":"Whole shared atlas mean alpha is not screen overdraw or foliage-only occupancy; double-sided alphaHash foliage and shadow depth still incur fragment work; nativeGPU/FPS unmeasured"}
(folder/"MATERIALS.json").write_text(json.dumps(report,indent=2));print(json.dumps({"pass":True,"variants":len(records),"wholeAtlasMeanAlpha":coverage,"materials":{k:[p["material"] for p in v["primitives"]] for k,v in records.items()}}))
