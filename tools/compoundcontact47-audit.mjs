/** Bounded observation adapter: private current covers, then actual context loss. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const facility=new URL('compoundcontact47-flow.mjs',import.meta.url);
const bytes=readFileSync(facility),hash=b=>createHash('sha256').update(b).digest('hex');
let source=bytes.toString();
const begin=source.indexOf("  await page.keyboard.press('e');await step(1200);");
const end=source.indexOf("}catch(e){report.status='FAIL'");
assert(begin>0&&end>begin);
source=source.slice(0,begin)+`
  await page.keyboard.press('e');await step(1200);
  report.coverAudit=[];
  for(const enabled of [false,true]){
    const rows=await page.evaluate(enabled=>{
      const a=__combinedflow46,d=a.dragon,T=__three.THREE,rows=[];
      a.setFoldEnabled(enabled);d.repose(0);
      window.__wingCoverAudit=(o,cached)=>{
        if(!/^(?:membrane|leading|finger|tendon|wingclaw)/.test(o.name))return;
        const p=o.geometry.attributes.position,idx=o.geometry.index;
        const vs=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
        let uncovered=0,maximumGap=-Infinity,paddingUncovered=0,maximumPaddingGap=-Infinity;
        for(let i=0;i<(idx?.count??p.count);i+=3){
          for(let k=0;k<3;k++)vs[k].fromBufferAttribute(p,idx?idx.getX(i+k):i+k);
          let gap=Infinity;
          for(const s of cached.spheres){
            const g=Math.max(...vs.map(v=>v.distanceTo(s.center)-s.r));
            gap=Math.min(gap,g);if(g<=-.03+1e-10)break;
          }
          maximumGap=Math.max(maximumGap,gap);if(gap>1e-7)uncovered++;
          maximumPaddingGap=Math.max(maximumPaddingGap,gap+.03);
          if(gap+.03>1e-7)paddingUncovered++;
        }
        rows.push({name:o.name,version:p.version,coverVersion:cached.version,
          triangles:(idx?.count??p.count)/3,covers:cached.spheres.length,uncovered,maximumGap,
          paddingUncovered,maximumPaddingGap});
      };
      __world.collision.lastEnvelope=__world.collision.protectObject(d.group,d.flight);
      window.__wingCoverAudit=null;__flowObserve();
      return rows;
    },enabled);
    report.coverAudit.push({enabled,rows});save();
    check('current '+(enabled?'compact':'original')+' wing triangles inside regenerated padded covers',
      rows.length>=18&&rows.every(r=>r.version===r.coverVersion&&r.uncovered===0),rows);
    check('every original 30mm wing-cover padding retained '+enabled,
      rows.every(r=>r.paddingUncovered===0),rows);
    await capture(enabled?'audit-compact':'audit-original');
  }
  report.lifecycle=await page.evaluate(async()=>{
    const a=__combinedflow46,d=a.dragon,canvas=__three.renderer.domElement;
    const registration=d.flight.collision.useExactLimbSupport;
    const ext=__three.renderer.getContext().getExtension('WEBGL_lose_context');
    if(!ext)throw Error('real context extension required');
    const before={exact:a.exact.state.enabled,fold:a.fold.state.enabled};
    await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(Error('loss timeout')),10000);
      canvas.addEventListener('webglcontextlost',()=>{clearTimeout(t);resolve();},{once:true});ext.loseContext();
    });
    const lost={exact:a.exact.state.enabled,fold:a.fold.state.enabled};
    await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(Error('restore timeout')),20000);
      canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(t);resolve();},{once:true});
      setTimeout(()=>ext.restoreContext(),100);
    });
    const restored={exact:a.exact.state.enabled,fold:a.fold.state.enabled,
      exactUnavailable:a.exact.state.unavailable,combinedUnavailable:a.state.unavailable,
      replaced:registration!==d.flight.collision.useExactLimbSupport,
      sceneDisposed:__world.map.group.userData.atrium36State.status==='disposed'};
    a.dispose();a.dispose();a.setFoldEnabled(true);a.setExactEnabled(true);
    return {before,lost,restored,disposed:a.state.disposed&&!a.fold.state.enabled&&!a.exact.state.enabled};
  });
  const l=report.lifecycle;
  check('both owners fail closed on actual context and registry replacement',
    l.before.exact&&l.before.fold&&!l.lost.exact&&!l.lost.fold&&!l.restored.exact&&!l.restored.fold&&
    l.restored.replaced&&l.restored.sceneDisposed&&
    l.restored.exactUnavailable==='collision registration changed'&&
    l.restored.combinedUnavailable==='collision registration changed'&&l.disposed,l);
  report.observations=await page.evaluate(()=>__flowRows);
  check('all observed reposed triangles above actual floor',report.observations.every(r=>r.minimum>=0&&r.triangles===79088));
  report.status=report.checks.every(c=>c.passed)?'PASS':'FAIL';save();assert.equal(report.status,'PASS');
`+source.slice(end);
source=source.replace("if(path==='/src/main.js')",`if(path==='/src/world/collision.js')return void fetch(r.url()).then(r=>r.text()).then(body=>r.respond({
      status:200,contentType:'application/javascript',body:body.replace(
        'const scale = o.matrixWorld.getMaxScaleOnAxis();',
        'window.__wingCoverAudit?.(o,cached); const scale = o.matrixWorld.getMaxScaleOnAxis();')
    })).catch(()=>r.abort());
    if(path==='/src/main.js')`)
  .replaceAll('import.meta.url','facilityURL')
  .replace("from './atrium36-browser.mjs'",`from ${JSON.stringify(new URL('atrium36-browser.mjs',import.meta.url).href)}`);
source=`const facilityURL=${JSON.stringify(facility.href)};\n`+source;
writeFileSync(resolve(out,'executed-audit.mjs'),source);
writeFileSync(resolve(out,'audit-provenance.json'),JSON.stringify({facility:facility.href,sha256:hash(bytes),
  collisionSha256:hash(readFileSync(new URL('../src/world/collision.js',import.meta.url))),
  auditSha256:hash(readFileSync(new URL('compoundcontact47-audit.mjs',import.meta.url))),
  note:'Observation-only callback receives actual current cached covers. Original containment assertions retained; added full 30mm padding containment checks.'},null,2));
process.argv=['node','combinedflow46-audit',out];
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
