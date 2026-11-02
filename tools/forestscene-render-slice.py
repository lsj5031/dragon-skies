"""Export actual render-branch species on unchanged authored viewport point matrices."""
import bpy,json,sys,time,hashlib
from pathlib import Path
from collections import Counter
from mathutils import Matrix
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(exist_ok=True,parents=True);began=time.time();scene=bpy.context.scene
camera=scene.camera;center=camera.matrix_world.translation.copy();radius=22.0;dg=bpy.context.evaluated_depsgraph_get()
def matrix_key(matrix):return tuple(round(x,5) for row in matrix for x in row)
original={}
for inst in dg.object_instances:
 if inst.is_instance and inst.parent and inst.parent.original.name=='terrain_main':
  p=inst.matrix_world.translation
  if (p.x-center.x)**2+(p.y-center.y)**2<=radius*radius:
   original.setdefault(matrix_key(inst.matrix_world),[]).append({'proxy':inst.object.original.name,'matrix':[list(r) for r in inst.matrix_world]})
switches=[]
for group in bpy.data.node_groups:
 if group.bl_idname!='GeometryNodeTree':continue
 for node in group.nodes:
  if node.bl_idname!='GeometryNodeSwitch' or node.input_type!='GEOMETRY':continue
  false=node.inputs['False'];true=node.inputs['True'];control=node.inputs['Switch']
  if not false.links or not true.links:continue
  render=false.links[0].from_node;proxy=true.links[0].from_node
  if render.bl_idname!='GeometryNodeCollectionInfo' or proxy.bl_idname!='GeometryNodeObjectInfo':continue
  if not control.links or control.links[0].from_node.bl_idname!='GeometryNodeIsViewport':continue
  switches.append({'group':group.name,'node':node.name,'proxy':proxy.inputs['Object'].default_value.name,'renderCollection':render.inputs['Collection'].default_value.name,'densitySwitchUntouched':True})
  for link in list(control.links):group.links.remove(link)
  control.default_value=False
(out/'render-branch-switches.json').write_text(json.dumps({'switches':switches,'authoredNearCameraMatrices':sum(map(len,original.values())),'radius':radius,'centerBlender':list(center),'densityPolicy':'Only geometry selectors forced to source render branch; numeric viewport density switches untouched','sourceAutoExecute':bpy.context.preferences.filepaths.use_scripts_auto_execute},indent=2))
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();candidates=[]
for inst in dg.object_instances:
 if not inst.is_instance or not inst.parent or inst.parent.original.name!='terrain_main':continue
 key=matrix_key(inst.matrix_world)
 if key not in original:continue
 name=inst.object.original.name
 # Vegetation slice only. Existing base rocks/ruins/terrain stay untouched.
 if any(k in name for k in ['rock','trunk','root','branch','dead_tree']):continue
 p=inst.matrix_world.translation;distance=(p.x-center.x)**2+(p.y-center.y)**2
 candidates.append((distance,name,inst.matrix_world.copy(),original[key][0]))
candidates.sort(key=lambda x:(x[0],x[1]));target=bpy.data.scenes.new('bounded_authored_render_species')
cache={};rows=[];skipped=[];counts=Counter();logical=0;budget=9000000
for distance,name,matrix,source in candidates:
 family='largeTree' if name.startswith(('silver_fir','pine_0')) else 'mediumTree' if 'sapling_medium' in name else 'smallTree' if 'sapling_small' in name else 'fern' if 'fern' in name else 'cover' if 'cover' in name else 'grass' if 'grass' in name else 'moss' if 'moss' in name else 'other'
 cap={'largeTree':5,'mediumTree':8,'smallTree':16,'fern':128,'cover':200,'grass':48,'moss':96,'other':0}[family]
 if counts[family]>=cap:continue
 if name not in cache:
  mesh=bpy.data.meshes.new_from_object(bpy.data.objects[name].evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
  mesh.calc_loop_triangles();cache[name]=(mesh,len(mesh.loop_triangles))
 mesh,triangles=cache[name]
 if logical+triangles>budget:
  skipped.append({'name':name,'triangles':triangles,'reason':'logical triangle budget'});continue
 if triangles==0:continue
 matrix=Matrix(source['matrix'])
 obj=bpy.data.objects.new(f'render_{len(rows):04d}_{name}',mesh);obj.matrix_world=matrix;target.collection.objects.link(obj)
 logical+=triangles;counts[family]+=1
 delta=max(abs(matrix[r][c]-source['matrix'][r][c]) for r in range(4) for c in range(4))
 rows.append({'object':obj.name,'renderSource':name,'proxySource':source['proxy'],'family':family,'matrixBlender':[list(r) for r in matrix],'originalMatrixBlender':source['matrix'],'maxMatrixDelta':delta,'triangles':triangles,'materials':[m.name if m else None for m in mesh.materials]})
assert rows and any(r['family'].endswith('Tree') for r in rows),'No genuine render trees exported'
assert all('proxy' not in r['renderSource'] for r in rows),'Proxy leaked into render slice'
for image in bpy.data.images:
 if image.type=='IMAGE' and image.size[0] and max(image.size)>2048:
  factor=2048/max(image.size);image.scale(max(1,round(image.size[0]*factor)),max(1,round(image.size[1]*factor)))
bpy.context.window.scene=target;path=out/'authored-render-slice.glb'
bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_active_scene=True,export_apply=True,export_animations=False,export_gpu_instances=False)
receipt={'status':'exported','source':'Poly Haven complete Pine Forest CC0 scene, already acquired; Rob (insiderrr) linked project, individual component artists as published','official':'https://polyhaven.com/collections/pine_forest','license':'https://polyhaven.com/license','licenseID':'CC0-1.0','file':path.name,'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'originalArchiveSHA256':'9d08c4883a0b0eac2bd001ef874795d5120889b59e97c52f482cf1da77e42c33','selection':{'centerBlender':list(center),'radius':radius,'policy':'Original near-camera matrices only; no new placement; numeric density switches remain viewport-authored; per-family and9M triangle cap'},'geometrySwitches':switches,'rows':rows,'familyCounts':dict(counts),'logicalTriangles':logical,'sharedRenderMeshes':len({r['renderSource'] for r in rows}),'skipped':skipped[:30],'maxMatrixDelta':max(r['maxMatrixDelta'] for r in rows),'seconds':time.time()-began,'changes':['Only actual source render collection species, no proxies','2048maximum derivative image dimension; originals immutable','Geometry-only source viewport selectors changed in memory; no source file saved','Runtime may instance identical geometry/materials; not a faithful complete Cycles ground/water port'],'cgAccepted':False}
(out/'render-slice-provenance.json').write_text(json.dumps(receipt,indent=2));print(json.dumps({k:v for k,v in receipt.items() if k not in ['rows','geometrySwitches','skipped']}))
