import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const base='232ccb28b7806c71b7b372c404ab11444a018034',checks=[];
const tracked=execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n');
let preserved=0;
for(const line of tracked){
 const [meta,path]=line.split('\t');
 if(!/^(public\/|src\/world\/|src\/dragon\/|src\/main.js$|index.html$|package(-lock)?\.json$|tools\/build.mjs$)/.test(path))continue;
 const b=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);
 preserved++;
}
checks.push('all '+preserved+' protected assets/world/hero/flight/collision/camera/build inputs byte-identical to authorized base');
const source=JSON.parse(readFileSync(resolve(out,'source-verified.json')));assert(source.pass);
checks.push('same raw 18 PNGs, original Blend and exact fullLOD1 GLB, retained roundtrip correspondence');
const walk=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?walk(p):[p];});
const dist=walk(resolve(root,'dist'));
assert(!dist.some(p=>/canopysource64|forestasset63/.test(relative(resolve(root,'dist'),p))));
assert(!dist.filter(p=>p.endsWith('.js')).some(p=>/canopysource64|__canopy64|fir_b_author_lod1/.test(readFileSync(p,'utf8'))));
checks.push('production excludes acquired canopy/fern bundles, trial factory and loader identity seam');
const pairs=JSON.parse(readFileSync(resolve(out,'pairs/pairs.json')));assert(pairs.pass);
assert.equal(pairs.captures.length,6);
checks.push('six original 1600x900 baseline/after PNGs with exact camera/time/hero/lights/collision/geometry/maps/alpha parity');
for(const c of pairs.captures){const b=readFileSync(c.file);assert.equal(createHash('sha256').update(b).digest('hex'),c.sha256);}
checks.push('all matched original PNG SHA256 hashes reverified');
const forest=JSON.parse(readFileSync(resolve(out,'checks/forest-checks.json')));
const detail=JSON.parse(readFileSync(resolve(out,'detail/detail-checks.json')));
const late=JSON.parse(readFileSync(resolve(out,'late/late-decode.json')));
assert(forest.pass&&detail.pass&&late.pass);
assert.equal(forest.checks.length,18);assert.equal(detail.checks.length,5);assert.equal(late.checks.length,2);
checks.push('existing forest18/detail5/late2 assertions pass without weaker gates');
writeFileSync(resolve(out,'integrity.json'),JSON.stringify({pass:true,base,checks},null,2));
console.log(JSON.stringify({pass:true,checks}));
