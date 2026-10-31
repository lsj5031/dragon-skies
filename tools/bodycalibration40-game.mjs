import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Reuse the exact trusted parent setup, input sequence, fixed-step checks and
// teardown, read-only. No copied controller or fabricated substitute game.
const root = fileURLToPath(new URL('..', import.meta.url));
const self = import.meta.url;
let source = execFileSync('git', ['-C', root, 'show', 'ea2f99b:tools/supportedge39-game.mjs'], { encoding: 'utf8' });
source = source.replaceAll('http://127.0.0.1:5277', 'http://127.0.0.1:5278')
  .replaceAll('tools/supportedge39-game.mjs', 'tools/bodycalibration40-game.mjs')
  .replaceAll("from 'puppeteer-core'", `from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`)
  .replace("new URL('../' + p, import.meta.url)", `new URL('../' + p, ${JSON.stringify(self)})`)
  .replace('new URL(import.meta.url)', JSON.stringify(fileURLToPath(self)));
source = source.replace("'tools/bodycalibration40-game.mjs']", "'tools/bodycalibration40-game.mjs', 'src/assettrial/bodycalibration40.js', 'src/assettrial/bodycalibration40-entry.js', 'src/assettrial/bodycalibration40.html']");
if (process.env.EXPERIMENT === '1') source = source
  .replace('/src/assettrial/atrium36.html?q=high', '/src/assettrial/bodycalibration40.html?q=high&bodyCalibration=posed')
  .replace('  report.fixture = await page.evaluate', "  await page.waitForFunction('!!window.__bodyCalibration40');\n  report.fixture = await page.evaluate")
  .replace('measure rendered geometry under unchanged 3.4m body sphere, do not invent contacts',
    'production radius stays 3.4m; active dev body uses complete conservative posed covers, no contact invented');
// Observation only: expose the exact covers constructed by the actual solver.
source = source.replace('    void r.continue();', `
    if (new URL(r.url()).pathname === '/src/world/collision.js') {
      void sourceText(r.url()).then(body => {
        body=body.replace('world.saved = saved;', 'world.mesh = o.name; world.saved = saved;')
          .replace('const built = performance.now();',
            'window.__calibration40Covers = worldCover.slice(0,coverCount).map(s=>({mesh:s.mesh,center:s.center.toArray(),r:s.r})); const built = performance.now();');
        report.observedCollisionSHA256=hash(body);
        writeFileSync(resolve(out,'observed-collision.js'),body);
        return r.respond({status:200,contentType:'application/javascript',body});
      }).catch(()=>r.abort());
      return;
    }
    void r.continue();`);
const start = source.indexOf('  const before = settled.position;');
const end = source.indexOf('  report.trusted = await page.evaluate', start);
if (start < 0 || end < 0) throw Error('Trusted parent harness boundary changed');
source = source.slice(0, start) + `
  report.calibration = await page.evaluate(async () => {
    const {measureBodyCalibration} = await import('/src/assettrial/bodycalibration40.js');
    return measureBodyCalibration({dragon:__dragon.instance,collision:__world.collision,
      THREE:__three.THREE,covers:window.__calibration40Covers,
      source:__world.map.group.getObjectByName('courtyard35-sponza')});
  });
  writeFileSync(resolve(out,'mesh-calibration.json'),JSON.stringify(report.calibration,null,2)+'\\n');
  for (const [name, offset] of [['same-pose-side',[8,1,0]],['same-pose-underside',[7,-1.1,5]]]) {
    const cameraState = await page.evaluate(offset => {
      const {THREE,camera}=__three,f=__dragon.instance.flight;
      const focus=f.position.clone().add(new THREE.Vector3(0,-.5,0));
      const position=new THREE.Vector3(...offset).applyQuaternion(f.quaternion).add(f.position);
      const support=__world.collision.contactHeight(position.x,position.z,f.position.y);
      if(Number.isFinite(support))position.y=Math.max(position.y,support+.18);
      camera.fov=60;camera.updateProjectionMatrix();__cam(position.toArray(),focus.toArray());
      return {position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),root:f.position.toArray(),
        time:__edgeTime(),controls:{...f.controls},support,cameraOnly:true};
    },offset);
    const path=resolve(out,name+'.png');await page.screenshot({path});
    report.captures.push({name,path,sha256:hash(readFileSync(path)),state:cameraState});
    save();
  }
  report.groundingVerdict = report.calibration.samePoseRigidTranslation.feasible ?
    'rigid translation interval exists; dynamic safe solution NOT established' :
    'RED: no same-pose rigid translation provides four feet within 6cm and 3cm body clearance';
  report.devContract = {
    fourFeetWithin6cm:report.calibration.feet.every(f=>f.minimum>=0 && f.minimum<=.06),
    literalZeroGapContact:report.calibration.feet.every(f=>Math.abs(f.minimum)<1e-4),
    renderedBody:report.calibration.independent.minimumNonLimbPlaneGap>=.03,
    completeCovers:report.calibration.independent.uncoveredTriangles===0,
    rejectedSweeps:Math.max(0,...report.samples.map(s=>s.envelope?.rejectedSweeps??0)),
    historicalRootGate:report.samples.every(s=>s.bodyDistance>=3.39&&!s.inside),
    noReleaseAcceptance:true
  };
` + source.slice(end);
// Parent optional interface is not run by this bounded calibration harness.
source = source.replace('supportedge39.json', 'bodycalibration40.json');
mkdirSync(process.argv[2], { recursive: true });
writeFileSync(new URL('bodycalibration40-expanded.mjs', 'file://' + process.argv[2] + '/'), source);
await import('data:text/javascript;base64,' + Buffer.from(source + '\n//# sourceURL=bodycalibration40-expanded.mjs').toString('base64'));
