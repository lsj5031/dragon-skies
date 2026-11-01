import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const root=new URL('../',import.meta.url),facility=new URL('compoundcontact47-flow.mjs',import.meta.url);
const hash=b=>createHash('sha256').update(b).digest('hex');
let source=readFileSync(facility,'utf8');
const fixtureStart=source.indexOf('  report.fixture=await page.evaluate');
const fixtureEnd=source.indexOf('  const step=async n=>');
const flowStart=source.indexOf("  await page.keyboard.press('e');await step(1200);");
const flowEnd=source.indexOf("}catch(e){report.status='FAIL'");
assert(fixtureStart>0&&fixtureEnd>fixtureStart&&flowStart>fixtureEnd&&flowEnd>flowStart);
const setup=`
  report.fixture=await page.evaluate(()=>{
    const a=__combinedflow46,d=a.dragon,f=d.flight,T=__three.THREE;
    const defaults={exact:a.exact.state.enabled,fold:a.fold.state.enabled,samePlayer:d===__dragon.instance};
    __world.tour?.stop();__world.input.reset({holdCourse:true});
    // Single explicit initial airborne placement. No controller state forcing
    // after this setup. All land/takeoff/turn requests are trusted keyboard.
    __teleport(-650,104,445,0);
    a.setExactEnabled(true);a.setFoldEnabled(true);
    window.__flowRows=[];window.__physicalRows=[];window.__flowTrusted=[];
    addEventListener('keydown',e=>__flowTrusted.push({key:e.key,trusted:e.isTrusted,type:e.type}));
    addEventListener('keyup',e=>__flowTrusted.push({key:e.key,trusted:e.isTrusted,type:e.type}));
    window.__flowObserve=()=>{
      const e=__world.collision.lastEnvelope,c=d.controls;
      const wing=d.wings.map(w=>[w.mem,w.memArm].map(m=>{
        const p=m.geometry.attributes.position.array;
        return [p[0],p[1],p[2],p[Math.floor(p.length/6)*3],p.at(-1)];
      }));
      __flowRows.push({time:__setTime(0),root:f.position.toArray(),heading:f.heading,
        perched:f.perched,landing:f.landing?{...f.landing}:null,mode:f.mode,
        input:{...f.input},controls:{...c},wing,envelope:{...e}});
      if(__flowRows.length%30===0)__physicalRows.push({step:__flowRows.length,physical:__slope49.witness(d.group),contacts:__slope49.contacts(d.group)});
    };
    window.__flowDigest=async()=>{
      const meshes=[],objects=[];
      d.group.traverse(o=>{
        objects.push([o.name,o.type,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible]);
        if(o.isMesh)meshes.push([o.name,Array.from(o.geometry.attributes.position.array)]);
      });
      const bytes=new TextEncoder().encode(JSON.stringify({meshes,objects}));
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('');
    };
    const s=__slope49.surface,m=__slope49.mesh;
    const points=Array.from(m.geometry.attributes.position.array);
    const measured=[-50,0,50].map(dz=>({z:500+dz,height:__world.collision.contactHeight(-650,500+dz,150),
      oracleHeight:s.center.y-((-650-s.center.x)*s.normal.x+(500+dz-s.center.z)*s.normal.z)/s.normal.y}));
    return {defaults,initial:{root:f.position.toArray(),perched:f.perched,landing:f.landing,input:{...f.input},
      controls:{...d.controls},heading:f.heading,revision:f.arrivalRevision,
      flight:Object.fromEntries(['t','mode','speed','pitch','roll','verticalSpeed','turnRate','targetAlt','manualBlend','manualClimb','flapPhase','burst','perchY'].map(k=>[k,f[k]])),
      preconditions:{placement:'one setup-only __teleport call, before trusted W/E/A/E input',paused:true,
        tourStopped:true,focusedTag:document.activeElement?.tagName,visibility:document.visibilityState,
        contact:__contactvisual42.state,exact:a.exact.state.enabled,fold:a.fold.state.enabled}},
      surface:{...s,center:s.center.toArray(),u:s.u.toArray(),v:s.v.toArray(),normal:s.normal.toArray()},
      measured,points,index:Array.from(m.geometry.index.array),
      coast:__world.map.coast.state.status,atrium:__world.map.group.userData.atrium36State.status};
  });
  check('same real player, both default off',report.fixture.defaults.samePlayer&&!report.fixture.defaults.exact&&!report.fixture.defaults.fold);
  check('registered measured slope matches actual rendered nonflat plane',report.fixture.measured.every(p=>Math.abs(p.height-p.oracleHeight)<1e-9)&&report.fixture.measured[2].height>report.fixture.measured[0].height,report.fixture.measured);
`;
const flow=`
  await capture('00-actualgame-airborne-entry');
  await page.keyboard.down('w');await step(60);await page.keyboard.up('w');
  await capture('01-trusted-approach');
  await page.keyboard.press('e');
  report.firstRequest=await page.evaluate(()=>({landing:__dragon.instance.flight.landing,perched:__dragon.instance.flight.perched,input:{...__dragon.instance.flight.input}}));
  for(let i=0;i<10;i++){await step(240);await capture('02-first-landing-'+String(i).padStart(2,'0'));
    if(await page.evaluate(()=>__dragon.instance.flight.perched))break;}
  report.firstLanding=await page.evaluate(()=>__dragon.instance.flight.perched);
  if(report.firstLanding){await step(480);await capture('02-first-settled');await capture('02-first-contact-close');}
  await page.keyboard.press('e');await step(24);await capture('03-takeoff-request');
  const heading=await page.evaluate(()=>__dragon.instance.flight.heading);
  await page.keyboard.down('a');await step(120);await page.keyboard.up('a');await capture('04-trusted-turn');
  check('trusted turning changes actual heading',await page.evaluate(h=>Math.abs(__dragon.instance.flight.heading-h)>.01,heading));
  await page.keyboard.press('e');
  report.secondRequest=await page.evaluate(()=>({landing:__dragon.instance.flight.landing,perched:__dragon.instance.flight.perched}));
  for(let i=0;i<10;i++){await step(240);await capture('05-second-landing-'+String(i).padStart(2,'0'));
    if(await page.evaluate(()=>__dragon.instance.flight.perched))break;}
  if(await page.evaluate(()=>__dragon.instance.flight.perched)){await step(480);await capture('05-second-settled');await capture('05-second-contact-close');}
  report.observations=await page.evaluate(()=>__flowRows);
  report.physical=await page.evaluate(()=>__physicalRows);
  report.trusted=await page.evaluate(()=>__flowTrusted);
  check('natural first landing',report.firstLanding,report.firstRequest);
  check('natural second landing',await page.evaluate(()=>__dragon.instance.flight.perched),report.secondRequest);
  check('takeoff was requested from a natural perch',report.firstLanding);
  const settled=report.captures.filter(c=>c.name.endsWith('settled'));
  check('both settled poses put all four paws in 0-30mm contact band',settled.length===2&&settled.every(c=>c.state.contacts.allInBand),settled.map(c=>({name:c.name,contacts:c.state.contacts})));
  check('complete sampled triangles geometrically safe',report.physical.every(r=>r.physical.clear&&r.physical.triangles===79088&&r.physical.hidden===0),
    {samples:report.physical.length,minimum:Math.min(...report.physical.map(r=>r.physical.minimum))});
  check('all keyboard events trusted and no page errors',report.trusted.length>0&&report.trusted.every(r=>r.trusted)&&report.errors.length===0);
  report.progress={observations:report.observations.length,
    rejected:report.observations.filter(r=>r.envelope.poseRejected).length,
    recovering:report.observations.filter(r=>r.envelope.recovering).length,
    presentedWingSignatures:new Set(report.observations.map(r=>JSON.stringify(r.wing))).size,
    presentedPoseHashes:new Set(report.captures.map(c=>c.state.presentedPoseSHA256)).size};
  check('presented animation advances rather than frozen accepted controls',report.progress.presentedWingSignatures>20&&report.progress.presentedPoseHashes>4,report.progress);
  report.status=report.checks.every(c=>c.passed)?'PASS':'FAIL';save();
  assert.equal(report.status,'PASS','natural slope failures preserved in flow.json');
`;
source=source.slice(0,fixtureStart)+setup+source.slice(fixtureEnd,flowStart)+flow+source.slice(flowEnd);
source=source.replaceAll('5292','5298').replaceAll('import.meta.url','facilityURL')
 .replace("from './atrium36-browser.mjs'",`from ${JSON.stringify(new URL('atrium36-browser.mjs',import.meta.url).href)}`)
 .replace("body:body\n",`body:body
        .replace("const collision = createCollision({ sources: [marks.group, rocks.mesh], terrain: map.terrain });",
          "const {createSlopeFixture}=await import('/tools/slopeflow49-fixture.mjs'); window.__slope49=createSlopeFixture(); marks.group.add(__slope49.mesh); scene.add(__slope49.grid); const collision = createCollision({ sources: [marks.group, rocks.mesh], terrain: map.terrain });")
`)
 .replace("const state=await page.evaluate(()=>{", "const state=await page.evaluate(name=>{")
 .replace("__flowObserve();__view('three',14,38);",`__flowObserve();
      const p=__dragon.instance.flight.position;
      const close=name.endsWith('contact-close');
      __cam(close?[p.x+8,p.y+.5,p.z+7]:[p.x+17,p.y+8,p.z+17],[p.x,p.y-.5,p.z]);`)
 .replace("controls:{...d.controls}};\n    });", "controls:{...d.controls}};\n    },name);")
 .replace("const path=resolve(out,name+'.png');",`state.physical=await page.evaluate(()=>__slope49.witness(__dragon.instance.group));
    state.contacts=await page.evaluate(()=>__slope49.contacts(__dragon.instance.group));
    state.trials=await page.evaluate(()=>({exact:__combinedflow46.exact.state,fold:__combinedflow46.fold.state}));
    state.flight=await page.evaluate(()=>{
      const f=__dragon.instance.flight;
      return Object.fromEntries(['t','mode','speed','pitch','roll','verticalSpeed','turnRate','targetAlt','manualBlend','manualClimb','flapPhase','burst','perchY'].map(k=>[k,f[k]]));
    });
    state.presentedPoseSHA256=await page.evaluate(()=>__flowDigest());
    if(name.endsWith('settled')){
      const pose=await page.evaluate(()=>{
        const objects=[],meshes=[];
        __dragon.instance.group.traverse(o=>{
          objects.push({name:o.name,type:o.type,p:o.position.toArray(),q:o.quaternion.toArray(),s:o.scale.toArray(),visible:o.visible});
          if(o.isMesh)meshes.push({name:o.name,position:Array.from(o.geometry.attributes.position.array)});
        });
        return {objects,meshes,physical:__slope49.witness(__dragon.instance.group),contacts:__slope49.contacts(__dragon.instance.group)};
      });
      const posePath=resolve(out,name+'-pose.json');
      writeFileSync(posePath,JSON.stringify(pose));state.pose={path:posePath,sha256:hash(readFileSync(posePath))};
    }
    const path=resolve(out,name+'.png');`);
