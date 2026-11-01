import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), self = import.meta.url;
const base = '09277dec6efbb17fe8a1246543910eb37b0e649c';
let adapter = execFileSync('git', ['-C', root, 'show', base + ':tools/bodycalibration40-game.mjs'], { encoding: 'utf8' });
const oldHash = createHash('sha256').update(adapter).digest('hex');
assert.equal(oldHash, '83c4cb5e111985a48ad518a9f19905e0fd76350c3c090e14d7fbeb9d2f562017');
assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5280');
assert.equal(process.env.EXPERIMENT, '1', 'always measure complete posed covers');
adapter = adapter.replace("const root = fileURLToPath(new URL('..', import.meta.url));", `const root=${JSON.stringify(root)};`)
  .replace('const self = import.meta.url;', `const self=${JSON.stringify(self)};`)
  .replaceAll("import.meta.resolve('puppeteer-core')", JSON.stringify(import.meta.resolve('puppeteer-core')))
  .replaceAll('5278', '5280');
const enabled = process.env.ROLLBACK_DISABLED !== '1';
const extra = `
source = source.replace('  report.fixture = await page.evaluate', ${JSON.stringify(`
  report.transaction = { enabled: ${enabled}, base: ${JSON.stringify(base)}, old5278AdapterSHA256: ${JSON.stringify(oldHash)} };
  ${enabled ? `await page.evaluate(() => {
    window.__stopPose41 = __world.collision.useAcceptedPoseTransaction(__dragon.instance.flight);
  });` : ''}
  report.fixture = await page.evaluate`)});
`;
adapter = adapter.replace('// Observation only:', extra + '\n// Observation only:');
// The inherited calibration adapter replaces the later travel fixtures. Append
// a real trusted-input takeoff/turn sequence after the measured natural stand.
const sequence = `
  const standPosition = await page.evaluate(() => __dragon.instance.flight.position.toArray());
  const standClock = await page.evaluate(() => ({ t:__dragon.instance.flight.t,time:__edgeTime(),
    heading:__dragon.instance.flight.heading, controls:{...__dragon.instance.flight.controls} }));
  await page.keyboard.press('e');
  const tookOff = await page.evaluate(() => !__dragon.instance.flight.perched);
  assert(tookOff, 'trusted E takes off from measured natural stand');
  await step(12); await sample('41-02-takeoff', true);
  await page.keyboard.down('d');
  for (let i = 1; i <= 12; i++) {
    await step(6); await sample('41-03-turn-nearwall-' + i, i === 1 || i === 6 || i === 12);
  }
  await page.keyboard.up('d');
  report.transaction.ordered = 'ordinary E landing -> nearfloor stand -> E takeoff -> held D turn inside authored atrium';
  report.transaction.motion = await page.evaluate(({standPosition,standClock}) => {
    const f=__dragon.instance.flight;
    return { before:standPosition,after:f.position.toArray(),
      displacement:f.position.distanceTo(new __three.THREE.Vector3(...standPosition)),
      flightTimeAdvanced:f.t-standClock.t,simTimeAdvanced:__edgeTime()-standClock.time,
      headingChange:f.heading-standClock.heading,controls:{...f.controls},
      rootMotionPreserved:f.position.distanceTo(new __three.THREE.Vector3(...standPosition))>0 };
  }, {standPosition,standClock});
  report.transaction.cost = report.samples.map(s => ({ name:s.name, spheres:s.envelope?.spheres,
    ms:s.envelope?.ms, transactionMs:s.envelope?.transactionMs,
    snapshotMs:s.envelope?.snapshotMs,snapshotBytes:s.envelope?.snapshotBytes,
    poseRejected:s.envelope?.poseRejected, accepted:s.envelope?.accepted,
    candidate:s.envelope?.candidate }));
  report.transaction.rejections = report.samples.filter(s => s.envelope?.poseRejected).length;
`;
adapter = adapter.replace('// Parent optional interface', `
source = source.replace('  report.trusted = await page.evaluate', ${JSON.stringify(sequence)} + '\\n  report.trusted = await page.evaluate');
source = source.replace("'tools/bodycalibration40-game.mjs',", "'tools/posetransaction41-game.mjs',");
// Parent optional interface`);
const inspection = `
      if (name.startsWith('41-')) await page.evaluate(() => {
        const {THREE,camera}=__three,f=__dragon.instance.flight;
        const source=__world.map.group.getObjectByName('courtyard35-sponza');
        const focus=f.position.clone().add(new THREE.Vector3(0,.5,0));
        const attempts=[];
        for(const offset of [[0,2,8],[0,2,-8],[8,2,0],[-8,2,0],[0,4,6],[0,4,-6]]) {
          const position=f.position.clone().add(new THREE.Vector3(...offset));
          const delta=focus.clone().sub(position);
          const hits=new THREE.Raycaster(position,delta.clone().normalize(),0,delta.length()).intersectObject(source,true);
          attempts.push({position:position.toArray(),obstructions:hits.length});
          if(hits.length)continue;
          camera.fov=60;camera.updateProjectionMatrix();__cam(position.toArray(),focus.toArray());
          window.__pose41Inspection={attempts,selected:position.toArray()};return;
        }
        throw Error('No unobstructed pose41 inspection camera');
      });
`;
adapter = adapter.replace('// Parent optional interface', `
source = source.replace("      state.camera = await page.evaluate", ${JSON.stringify(inspection)} + "\\n      state.camera = await page.evaluate");
// Parent optional interface`);
adapter = adapter.replace('bodycalibration40.json', 'posetransaction41.json');
mkdirSync(process.argv[2], { recursive: true });
writeFileSync(new URL('pinned-adapter.mjs', 'file://' + process.argv[2] + '/'), adapter);
await import('data:text/javascript;base64,' + Buffer.from(adapter).toString('base64'));
