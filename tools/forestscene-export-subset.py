"""Export bounded, unchanged authored viewport-instance placement, not a new layout."""
import bpy,json,sys,time,hashlib
from pathlib import Path
from collections import Counter
out=Path(sys.argv[sys.argv.index('--')+1]);start=time.time();dg=bpy.context.evaluated_depsgraph_get()
camera=bpy.context.scene.camera;center=camera.matrix_world.translation.copy();radius=30.0
instances=[]
for instance in dg.object_instances:
 if not instance.is_instance or not instance.parent or instance.parent.original.name!='terrain_main':continue
 p=instance.matrix_world.translation
 distance=(p.x-center.x)**2+(p.y-center.y)**2
 if distance<=radius*radius:instances.append((distance,instance.object.original.name,instance.object,instance.matrix_world.copy()))
instances.sort(key=lambda x:(x[0],x[1]));total=len(instances);instances=instances[:1800]
target=bpy.data.scenes.new('bounded_authored_viewport_instances');cache={};counts=Counter();rows=[]
for index,(distance,name,evaluated,matrix) in enumerate(instances):
 if name not in cache:
  mesh=bpy.data.meshes.new_from_object(bpy.data.objects[name].evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
  cache[name]=mesh
 obj=bpy.data.objects.new(f'authored_{index:04d}_{name}',cache[name]);obj.matrix_world=matrix;target.collection.objects.link(obj);counts[name]+=1
 rows.append({'name':name,'matrixBlender':[list(r) for r in matrix]})
for image in bpy.data.images:
 if image.type=='IMAGE' and image.size[0] and max(image.size)>512:
  factor=512/max(image.size);image.scale(max(1,round(image.size[0]*factor)),max(1,round(image.size[1]*factor)))
bpy.context.window.scene=target
path=out/'authored-proxy-subset.glb'
bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_active_scene=True,export_apply=True,export_gpu_instances=True,export_animations=False)
report={'status':'exported','role':'bounded original authored VIEWPORT PROXY instances; not full render-quality forest, not CG accepted','selection':{'centerBlender':list(center),'radiusMeters':radius,'eligible':total,'cap':1800,'exported':len(rows),'order':'nearest camera, stable family tie-break'},'sourceInstancesTotal':34540,'families':dict(counts),'sharedMeshes':len(cache),'originalMatricesUnchanged':True,'instances':rows,'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'seconds':time.time()-start,'changes':['Only original terrain_main depsgraph instances within30m of original camera, at most1800','Original shared evaluated meshes/materials and matrices; no replacement placement or new rocks','Uniform derivative image max512, source originals unchanged','Source fog and terrain excluded: this is an additive layout diagnostic over unchanged210MBbase'],'scriptsAutoExecute':bpy.context.preferences.filepaths.use_scripts_auto_execute}
(out/'subset-export.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='instances'}))
