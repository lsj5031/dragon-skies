import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { createCollision } from '../src/world/collision.js';
import { installStanceFeedbackWithExactSupport } from '../src/assettrial/exactpaw45-pose.js';

const rows = [];
for (const enabled of [false, true]) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2));
  const c = createCollision({sources:[floor]});
  const d = new Dragon({lod:'near',start:new THREE.Vector3(0,1.2,0),ground:()=>0,collision:c});
  const f=d.flight;
  f.state={position:f.position,quaternion:f.quaternion,altitude:f.position.y};
  d.repose(0);c.beginStep(f);c.protectObject(d.group,f);c.usePosedBodyEnvelope(f);c.protectObject(d.group,f);
  c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
  const canvas=new EventTarget(),api=installStanceFeedbackWithExactSupport(d,canvas);
  const original=d._supportPose,apply=d._applyPose;
  assert.equal(api.state.enabled,false);assert.equal(d._supportPose,original);
  api.setEnabled(enabled);f.perched=true;d._supportBlend=1;
  Object.assign(d.controls,{wingFold:1,frontLegTuck:.5,hindLegTuck:.6,tailPitch:-.48,tailCurve:-.20,neckArch:.3});
  const observations=[];
  for(let i=0;i<480;i++) {
    c.beginStep(f);d.repose(1/120);const envelope=c.protectObject(d.group,f);
    d.group.updateMatrixWorld(true);
    const feet=[Infinity,Infinity,Infinity,Infinity],v=new THREE.Vector3();
    let minimum=Infinity,triangles=0;
    d.group.traverseVisible(o=>{
      if(!o.isMesh)return;
      const p=o.geometry.attributes.position,m=/^(?:leg|toe|footclaw)(\d)/.exec(o.name);
      triangles+=(o.geometry.index?.count??p.count)/3;
      for(let k=0;k<p.count;k++) {
        const y=v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).y;
        minimum=Math.min(minimum,y);if(m)feet[+m[1]]=Math.min(feet[+m[1]],y);
      }
    });
    observations.push({step:i,root:f.position.y,feet,minimum,triangles,envelope});
  }
  api.setEnabled(false);assert.equal(d._supportPose,original);assert.equal(d._applyPose,apply);
  api.dispose();api.dispose();
  rows.push({enabled,observations,last:observations.at(-1)});
}
const exact=rows[1].last;
const report={status:exact.feet.every(y=>y>=0&&y<.03)?'PASS':'FAIL',
  scope:'Actual full Dragon on registered solid plane, bounded proof, not natural E landing',
  rows};
writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,rows:rows.map(r=>({enabled:r.enabled,last:r.last}))}));
assert(rows.every(r=>r.observations.every(o=>o.minimum>=0&&o.triangles===79088)));
assert.equal(report.status,'PASS','strict original 0–30mm band');
