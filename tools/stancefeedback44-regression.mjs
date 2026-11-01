import assert from 'node:assert/strict';
import { writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { installStanceFeedback } from '../src/assettrial/stancefeedback44-pose.js';
const root = new URL('../', import.meta.url).pathname;
const base = 'ce17dadec9e26908f75ccf979a830fcb02a13c63';
const preserved = ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/flight.js',
  'src/world/collision.js','src/main.js','src/assettrial/plantedstance43-pose.js',
  'src/assettrial/plantedstance43.js','src/assettrial/plantedstance43.html',
  'tools/plantedstance43-trial.mjs','tools/plantedstance43-regression.mjs',
  'tools/plantedstance43-fold.mjs','tools/plantedstance43.md'];
for (const p of preserved) assert.deepEqual(readFileSync(root+p),
  execFileSync('git',['-C',root,'show',base+':'+p]),p+' must remain exact');
const make = () => new Dragon({ lod: 'near', start: new THREE.Vector3(0,1.2,0),
  ground: () => 0, collision: {contactHeight: () => 0, projectSphere() {}} });
const a=make(), b=make(), canvas=new EventTarget(), original=b._supportPose, apply=b._applyPose;
for (const d of [a,b]) d.flight.state={position:d.flight.position,quaternion:d.flight.quaternion,altitude:1.2};
const api=installStanceFeedback(b,canvas);
assert.equal(b._supportPose,original); assert.equal(b._applyPose,apply);
const meshes=d=>{const m=[];d.group.traverse(o=>{if(o.isMesh)m.push(o);});return m;};
const am=meshes(a),bm=meshes(b);
const same=(all,label)=>{
  for(let i=0;i<am.length;i++){
    const x=am[i],y=bm[i];assert.equal(x.name,y.name);
    if(!all&&/^(leg|toe|footclaw)\d/.test(x.name))continue;
    for(const key of ['position','normal','color'])if(x.geometry.attributes[key])
      assert.deepEqual(y.geometry.attributes[key].array,x.geometry.attributes[key].array,label+' '+x.name+' '+key);
    assert.deepEqual(y.position.toArray(),x.position.toArray(),label+' '+x.name);
    assert.deepEqual(y.quaternion.toArray(),x.quaternion.toArray(),label+' '+x.name);
    assert.equal(y.visible,x.visible);
  }
};
let active=0;
for(let i=0;i<237;i++){
  const perched=i>=40&&i<147;
  for(const d of [a,b]){
    d.flight.perched=perched;d.flight.t=i/60;
    Object.assign(d.controls,{wingFold:perched?1:i/237,flapPhase:i*.13,frontLegTuck:.5,hindLegTuck:.6});
  }
  api.setEnabled(true);a.repose(1/120);b.repose(1/120);same(!perched,'phase '+i);
  if(api.state.applied){active++;assert.equal(api.state.legs.length,4);assert(api.state.legs.every(l=>l.feasible));}
}
assert(active>0);
// Remove support-history differences before comparing method behavior itself.
for(const d of [a,b]){d.flight.perched=false;d._supportBlend=0;d.flight.position.set(0,20,0);}
for(const enabled of [false,true]){
  api.setEnabled(enabled);a.repose(0);b.repose(0);same(true,'airborne exact');
  assert.deepEqual(b.group.position.toArray(),a.group.position.toArray());
}
for(const d of [a,b]){d.flight.arrive(new THREE.Vector3(3,50,8),.7);d.repose(0);}
same(true,'arrival exact');assert(!api.state.applied);
canvas.dispatchEvent(new Event('webglcontextlost'));
assert(!api.state.enabled);assert.equal(b._supportPose,original);assert.equal(b._applyPose,apply);
canvas.dispatchEvent(new Event('webglcontextrestored'));assert(api.state.enabled);
api.dispose();api.dispose();api.setEnabled(true);
assert(api.state.disposed&&!api.state.enabled);
assert.equal(b._supportPose,original);assert.equal(b._applyPose,apply);
assert(!Object.hasOwn(b,'_supportPose'));assert(!Object.hasOwn(b,'_applyPose'));
const report={status:'PASS',phases:237,active,preserved,checks:[
  'actual original full mesh arrays protected','default-off exact method and own-property identity',
  'all airborne geometry exact','four-leg bounded execution','exact arrival',
  'context restoration','idempotent exact teardown'],scope:'Unit fixture, not collision/rendered acceptance'};
writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
