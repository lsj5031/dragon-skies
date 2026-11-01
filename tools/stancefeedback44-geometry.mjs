import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { installStanceFeedback } from '../src/assettrial/stancefeedback44-pose.js';

// Observe the real unchanged cover builder, not a different collision fixture.
// Only record names/returned cover positions. No branch/radius/response edits.
const raw=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
const observers=[
  ['world.source = s;','world.source = s; world.debugName = o.name;'],
  ['history.position.copy(f.position);',`history.position.copy(f.position);
    globalThis.__stanceCoverRows = worldCover.slice(0,coverCount).map(s=>({
      mesh:s.debugName,center:s.center.clone().add(offset).toArray(),radius:s.r}));`],
];
let source=raw.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`);
for(const [from,to] of observers){assert.equal(source.split(from).length,2);source=source.replace(from,to);}
const {createCollision}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2));
const c=createCollision({sources:[floor]});
const d=new Dragon({lod:'near',start:new THREE.Vector3(0,1.2,0),ground:()=>0,collision:c}),f=d.flight;
f.state={position:f.position,quaternion:f.quaternion,altitude:f.position.y};
d.repose(0);c.beginStep(f);c.protectObject(d.group,f);c.usePosedBodyEnvelope(f);c.protectObject(d.group,f);
const api=installStanceFeedback(d,new EventTarget());api.setEnabled(true);
f.perched=true;d._supportBlend=1;
Object.assign(d.controls,{wingFold:1,frontLegTuck:.5,hindLegTuck:.6,tailPitch:-.48,tailCurve:-.20,neckArch:.3});
const observations=[];
for(let i=0;i<120;i++){
  c.beginStep(f);d.repose(1/120);const envelope=c.protectObject(d.group,f);
  d.group.updateMatrixWorld(true);
  const feet=[Infinity,Infinity,Infinity,Infinity],v=new THREE.Vector3();
  d.group.traverseVisible(o=>{
    const m=/^(?:leg|toe|footclaw)(\d)/.exec(o.name);if(!m||!o.isMesh)return;
    const p=o.geometry.attributes.position;
    for(let k=0;k<p.count;k++)feet[+m[1]]=Math.min(feet[+m[1]],v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).y);
  });
  observations.push({step:i,root:f.position.y,feet,applied:api.state.applied,envelope});
}
const last=observations.at(-1),covers=globalThis.__stanceCoverRows,legs=[];
for(let i=0;i<4;i++){
  const rows=covers.filter(s=>new RegExp(`^(?:leg|toe|footclaw)${i}`).test(s.mesh));
  const bottom=Math.min(...rows.map(s=>s.center[1]-s.radius));
  const limiting=rows.find(s=>s.center[1]-s.radius===bottom);
  legs.push({leg:i,visibleMinimum:last.feet[i],coverMinimum:bottom,
    requiredVisibleGap:last.feet[i]-bottom,limiting});
}
assert(legs.every(l=>l.requiredVisibleGap>.03),'unchanged padded sphere covers require more than 30mm visible gap');
assert(legs.every(l=>l.visibleMinimum>=0),'actual mesh stays above plane');
const report={status:'EXPECTED_FAIL',sourceHash:createHash('sha256').update(raw).digest('hex'),observers,
  theorem:'For any unit plane normal n and a contained triangle vertex v, r >= |v-c| + 0.03. Hence n·v - (n·c-r) >= 0.03, strictly greater unless v-c is exactly -n times its length. A clear padded sphere therefore cannot permit a curved full paw minimum below 30mm. The measured cover overhang is additional to padding.',
  constraint:'Unchanged full triangle sphere covers and unchanged 0–30mm visible-foot band',
  legs,stance:api.state,observations,scope:'Actual full Dragon and unchanged collision cover builder on exact flat triangle plane; natural acquired-floor browser evidence is separate.'};
writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,legs,firstRoot:observations[0].root,lastRoot:last.root}));
