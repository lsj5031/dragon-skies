import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {checkSweep} from './departurecover58-oracle.mjs';
const dir=resolve(process.argv[2]);
const game=JSON.parse(readFileSync(resolve(dir,'game.json')));
const solids=game.setup.triangles.flatMap(s=>[[0,1,2],[0,2,3]].map(ids=>ids.map(i=>s.corners[i])));
const poses=[];
for(const capture of game.captures){
 const bytes=readFileSync(capture.path);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),capture.sha256);
 assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
 const pose=JSON.parse(readFileSync(resolve(dir,capture.name+'-pose.json')));
 const exact=checkSweep(pose.meshes,[0,0,0],solids);
 assert.equal(exact.triangles,79088);assert.equal(pose.meshes.length,70);
 poses.push({name:capture.name,triangles:exact.triangles,exactIntersections:exact.hits.length,
  first:exact.hits[0],originalPhysicalClear:pose.physical.clear,
  completeCoverProof:pose.coverProof.every(p=>p.complete&&p.maximumExcess<1e-9)});
}
const result={dir,gameStatus:game.status??'INCOMPLETE',error:game.error??null,
 images:poses.length,poses,scope:'Independent complete frozen actor finite triangle intersection oracle for each retained original capture. This does not replace or weaken the original signed-clearance, paw, route, source-integrity or outside gates.'};
writeFileSync(resolve(dir,'finite-audit.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
