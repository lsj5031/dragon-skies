import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function validateDenseRows(rows,{collectFailures=false}={}) {
  assert(rows.length<=244);
  const failures=[];
  for(const [i,row]of rows.entries()){
    try {
    assert.equal(row.index,i,'no dropped or duplicated route rows');
    assert(Number.isFinite(row.time));
    assert.equal(row.camera.position.length,3);assert(row.camera.position.every(Number.isFinite));
    assert.equal(row.camera.quaternion.length,4);assert(row.camera.quaternion.every(Number.isFinite));
    assert(Math.abs(Math.hypot(...row.camera.quaternion)-1)<1e-9,'unit camera orientation');
    assert.equal(row.visibility.wingSamples,124);assert.equal(row.visibility.crownSamples,284);
    assert.equal(row.visibility.wingWorldBlocked,0);assert.equal(row.visibility.worldBlocked,0);
    assert.equal(row.meshes,70);assert.equal(row.triangles,79088);assert.equal(row.hidden,0);
    assert.equal(row.blocked.length,0);assert(row.framed);
    assert.equal(row.projected.length,8);
    assert(row.projected.every(p=>Math.abs(p[0])<=.9&&Math.abs(p[1])<=.9&&p[2]>-1&&p[2]<1));
    if(i){
      const previous=rows[i-1],dt=row.time-previous.time;
      assert(Math.abs(dt-1/120)<1e-9,'original sequential simulation tick, not disjoint poses');
      const travel=Math.hypot(...row.camera.position.map((v,k)=>v-previous.camera.position[k]));
      const dot=row.camera.quaternion.reduce((sum,v,k)=>sum+v*previous.camera.quaternion[k],0);
      const angle=2*Math.acos(Math.min(1,Math.abs(dot)));
      assert(travel<=60*dt+1e-6);assert(angle<=Math.PI*dt+1e-6);
    }
    } catch(error) {
      if(!collectFailures)throw error;
      failures.push({index:i,time:row.time,message:error.message});
    }
  }
  const chunks=[];let previousHash=null;
  for(let offset=0;offset<rows.length;offset+=20){
    const chunk=rows.slice(offset,offset+20),digest=hash({previousHash,rows:chunk});
    chunks.push({start:offset,end:offset+chunk.length-1,count:chunk.length,
      firstTime:chunk[0].time,lastTime:chunk.at(-1).time,previousHash,hash:digest,
      failedIndices:failures.filter(f=>f.index>=offset&&f.index<offset+chunk.length).map(f=>f.index)});
    previousHash=digest;
  }
  return {measuredRows:rows.length,verifiedRows:rows.length-failures.length,requiredRows:244,remainingRows:244-rows.length,
    complete:rows.length===244,allGatesPass:failures.length===0,failures,chunks,prefixHash:hash(rows),lastTime:rows.at(-1)?.time??null,
    checkpointKind:'Immutable oracle-result verification only; not a gameplay state checkpoint'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=resolve(process.argv[2]),text=readFileSync(out+'/dense-rows.jsonl','utf8');
  assert(text.endsWith('\n'),'truncated row must not be silently skipped');
  const rows=text.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));
  const report=validateDenseRows(rows,{collectFailures:true});
  if(process.argv[3]){
    const priorText=readFileSync(resolve(process.argv[3]),'utf8'),prior=JSON.parse(priorText).dense.dense.steps;
    const fields=['name','time','visibility','position','camera','blocked','framed','projected','meshes','triangles','hidden'];
    const count=Math.min(rows.length,prior.length);
    for(let i=0;i<count;i++)for(const field of fields)assert.deepEqual(rows[i][field],prior[i][field],`original prior row${i} ${field}`);
    report.priorPrefixParity={rowsCompared:count,mismatches:0,receiptHash:hash(priorText)};
  }
  const receipt=JSON.parse(readFileSync(out+'/completion.json'));
  assert.equal(receipt.dense.trace.boundViolations,0);
  assert.equal(receipt.dense.trace.pathContactViolations??0,0);
  report.sourceHashes=receipt.dense.sourceHashes;
  report.oracle='Original raw Three Raycaster, transient conservative geometry bounds; no indexed visibility oracle';
  writeFileSync(out+'/dense-verified-chunks.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  if(!report.allGatesPass)process.exitCode=1;
}
