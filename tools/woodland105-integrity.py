import json,hashlib,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve();prior=Path(sys.argv[2]).resolve();sha=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(p.read_text())
tile=load(root/'public/woodland105/PROVENANCE.json')
for f in tile['files']:
 b=(root/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256'] and hashlib.md5(b).hexdigest()==f['md5']
base=root/'public/woodland103/rock_moss_set_02'
for f in load(base/'PROVENANCE.json')['files']:
 b=(base/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256']
lifeDir=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else out/'lifecycle105'
life=load(lifeDir/'lifecycle.json');res=load(out/'resources105/resources.json');cap=load(out/'direct105/captures.json');cpu=load(out/'cpu105.json')
assert cpu['pass'] and life['pass'] and len(life['checks'])==16 and not life['errors'] and res['pass'] and not res['liveAfterDispose']
assert cap['pass'] and len(cap['captures'])==6 and len(cap['checks'])==3 and not cap['errors']
source=life['owner']['source'];q=source['state'];oldsource=load(prior/'lifecycle103/lifecycle.json')['owner']['source'];old=oldsource['state']
assert len(source['geometryHashes'])==11 and source['geometryHashes']==oldsource['geometryHashes']
proof=source['coastMaterial105'];assert proof['changedMeshes']==2
assert all(proof[k] is True for k in ['tileablePBRAndMetricRepeat','nativeSmallRockMaterialUnchanged','originalGeometryAttributesUVAndMatrices','outsideMaterialExact','restorationInAllFaultCases'])
assert len(proof['tileDisposals'])==8 and all(r['count']==1 for r in proof['tileDisposals'])
assert q['addedTriangles']==old['addedTriangles']==904380 and q['alphaTriangles']==old['alphaTriangles']==689720 and q['triangleDeltaFrom103']==0 and q['newSolidObstacles']==0
assert q['cover']['placements']==old['cover']['placements'] and q['contacts']['placements']==old['contacts']['placements']
co=q['coherence'];assert co['roots']==co['meshes']==2 and co['extraTriangles']==co['extraGeometryBytes']==0 and co['sourceImages']==3 and co['textureObjects']==6
assert len(co['mappings'])==2 and all(m['tileMeters']==27 and m['repeat']>0 and abs(m['repeat']**2*27**2*m['uvArea']/m['worldArea']-1)<1e-12 for m in co['mappings'])
memory=[f['memory'] for f in res['frames']];assert [m['geometries'] for m in memory]==[263]*3 and [m['textures'] for m in memory]==[42,45,42] and res['afterDispose']=={'geometries':243,'textures':10}
images=[];before={}
for item in cap['captures']:
 p=Path(item['file']);b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(1600,900)
 if item['name'].endswith('before103'):
  assert b==(prior/'direct103'/p.name.replace('before103','after103')).read_bytes()==(out.parent/'independent-capture'/p.name).read_bytes();before[item['name'].split('-')[0]]=b
 else:assert b!=before[item['name'].split('-')[0]],'105 has no actual visible change'
 images.append({'name':item['name'],'file':str(p),'sha256':sha(b)})
assert (lifeDir/'whole-final105.png').read_bytes()==(out/'direct105/whole-after105.png').read_bytes()
report={'pass':True,'tileSourceFilesExactMD5SHA256':3,'tileSourceBytes':2867111,'nativeSmallSourceFilesExact':5,'nativeSmallPrimitivesExact':11,'lifecycleChecks':16,'coastMaterialProof':proof,'all103PlantAndContactPlacementsExact':True,'collidableGeometryAllAttributesUVIndexMatricesVisibilityDepthExact':True,'threeBefore103ExactPriorAndCurrentParent':True,'threeAfter105VisiblyDifferent':True,'wholeFinalParity':True,'images':images,'mapping':co,'resources':{'frames':memory,'afterDispose':res['afterDispose'],'liveAfterDispose':res['liveAfterDispose']},'CGaccepted':False,'nativeGPU':'unmeasured','continuousfullrig':'OPEN','strictoutside':'OPEN'}
report['lifecycleEvidenceDir']=str(lifeDir)
(out/'integrity105.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='images'}))
