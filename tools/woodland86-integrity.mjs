import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,lstatSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(new URL('..',import.meta.url).pathname),out=resolve(process.argv[2]);
const json=p=>JSON.parse(readFileSync(p)),hash=b=>createHash('sha256').update(b).digest('hex');
const before=json(resolve(out,'before86/contact.json')),after=json(resolve(out,'after86/contact.json'));
assert(before.pass&&after.pass);assert.equal(after.asset.collisionTriangles-before.asset.collisionTriangles,34787);
for(const k of ['placements','woodland74','woodland78','woodland79'])assert.deepEqual(after.asset.state[k],before.asset.state[k],k);
assert.equal(after.asset.state.triangles,before.asset.state.triangles);
for(const r of [before,after])for(const c of r.cases)for(const f of c.frames){
 const b=readFileSync(f.file);assert.equal(hash(b),f.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
}
const minimumMargins=Object.fromEntries(after.cases.map(c=>[c.name,c.minimumMargin]));
for(const x of Object.values(minimumMargins))assert(x>=-1e-6);
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
const rows=execFileSync('git',['-C',root,'ls-tree','-r','-z','a766f9105b118d41afcb51d03606e1918968e4b1']).toString().split('\0').filter(Boolean);
let exact=0;
for(const row of rows){const[m,p]=row.split('\t');if(owners.has(p))continue;const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),m.split(' ')[2],p);exact++;}
assert(lstatSync(resolve(root,'node_modules')).isSymbolicLink());
const source=hash(readFileSync(resolve(root,'public/woodland85/island_tree_original_leaves.glb')));
assert.equal(source,'37d68fbf9eb8c2af6cc6f741fa7717a5072a12fd5ed1f0327384167a4a826450');
const result={pass:true,addedExactRootTriangles:34787,beforeCollisionTriangles:before.asset.collisionTriangles,
 afterCollisionTriangles:after.asset.collisionTriangles,baselineFilesOutsideThreeOwnersExact:exact,
 sourceRootLeavesPBRProvenanceUnchanged:true,baseline208Trees240FernsAndFloorExact:true,
 firstContactElapsedSeconds:statSync(before.cases[0].frames[0].file).mtimeMs/1000-1793600085.876348,
 independentBodySphereMargins:minimumMargins,scope:'production body sphere vs every exact trunk triangle using independent THREE.Triangle, not solver.nearest; not a new all-rig continuous proof',
 screenshots:before.cases.reduce((n,c)=>n+c.frames.length,0)+after.cases.reduce((n,c)=>n+c.frames.length,0),
 globalSolverDragonLightsCameraTerrainUnchanged:true,aestheticsAccepted:false};
writeFileSync(resolve(out,'integrity86.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
