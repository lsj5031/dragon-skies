import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]),repo=resolve(new URL('..',import.meta.url).pathname);
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const game=read('game-aisle/flow.json'),physical=read('physical-hierarchy/physical.json');
assert.equal(game.status,'PASS');assert(game.checks.every(c=>c.passed));
assert(game.trusted.every(e=>e.trusted));
assert.equal(game.trusted.filter(e=>e.key==='e').length,3);
assert(game.trusted.some(e=>e.key==='a'));
assert.equal(physical.status,'PASS');assert(physical.checks.every(c=>c.passed));
assert.equal(physical.fixtures.reduce((n,f)=>n+f.observations.length,0),74);
for(const f of physical.fixtures){
 for(const o of f.observations){
  assert.equal(o.physical.triangles,79088);assert.equal(o.physical.hidden,0);
  assert(o.physical.clear);
 }
 assert(!f.negativeControl.clear);assert(!f.nonCoplanarAdversary.proposed.clear);
 assert(f.nonCoplanarAdversary.presented.clear);
}
const scope=read('scope-root/scope.json');
assert(scope.actual.presented.clear&&!scope.negativeControl.presented.clear);
assert(scope.negativeControl.envelope.accepted);
assert.equal(scope.sourceSHA256,hash(readFileSync(resolve(repo,'src/world/collision.js'))));
for(const [path,sha]of Object.entries(physical.sources))assert.equal(hash(readFileSync(resolve(repo,path))),sha,path);
const captures=read('hierarchy-captures/captures.json');
for(const c of captures.captures){
 const pose=readFileSync(resolve(root,'physical-hierarchy',c.name+'-pose.json'));
 assert.equal(c.snapshotSHA256,hash(pose));
 assert.deepEqual(c.state.physical,JSON.parse(pose).witness);
}
const pngs=[];
function walk(dir){
 for(const e of readdirSync(dir,{withFileTypes:true})){
  const p=resolve(dir,e.name);if(e.isDirectory())walk(p);
  else if(e.name.endsWith('.png')){
   const b=readFileSync(p),s=statSync(p);
   assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
   pngs.push({path:p,sha256:hash(b),width:1600,height:900,mtime:s.mtimeMs/1000});
  }
 }
}
walk(root);
const active=read('active.json'),first=pngs.find(p=>p.path.endsWith('/game/00-realgame-entry.png'));
const firstPhysical=statSync(resolve(root,'physical/physical.json')).birthtimeMs/1000;
assert(first.mtime-active.started_at<480);
assert(firstPhysical-active.started_at<480);
const report={status:'PASS',sourceUnchangedCheck:'Separate git diff --exit-code over tracked worktree required',
 game:{status:game.status,observations:game.observationCount,independentCompleteTriangleObservations:game.independent.length},
 physical:{status:physical.status,checks:physical.checks.length,completePoses:74,trianglesPerPose:79088},
 scope:{unsafeNegativeControlCaught:true,penetration:scope.negativeControl.presented.minimum},
 timing:{start:active.started_at,firstGameplayPNGSeconds:first.mtime-active.started_at,
 firstPhysicalReportSeconds:firstPhysical-active.started_at,elapsedSeconds:Date.now()/1000-active.started_at},
 captures:captures.captures.length,pngs,
 tools:Object.fromEntries(readdirSync(resolve(repo,'tools')).filter(n=>n.startsWith('contactaccept48-')).map(n=>[n,hash(readFileSync(resolve(repo,'tools',n)))])),
 warning:'Bounded discrete geometry and linear collision behavior only. No global safety, CG, GPU/FPS or historical-negative acceptance.'};
writeFileSync(resolve(root,'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,pngs:pngs.length,tools:Object.keys(report.tools)}));
