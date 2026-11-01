"""Round-trip proof against the original author mesh and alpha, in Blender."""
import bpy
from collections import Counter
import hashlib
import json
import numpy as np
from pathlib import Path
import sys

evidence, asset = map(Path, sys.argv[sys.argv.index("--") + 1:])
source = bpy.data.objects["fir_tree_01_b_LOD1"]
source.location = (0, 0, 0)
bpy.context.view_layer.update()

def triangles(o, original):
    mesh = o.data
    mesh.calc_loop_triangles()
    uv = mesh.attributes["UVMap"].data if original else mesh.uv_layers.active.data
    result = {}
    for tri in mesh.loop_triangles:
        material = mesh.materials[tri.material_index].name.removesuffix(".001")
        points = []
        for loop_id in tri.loops:
            loop = mesh.loops[loop_id]
            pos = o.matrix_world @ mesh.vertices[loop.vertex_index].co
            tex = uv[loop_id].vector[:2] if original else uv[loop_id].uv
            if original:
                # glTF stores the opposite V convention. Both exporter and
                # importer operate in float32; verify that exact conversion,
                # rather than treating 1-(1-v) as bit-identical to v.
                tex = (tex[0], float(np.float32(1) - (
                    np.float32(1) - np.float32(tex[1]))))
            points.append(tuple(round(float(v), 6) for v in (*pos, *tex)))
        result.setdefault(material, Counter())[tuple(sorted(points))] += 1
    return result

expected = triangles(source, True)
bpy.ops.import_scene.gltf(filepath=str(asset / "fir_b_author_lod1.glb"))
imported = [o for o in bpy.context.selected_objects if o.type == "MESH"]
assert len(imported) == 1
actual = triangles(imported[0], False)
diagnostic = {k: dict(expected=sum(v.values()),actual=sum(actual.get(k, {}).values()),
    missing=list((v-actual.get(k, Counter())).items())[:2],
    extra=list((actual.get(k, Counter())-v).items())[:2]) for k,v in expected.items()}
(evidence / "roundtrip-conversion-diagnostic.json").write_text(json.dumps(diagnostic, indent=2))
assert expected == actual, "Original per-material triangle positions/corner UVs changed"
material = next(m for m in imported[0].data.materials if "twig" in m.name)
bsdf = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
def images(socket, visited=None):
    visited = set() if visited is None else visited
    result = set()
    for link in socket.links:
        node = link.from_node
        if node in visited:
            continue
        visited.add(node)
        if node.type == "TEX_IMAGE":
            result.add(node.image)
        for input_socket in node.inputs:
            result.update(images(input_socket, visited))
    return result
packed = images(bsdf.inputs["Base Color"]) & images(bsdf.inputs["Alpha"])
assert len(packed) == 1
image = packed.pop()
rgba = np.asarray(image.pixels[:], dtype=np.float32).reshape(-1, 4)
alpha = bpy.data.images.load(str(evidence / "textures/fir_tree_01_twig_alpha_1k.png"), check_existing=True)
alpha.colorspace_settings.name = "Non-Color"
mask = np.asarray(alpha.pixels[:], dtype=np.float32).reshape(-1, 4)[:, 0]
error = float(np.max(np.abs(rgba[:, 3] - mask)))
assert error <= 1/255 + 1e-6, error
assert int(np.count_nonzero(mask < .1)) > 10000
assert int(np.count_nonzero(mask > .9)) > 10000
report = dict(pass_=True, triangles={k:sum(v.values()) for k,v in expected.items()},
    exact="All original per-material triangle coordinates and corner UVs equal after required float32 glTF V-axis convention round trip, 1e-6 precision",
    alphaMaxError=error, alphaPolicy="Source continuous alpha packed into base-color A; at most 8-bit quantization",
    originalSourceSHA256=hashlib.sha256((evidence / "fir_tree_01_1k.blend").read_bytes()).hexdigest())
(evidence / "roundtrip-correspondence.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report))
