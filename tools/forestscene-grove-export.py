"""Export a bounded original occupied mature grove, never saving the source."""
import bpy, json, sys, time, hashlib
from pathlib import Path
from mathutils import Vector

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(parents=True, exist_ok=True)
began = time.time()
scene = bpy.context.scene
center = scene.camera.matrix_world.translation.copy()
dg = bpy.context.evaluated_depsgraph_get()
def key(matrix):
    return tuple(round(v, 5) for row in matrix for v in row)
original = {}
for inst in dg.object_instances:
    if inst.is_instance and inst.parent and inst.parent.original.name == 'terrain_main':
        p = inst.matrix_world.translation
        if (p.x-center.x)**2 + (p.y-center.y)**2 <= 22**2:
            original.setdefault(key(inst.matrix_world), [list(row) for row in inst.matrix_world])
switches = []
for group in bpy.data.node_groups:
    if group.bl_idname != 'GeometryNodeTree':
        continue
    for node in group.nodes:
        if node.bl_idname != 'GeometryNodeSwitch' or node.input_type != 'GEOMETRY':
            continue
        a, b, control = node.inputs['False'], node.inputs['True'], node.inputs['Switch']
        if not a.links or not b.links or not control.links:
            continue
        render, proxy = a.links[0].from_node, b.links[0].from_node
        if render.bl_idname != 'GeometryNodeCollectionInfo' or proxy.bl_idname != 'GeometryNodeObjectInfo' or control.links[0].from_node.bl_idname != 'GeometryNodeIsViewport':
            continue
        switches.append({'group': group.name, 'render': render.inputs['Collection'].default_value.name})
        for link in list(control.links):
            group.links.remove(link)
        control.default_value = False
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
candidates = {}
for inst in dg.object_instances:
    if not inst.is_instance or not inst.parent or inst.parent.original.name != 'terrain_main':
        continue
    k, name = key(inst.matrix_world), inst.object.original.name
    if k not in original:
        continue
    p = inst.matrix_world.translation
    candidates.setdefault((name, k), {'name': name, 'matrix': original[k],
        'distance': ((p.x-center.x)**2+(p.y-center.y)**2)**.5})
mature = sorted([r for r in candidates.values() if r['name'].startswith(('pine_0', 'silver_fir'))], key=lambda r:r['distance'])
inspection = {'source': bpy.data.filepath, 'autoExecute': bpy.context.preferences.filepaths.use_scripts_auto_execute,
    'sourceCenter': list(center), 'uniqueAuthoredCandidates': len(candidates), 'mature': mature,
    'switches': switches, 'seconds': time.time()-began}
(out/'grove-source-inspection.json').write_text(json.dumps(inspection, indent=2)+'\n')
print('GROVE_INSPECTION_READY', len(candidates), [(r['name'],r['distance']) for r in mature[:8]], flush=True)
if '--inspect-only' in sys.argv:
    raise SystemExit
# One nearest actual occupied mature pine, plus all original ground species and
# existing saplings within an 18m core. No generated replacement placements.
pine = next(r for r in mature if r['name'] == 'pine_04')
radius = max(18, int(pine['distance']+2))
selected = [r for r in candidates.values() if r['distance'] <= radius and
    (r is pine or not r['name'].startswith(('pine_0', 'silver_fir'))) and
    not any(s in r['name'] for s in ['rock','trunk','root','branch','dead_tree'])]
target = bpy.data.scenes.new('original_occupied_mature_grove')
cache, rows = {}, []
for r in sorted(selected, key=lambda r:(r['distance'],r['name'])):
    name = r['name']
    if name not in cache:
        mesh = bpy.data.meshes.new_from_object(bpy.data.objects[name].evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        mesh.calc_loop_triangles()
        cache[name] = (mesh, len(mesh.loop_triangles))
    mesh, triangles = cache[name]
    if not triangles:
        continue
    family = 'largeTree' if name.startswith(('pine_0','silver_fir')) else 'mediumTree' if 'sapling_medium' in name else 'smallTree' if 'sapling_small' in name else 'fern' if 'fern' in name else 'cover' if 'cover' in name else 'grass' if 'grass' in name else 'moss' if 'moss' in name else 'other'
    if family == 'other':
        continue
    obj = bpy.data.objects.new(f'grove_{len(rows):04d}_{name}', mesh)
    from mathutils import Matrix
    obj.matrix_world = Matrix(r['matrix'])
    target.collection.objects.link(obj)
    rows.append({'object':obj.name,'renderSource':name,'family':family,'matrixBlender':r['matrix'],
        'triangles':triangles,'materials':[m.name if m else None for m in mesh.materials]})
for image in bpy.data.images:
    if image.type == 'IMAGE' and image.size[0] and max(image.size)>2048:
        factor = 2048/max(image.size)
        image.scale(max(1,round(image.size[0]*factor)),max(1,round(image.size[1]*factor)))
bpy.context.window.scene = target
path = out/'authored-grove.glb'
bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_active_scene=True,
    export_apply=True, export_animations=False, export_gpu_instances=False)
report = {'status':'exported','licenseID':'CC0-1.0','license':'https://polyhaven.com/license',
    'official':'https://polyhaven.com/collections/pine_forest','author':'Rob (insiderrr), component artists as published',
    'originalArchiveSHA256':'9d08c4883a0b0eac2bd001ef874795d5120889b59e97c52f482cf1da77e42c33',
    'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,
    'radius':radius,'rows':rows,'logicalTriangles':sum(r['triangles'] for r in rows),
    'sharedSpecies':len({r['renderSource'] for r in rows}),'maturePine':pine,
    'policy':'exact original occupied matrices; source render species; unique duplicate owners; no density or geometry simplification;2048texture derivative',
    'seconds':time.time()-began,'cgAccepted':False}
(out/'grove-provenance.json').write_text(json.dumps(report,indent=2)+'\n')
print('GROVE_EXPORT_READY',json.dumps({k:v for k,v in report.items() if k not in ['rows','maturePine']}),flush=True)
