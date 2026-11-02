import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {field79,coverage79} from '../src/assettrial/canopysource79-floor.js';
const prior=JSON.parse(readFileSync('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1438/B/corrected-matched/captures.json'));
const asset=prior.captures.find(c=>c.name==='whole-candidate77').asset,field=field79(asset.woodland74.actors,asset.placements,asset.woodland77.contacts);
test('actual unchanged tree support vanishes at the geometry perimeter without edge-distance assignment',()=>{
  assert.equal(field.roots.length,208);
  for(let i=0;i<=64;i++){
    const x=field.bounds.minX+(field.bounds.maxX-field.bounds.minX)*i/64,z=field.bounds.minZ+(field.bounds.maxZ-field.bounds.minZ)*i/64;
    for(const [a,b] of [[x,field.bounds.minZ],[x,field.bounds.maxZ],[field.bounds.minX,z],[field.bounds.maxX,z]])assert.deepEqual(coverage79(a,b,field),[0,0,0,0]);
  }
});
test('old77rectangle is not a coverage boundary; field stays continuous across it',()=>{
  let supported=0;
  for(let z=546;z<=615;z+=1.7)for(const x of [-25,73]){
    const a=coverage79(x-.01,z,field),b=coverage79(x+.01,z,field);
    assert(a.every((v,i)=>Math.abs(v-b[i])<.025));if(a[0]>.1)supported++;
  }
  assert(supported>20);
});
test('leaf fill is sparse relative to two native soil phases and interiors vary',()=>{
  let soil=0,litter=0,min=1,max=0;
  for(let x=-20;x<70;x+=1.1)for(let z=535;z<620;z+=1.3){
    const a=coverage79(x,z,field);assert(a.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
    soil+=a[0]+a[2];litter+=a[1]+a[3];min=Math.min(min,a[0]+a[2]);max=Math.max(max,a[0]+a[2]);
  }
  assert(litter/soil<.12);assert(max-min>.08);
});
