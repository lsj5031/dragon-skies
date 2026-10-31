"""Export the supplier's complete baked LOD1, retaining native glTF materials."""
import bpy
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys

args = sys.argv[sys.argv.index('--') + 1:]
target, native = map(Path, args)
target.mkdir(parents=True, exist_ok=True)
path = target / 'jacaranda_tree_author_lod1.gltf'
assert not path.exists(), 'Never overwrite an existing artifact'
tree = bpy.data.objects['jacaranda_tree_LOD1']
assert tree.type == 'MESH' and not tree.modifiers
assert tuple(tree.scale) == (1, 1, 1) and tuple(tree.location) == (0, 0, 0)
counts = Counter()
for polygon in tree.data.polygons:
    counts[tree.data.materials[polygon.material_index].name] += len(polygon.vertices) - 2
assert set(counts) == {'jacaranda_tree_trunk', 'jacaranda_tree_branches', 'jacaranda_tree_leaves'}
for collection in bpy.data.collections:
    collection.hide_viewport = False
for obj in bpy.context.view_layer.objects:
    obj.select_set(False)
tree.hide_set(False)
tree.select_set(True)
bpy.context.view_layer.objects.active = tree
result = bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLTF_SEPARATE',
    use_selection=True, export_apply=False, export_materials='VIEWPORT',
    export_animations=False, export_cameras=False, export_lights=False,
    export_yup=True)
assert result == {'FINISHED'}
doc, original = json.loads(path.read_text()), json.loads(native.read_text())
assert len(doc['nodes']) == 1 and doc['nodes'][0]['name'] == tree.name
actual = Counter()
for mesh in doc['meshes']:
    for p in mesh['primitives']:
        actual[doc['materials'][p['material']]['name']] += doc['accessors'][p['indices']]['count'] // 3
assert actual == counts, (actual, counts)
material_map = {m['name']: i for i, m in enumerate(original['materials'])}
for mesh in doc['meshes']:
    for p in mesh['primitives']:
        p['material'] = material_map[doc['materials'][p['material']]['name']]
for key in ['materials', 'textures', 'images', 'samplers', 'extensionsUsed', 'extensionsRequired']:
    if key in original:
        doc[key] = original[key]
for image in doc['images']:
    image['uri'] = '../jacaranda_tree/' + image['uri']
path.write_text(json.dumps(doc, indent=2) + '\n')
records = []
for file in target.iterdir():
    records.append({'file': file.name, 'bytes': file.stat().st_size, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
record = {'asset': 'Poly Haven Jacaranda Tree authored LOD1',
    'authors': {'Rico Cilliers': 'All', 'Rob Tuytel': 'guidance'},
    'license': 'CC0-1.0', 'licenseURL': 'https://polyhaven.com/license',
    'sourceURL': 'https://dl.polyhaven.org/file/ph-assets/Models/blend/1k/jacaranda_tree/jacaranda_tree_1k.blend',
    'sourceSHA256': 'e28e9ea0deb782a830420126b3c5536bde44d1b532cbfb4dccbcc0e46119a0ce',
    'sourceMD5': '1b827c7c364c6ebb2cbbff0f02b52a15', 'sourceBytes': 180228496,
    'blender': bpy.app.version_string, 'blenderBuild': bpy.app.build_hash.decode(),
    'selection': tree.name, 'scale': list(tree.scale), 'dimensionsZUp': list(tree.dimensions),
    'vertices': len(tree.data.vertices), 'polygons': len(tree.data.polygons),
    'authoredTrianglesByMaterial': dict(counts), 'exportedTrianglesByMaterial': dict(actual),
    'operation': 'Complete supplier baked LOD1 selected. No mesh edits, modifiers, decimation, population deletion, or material tuning. Native glTF materials and nine existing JPEG maps reused by material name.',
    'files': records}
(target / 'PROVENANCE.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record), flush=True)
