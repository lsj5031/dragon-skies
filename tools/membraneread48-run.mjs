/** One candidate; original capture and exact12 assertions remain intact. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const kind = process.argv[2], out = resolve(process.argv[3]);
assert(['trial', 'exact12', 'lifecycle'].includes(kind));
mkdirSync(out, { recursive: true });
const file = kind === 'trial' ? 'foldsilhouette44-trial.mjs'
  : kind === 'exact12' ? 'foldsilhouette44-gates.mjs' : 'foldsilhouette44-lifecycle.mjs';
const facility = new URL(file, import.meta.url), bytes = readFileSync(facility);
let source = bytes.toString()
  .replaceAll('5287', '5297')
  .replaceAll("from './atrium36-browser.mjs'", `from ${JSON.stringify(new URL('atrium36-browser.mjs', import.meta.url).href)}`)
  .replace(/new URL\(([^()\n]*),\s*import\.meta\.url\)/g, 'new URL($1,facilityURL)')
  .replaceAll("import.meta.resolve('puppeteer-core')", JSON.stringify(import.meta.resolve('puppeteer-core')));
if (kind === 'trial') source = source
  .replaceAll('foldsilhouette44.html', 'combinedflow46.html')
  .replaceAll('window.__foldsilhouette44Ready', 'window.__combinedflow46Ready')
  .replaceAll('__foldsilhouette44.state', '__combinedflow46.fold.state')
  .replace('?q=high&look=trial', '?q=high&fold=compact&exact=limb')
  .replace("(mode === 'candidate' ? '&fold=layered' : '')", "(mode === 'candidate' ? '&membrane=pleat' : '')")
  .replace("[['rest',12],['takeoff-start',.05],['takeoff-mid',.25],['unfold',.5],['flight',1.2]]",
    "[['rest',12],['takeoff-start',0],['unfold-012',14/120],['unfold-035',28/120],['unfold-070',42/120],['unfold-120',60/120]]")
  .replace('try{__setTime(__setTime(0)+dt);}', `try{
    const steps=Math.round(dt*120);
    if(!steps)window.__48TakeoffTime=__setTime(0);
    else __setTime(__setTime(0)+(steps-.5)/120);
  }`)
  .replace("phase==='rest'?['side','back','three']:['three']", "['side','back']")
  .replace("'public/courtyard35/PROVENANCE.json','tools/foldsilhouette44-trial.mjs'",
    "'public/courtyard35/PROVENANCE.json','tools/foldsilhouette44-trial.mjs','src/assettrial/compactfold45.js','src/assettrial/combinedflow46-entry.js','tools/membraneread48-run.mjs'")
  .replace("enabled:__combinedflow46.fold.state.enabled,", `enabled:__combinedflow46.fold.state.enabled,
            takeoffOffset:window.__48TakeoffTime===undefined?null:__setTime(0)-window.__48TakeoffTime,
            membraneGeometry:await Promise.all(d.wings.map(async w=>{
              const p=w.mem.geometry.attributes.position;
              const sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
                p.array.buffer))).map(v=>v.toString(16).padStart(2,'0')).join('');
              w.mem.geometry.computeBoundingBox();
              return {sha256,vertices:p.count,triangles:w.mem.geometry.index.count/3,
                min:w.mem.geometry.boundingBox.min.toArray(),max:w.mem.geometry.boundingBox.max.toArray()};
            })),
            floorWitness:(()=>{
              let minimum=Infinity,triangles=0,vertices=0,hidden=0;
              const p=new __three.THREE.Vector3(),collision=__world.collision;
              d.group.updateMatrixWorld(true);
              d.group.traverse(o=>{if(o.isMesh&&!o.visible)hidden++;});
              d.group.traverseVisible(o=>{
                if(!o.isMesh)return;
                const g=o.geometry,a=g.attributes.position,index=g.index;
                triangles+=(index?.count??a.count)/3;
                for(let i=0;i<a.count;i++){
                  p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
                  const floor=collision.contactHeight(p.x,p.z,d.flight.position.y);
                  if(Number.isFinite(floor))minimum=Math.min(minimum,p.y-floor);
                  vertices++;
                }
              });
              return {minimum,triangles,vertices,hidden};
            })(),`)
  .replace("report.status='PASS';save();", `assert(report.captures.every(c=>c.state.floorWitness.hidden===0&&
    c.state.floorWitness.triangles===79088&&c.state.floorWitness.minimum>=0),
    'explicit all-visible-triangle floor witness');
    for(const c of report.captures){
      const expected=c.name.includes('rest')?null:c.name.includes('start')?0:
        c.name.includes('012')?14/120:c.name.includes('035')?.35:c.name.includes('070')?.7:1.2;
      if(expected!==null)assert(Math.abs(c.state.takeoffOffset-expected)<1e-10,
        'explicit fixed-step takeoff offset '+c.name);
    }
    report.status='PASS';save();`);
else source = source
  .replaceAll('/src/assettrial/foldsilhouette44.js', '/src/assettrial/compactfold45.js')
  .replaceAll('../src/assettrial/foldsilhouette44.js', '../src/assettrial/compactfold45.js')
  .replaceAll('createFoldSilhouetteTrial', 'createMembraneReadTrial');
source = `const facilityURL=${JSON.stringify(facility.href)};\n` + source;
writeFileSync(resolve(out, 'executed-facility.mjs'), source);
writeFileSync(resolve(out, 'provenance.json'), JSON.stringify({
  facility: facility.href, sha256: createHash('sha256').update(bytes).digest('hex'),
  trialSha256: createHash('sha256').update(readFileSync(new URL('../src/assettrial/compactfold45.js',import.meta.url))).digest('hex'),
  note: 'Port5297 only. One compact owner with optional pleated membrane. Existing exact12 assertions unchanged; paired capture times and all-visible floor witness explicit.',
}, null, 2));
process.env.ORIGIN = 'http://127.0.0.1:5297';
process.argv = ['node', file, out, ...(kind === 'exact12' ? ['exact12'] : []),
  ...(process.argv.includes('--candidate') ? ['--candidate'] : []), '--combined'];
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
