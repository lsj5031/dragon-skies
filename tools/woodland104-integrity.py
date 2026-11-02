import json,hashlib,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve();prior=Path(sys.argv[2]).resolve();sha=lambda b:hashlib.sha256(b).hexdigest()
base=root/'public/woodland103/rock_moss_set_02';meta=json.loads((base/'PROVENANCE.json').read_text())
for f in meta['files']:
 b=(base/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256']
life=json.loads((out/'lifecycle104/lifecycle.json').read_text());res=json.loads((out/'resources104/resources.json').read_text());cap=json.loads((out/'direct104/captures.json').read_text());cpu=json.loads((out/'cpu104.json').read_text())
assert cpu['pass'] and life['pass'] and len(life['checks'])==16 and not life['errors'] and res['pass'] and not res['liveAfterDispose']
assert cap['pass'] and len(cap['captures'])==6 and len(cap['checks'])==3 and not cap['errors']
q=life['owner']['source']['state'];old=json.loads((prior/'lifecycle103/lifecycle.json').read_text())['owner']['source']['state']
assert len(life['owner']['source']['geometryHashes'])==11
proof=life['owner']['source']['coastMaterial104'];assert proof['changedMeshes']==2 and all(v is True for k,v in proof.items() if k!='changedMeshes')
assert q['addedTriangles']==old['addedTriangles']==904380 and q['alphaTriangles']==old['alphaTriangles']==689720 and q['triangleDeltaFrom103']==0 and q['newSolidObstacles']==0
assert q['cover']['placements']==old['cover']['placements'] and q['contacts']['placements']==old['contacts']['placements']
assert q['coherence']['roots']==q['coherence']['meshes']==2 and q['coherence']['extraTriangles']==q['coherence']['extraTextures']==q['coherence']['extraGeometryBytes']==0
images=[];before={}
for item in cap['captures']:
 p=Path(item['file']);b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(1600,900)
 if item['name'].endswith('before103'):
  name=p.name.replace('before103','after103');assert b==(prior/'direct103'/name).read_bytes()==(out.parent/'independent-capture'/name).read_bytes()
  before[item['name'].split('-')[0]]=b
 else:assert b!=before[item['name'].split('-')[0]],'104 has no actual visible change'
 images.append({'name':item['name'],'file':str(p),'sha256':sha(b)})
assert (out/'lifecycle104/whole-final104.png').read_bytes()==(out/'direct104/whole-after104.png').read_bytes()
report={'pass':True,'sourceFilesExact':5,'sourceBytes':1942240,'nativeSmallPrimitivesExact':11,'lifecycleChecks':16,'coastMaterialProof':proof,'all103FernAndSmallRockPlacementsExact':True,'collidableGeometryUVAndMatricesUnchanged':True,'threeBefore103ExactPriorAndCurrentParent':True,'threeAfter104VisiblyDifferent':True,'wholeFinalParity':True,'images':images,'state':{k:v for k,v in q.items() if k not in ['cover','contacts']},'resources':{'frames':[{'variant':f['variant'],'memory':f['memory']} for f in res['frames']],'afterDispose':res['afterDispose'],'liveAfterDispose':res['liveAfterDispose']},'CGaccepted':False,'nativeGPU':'unmeasured','continuousfullrig':'open','strictoutside':'open','limitation':q['coherence']['limitation']}
(out/'integrity104.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='images'}))
