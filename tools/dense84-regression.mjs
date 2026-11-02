import assert from 'node:assert/strict';
import {validateDenseRows} from './dense84-verify.mjs';
const rows=Array.from({length:244},(_,index)=>({index,time:33+index/120,
  visibility:{wingSamples:124,crownSamples:284,wingWorldBlocked:0,worldBlocked:0},
  meshes:70,triangles:79088,hidden:0,blocked:[],framed:true,
  projected:Array.from({length:8},()=>[.5,.5,.5]),
  camera:{position:[index/120,0,10],quaternion:[0,0,0,1]}}));
assert.equal(validateDenseRows(rows.slice(0,70)).remainingRows,174);
assert(validateDenseRows(rows).complete);
const bad=change=>{const copy=structuredClone(rows);change(copy);assert.throws(()=>validateDenseRows(copy));};
bad(a=>a.splice(70,1));bad(a=>a[70].index=69);bad(a=>a[70].time+=1);
bad(a=>a[70].visibility.wingSamples--);bad(a=>a[70].visibility.worldBlocked++);
bad(a=>a[70].triangles--);bad(a=>a[70].hidden++);
bad(a=>a[70].projected[0][0]=.901);bad(a=>a[70].camera.position[0]+=10);
bad(a=>a[70].camera.quaternion=[0,1,0,0]);
bad(a=>a[70].camera.quaternion=[0,0,0,2]);
const failed=structuredClone(rows);for(let i=219;i<=238;i++)failed[i].framed=false;
const audit=validateDenseRows(failed,{collectFailures:true});
assert(audit.complete);assert(!audit.allGatesPass);assert.equal(audit.verifiedRows,224);
assert.equal(audit.failures.length,20);assert.equal(audit.remainingRows,0);
assert.throws(()=>validateDenseRows(failed),'collecting complete evidence must not weaken the strict gate');
const prefix=validateDenseRows(rows.slice(0,70)),extended=validateDenseRows(rows.slice(0,90));
assert.deepEqual(prefix.chunks.slice(0,3),extended.chunks.slice(0,3),'completed chunk hashes stable across verification continuation');
console.log(JSON.stringify({status:'PASS',negativeCases:11,verifiedChunkContinuation:true}));
