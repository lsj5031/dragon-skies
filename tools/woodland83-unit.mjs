import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {field79,coverage79} from '../src/assettrial/canopysource79-floor.js';
import {anchors76,placements76} from '../src/assettrial/canopysource76-pockets.js';
const report=JSON.parse(readFileSync(resolve(process.env.WOODLAND83_EVIDENCE,'matched83/captures.json')));
const asset=report.captures.find(c=>c.name==='whole-before79').asset;
const original=asset.placements,contacts=asset.woodland79.contacts;
const changed=original.map(p=>p.x===28.5&&p.z===579?{...p,kind:'author-island-tree-01-LOD0',rootedTree:true}:p);
test('different rooted tree preserves exact ordered near anchors and all192ferns',()=>{
 const before=anchors76(original,contacts),after=anchors76(changed,contacts);
 assert.equal(before.filter(p=>p.root).length,7);
 assert.deepEqual(after,before);
 assert.deepEqual(placements76(after,(x,z)=>x*.1+z*.2),placements76(before,(x,z)=>x*.1+z*.2));
});
test('different rooted tree preserves all208root field points and coverage exactly',()=>{
 const before=field79(asset.woodland74.actors,original,contacts),after=field79(asset.woodland74.actors,changed,contacts);
 assert.equal(after.roots.length,208);assert.deepEqual(after,before);
 for(let x=-170;x<=100;x+=3.3)for(let z=390;z<=650;z+=4.7)assert.deepEqual(coverage79(x,z,after),coverage79(x,z,before));
});
