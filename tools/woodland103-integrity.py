import json,hashlib,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve();sha=lambda b:hashlib.sha256(b).hexdigest()
baseline=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else out
base=root/'public/woodland103/rock_moss_set_02';meta=json.loads((base/'PROVENANCE.json').read_text())
for f in meta['files']:
 b=(base/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256'] and hashlib.md5(b).hexdigest()==f['md5']
native=json.loads((base/'rock_moss_set_02_1k.gltf').read_text())
life=json.loads((out/'lifecycle103/lifecycle.json').read_text());res=json.loads((out/'resources103/resources.json').read_text());cap=json.loads((out/'direct103/captures.json').read_text());cpu=json.loads((out/'cpu103.json').read_text())
assert cpu['pass'] and life['pass'] and len(life['checks'])==16 and not life['errors']
assert res['pass'] and not res['liveAfterDispose'] and cap['pass'] and len(cap['captures'])==6 and len(cap['checks'])==3 and not cap['errors']
q=life['owner']['source']['state'];c=q['cover'];r=q['contacts'];assert len(life['owner']['source']['geometryHashes'])==11
assert r['addedTriangles']==sum(native['accessors'][native['meshes'][native['nodes'][p['variant']]['mesh']]['primitives'][0]['indices']]['count']//3 for p in r['placements'])
assert q['addedTriangles']==c['addedTriangles']+r['addedTriangles']<=1051433 and q['alphaTriangles']==c['addedTriangles'] and q['newSolidObstacles']==0
assert all(p['minimum']<0<p['maximum']<=1.05 and p['below']>0 and p['above']>0 for p in r['placements'])
before=json.loads((baseline/'lifecycle102/lifecycle.json').read_text())['owner']['source']['state']['cover']['placements']
signature=lambda p:tuple(p[k] for k in ['x','z','y','yaw','scale','variant'])
original=set(map(signature,before));assert all(signature(p) in original for p in c['placements'])
assert c['maximumAbsoluteContactGap']<=.00005 and c['maximumHeightAboveTerrain']<=.7
images=[];parentMatches=[]
for item in cap['captures']:
 p=Path(item['file']);b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(1600,900)
 if item['name'].endswith('before102'):
  assert b==(baseline/'direct102'/p.name.replace('before102','after102')).read_bytes()
 parent=out.parent/'independent-capture'/p.name
 assert b==parent.read_bytes();parentMatches.append(parent.name)
 assert b==(baseline/'direct103'/p.name).read_bytes()
 images.append({'name':item['name'],'file':str(p),'sha256':sha(b)})
assert (out/'lifecycle103/whole-final103.png').read_bytes()==(out/'direct103/whole-after103.png').read_bytes()
state={k:v for k,v in q.items() if k not in ['cover','contacts']}
state['cover']={k:v for k,v in c.items() if k not in ['placements','unsupported101']}
state['contacts']={k:v for k,v in r.items() if k!='placements'}
report={'pass':True,'sourceFilesExact':5,'sourceBytes':sum(f['bytes'] for f in meta['files']),'nativePrimitivesExact':11,'lifecycleChecks':16,'state':state,'images':images,'all103FernsExact102Subset':True,'threeBaseline102OriginalsExact':True,'sixPrior103OriginalsExact':True,'currentParent103OriginalsExact':parentMatches,'wholeFinalParity':True,'resources':{'frames':[{'variant':f['variant'],'memory':f['memory']} for f in res['frames']],'afterDispose':res['afterDispose'],'liveAfterDispose':res['liveAfterDispose']},'visualAcceptance':False,'releaseReady':False,'nativeGPUFPS':'unknown','continuousfullrig':'open','strictoutside':'open'}
(out/'integrity103.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='images'}))
