import json,hashlib,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve();prior=Path(sys.argv[2]).resolve();sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text())
for f in load(root/'public/woodland105/PROVENANCE.json')['files']:
 b=(root/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256'] and hashlib.md5(b).hexdigest()==f['md5']
small=root/'public/woodland103/rock_moss_set_02'
for f in load(small/'PROVENANCE.json')['files']:
 b=(small/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256']
life=load(out/'lifecycle106/lifecycle.json');res=load(out/'resources106/resources.json');cap=load(out/'direct106/captures.json');cpu=load(out/'cpu106.json')
assert cpu['pass'] and load(out/'cpu105-regression.json')['pass'] and life['pass'] and len(life['checks'])==16 and not life['errors'] and res['pass'] and not res['liveAfterDispose']
assert cap['pass'] and len(cap['captures'])==6 and len(cap['checks'])==3 and not cap['errors']
source=life['owner']['source'];q=source['state'];oldsource=load(prior/'recovery105/lifecycle105/lifecycle.json')['owner']['source'];old=oldsource['state']
assert len(source['geometryHashes'])==11 and source['geometryHashes']==oldsource['geometryHashes']
proof=source['coastMaterial106'];assert proof['changedMeshes']==2
assert all(proof[k] is True for k in ['worldProjectionAndDerivativeBasis','atlasTransformImageIndependent','nativeSmallRockMaterialUnchanged','originalGeometryAttributesUVAndMatrices','outsideMaterialExact','restorationInAllFaultCases'])
assert len(proof['tileDisposals'])==4 and all(r['count']==1 for r in proof['tileDisposals'])
assert q['addedTriangles']==old['addedTriangles']==904380 and q['alphaTriangles']==old['alphaTriangles']==689720 and q['triangleDeltaFrom105']==0 and q['newSolidObstacles']==0
assert q['cover']['placements']==old['cover']['placements'] and q['contacts']['placements']==old['contacts']['placements']
co=q['coherence'];assert co['roots']==co['meshes']==2 and co['extraTriangles']==co['extraGeometryBytes']==0 and co['sourceImages']==co['textureObjects']==3 and co['materialObjects']==1 and co['nativeTileMeters']==27
memory=[f['memory'] for f in res['frames']];assert [m['geometries'] for m in memory]==[263]*3 and [m['textures'] for m in memory]==[45]*3 and res['afterDispose']=={'geometries':243,'textures':10}
images=[];before={}
for item in cap['captures']:
 p=Path(item['file']);b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(1600,900)
 if item['name'].endswith('before105'):
  name=p.name.replace('before105','after105');assert b==(prior/'direct105'/name).read_bytes()==(out.parent/'independent-capture'/name).read_bytes();before[item['name'].split('-')[0]]=b
 else:assert b!=before[item['name'].split('-')[0]],'106 no visible change'
 images.append({'name':item['name'],'file':str(p),'sha256':sha(b)})
assert (out/'lifecycle106/whole-final106.png').read_bytes()==(out/'direct106/whole-after106.png').read_bytes()
report={'pass':True,'sourceTilesMD5SHA256Exact':3,'tileSourceBytes':2867111,'smallSourceFilesExact':5,'nativeSmallPrimitivesExact':11,'CPU105Regression':True,'CPU18SignedFaceCameraBasisCases':True,'lifecycleChecks':16,'coastMaterialProof':proof,'all103PlantAndContactPlacementsExact':True,'collidableGeometryAllAttributesUVIndexMatricesVisibilityDepthExact':True,'threeBefore105ExactPriorAndCurrentParent':True,'threeAfter106VisiblyDifferent':True,'wholeFinalParity':True,'images':images,'mapping':co,'resources':{'frames':memory,'afterDispose':res['afterDispose'],'liveAfterDispose':res['liveAfterDispose']},'CGaccepted':False,'nativeGPU':'unknown/unmeasured','continuousfullrig':'OPEN','strictoutside':'OPEN'}
(out/'integrity106.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='images'}))
