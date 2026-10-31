/** Real-game camera continuity, original landing states, coast and fast travel.
 * --baseline transports the trusted local base camera, never a proxy scene.
 * Full membrane acceptance remains in landing-camera-regression.mjs unchanged.
 */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..'), out = resolve(process.argv[2]);
const baseline = process.argv.includes('--baseline');
const camera13 = process.argv.includes('--camera13');
const base = camera13 ? '70db7817a69db49efe17991cd14fa74306a3fff5' : '9a2f4286c31fed757472d2d53432b95dde3244c0';
const hash = b => createHash('sha256').update(b).digest('hex');
mkdirSync(out, { recursive: true });
const report = { base, baseline, camera13, viewport: { width: 1600, height: 900, deviceScaleFactor: 1 },
  errors: [], rows: [], sources: {}, samples: [] };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.setViewport(report.viewport);
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('response', async response => {
    if (new URL(response.url()).pathname !== '/src/camera.js') return;
    const source = await response.text();
    report.sources.cameraTransport = hash(source);
    writeFileSync(`${out}/executed-camera.js`, source);
  });
  await page.setRequestInterception(true);
  page.on('request', async req => {
    const path = new URL(req.url()).pathname;
    if (path === '/@vite/client') return req.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext = () => undefined;' });
    if (!['/src/main.js', '/src/camera.js'].includes(path)) return req.continue();
    const transport = await (await fetch(req.url())).text();
    let source = transport;
    if ((baseline && path === '/src/main.js') || camera13) {
      source = execFileSync('git', ['-C', root, 'show', `${base}:${path.slice(1)}`], { encoding: 'utf8' });
      report.sources.baselineAuthored = hash(source);
      report.sources[`${path.slice(1)}Authored`] = hash(source);
      // Resolve only import URLs with this server's existing Vite transport.
      // All executable baseline statements remain the trusted local bytes.
      const imports = [...transport.matchAll(/import (.*?) from "(.*?)";/g)];
      source = source.replace(/import (.*?) from '(.*?)';/g, (line, binding) => {
        const served = imports.find(m => m[1] === binding);
        assert(served, `missing Vite import ${binding}`);
        return `import ${binding} from "${served[2]}";`;
      });
      source = `${transport.match(/import\.meta\.env = .*?;/)?.[0] || ''}\n${source}`;
    }
    if (path === '/src/camera.js') {
      // Observe the planning branch only; leave every score and rate intact.
      source = source.replace('countdown = 0.25;', 'countdown = 0.25; const planningStart = performance.now();');
      source = source.replace('      }\n      yaw +=', `        (window.__planningAudit ??= []).push({time:typeof flight === 'undefined' ? null : flight.t,cpuMs:performance.now()-planningStart,
          yaw,targetYaw,elevation,targetElevation});
      }
      yaw +=`);
      assert(source.includes('__planningAudit'), 'planning observer attached to production cadence');
      writeFileSync(`${out}/observed-camera.js`, source);
      return req.respond({status:200,contentType:'application/javascript',body:source});
    }
    report.sources.main = hash(source);
    writeFileSync(`${out}/executed-main.js`, source);
    // Observe production updates. No changes to camera, time or flight controls.
    const observer = `
const originalCameraUpdate = updateCamera;
window.__readabilityFrames = [];
updateCamera = function(dt, subject) {
  const start = performance.now();
  const result = originalCameraUpdate(dt, subject);
  const cpuMs = performance.now() - start;
  if (subject && camRig.mode === 'cinematic') {
    const relative = camera.position.clone().sub(subject.state.position);
    __readabilityFrames.push({dt, cpuMs, relative:relative.toArray(),
      landing:!!subject.instance.flight.landing, distance:relative.length()});
  }
  return result;
};`;
    await req.respond({ status: 200, contentType: 'application/javascript', body: source + observer });
  });
  await page.goto(`http://127.0.0.1:${process.env.PORT || '5223'}/?q=high`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 120000 });
  await page.evaluate(() => {
    __pause(true); __key('h'); __setTime(11); __teleport(120, 70, 400, Math.PI);
    __readabilityFrames.length = 0; __key('e');
  });
  const capture = async (name, dt) => {
    const row = await page.evaluate(({name,dt}) => {
      __setTime(__setTime(0)+dt);
      const {camera,renderer,scene,THREE:T} = __three, d = __dragon.instance, f = d.flight;
      d.group.updateMatrixWorld(true); camera.updateMatrixWorld(true);
      const vertices=[], p=new T.Vector3();
      d.group.traverseVisible(o=>{
        const a=o.isMesh && o.geometry?.attributes.position; if(!a)return;
        for(let i=0;i<a.count;i++) {
          p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld); vertices.push(p.x,p.y,p.z);
        }
      });
      const relative=camera.position.clone().sub(f.position);
      const clipped=camera.position.clone(); __world.collision.clipCamera(f.position,clipped);
      renderer.render(scene,camera);
      return {name,time:__setTime(0),position:f.position.toArray(),perched:f.perched,
        landing:!!f.landing,controls:{...f.controls},vertices,
        camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),
        elevation:Math.atan2(relative.y,Math.hypot(relative.x,relative.z)),
        lensCorrection:clipped.distanceTo(camera.position),
        groundClearance:camera.position.y-__ground(camera.position.x,camera.position.z)};
    },{name,dt});
    row.poseHash=hash(JSON.stringify(row.vertices)); delete row.vertices;
    await page.screenshot({path:`${out}/${String(report.rows.length).padStart(2,'0')}-${name}.png`});
    report.rows.push(row);
    writeFileSync(`${out}/report.json`,JSON.stringify(report,null,2));
  };
  for(const [name,dt] of [['descent',1.5],['approach',4],['touchdown',12],['perch',2.5],['rest',2]]) await capture(name,dt);
  await page.evaluate(()=>__key('e'));
  for(const [name,dt] of [['pushoff',.15],['unfold',.35],['airborne',.7],['flight',.8]]) await capture(name,dt);
  report.samples=await page.evaluate(()=>__readabilityFrames.splice(0));
  await page.evaluate(()=>{__teleport(60,145,820,Math.PI);__key('a');__readabilityFrames.length=0;});
  for(let i=0;i<4;i++)await capture(`coast-turn-${i}`,.8);
  await page.evaluate(()=>__key('a',false));
  await capture('coast',1);
  const coastSamples=await page.evaluate(()=>__readabilityFrames.splice(0));
  report.travelArrival = await page.evaluate(()=>{
    const arrival=__travel('scavengerRain'); __readabilityFrames.length=0; return arrival;
  });
  await capture('travel',.5);
  report.coastSamples=coastSamples;
  report.planning=await page.evaluate(()=>window.__planningAudit || []);
  const summarize = samples => {
    let maxAngularStep=0;
    for(let i=1;i<samples.length;i++){
      const a=samples[i-1].relative,b=samples[i].relative;
      const dot=a.reduce((s,v,j)=>s+v*b[j],0)/(Math.hypot(...a)*Math.hypot(...b));
      maxAngularStep=Math.max(maxAngularStep,Math.acos(Math.max(-1,Math.min(1,dot))));
    }
    return {count:samples.length,maxAngularStep};
  };
  report.continuity={landing:summarize(report.samples),coast:summarize(coastSamples)};
  const cpu=report.samples.map(s=>s.cpuMs).sort((a,b)=>a-b);
  report.cpu={medianMs:cpu[Math.floor(cpu.length/2)],p95Ms:cpu[Math.floor(cpu.length*.95)],maxMs:cpu.at(-1)};
  const flight=report.rows.find(r=>r.name==='flight');
  report.checks={
    readableNonVerticalFlight:Math.abs(flight.elevation)<Math.PI/4,
    smoothLanding:report.continuity.landing.maxAngularStep<.025,
    smoothCoast:report.continuity.coast.maxAngularStep<.025,
    lensClearance:report.rows.every(r=>r.lensCorrection<1e-5&&r.groundClearance>=.8),
    unchangedLanding:report.samples.filter(s=>s.landing).every(s=>s.distance>=21.9),
    actualPerch:report.rows.find(r=>r.name==='perch').perched,
    actualTravel:Array.isArray(report.travelArrival)&&report.travelArrival.length===3,
    noErrors:!report.errors.length,
  };
  report.pass=Object.values(report.checks).every(Boolean);
  console.log(JSON.stringify({checks:report.checks,continuity:report.continuity,cpu:report.cpu}));
  assert(report.pass,'camera readability and continuity regression');
} finally {
  writeFileSync(`${out}/report.json`,JSON.stringify(report,null,2));
  await browser.close();
}
