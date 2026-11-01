import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [before,after,out]=process.argv.slice(2).map(p=>resolve(p));
const game=JSON.parse(readFileSync(resolve(after,'game.json')));
const stable=bytes=>JSON.stringify(JSON.parse(bytes),(k,v)=>
 ['ms','buildMs','solveMs','snapshotMs','transactionMs'].includes(k)?undefined:v);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const rows=game.captures.map(({name})=>{
 const old=readFileSync(resolve(before,name+'-pose.json'),'utf8');
 const current=readFileSync(resolve(after,name+'-pose.json'),'utf8');
 assert.equal(hash(stable(current)),hash(stable(old)),name+' complete retained presentation differs');
 return {name,before:hash(old),after:hash(current),nonTimingPoseHash:hash(stable(current))};
});
writeFileSync(out,JSON.stringify({passed:true,before,after,rows,
 scope:'Full retained original pose JSON including every mesh coordinate/index/world matrix, root/orientation, controls, physical witnesses, paws, complete cover proofs and non-timing envelopes. Not missing route observations.'},null,2));
console.log({passed:true,poses:rows.length});
