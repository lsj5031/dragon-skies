/** Reuse the maintained natural-E assertions, with three explicit runtime modes. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const facility = new URL('exactpaw45-natural.mjs', import.meta.url);
const bytes = readFileSync(facility);
let source = bytes.toString()
  .replaceAll('5288', '5292')
  .replaceAll('exactpaw45.html', 'combinedflow46.html')
  .replace("from './atrium36-browser.mjs'", `from ${JSON.stringify(new URL('atrium36-browser.mjs', import.meta.url).href)}`)
  .replaceAll('import.meta.url', 'facilityURL')
  .replace("for(const enabled of [false,true]) {",
    "for(const mode of ['combined','exact','baseline']) { const enabled=mode!=='baseline';")
  .replace('const run={enabled,captures:[]}', 'const run={mode,enabled,captures:[]}')
  .replace('},enabled);', "},enabled);\n    await page.evaluate(mode=>__combinedflow46.setFoldEnabled(mode==='combined'),mode);")
  .replaceAll("${enabled?'candidate':'baseline'}", '${mode}')
  .replace("console.log(enabled,name", "console.log(mode,name")
  .replace("assert.deepEqual(report.runs[0].initial,report.runs[1].initial,'paired actual start state and lights');",
    "assert.deepEqual(report.runs[0].initial,report.runs[1].initial,'paired actual start state and lights'); assert.deepEqual(report.runs[1].initial,report.runs[2].initial);")
  .replace("assert(!report.runs[0].contactBand.passed", "assert(!report.runs[2].contactBand.passed")
  .replace("report.runs[1].strictRoot.status==='FAIL'", "report.runs[0].strictRoot.status==='FAIL'&&report.runs[1].strictRoot.status==='FAIL'")
  .replace("const d=__dragon.instance,c=__three.camera;", `const d=__dragon.instance,c=__three.camera;
        const wingSet=new Set(d.wings.flatMap(w=>Object.values(w).flat()).map(o=>o?.geometry));
        const nonWing=[], wings=[];
        d.group.traverseVisible(o=>{if(o.isMesh)(wingSet.has(o.geometry)?wings:nonWing).push(
          [o.name,Array.from(o.geometry.attributes.position.array),o.position.toArray(),o.quaternion.toArray()]);});
        const digest=async rows=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
          new TextEncoder().encode(JSON.stringify(rows))))).map(v=>v.toString(16).padStart(2,'0')).join('');
        const nonWingSHA256=await digest(nonWing),wingSHA256=await digest(wings);`)
  .replace('const state=await page.evaluate(()=>{', 'const state=await page.evaluate(async()=>{')
  .replace('return {observation:__exactRows.at(-1),', `return {nonWingSHA256,wingSHA256,
          foldEnabled:__combinedflow46.fold.state.enabled,exactEnabled:__combinedflow46.exact.state.enabled,
          head:{p:d.rig.j.head.pos.toArray(),q:d.rig.j.head.quat.toArray()},
          observation:__exactRows.at(-1),`)
  .replace("run.inspection={path,sha256:hash(readFileSync(path))};", `run.inspection={path,sha256:hash(readFileSync(path))};
        for(const view of ['aisle-three','back','aisle-low']) {
          const camera=await page.evaluate(view=>{
            if(view==='back')__view(view,14,38);
            else {const floor=22.42067745784938;__three.camera.fov=45;__three.camera.updateProjectionMatrix();
              __cam(view==='aisle-low'?[-425,floor+1.6,391]:[-425,floor+3.3,391],[-431,floor+2,400]);}
            const c=__three.camera;
            return {p:c.position.toArray(),q:c.quaternion.toArray(),fov:c.fov};},view);
          const path=resolve(out,mode+'-perch-'+view+'.png');await page.screenshot({path});
          run.captures.push({name:'perch-'+view,path,camera,sha256:hash(readFileSync(path))});
        }`)
  // Extra view records are not dynamic-phase observations.
  .replace("run.captures.every(c=>!c.state.material.enabled)", "run.captures.filter(c=>c.state).every(c=>!c.state.material.enabled)")
  .replace("run.captures.slice(-2).map(c=>c.state.observation.root)", "run.captures.filter(c=>c.state).slice(-2).map(c=>c.state.observation.root)")
  .replace("report.status='SCOPED_CONTACT_PASS_STRICT_ROOT_FAIL';", `for(const a of report.runs[0].captures.filter(c=>c.state)){
    const b=report.runs[1].captures.find(c=>c.name===a.name);
    for(const key of ['controls','camera','head','nonWingSHA256'])assert.deepEqual(a.state[key],b.state[key],key+' exact/combined');
    for(const key of ['root','feet','time','triangles'])assert.deepEqual(a.state.observation[key],b.state.observation[key],key+' exact/combined');
  }
  report.status='SCOPED_COMBINED_PASS_STRICT_ROOT_FAIL';`);
// The first real run supplies each camera. Replay that camera exactly in the
// other modes, without moving roots, changing poses, or hiding scene meshes.
source=source.replace('const state=await page.evaluate(async()=>{', `if(report.referenceCameras?.[name])await page.evaluate(c=>{
    const camera=__three.camera;camera.position.fromArray(c.p);camera.quaternion.fromArray(c.q);
    camera.fov=c.fov;camera.updateProjectionMatrix();
  },report.referenceCameras[name]);
  const state=await page.evaluate(async()=>{`)
  .replace("const path=resolve(out,`${mode}-${name}.png`);", `report.referenceCameras??={};report.referenceCameras[name]??=state.camera;
      const path=resolve(out,\`\${mode}-\${name}.png\`);`)
  .replace("report.status='SCOPED_COMBINED_PASS_STRICT_ROOT_FAIL';", `for(const a of report.runs[0].captures.filter(c=>c.state)){
    for(const run of report.runs.slice(1)){
      const b=run.captures.find(c=>c.name===a.name);
      assert.deepEqual(b.state.camera,a.state.camera,'identical capture camera '+run.mode+' '+a.name);
      assert.equal(b.state.observation.time,a.state.observation.time,'identical capture time '+run.mode+' '+a.name);
    }
  }
  report.status='SCOPED_COMBINED_PASS_STRICT_ROOT_FAIL';`);
const paths = ['src/assettrial/combinedflow46-entry.js','src/assettrial/combinedflow46.html',
  'src/assettrial/exactpaw45-pose.js','src/assettrial/compactfold45.js','tools/combinedflow46-run.mjs'];
source = source.replace("const paths=['src/world/collision.js'", `const paths=${JSON.stringify(paths)}.concat(['src/world/collision.js'`)
  .replace("'public/courtyard35/PROVENANCE.json','tools/exactpaw45-natural.mjs'];",
    "'public/courtyard35/PROVENANCE.json','tools/exactpaw45-natural.mjs']);");
// Keep every original assertion and threshold, but collect all three modes
// before returning failure. A failed check still makes the terminal run FAIL.
source=source.replace(/\bassert(?=\(|\.)/g,'check')
  .replace('check.equal(process.env.ORIGIN','assert.equal(process.env.ORIGIN')
  .replace("const report={status:'RUNNING',runs:[],errors:[],",
    "const report={status:'RUNNING',runs:[],errors:[],failures:[],")
  .replace("const browser=await launch();", `function check(...args){try{assert(...args);}catch(e){report.failures.push({mode:report.runs.at(-1)?.mode,message:e.message});}}
    for(const method of ['equal','deepEqual'])check[method]=(...args)=>{
      try{assert[method](...args);}catch(e){report.failures.push({mode:report.runs.at(-1)?.mode,message:e.message});}
    };
    const browser=await launch();`)
  .replace("report.status='SCOPED_COMBINED_PASS_STRICT_ROOT_FAIL';",
    "report.status=report.failures.length?'FAIL':'SCOPED_COMBINED_PASS_STRICT_ROOT_FAIL';save();assert.equal(report.failures.length,0,'All original and paired assertions must pass');");
source = `const facilityURL=${JSON.stringify(facility.href)};\n` + source;
writeFileSync(resolve(out,'executed-natural.mjs'),source);
writeFileSync(resolve(out,'adapter-source.mjs'),readFileSync(new URL('combinedflow46-run.mjs',import.meta.url)));
writeFileSync(resolve(out,'facility-provenance.json'),JSON.stringify({
  facility:facility.href,sha256:hash(bytes),note:'Natural E assertions retained, port5292, three runtime modes, full-animal views and exact/combined matched state checks.'
},null,2));
process.env.ORIGIN='http://127.0.0.1:5292';
process.argv=['node','combinedflow46-natural',out];
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
