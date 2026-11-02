import hashlib,json,struct,sys,math
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
base=root/'public/forestasset63/fern_02';provenance=json.loads((base/'PROVENANCE.json').read_text())
for f in provenance['files']:
 b=(base/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256']
cpu=json.loads((out/'cpu100.json').read_text());assert cpu['pass']
life=json.loads((out/'lifecycle100/lifecycle.json').read_text());res=json.loads((out/'resources100/resources.json').read_text());cap=json.loads((out/'direct100/captures.json').read_text())
assert life['pass'] and len(life['checks'])==16 and not life['errors']
assert res['pass'] and not res['liveAfterDispose']
assert cap['pass'] and len(cap['captures'])==6 and len(cap['checks'])==3 and not cap['errors']
q=life['owner']['source']['state'];native=json.loads((base/'fern_02_1k.gltf').read_text());raw=(base/'fern_02.bin').read_bytes();areas=[];triangles=[]
def accessor(i):
 a=native['accessors'][i];v=native['bufferViews'][a['bufferView']];offset=v.get('byteOffset',0)+a.get('byteOffset',0)
 n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];fmt='H' if a['componentType']==5123 else 'f'
 return list(struct.iter_unpack('<'+fmt*n,raw[offset:offset+a['count']*struct.calcsize('<'+fmt*n)]))
for node in native['nodes']:
 p=native['meshes'][node['mesh']]['primitives'][0];vertices=accessor(p['attributes']['POSITION']);indices=[x[0] for x in accessor(p['indices'])];area=0
 for i in range(0,len(indices),3):
  a,b,c=[vertices[k] for k in indices[i:i+3]];u=[b[k]-a[k] for k in range(3)];v=[c[k]-a[k] for k in range(3)]
  cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];area+=math.sqrt(sum(x*x for x in cross))/2
 areas.append(area);triangles.append(len(indices)//3)
assert q['plants']==len(q['placements']) and len(life['owner']['source']['geometryHashes'])==4
assert q['addedTriangles']==q['alphaTriangles']==sum(triangles[p['variant']] for p in q['placements'])<428660
assert abs(q['sourceSurfaceAreaSquareMeters']-sum(areas[p['variant']]*p['scale']**2 for p in q['placements']))<1e-7
assert q['maximumAbsoluteContactGap']<=.00005 and q['maximumHeightAboveTerrain']<=.7 and q['newSolidObstacles']==0
assert all(.95<=p['scale']<=1.2 for p in q['placements']) and q['rockAnchors']
prior=out.parents[1]/'parent-20261103-0208/B/direct99';parent=out.parent/'independent-capture';images=[];matches=[]
for item in cap['captures']:
 p=Path(item['file']);b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(1600,900)
 if item['name'].endswith('before99'):
  name=p.name.replace('before99','after99');assert b==(prior/name).read_bytes()
  if (parent/name).exists():assert b==(parent/name).read_bytes();matches.append(name)
 images.append({'name':item['name'],'sha256':sha(b),'file':str(p)})
assert (out/'lifecycle100/whole-final100.png').read_bytes()==(out/'direct100/whole-after100.png').read_bytes()
report={'pass':True,'cpu':cpu,'originalSourceFilesExact':6,'sourcePrimitivesExact':4,'lifecycleChecks':16,'state':{k:v for k,v in q.items() if k!='placements'},
 'images':images,'baseline99ThreeOriginalsExact':True,'currentParent99OriginalsExact':matches,'finalWholeParity':True,
 'resources':{'frames':[{'variant':f['variant'],'memory':f['memory']} for f in res['frames']],'afterDispose':res['afterDispose'],'liveAfterDispose':res['liveAfterDispose']},
 'visualAcceptance':False,'releaseReady':False,'nativeGPUFPS':'unknown','screenAlphaOverdraw':'unmeasured; triangle/card surface area only'}
(out/'integrity100.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k not in ['images','state']}));print(json.dumps(report['state']))
