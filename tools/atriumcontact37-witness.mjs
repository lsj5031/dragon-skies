import * as THREE from 'three';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const path=resolve(process.argv[2]), output=resolve(process.argv[3]);
const bytes=readFileSync(path), report=JSON.parse(bytes);
const sample=report.samples.findLast(s=>s.witness?.bodyProjects?.length);
assert(sample,'actual traced body projections required');
const records=sample.witness.bodyProjects;
const unique=[...new Map(records.map(r=>[r.triangle.join(','),r])).values()];
assert.equal(unique.length,2,'retain exact two-surface witness, never assume a generic roof');
const surfaces=unique.map(r=>new THREE.Triangle(...[0,3,6].map(i=>
  new THREE.Vector3(...r.triangle.slice(i,i+3)))));
const planes=surfaces.map(t=>t.getPlane(new THREE.Plane()));
assert(Math.abs(planes[0].normal.dot(planes[1].normal))>1-1e-10);
const gap=Math.abs(planes[0].distanceToPoint(surfaces[1].a));
const radius=report.fixture.radius;
const trajectory=records.slice(0,2).map(r=>{
  const start=new THREE.Vector3(...r.before),end=start.clone().add(new THREE.Vector3(...r.delta));
  return {start:start.toArray(),end:end.toArray(),samples:[0,.25,.5,.75,1].map(t=>{
    const p=new THREE.Vector3().lerpVectors(start,end,t);
    const distances=surfaces.map(s=>s.closestPointToPoint(p,new THREE.Vector3()).distanceTo(p));
    return {t,position:p.toArray(),distances,penetrations:distances.map(d=>radius-d)};
  })};
});
assert(gap<2*3.39,'strict body gate cannot fit between these actual surfaces');
assert(trajectory.every(t=>t.samples.every(s=>Math.min(...s.distances)<3.39)));
const result={input:path,sha256:createHash('sha256').update(bytes).digest('hex'),
  sample:sample.name,radius,strictClearance:3.39,surfaces:unique.map(r=>r.triangle),
  parallelGap:gap,minimumRequiredGap:2*3.39,trajectory,
  conclusion:'True body-sphere overlap in an infeasible basement gap. This is not open-shell containment or a small-cover-only false positive. Exact surfaces and gates remain unchanged.',
  limits:'Bounded actual witness only. Does not prove ordinary landing, continuous full-rig safety or global safety.'};
writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({passed:true,gap,minimumRequiredGap:2*3.39,output}));
