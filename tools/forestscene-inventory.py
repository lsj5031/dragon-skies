"""Compare the immutable glTF derivative against the existing Blender inspection."""
import json,struct,sys,hashlib
from pathlib import Path
source,glb,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
original=json.loads(source.read_text())
with glb.open('rb') as f:
 header=f.read(20)
 assert header[:4]==b'glTF'
 asset=json.loads(f.read(struct.unpack_from('<I',header,12)[0]))
names={n.get('name') for n in asset['nodes']}
procedural=[o for o in original['objectSummary'] if o['type']=='CURVE' or any(m['type']=='NODES' for m in o['modifiers'])]
materials={m.get('name') for m in asset['materials']}
source_materials={m for o in original['objectSummary'] for m in o.get('materials',[]) if m}
report={'source':{'objects':original['objects'],'meshObjects':sum(o['type']=='MESH' for o in original['objectSummary']),'curveObjects':sum(o['type']=='CURVE' for o in original['objectSummary']),'materials':original['materials']},
 'derivative':{'bytes':glb.stat().st_size,'sha256':hashlib.sha256(glb.read_bytes()).hexdigest(),'nodes':len(asset['nodes']),'meshes':len(asset['meshes']),'materials':len(asset['materials']),'images':len(asset['images']),'extensions':asset.get('extensionsUsed',[])},
 'proceduralNamedObjectCoverage':[{'name':o['name'],'sourceType':o['type'],'sourceModifiers':o['modifiers'],'namedNodeInGLTF':o['name'] in names} for o in procedural],
 'sourceObjectNamesAbsentFromGLTF':[o['name'] for o in original['objectSummary'] if o['name'] not in names],
 'sourceAssignedMaterialNamesAbsentFromGLTF':sorted(source_materials-materials),
 'terrainMaterial':next(m for m in asset['materials'] if m.get('name')=='main_terrain'),
 'limits':['Name presence is not evaluated geometry/instance equivalence. Missing named objects might be instanced or merged; verify actual geometry and view before claiming which vegetation survives.','Blender source has procedural Cycles path/river/terrain and source textures; exported main_terrain PBR does not prove layered material equivalence.','Source images were uniformly limited to1024 only in the previous derivative; source archive and extracted original textures are unchanged.','No CG or game collision/flight-suitability acceptance.']}
(out/'source-derivative-inventory.json').write_text(json.dumps(report,indent=2))
print(json.dumps({'source':report['source'],'derivative':report['derivative'],'missingNamedProceduralObjects':[o['name'] for o in report['proceduralNamedObjectCoverage'] if not o['namedNodeInGLTF']],'missingAssignedMaterialNames':report['sourceAssignedMaterialNamesAbsentFromGLTF']}))
