import hashlib,json,struct,sys,math
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve();sha=lambda b:hashlib.sha256(b).hexdigest()
for folder in ['forestasset63/fern_02','woodland98/searsia_lucida']:
 base=root/'public'/folder;provenance=json.loads((base/'PROVENANCE.json').read_text())
 for f in provenance['files']:
  b=(base/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256']
base=root/'public/forestasset63/fern_02';native=json.loads((base/'fern_02_1k.gltf').read_text());raw=(base/'fern_02.bin').read_bytes()
def accessor(i):
 a=native['accessors'][i];v=native['bufferViews'][a['bufferView']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];fmt='H' if a['componentType']==5123 else 'f'
 return list(struct.iter_unpack('<'+fmt*n,raw[offset:offset+a['count']*struct.calcsize('<'+fmt*n)]))
areas=[];triangles=[]
for node in native['nodes']:
 p=native['meshes'][node['mesh']]['primitives'][0];vertices=accessor(p['attributes']['POSITION']);indices=[x[0] for x in accessor(p['indices'])];area=0
 for i in range(0,len(indices),3):
  a,b,c=[vertices[k] for k in indices[i:i+3]];u=[b[k]-a[k] for k in range(3)];v=[c[k]-a[k] for k in range(3)]
  cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];area+=math.sqrt(sum(x*x for x in cross))/2
 areas.append(area);triangles.append(len(indices)//3)
base=root/'public/woodland98/searsia_lucida';partition=json.loads((base/'MATERIALS.json').read_text());lod=json.loads((base/'LOD.json').read_text())
assert sha((base/lod['file']).read_bytes())==lod['sha256']==partition['geometryGLBSHA256']
assert all(p['sourceTrianglePositionSHA256']==p['exportTrianglePositionSHA256'] for v in partition['variants'].values() for p in v['primitives'])
run=out/sys.argv[2] if len(sys.argv)>2 else out
cpu=json.loads((out/'cpu101.json').read_text());life=json.loads((run/'lifecycle101/lifecycle.json').read_text());res=json.loads((run/'resources101/resources.json').read_text());cap=json.loads((run/'direct101/captures.json').read_text())
assert cpu['pass'] and life['pass'] and len(life['checks'])==16 and not life['errors']
assert res['pass'] and not res['liveAfterDispose'] and cap['pass'] and len(cap['captures'])==6 and len(cap['checks'])==3 and not cap['errors']
q=life['owner']['source']['state'];c=q['cover'];m=q['masses'];assert len(life['owner']['source']['geometryHashes'])==14
assert c['addedTriangles']==c['alphaTriangles']==sum(triangles[p['variant']] for p in c['placements'])<1200000
assert abs(c['sourceSurfaceAreaSquareMeters']-sum(areas[p['variant']]*p['scale']**2 for p in c['placements']))<1e-7
primitives=lambda p:partition['variants']['searsia_lucida_'+'abcde'[p['variant']]+'_LOD2']['primitives']
assert m['addedTriangles']==sum(sum(x['triangles'] for x in primitives(p)) for p in m['placements'])
assert m['alphaTriangles']==sum(primitives(p)[1]['triangles'] for p in m['placements'])
assert abs(m['alphaSurfaceAreaSquareMeters']-sum(primitives(p)[1]['surfaceAreaSquareMeters']*p['scale']**2 for p in m['placements']))<1e-7
assert q['addedTriangles']==c['addedTriangles']+m['addedTriangles']<=2037781 and q['alphaTriangles']==c['alphaTriangles']+m['alphaTriangles']<=1350000
assert q['plants']==c['plants']+m['plants'] and m['plants']<=17 and q['maximumAbsoluteContactGap']<=.00005 and c['maximumHeightAboveTerrain']<=.7 and q['newSolidObstacles']==0
roots=[(18.8,580),(28.5,579),(24,584),(5,578),(43,576),(10,557),(34,553),(24,540)]
for family,radius,dragon in [(c,.8,4),(m,2.8,6)]:
 for p in family['placements']:
  assert all(math.hypot(p['x']-x,p['z']-z)>=radius-.0001 for x,z in roots) and math.hypot(p['x']-38,p['z']-604)>=dragon-.0001
prior=out.parents[1]/'parent-20261103-0238/B/direct100';parent=out.parent/'independent-capture';images=[];matches=[]
for item in cap['captures']:
 p=Path(item['file']);b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(1600,900)
 if item['name'].endswith('before100'):
  name=p.name.replace('before100','after100');assert b==(prior/name).read_bytes()
  if (parent/name).exists():assert b==(parent/name).read_bytes();matches.append(name)
 images.append({'name':item['name'],'sha256':sha(b),'file':str(p)})
assert (run/'lifecycle101/whole-final101.png').read_bytes()==(run/'direct101/whole-after101.png').read_bytes()
state={k:v for k,v in q.items() if k not in ['cover','masses']}
for name,family in [('cover',c),('masses',m)]:state[name]={k:v for k,v in family.items() if k!='placements'}
report={'pass':True,'originalSourceFilesExact':13,'derivedGLBExact':True,'nativePrimitivesExact':14,'lifecycleChecks':16,'state':state,'images':images,
 'threeBaseline100OriginalsExact':True,'currentParent100OriginalsExact':matches,'wholeFinalParity':True,
 'resources':{'frames':[{'variant':f['variant'],'memory':f['memory']} for f in res['frames']],'afterDispose':res['afterDispose'],'liveAfterDispose':res['liveAfterDispose']},
 'visualAcceptance':False,'releaseReady':False,'nativeGPUFPS':'unknown','screenAlphaOverdraw':'unmeasured; source card/foliage area and triangle counts only'}
(out/'integrity101.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='images'}))