source=source.replace("  report.fixture=await page.evaluate",`  writeFileSync(resolve(out,'served-main.js'),await page.evaluate(async()=>(await fetch('/src/main.js')).text()));
  report.servedMainSHA256=hash(readFileSync(resolve(out,'served-main.js')));
  report.fixture=await page.evaluate`);
source=`const facilityURL=${JSON.stringify(facility.href)};\n`+source;
writeFileSync(resolve(out,'executed-game.mjs'),source);
writeFileSync(resolve(out,'harness-source.mjs'),readFileSync(new URL(import.meta.url)));
writeFileSync(resolve(out,'fixture-source.mjs'),readFileSync(new URL('slopeflow49-fixture.mjs',import.meta.url)));
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(new URL(e.name+'/',dir)):[new URL(e.name,dir)]);}
const paths=[...files(new URL('src/',root)),...files(new URL('public/',root)),...['tools/slopeflow49-game.mjs','tools/slopeflow49-fixture.mjs','tools/contactaccept48-witness.mjs','tools/compoundcontact47-flow.mjs','tools/atrium36-browser.mjs','package-lock.json'].map(p=>new URL(p,root))];
writeFileSync(resolve(out,'provenance.json'),JSON.stringify({started:new Date().toISOString(),cwd:root.pathname,branch:'cg/slopeflow49-20261101',base:'104724cbe07c2b2188f7dce4c9889abf4db2b14e',
  files:Object.fromEntries(paths.map(p=>[p.pathname.slice(root.pathname.length),hash(readFileSync(p))])),
  executedSHA256:hash(source),fixture:'Finite indexed slope added to real scene and existing collision registry by recorded request interception. Production files untouched.',
  simulation:'Existing real-game fixed 120Hz step, rendering suppressed only between original captures; full-triangle oracle every 30 observed steps and every capture; no continuous safety claim.',
  renderer:'headless Chrome SwiftShader, no GPU/FPS claim',limits:'strictoutside7max1/membrane/dense244 OPEN; current exact 12-phase fold 0/0 remains distinct from historical392/373 expectedFAIL; no CG award'},null,2));
process.argv=['node','slopeflow49-game',out];
await import(new URL('file://'+resolve(out,'executed-game.mjs')).href);
