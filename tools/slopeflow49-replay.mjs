import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {Dragon} from '../src/dragon/dragon.js';
import {createSlopeFixture} from './slopeflow49-fixture.mjs';
const out=resolve(process.argv[2]),fixture=createSlopeFixture(),records=[];
for(const name of ['02-first-settled','05-second-settled']){
  const bytes=readFileSync(resolve(out,name+'-pose.json')),snapshot=JSON.parse(bytes);
  const seed=Number(snapshot.objects[0].name.replace(/^dragon-/,''));
  assert(Number.isFinite(seed),'source player seed required');
  const d=new Dragon({lod:'near',seed});d.repose(0);
  const objects=[],meshes=[];
  d.group.traverse(o=>{objects.push(o);if(o.isMesh)meshes.push(o);});
  assert.equal(objects.length,snapshot.objects.length);
  assert.equal(meshes.length,snapshot.meshes.length);
  objects.forEach((o,i)=>{
    const s=snapshot.objects[i];assert.equal(o.name,s.name);assert.equal(o.type,s.type);
    o.position.fromArray(s.p);o.quaternion.fromArray(s.q);o.scale.fromArray(s.s);o.visible=s.visible;
  });
  meshes.forEach((o,i)=>{
    const s=snapshot.meshes[i];assert.equal(o.name,s.name);
    assert.equal(o.geometry.attributes.position.array.length,s.position.length);
    o.geometry.attributes.position.array.set(s.position);
  });
  const physical=fixture.witness(d.group),contacts=fixture.contacts(d.group);
  assert.equal(physical.triangles,79088);assert.equal(physical.hidden,0);
  assert.equal(physical.covered,snapshot.physical.covered);
  assert(Math.abs(physical.minimum-snapshot.physical.minimum)<1e-10);
  assert.equal(physical.clear,snapshot.physical.clear);
  assert(contacts.paws.every((p,i)=>Math.abs(p.minimum-snapshot.contacts.paws[i].minimum)<1e-10));
  const originalY=d.group.position.y;
  d.group.position.y-=.05;
  const penetrating=fixture.witness(d.group);
  assert(!penetrating.clear,'actual complete natural pose translated into slope must be red');
  d.group.position.y=originalY+1;
  const hovering={physical:fixture.witness(d.group),contacts:fixture.contacts(d.group)};
  assert(hovering.physical.clear&&!hovering.contacts.allInBand,'geometric clearance cannot certify natural paw contact');
  records.push({name,sha256:createHash('sha256').update(bytes).digest('hex'),
    physical,contacts,negativeControls:{penetrating,hovering}});
}
writeFileSync(resolve(out,'replay.json'),JSON.stringify({status:'PASS',records},null,2));
console.log('PASS: both complete natural poses replay; penetration and safe-hover negatives remain red for their respective gates');
