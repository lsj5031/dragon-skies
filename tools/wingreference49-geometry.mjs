import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Box3,Vector3,Triangle } from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { createCompactFoldTrial,createWingReferenceTrial } from '../src/assettrial/compactfold45.js';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={status:'RUNNING',rows:[]};
const positions=d=>d.wings.flatMap(w=>[w.lead,...w.fingers,w.mem,w.memArm])
 .map(m=>Array.from(m.geometry.attributes.position.array));
const meshState=d=>{const rows=[];d.group.traverse(o=>{if(o.isMesh)rows.push([o.material,o.visible]);});return rows;};
try{
 for(const lod of ['near','far']){
  const d=new Dragon({lod}),other=new Dragon({lod});
  const a=createWingReferenceTrial(d),b=createCompactFoldTrial(other);
  const sheets=d.wings.flatMap(w=>[w.mem,w.memArm]);
  const indices=sheets.map(m=>Array.from(m.geometry.index.array));
  const materials=meshState(d);assert(materials.length>20);
  for(const fold of [0,.7,.8394292560660658,.96,1]){
   d.controls.wingFold=other.controls.wingFold=fold;
   a.setEnabled(false);b.setEnabled(false);d.repose(0);other.repose(0);
   const off=positions(d);assert.deepEqual(off,positions(other));
   a.setEnabled(true);b.setEnabled(true);d.repose(0);other.repose(0);
   assert.deepEqual(d.controls,other.controls);
   assert.deepEqual(d.rig.j.head.pos.toArray(),other.rig.j.head.pos.toArray());
   assert.deepEqual(sheets.map(m=>Array.from(m.geometry.index.array)),indices);
   assert.deepEqual(meshState(d),materials);
   for(let s=0;s<2;s++)for(const name of ['mem','memArm'])
    assert.deepEqual(Array.from(d.wings[s][name].geometry.attributes.color.array),Array.from(other.wings[s][name].geometry.attributes.color.array));
   if(fold<=.7)assert.deepEqual(positions(d),positions(other));
   else assert.notDeepEqual(positions(d),positions(other));
   const wings=d.wings.map(w=>{
    const bounds=new Box3(),v=new Vector3();let area=0;
    for(const m of [w.lead,...w.fingers,w.mem,w.memArm]){
     const g=m.geometry,p=g.attributes.position;
     assert(Array.from(p.array).every(Number.isFinite));
     for(let i=0;i<p.count;i++)bounds.expandByPoint(v.fromBufferAttribute(p,i));
     if(m===w.mem||m===w.memArm)for(let i=0;i<g.index.count;i+=3)
      area+=new Triangle(...[0,1,2].map(k=>new Vector3().fromBufferAttribute(p,g.index.getX(i+k)))).getArea();
    }
    return {bounds:[bounds.min.toArray(),bounds.max.toArray()],area,topology:[w.mem,w.memArm].map(m=>[m.geometry.attributes.position.count,m.geometry.index.count/3])};
   });
   assert(wings.every(w=>w.area>0));
   report.rows.push({lod,fold,wings});
   a.setEnabled(false);d.repose(0);assert.deepEqual(positions(d),off);
  }
  a.dispose();a.dispose();assert(!Object.hasOwn(d.rig,'_poseWing'));
  assert(d.wings.every(w=>!Object.hasOwn(w.mem,'update')&&!Object.hasOwn(w.memArm,'update')));
 }
 const d=new Dragon({lod:'near'}),a=createWingReferenceTrial(d),b=createWingReferenceTrial(d);
 a.setEnabled(true);assert.throws(()=>b.setEnabled(true),/already owned/);
 const successor=()=>{};d.rig._poseWing=successor;a.dispose();assert.equal(d.rig._poseWing,successor);
 b.dispose();assert.throws(()=>createCompactFoldTrial(d,{fullWingFold:true,membraneFold:true}),/Choose one/);
 report.status='PASS';console.log('PASS: near/far topology, paint, finite geometry, exact restore, unfolded identity, isolation and ownership');
}catch(e){report.status='FAIL';report.error=e.stack;throw e;}
finally{writeFileSync(resolve(out,'geometry.json'),JSON.stringify(report,null,2));}
