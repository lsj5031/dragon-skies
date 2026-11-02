import hashlib,json,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
cpu=json.loads((out/'cpu-runtime99.json').read_text());assert cpu['pass'] and cpu['actual']
life=json.loads((out/'lifecycle99/lifecycle.json').read_text())
res=json.loads((out/'resources99/resources.json').read_text())
cap=json.loads((out/'direct99/captures.json').read_text())
assert life['pass'] and len(life['checks'])==16 and not life['errors']
assert res['pass'] and not res['liveAfterDispose']
assert cap['pass'] and len(cap['captures'])==6 and len(cap['checks'])==3 and not cap['errors']
q=life['owner']['source']['state']
assert q['maximumAbsoluteContactGap']<=.00005 and q['newSolidObstacles']==0
assert q['addedTriangles']==cpu['actual']['triangles']<6840868 and q['alphaTriangles']==cpu['actual']['alphaTriangles']<1425332
assert q['maturePlants']+q['lowPlants']==q['plants']<192 and q['rockBounds']
assert len(life['owner']['source']['geometryHashes'])==14
prior=out.parents[1]/'parent-20261103-0138/B/direct98'
parent=out.parent/'independent-capture'
images=[];parentMatches=[]
for item in cap['captures']:
 p=Path(item['file']);b=p.read_bytes()
 assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(1600,900)
 if item['name'].endswith('before98'):
  old=p.name.replace('before98','after98')
  assert b==(prior/old).read_bytes()
  candidate=parent/old
  if candidate.exists():assert b==candidate.read_bytes();parentMatches.append(old)
 images.append({'name':item['name'],'sha256':sha(b),'file':str(p)})
assert (out/'lifecycle99/whole-final99.png').read_bytes()==(out/'direct99/whole-after99.png').read_bytes()
report={'pass':True,'cpu':cpu,'lifecycleChecks':16,'sourcePrimitivesExact':14,'state':{k:v for k,v in q.items() if k!='placements'},
 'images':images,'baseline98ThreeOriginalsExact':True,'currentParent98OriginalsExact':parentMatches,'wholeFinalParity':True,
 'resources':{'frames':[{'variant':f['variant'],'memory':f['memory']} for f in res['frames']],'afterDispose':res['afterDispose'],'liveAfterDispose':res['liveAfterDispose']},
 'visualAcceptance':False,'releaseReady':False,'nativeGPUFPS':'unknown','screenOverdraw':'unmeasured'}
(out/'integrity99.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='images'}))
