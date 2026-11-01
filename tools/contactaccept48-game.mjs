import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const facility=new URL('compoundcontact47-flow.mjs',import.meta.url);
let source=readFileSync(facility,'utf8');
const begin=source.indexOf("  await page.keyboard.press('e');await step(1200);");
const end=source.indexOf("}catch(e){report.status='FAIL'");
assert(begin>0&&end>begin);
source=source.slice(0,begin)+`
  await page.evaluate(async()=>{
    const {rectangle,witness}=await import('/tools/contactaccept48-witness.mjs');
    const d=__dragon.instance,T=__three.THREE,source=__world.map.group.getObjectByName('courtyard35-sponza');
    const hit=new T.Raycaster(d.flight.position.clone(),new T.Vector3(0,-1,0),0,100)
      .intersectObject(source,true).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.99);
    // This finite rectangle lies inside the actual ray-hit authored floor;
    // the physical fixtures separately exercise complete finite boundaries.
    window.__independentWitness=()=>witness(d.group,[rectangle('registered-authored-floor',
      [-425,hit.point.y,400],[1,0,0],[0,0,1],40,40)]);
    window.__independentRows=[];
    const observe=__flowObserve;
    window.__flowObserve=()=>{observe();if(__flowRows.length%120===0)__independentRows.push(__independentWitness());};
  });
  await capture('00-realgame-entry');
  await page.keyboard.press('e');await step(1200);await capture('01-landed');
  await page.evaluate(()=>__independentRows.push(__independentWitness()));
  await page.keyboard.press('e');await step(24);await capture('02-takeoff');
  const heading=await page.evaluate(()=>__dragon.instance.flight.heading);
  await page.keyboard.down('a');await step(120);await page.keyboard.up('a');await capture('03-turn');
  check('actual trusted turning changes heading',await page.evaluate(h=>Math.abs(__dragon.instance.flight.heading-h)>.01,heading));
  await page.keyboard.press('e');await step(1200);await capture('04-second-landing');
  report.independent=await page.evaluate(()=>__independentRows);
  report.observationCount=await page.evaluate(()=>__flowRows.length);
  report.trusted=await page.evaluate(()=>__flowTrusted);
  check('full posed triangle witness, no hidden meshes',report.independent.every(r=>r.clear&&r.triangles===79088&&r.hidden===0),
    report.independent);
  check('two actual landings',report.captures[1].state.perched&&report.captures[4].state.perched);
  check('trusted E/A input and no page errors',report.trusted.every(r=>r.trusted)&&
    report.trusted.filter(r=>r.key==='e').length===3&&report.trusted.some(r=>r.key==='a')&&report.errors.length===0);
  report.status=report.checks.every(c=>c.passed)?'PASS':'FAIL';save();assert.equal(report.status,'PASS');
`+source.slice(end);
source=source.replaceAll('5292','5296').replaceAll('import.meta.url','facilityURL')
 .replace("__flowObserve();__view('three',14,38);",
  "__flowObserve();__view('three',14,38);__cam([-425,27.5,391],__dragon.instance.flight.position.toArray());")
 .replace("from './atrium36-browser.mjs'",`from ${JSON.stringify(new URL('atrium36-browser.mjs',import.meta.url).href)}`);
source=`const facilityURL=${JSON.stringify(facility.href)};\n`+source;
writeFileSync(resolve(out,'executed-game.mjs'),source);
writeFileSync(resolve(out,'provenance.json'),JSON.stringify({facility:facility.href,
 sha256:createHash('sha256').update(readFileSync(facility)).digest('hex'),
 witnessSHA256:createHash('sha256').update(readFileSync(new URL('contactaccept48-witness.mjs',import.meta.url))).digest('hex'),
 note:'Existing real-game loader and step facility; new independent full-triangle oracle. No source files changed.'},null,2));
process.argv=['node','contactaccept48-game',out];
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
