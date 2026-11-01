import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import * as THREE from 'three';
const root=new URL('..',import.meta.url), out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const read=p=>readFileSync(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
const data=JSON.parse(read('public/authoredmotion51/wings.json'));
const prior=JSON.parse(read('public/authoredwing50/wings.json'));
const report={checks:[],unchanged:{},restErrors:[],sourceSHA256:data.sourceSHA256,
  assetSHA256:sha(read('public/authoredmotion51/wings.json')),jointIDs:data.joints.map(j=>j.name)};
function check(name,ok){assert(ok,name);report.checks.push(name);}
assert.deepEqual(data.wings,prior.wings);
check('every prior source corner ID UV weight face and explicit cap unchanged',true);
check('genuine source mesh hash',data.sourceSHA256===sha(read('public/dragon32-cethiel/dragon.dae')));
check('genuine source texture hash',data.textureSHA256===sha(read('public/dragon32-cethiel/dragon.png')));
check('exact extracted lobe hash',data.extractedWingSHA256===sha(read('public/authoredwing50/wings.json')));
check('CC0 author source',data.license==='CC0-1.0');
check('32 unique genuine joint IDs',new Set(data.joints.map(j=>j.name)).size===32);
for(const w of data.wings) {
  const F=new THREE.Matrix4().set(12,0,0,-12*w.root[0],0,0,12,-12*w.root[2],0,-12,0,12*w.root[1],0,0,0,1);
  const rest=data.joints.map(j=>F.clone().multiply(new THREE.Matrix4().set(...j.inverseBindRowMajor).invert()));
  const skeleton=new THREE.Skeleton(rest.map((matrix,i)=>{
    const bone=new THREE.Bone();bone.name=data.joints[i].name;bone.matrixWorld.copy(matrix);return bone;
  }),rest.map(m=>m.clone().invert()));
  skeleton.update();
  let max=0;
  for(const c of w.corners) {
    const p=new THREE.Vector3(...c.p).applyMatrix4(F),actual=new THREE.Vector3();
    for(const [name,weight] of Object.entries(c.weights)){
      const i=data.joints.findIndex(j=>j.name===name);
      actual.addScaledVector(p.clone().applyMatrix4(new THREE.Matrix4().fromArray(skeleton.boneMatrices,i*16)),weight);
    }
    max=Math.max(max,actual.distanceTo(p));
  }
  skeleton.dispose();report.restErrors.push({side:w.side,max});
  check(`${w.side} author bind rest reconstructs every weighted corner`,max<.00001);
}
for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js','src/dragon/flight.js',
  'src/world/collision.js','src/assettrial/authoredwing50.js','tools/authoredwing50-trial.mjs',
  'tools/contactvisual42-fold.mjs','tools/foldtest.mjs','tools/contact9-bounds-regression.mjs','tools/wingreference49-history.mjs',
  'public/authoredwing50/wings.json','public/dragon32-cethiel/dragon.dae','public/dragon32-cethiel/dragon.png']) {
  const old=execFileSync('git',['-C',root.pathname,'show',`fcbb9ec9be06ecddb9364e1cbccee9f0c439f74b:${p}`]);
  check(`unchanged trusted base ${p}`,old.equals(read(p)));report.unchanged[p]=sha(old);
}
for(const p of ['dist/authoredmotion51','dist/authoredwing50','dist/dragon32-cethiel'])
  check(`not shipped ${p}`,!existsSync(new URL(p,root)));
for(const p of readdirSync(new URL('dist/assets',root)).filter(p=>p.endsWith('.js')))
  check(`production code exclusion ${p}`,!read('dist/assets/'+p).toString().match(/authoredmotion51|authoredwing50|cethiel-motion|__authoredMotion51/));
report.pass=true;writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
