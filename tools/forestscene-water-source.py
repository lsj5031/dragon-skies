"""Record existing source river shader semantics, without executing source scripts."""
import bpy,json,sys,struct
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(exist_ok=True,parents=True)
def value(v):
 if isinstance(v,(str,int,float,bool,type(None))):return v
 try:return list(v)
 except TypeError:return getattr(v,'name',str(v))
seen=set()
def graph(tree):
 if not tree or tree.name in seen:return None
 seen.add(tree.name);nodes=[]
 for node in tree.nodes:
  row={'name':node.name,'type':node.bl_idname,'inputs':[{'name':s.name,'value':value(getattr(s,'default_value',None)),'linked':s.is_linked} for s in node.inputs]}
  if node.bl_idname=='ShaderNodeAttribute':row['attributeName']=node.attribute_name
  if node.bl_idname=='ShaderNodeValToRGB':row['ramp']=[{'position':e.position,'color':list(e.color)} for e in node.color_ramp.elements]
  if hasattr(node,'operation'):row['operation']=node.operation
  if node.bl_idname=='ShaderNodeTexImage':row['image']={'name':node.image.name,'path':bpy.path.abspath(node.image.filepath),'exists':Path(bpy.path.abspath(node.image.filepath)).is_file()} if node.image else None
  if node.bl_idname=='ShaderNodeGroup':row['group']=graph(node.node_tree)
  nodes.append(row)
 return {'name':tree.name,'nodes':nodes,'links':[{'from':l.from_node.name,'output':l.from_socket.name,'to':l.to_node.name,'input':l.to_socket.name} for l in tree.links]}
river=bpy.data.objects.get('river_water');materials=[m for m in bpy.data.materials if 'water' in m.name.lower() or 'river' in m.name.lower() or m.name in {x.name for x in river.data.materials}]
report={'sourceFile':bpy.data.filepath,'sourceAutoExecute':bpy.context.preferences.filepaths.use_scripts_auto_execute,'river':{'name':river.name,'type':river.type,'materials':[m.name for m in river.data.materials],'matrix':[list(r) for r in river.matrix_world]},'materials':[{'name':m.name,'graph':graph(m.node_tree)} for m in materials]}
file=out.parents[1]/'parent-20261103-0738'/'B'/'pine-forest-scene.glb'
with file.open('rb') as f:
 header=f.read(20);asset=json.loads(f.read(struct.unpack_from('<I',header,12)[0]))
report['exportedRiverNodes']=[n for n in asset['nodes'] if 'river' in n.get('name','').lower()]
indices={p['material'] for n in report['exportedRiverNodes'] if 'mesh' in n for p in asset['meshes'][n['mesh']]['primitives'] if 'material' in p}
report['exportedWaterMaterials']=[m for i,m in enumerate(asset['materials']) if i in indices]
report['exportedWaterAttributes']=[p['attributes'] for n in report['exportedRiverNodes'] if 'mesh' in n for p in asset['meshes'][n['mesh']]['primitives']]
(out/'water-source-semantics.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
