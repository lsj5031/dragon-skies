"""Export the complete supplier B LOD1, never decimate or invent UVs."""
import bpy
import hashlib
import json
from pathlib import Path
import sys
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
evidence, target = map(Path, args[:2])
target.mkdir(parents=True, exist_ok=True)
o = bpy.data.objects["fir_tree_01_b_LOD1"]
mesh = o.data
attr = mesh.attributes["UVMap"]
assert attr.domain == "CORNER" and attr.data_type == "FLOAT_VECTOR"
uvs = [(v.vector.x, v.vector.y) for v in attr.data]
mesh.attributes.remove(attr)
uv = mesh.uv_layers.new(name="UVMap")
for dst, source in zip(uv.data, uvs):
    dst.uv = source
assert all(tuple(v.uv) == s for v, s in zip(uv.data, uvs))
mesh.calc_loop_triangles()
counts = {}
for t in mesh.loop_triangles:
    name = mesh.materials[t.material_index].name
    counts[name] = counts.get(name, 0) + 1
record = dict(object=o.name, triangles=counts, total=sum(counts.values()),
              uvLoops=len(uvs), uvSHA256=hashlib.sha256(
                  json.dumps(uvs).encode()).hexdigest(),
              policy="Complete author LOD1. Exact corner UV attribute converted to UV layer, no simplification.")
# Only render the authored tree. Keep the source shader graph for this reference.
for obj in bpy.data.objects:
    obj.hide_render = obj != o
o.hide_render = False
o.location = (0, 0, 0)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 8
scene.render.resolution_x, scene.render.resolution_y = 1600, 900
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.world = bpy.data.worlds.new("Source reference neutral environment")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.55, .65, .8, 1)
scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .6
light = bpy.data.lights.new("Reference area", "AREA")
light.energy, light.size = 2000, 10
lamp = bpy.data.objects.new("Reference area", light)
scene.collection.objects.link(lamp)
lamp.location = (6, -8, 14)
lamp.rotation_euler = (Vector((0, 0, 7)) - lamp.location).to_track_quat("-Z", "Y").to_euler()
camera = bpy.data.objects.new("Source reference camera", bpy.data.cameras.new("Reference camera"))
scene.collection.objects.link(camera)
camera.location = (17, -24, 11)
camera.rotation_euler = (Vector((0, 0, 7)) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.type, camera.data.ortho_scale = "ORTHO", 28
scene.camera = camera
scene.render.filepath = str(evidence / "original-author-reference-whole.png")
bpy.ops.render.render(write_still=True)
if "--reference-only" in args:
    raise SystemExit(0)
# Portable PBR correspondence, not an attempted reproduction of Blender's
# noise/translucency/mixed-bark shader. Exact source maps and material names.
for material in mesh.materials:
    stem = "fir_tree_01_trunk_b" if "trunk" in material.name else (
        "fir_tree_01_twig" if "twig" in material.name else "fir_tree_01_bark")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    links = material.node_tree.links
    links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
    for suffix, socket in [("diff", "Base Color"), ("rough", "Roughness"), ("nor_gl", "Normal"),
                           *([("alpha", "Alpha")] if "twig" in material.name else [])]:
        image = bpy.data.images.load(str(evidence / "textures" / f"{stem}_{suffix}_1k.png"), check_existing=True)
        image.colorspace_settings.name = "sRGB" if suffix == "diff" else "Non-Color"
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image
        if suffix == "nor_gl":
            normal = nodes.new("ShaderNodeNormalMap")
            links.new(tex.outputs["Color"], normal.inputs["Color"])
            links.new(normal.outputs["Normal"], bsdf.inputs[socket])
        else:
            links.new(tex.outputs["Color"], bsdf.inputs[socket])
    material.surface_render_method = "DITHERED"
    material.use_backface_culling = False
for obj in bpy.context.selected_objects:
    obj.select_set(False)
for collection in o.users_collection:
    collection.hide_viewport = collection.hide_render = False
o.hide_set(False)
o.select_set(True)
bpy.context.view_layer.objects.active = o
bpy.ops.export_scene.gltf(filepath=str(target / "fir_b_author_lod1.glb"),
    export_format="GLB", use_selection=True, export_apply=False,
    export_animations=False, export_yup=True, export_materials="EXPORT",
    export_texcoords=True, export_normals=True)
data = (target / "fir_b_author_lod1.glb").read_bytes()
record.update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
    adaptation="Original named PNG diffuse/roughness/normal and twig alpha exported as portable PBR. Blender procedural hue/noise, translucency and mixed trunk shader are not reproduced.")
(target / "correspondence.json").write_text(json.dumps(record, indent=2))
print(json.dumps(record))
