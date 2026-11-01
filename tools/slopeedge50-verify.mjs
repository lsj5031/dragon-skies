import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {Dragon} from '../src/dragon/dragon.js';
import {witness} from './contactaccept48-witness.mjs';

const root=resolve(process.argv[2]),repo=new URL('../',import.meta.url);
const read=p=>JSON.parse(readFileSync(p)),hash=b=>createHash('sha256').update(b).digest('hex');
const recoverySource=readFileSync(new URL('src/assettrial/blockedperch50.js',repo),'utf8');
const report={status:'RUNNING',routes:[],checks:[],started:new Date().toISOString(),
  recoverySource:{sha256:hash(recoverySource),body:recoverySource}};
const check=(name,value,data)=>{report.checks.push({name,passed:!!value,data});};
for(const name of ['edge-02','edge-departure','z-natural','z-direct','z-recovery-03']) {
  const dir=resolve(root,name),f=read(resolve(dir,'flow.json'));
  assert.notEqual(f.status,'RUNNING',name+' must be terminal');
  const surfaces=f.fixture.surfaces.map(s=>({...s,center:new T.Vector3(...s.center),
    u:new T.Vector3(...s.u),v:new T.Vector3(...s.v),normal:new T.Vector3(...s.normal)}));
  const route={name,status:f.status,checks:f.checks,observations:f.observations?.length??0,
    physicalSamples:f.physical?.length??0,replayed:[],captures:[],recovery:f.recovery,
    progress:f.progress,edgeDeparture:f.edgeDeparture,sourceDrift:[]};
  const provenance=read(resolve(dir,'provenance.json'));
  for(const [p,expected]of Object.entries(provenance.files)){
    if(hash(readFileSync(new URL(p,repo)))!==expected)route.sourceDrift.push(p);
  }
  check(name+' assets and production sources pinned',route.sourceDrift.every(p=>p.startsWith('tools/')||
    (name!=='z-recovery-03'&&p==='src/assettrial/blockedperch50.js')),route.sourceDrift);
  check(name+' executed facility hash',hash(readFileSync(resolve(dir,'executed-game.mjs')))===provenance.executedSHA256);
  for(const c of f.captures) {
    const png=readFileSync(c.path);
    assert.equal(hash(png),c.sha256);assert.equal(png.readUInt32BE(16),1600);assert.equal(png.readUInt32BE(20),900);
    route.captures.push({name:c.name,path:c.path,sha256:c.sha256});
    if(!c.state.pose)continue;
    const bytes=readFileSync(c.state.pose.path),s=JSON.parse(bytes);
    assert.equal(hash(bytes),c.state.pose.sha256);
    const seed=Number(s.objects[0].name.replace(/^dragon-/,'')),d=new Dragon({lod:'near',seed});
    d.repose(0);const objects=[],meshes=[];
    d.group.traverse(o=>{objects.push(o);if(o.isMesh)meshes.push(o);});
    assert.equal(objects.length,s.objects.length);assert.equal(meshes.length,s.meshes.length);
    objects.forEach((o,i)=>{
      const p=s.objects[i];assert.equal(o.name,p.name);assert.equal(o.type,p.type);
      o.position.fromArray(p.p);o.quaternion.fromArray(p.q);o.scale.fromArray(p.s);o.visible=p.visible;
    });
    meshes.forEach((o,i)=>{
      const p=s.meshes[i];assert.equal(o.name,p.name);
      assert.equal(o.geometry.attributes.position.array.length,p.position.length);
      o.geometry.attributes.position.array.set(p.position);
    });
    const w=witness(d.group,surfaces);
    assert.equal(w.triangles,79088);assert.equal(w.meshes,70);assert.equal(w.hidden,0);
    assert.equal(w.covered,s.physical.covered);assert.equal(w.clear,s.physical.clear);
    if(w.covered)assert(Math.abs(w.minimum-s.physical.minimum)<1e-10);
    else assert.equal(s.physical.minimum,null,'serialized infinity means no finite overlap, not contact');
    let negative=null;
    if(w.covered) {
      d.group.position.y-=Math.max(1,w.minimum+1)/Math.min(...surfaces.map(s=>s.normal.y));
      negative=witness(d.group,surfaces);assert(!negative.clear,'actual translated complete mesh must be red');
    }
    route.replayed.push({name:c.name,sha256:hash(bytes),physical:w,negative});
    d.group.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
  }
  check(name+' every capture complete and clear',f.captures.every(c=>
    c.state.physical.clear&&c.state.physical.triangles===79088&&c.state.physical.hidden===0));
  check(name+' finite oracle samples complete and clear',f.physical?.length>0&&f.physical.every(r=>
    r.physical.clear&&r.physical.triangles===79088&&r.physical.hidden===0));
  route.minimumCovered=Math.min(...(f.physical??[]).filter(r=>r.physical.covered>0).map(r=>r.physical.minimum));
  report.routes.push(route);
}
const edge=report.routes.find(r=>r.name==='edge-departure');
check('edge route natural landings/takeoff/turn and actual boundary exit',
  edge.checks.filter(c=>c.name!=='natural second landing').every(c=>c.passed)&&
  edge.replayed.some(r=>r.name==='05-second-settled')&&
  read(resolve(root,'edge-departure/flow.json')).captures.find(c=>c.name==='05-second-settled').state.perched&&
  edge.edgeDeparture?.root[0]>-530);
