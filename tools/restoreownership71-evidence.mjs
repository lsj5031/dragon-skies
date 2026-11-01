// Read-only analysis of saved originals. Does not rerun or award a route gate.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [fixture,out]=process.argv.slice(2).map(p=>resolve(p));
const root=new URL('../',import.meta.url).pathname;
const read=name=>readFileSync(resolve(fixture,name));
const json=name=>JSON.parse(read(name));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const game=json('game.json'),provenance=json('provenance.json'),audit=json('finite-audit.json');
const captures=game.captures.map(c=>{
 const png=read(c.name+'.png'),poseBytes=read(c.name+'-pose.json'),pose=JSON.parse(poseBytes);
 assert.equal(hash(png),c.sha256,'retained original screenshot hash');
 assert.equal(png.readUInt32BE(16),1600);
 assert.equal(png.readUInt32BE(20),900);
 const triangles=pose.meshes.reduce((n,m)=>n+(m.index?.length??m.position.length/3)/3,0);
 assert.equal(triangles,79088);
 const frozen=audit.poses.find(p=>p.name===c.name);
 assert(frozen?.completeCoverProof && frozen.triangles===triangles);
 assert.equal(frozen.exactIntersections,0);
 return {name:c.name,width:1600,height:900,pngSha256:hash(png),
  poseSha256:hash(poseBytes),meshes:pose.meshes.length,triangles,
  savedFrozenAudit:{completeCoverProof:true,exactIntersections:0}};
});
const sourceDifferences=[];
for(const [path,expected] of Object.entries(provenance.files)){
 const actual=hash(readFileSync(resolve(root,path)));
 if(actual!==expected)sourceDifferences.push(path);
}
assert.deepEqual(sourceDifferences,['src/world/collision.js'],
 'only the assigned collision source differs from retained original provenance');
const result={retainedIntegrityPassed:true,fixture,routeStatus:game.status,
 completeRoute:false,error:game.error?.split('\n')[0],
 savedFrozenAuditRouteStatus:audit.gameStatus,captures,
 sourceFilesCompared:Object.keys(provenance.files).length,sourceDifferences,
 missingFinalObservations:!Array.isArray(game.observations),
 scope:'Saved exact70 floor originals only. Frozen audit is historical, not recomputed. Original floor remains FAIL; no recovery browser, route, travel or continuous-safety pass.'};
assert.equal(game.status,'FAIL','retain the original incomplete route failure');
writeFileSync(out,JSON.stringify(result,null,2));console.log({
 retainedIntegrityPassed:true,routeStatus:game.status,captures:captures.length,
 sourceFilesCompared:result.sourceFilesCompared,sourceDifferences});
