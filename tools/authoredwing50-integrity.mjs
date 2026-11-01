import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = new URL('..',import.meta.url);
const out = resolve(process.argv[2]); mkdirSync(out,{recursive:true});
const read = p => readFileSync(new URL(p,root));
const sha = b => createHash('sha256').update(b).digest('hex');
const data = JSON.parse(read('public/authoredwing50/wings.json'));
const report = { checks:[], license:data.license, sourceSHA256:data.sourceSHA256,
  outputSHA256:sha(read('public/authoredwing50/wings.json')), topology:[], unchanged:{} };
function check(name,value) { assert(value,name);report.checks.push(name); }
check('exact original CC0 mesh hash',data.sourceSHA256===sha(read('public/dragon32-cethiel/dragon.dae')));
check('exact original texture hash',data.textureSHA256===sha(read('public/dragon32-cethiel/dragon.png')));
check('exact acquired license',data.license==='CC0-1.0');
for(const wing of data.wings) {
  const faces=[];
  for(let i=0;i<wing.corners.length;i+=3)faces.push(wing.corners.slice(i,i+3).map(c=>c.sourceVertex));
  const edges=new Map(), directed=new Map(),vertices=new Set();
  for(const f of faces)for(let k=0;k<3;k++){
    const a=f[k],b=f[(k+1)%3],key=[a,b].sort((a,b)=>a-b).join(',');
    vertices.add(a);edges.set(key,(edges.get(key)??0)+1);
    directed.set(`${a},${b}`,(directed.get(`${a},${b}`)??0)+1);
  }
  check(`${wing.side}: closed manifold`,[...edges.values()].every(n=>n===2));
  check(`${wing.side}: consistently oriented`,[...directed].every(([e,n])=>{
    const [a,b]=e.split(',');return n===1&&directed.get(`${b},${a}`)===1;
  }));
  const reached=new Set(),pending=[faces[0][0]];
  while(pending.length){
    const a=pending.pop();if(reached.has(a))continue;reached.add(a);
    for(const edge of edges.keys()){
      const [x,y]=edge.split(',').map(Number);
      if(x===a&&!reached.has(y))pending.push(y);
      if(y===a&&!reached.has(x))pending.push(x);
    }
  }
  check(`${wing.side}: single complete connected lobe`,reached.size===vertices.size);
  check(`${wing.side}: exact topology`,vertices.size===23&&edges.size===63&&faces.length===42&&
    vertices.size-edges.size+faces.length===2&&wing.sourceFaces.length===41);
  check(`${wing.side}: original finite positions UVs weights retained`,wing.corners.every(c=>
    [...c.p,...c.n,...c.uv,...Object.values(c.weights)].every(Number.isFinite)&&
    Math.abs(Object.values(c.weights).reduce((a,b)=>a+b,0)-1)<1e-5));
  report.topology.push({side:wing.side,vertices:vertices.size,edges:edges.size,triangles:faces.length});
}
const base='10d28388ed0c189f79ff3d626f74394fe9d4b1b0';
for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js',
  'src/dragon/flight.js','src/world/collision.js','tools/foldtest.mjs',
  'tools/contact9-bounds-regression.mjs','tools/wingreference49-history.mjs']) {
  const old=execFileSync('git',['-C',root.pathname,'show',`${base}:${p}`]);
  check(`unchanged trusted base ${p}`,old.equals(read(p)));report.unchanged[p]=sha(old);
}
for(const p of ['dist/authoredwing50','dist/dragon32-cethiel'])check(`not shipped ${p}`,!existsSync(new URL(p,root)));
for(const p of readdirSync(new URL('dist/assets',root)).filter(p=>p.endsWith('.js'))) {
  check(`production code exclusion ${p}`,!read('dist/assets/'+p).toString().match(/authoredwing50|wingAsset|__authoredWing50/));
}
report.pass=true;
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