const baseline=report.routes.find(r=>r.name==='z-direct'),candidate=report.routes.find(r=>r.name==='z-recovery-03');
check('original contact gate remains red, not replaced by safety',baseline.status==='FAIL'&&candidate.status==='FAIL'&&
  baseline.checks.some(c=>c.name.includes('0-30mm')&&!c.passed)&&candidate.checks.some(c=>c.name.includes('0-30mm')&&!c.passed));
check('actual game opt in recovery runs through real takeOff',candidate.recovery?.enabled&&candidate.recovery.recoveries.length>0,candidate.recovery);
check('default off actual game baseline does not recover',baseline.recovery?.enabled===false&&baseline.recovery.recoveries.length===0);
check('candidate presented geometry advances',candidate.progress.presentedWingSignatures>20&&candidate.progress.presentedPoseHashes>3,candidate.progress);
const old=read('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/contactaccept48/physical-hierarchy/physical.json').fixtures[1];
const fresh=read(resolve(root,'preserved-z-02/physical.json')).fixtures[0];
check('exact original z reproduces all 37 roots and independent witnesses',
  old.observations.length===37&&fresh.observations.length===37&&old.observations.every((r,i)=>
    JSON.stringify(r.root)===JSON.stringify(fresh.observations[i].root)&&JSON.stringify(r.physical)===JSON.stringify(fresh.observations[i].physical)));
check('exact original z retains 11 rejected observations',fresh.observations.filter(r=>r.envelope.poseRejected).length===11);
const recovered=read(resolve(root,'preserved-z-recovery-03/physical.json'));
check('original physical regression and adversaries remain passing',recovered.status==='PASS'&&
  recovered.fixtures[0].recovery.recoveries.length>0,recovered.fixtures[0].recovery);
const active=read(resolve(root,'active.json'));
const first=statSync(resolve(root,'edge-02/00-actualgame-airborne-entry.png')).birthtimeMs/1000-active.started_at;
check('first actual game original before eight minutes',first>=0&&first<480,{seconds:first});
const all=[];
function files(dir){for(const e of readdirSync(dir,{withFileTypes:true})){
  const p=resolve(dir,e.name);if(e.isDirectory())files(p);else all.push(p);
}}
files(resolve(repo.pathname,'dist'));
check('production excludes recovery and developer markers',all.filter(p=>p.endsWith('.js')||p.endsWith('.html')).every(p=>
  !/createBlockedPerchRecovery|sustained rejected perch|__recovery50|slopeedge50/.test(readFileSync(p,'utf8'))));
report.status=report.checks.every(c=>c.passed)?'PASS':'FAIL';
report.finished=new Date().toISOString();
writeFileSync(resolve(root,'verification.json'),JSON.stringify(report,null,2));
console.log(report.status,JSON.stringify(report.checks));
assert.equal(report.status,'PASS','verification failures retained');
