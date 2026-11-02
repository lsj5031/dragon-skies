"""Installed Blender collapse decimation, never a custom simplifier."""
import bpy
import json
import math
import sys
from pathlib import Path
from mathutils.bvhtree import BVHTree

source, out = map(Path, sys.argv[sys.argv.index("--")+1:])
out.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(source))
meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
assert len(meshes)==1
o=meshes[0]
bpy.context.view_layer.objects.active=o
o.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.separate(type="MATERIAL")
bpy.ops.object.mode_set(mode="OBJECT")
records=[]
for o in [o for o in bpy.context.scene.objects if o.type=="MESH"]:
    material=o.data.materials[0].name
    o.data.calc_loop_triangles()
    before=len(o.data.loop_triangles)
    record=dict(material=material,sourceTriangles=before,sourceVertices=len(o.data.vertices))
    if material=="island_tree_01":
        record["policy"]="original root primitive retained byte-identical by packer"
        records.append(record)
        continue
    original=o.data.copy()
    original.calc_loop_triangles()
    bvh=BVHTree.FromPolygons([v.co for v in original.vertices],
        [tuple(t.vertices) for t in original.loop_triangles],all_triangles=True)
    target=110000 if "leaves" in material else 50000
    bpy.context.view_layer.objects.active=o
    for obj in bpy.context.selected_objects: obj.select_set(False)
    o.select_set(True)
    mod=o.modifiers.new("Installed Blender realtime collapse","DECIMATE")
    mod.decimate_type="COLLAPSE"
    mod.ratio=target/before
    mod.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    o.data.calc_loop_triangles()
    assert o.data.uv_layers
    distances=[]
    for v in list(o.data.vertices)[::max(1,len(o.data.vertices)//2000)]:
        near=bvh.find_nearest(v.co)
        if near: distances.append(near[3])
    uv=o.data.uv_layers.active
    assert all(math.isfinite(float(c)) for d in uv.data for c in d.uv)
    assert all(math.isfinite(float(c)) for n in o.data.corner_normals for c in n.vector)
    record.update(targetTriangles=target,triangles=len(o.data.loop_triangles),
        vertices=len(o.data.vertices),uvCorners=len(uv.data),
        sampledSurfaceDistanceMax=max(distances),sampledSurfaceDistanceMean=sum(distances)/len(distances),
        modifier="Blender5.2.3 Decimate COLLAPSE; triangulated; original corner data interpolated")
    name="leaves" if "leaves" in material else "branches"
    bpy.ops.export_scene.gltf(filepath=str(out/(name+".glb")),export_format="GLB",
        use_selection=True,export_animations=False,export_materials="NONE",
        export_texcoords=True,export_normals=True,export_yup=True,export_apply=False)
    records.append(record)
(out/"decimation.json").write_text(json.dumps(dict(tool=bpy.app.version_string,
    originalSource=str(source),records=records),indent=2))
print(json.dumps(records),flush=True)
