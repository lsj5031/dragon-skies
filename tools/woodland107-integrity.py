import json,hashlib,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve()
load=lambda p:json.loads(p.read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
cpu=load(out/'cpu107-motion-iterations.json');cap=load(out/'direct107/captures.json');life=load(out/'recovery107/lifecycle107/lifecycle.json');res=load(out/'resources107/resources.json')
assert cpu['pass'] and load(out/'cpu105-regression.json')['pass'] and cap['pass'] and life['pass'] and res['pass']
assert len(cap['captures'])==6 and len(cap['checks'])==3 and not cap['errors'] and len(life['checks'])==13 and not life['errors'] and life['browserCloseCompleted']
assert life['owner']['sourceHashes']==cpu['sourceHashes']
for f in load(root/'public/woodland103/rock_moss_set_02/PROVENANCE.json')['files']:
 b=(root/'public/woodland103/rock_moss_set_02'/f['file']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256']
q=life['owner']['state'];p=q['replacement']
assert q['addedTriangles']==962027 and q['alphaTriangles']==689720 and q['batches']==74 and q['newSolidObstacles']==7
assert p['meshes']==7 and p['retiredRoots']==2 and p['addedTriangles']==57647 and p['retiredTriangles']==195928
assert p['collisionBefore']==340933 and p['collisionAfter']==202652 and p['collisionTriangleDelta']==p['visibleTriangleDelta']==-138281
assert p['fitSamples']==171 and p['maximumFitError']<1e-7 and p['removedOldSurfaceProbesPerRoot']==[138,131]
assert all(x['baseMaximum']<-.119 and x['maximum']>.5 for x in p['placements'])
assert life['owner']['plantsAndSmallRocksExact'] and life['owner']['loadOffHideDisposeContextDescriptorsExact'] and life['owner']['optionalTrunk']['addedComparedToPlain']>0
motion=life['owner']['motion'];assert motion['pass'] and len(motion['rows'])==14
for row in motion['rows']:
 assert row['crossing']['pushes']>0 and row['crossing']['attemptedEndSignedDistance']<0 and row['crossing']['finalSignedDistance']>0
 assert row['crossing']['minimumClearance']>=-1e-6 and row['grazing']['minimumClearance']>=-1e-6
assert all(x['status']=='fallback' and x['exact'] and not x['attached'] for x in life['cases'])
images=[];before={}
previous=out.parents[1]/'parent-20261103-0608/B/direct106'
parent=out.parent/'independent-capture'
for item in cap['captures']:
 path=Path(item['file']);b=path.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(1600,900) and sha(b)==item['sha256']
 view=item['name'].split('-')[0]
 if item['name'].endswith('before105'):
  assert b==(previous/path.name).read_bytes()
  if view=='whole':assert b==(parent/path.name).read_bytes()
  before[view]=item
 else:
  old=before[view];assert item['sha256']!=old['sha256']
  state=dict(item['state']);assert state['collision']-old['state']['collision']==p['collisionTriangleDelta'];state['collision']=old['state']['collision'];assert state==old['state']
 images.append({'file':str(path),'sha256':sha(b)})
assert (out/'recovery107/lifecycle107/whole-final107.png').read_bytes()==(out/'direct107/whole-after107.png').read_bytes()
assert [x['memory'] for x in res['frames']]==[{'geometries':263,'textures':45},{'geometries':263,'textures':42},{'geometries':263,'textures':45}]
assert res['afterDispose']=={'geometries':243,'textures':10} and not res['liveAfterDispose']
cleanup=[load(out/'browser-done107.json'),load(out/'recovery107/browser-done107.json')]
assert all(c['cleanupPass'] for c in cleanup) and cleanup[0]['checks']=={'direct107':0,'lifecycle107':'timeout','resources107':0} and cleanup[1]['lifecycleExit']==0
report={'pass':True,'sourceFilesExact':5,'nativeAuthoredAttributeIndexHashesExact':7,'sixOriginalImages':images,'three105BeforeImagesByteExactPrior':True,'currentParentAvailableWhole105Exact':True,'parentGroundRoot105MissingBecauseParentCaptureFailedAtFirst107Show':True,'threeCameraSceneStatesExactExceptAuthorizedCollisionDelta':True,'wholeFinalParity':True,'collision':p,'motionPaths':28,'motionScope':motion['scope'],'lifecycleChecks':13,'optionalTrunk':life['owner']['optionalTrunk'],'resources':{'frames':[x['memory'] for x in res['frames']],'afterDispose':res['afterDispose'],'liveAfterDispose':0},'retainedFailedReceipts':['../parent-20261103-0638/B/cpu107.json','../capture.log','../lifecycle.log','cpu107-motion.json','integrity107.log (incorrectly expected nonexistent parent ground/root images)','browser-done107.json (lifecycle CLI timeout despite assertions/browser exit0)'],'ownershipSeconds':sum(c['ownershipSeconds'] for c in cleanup),'CGaccepted':False,'nativeGPU':'unknown/unmeasured','continuousFullRig':'OPEN','strictOutside':'OPEN','priorCPUstrict':'FAILED retained'}
(out/'integrity107.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k not in ['sixOriginalImages','collision']}))
