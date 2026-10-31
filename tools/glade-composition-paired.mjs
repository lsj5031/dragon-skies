/** Same actual game camera/time/pose before and after the two placements.
 * Frozen comparison only; independent normal-camera trial owns its own gate.
 * Neither actor nor camera is moved here. Procedural forest is not solid.
 */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { gladeVisibility } from './glade-visibility.mjs';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = x => createHash('sha256').update(x).digest('hex');
const report = { rows: [], pass: false, meaning: 'Matched live-scene stills, not production-camera acceptance' };
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(`http://127.0.0.1:${process.env.PORT || 5234}/?q=high`);
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => { await __world.collision.assetsReady;
    __pause(true); __key('h'); __setTime(11); __teleport(120, 70, 400, Math.PI); __key('e'); });
  const capture = async (name, dt, target = null) => {
    const state = await page.evaluate(({ dt, target }) => {
      __setTime(target ?? (__setTime(0) + dt));
      const { THREE: T, camera } = __three, d = __dragon.instance, vertices = [], p = new T.Vector3();
      d.group.updateMatrixWorld(true);
      d.group.traverseVisible(o => {
        const a = o.isMesh && o.geometry?.attributes.position; if (!a) return;
        for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); vertices.push(p.x,p.y,p.z); }
      });
      return { time: __setTime(0), position: d.flight.position.toArray(), controls: { ...d.flight.controls },
        camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov }, vertices };
    }, { dt, target });
    state.poseHash = hash(JSON.stringify(state.vertices)); delete state.vertices;
    const before = await page.evaluate(gladeVisibility);
    await page.screenshot({ path: `${out}/${name}-before.png` });
    await page.evaluate(() => {
      const { THREE: T, renderer, scene, camera } = __three;
      const forest = __world.map.group.getObjectByName('forest'), m = new T.Matrix4();
      const moves = [[127.62135,361.43265,148,354],[130.54300,365.82312,149,378]];
      forest.userData.pair = [];
      for (let i = 0; i < forest.count; i++) {
        forest.getMatrixAt(i, m);
        const move = moves.find(([x,z])=>Math.abs(m.elements[12]-x)<.001 && Math.abs(m.elements[14]-z)<.001);
        if (!move) continue;
        forest.userData.pair.push({id:i,matrix:m.toArray()});
        m.elements[12]=move[2];m.elements[13]=__world.map.heightAt(move[2],move[3])-.30;m.elements[14]=move[3];
        forest.setMatrixAt(i,m);
      }
      if (forest.userData.pair.length!==2) throw new Error('Original spatial trees missing');
      forest.instanceMatrix.needsUpdate=true;
      renderer.render(scene,camera);
    });
    const after = await page.evaluate(gladeVisibility);
    await page.screenshot({ path: `${out}/${name}-after.png` });
    assert.deepEqual(after.camera, before.camera); assert.deepEqual(after.position, before.position);
    await page.evaluate(() => {
      const { THREE: T, renderer, scene, camera } = __three, forest = __world.map.group.getObjectByName('forest');
      for (const {id,matrix} of forest.userData.pair)
        forest.setMatrixAt(id,new T.Matrix4().fromArray(matrix));
      forest.instanceMatrix.needsUpdate=true;
      delete forest.userData.pair; renderer.render(scene,camera);
    });
    report.rows.push({ name, ...state, before, after,
      pngHashes: ['before','after'].map(side => hash(readFileSync(`${out}/${name}-${side}.png`))) });
    writeFileSync(`${out}/trace.json`, JSON.stringify(report,null,2));
  };
  for (const [n,dt] of [['approach-1',1.5],['approach-2',4],['perch',14.5],['rest',2]]) await capture(n,dt);
  await page.evaluate(() => __key('e'));
  for (const [n,dt] of [['takeoff-1',.15],['takeoff-2',.35],['takeoff-3',.7]]) await capture(n,dt);
  // Match the existing harness's absolute targets, not accumulated deltas:
  // floating-point target accumulation can otherwise add one fixed step.
  const start = await page.evaluate(() => __setTime(0));
  for (const fraction of [.25,.5,.75,1])
    await capture(fraction === 1 ? 'flight' : `flight-${String(fraction*100).padStart(3,'0')}`,0,start+.8*fraction);
  await page.evaluate(() => { __teleport(60,145,820,Math.PI); __key('a'); });
  for (let i=0;i<4;i++) await capture(`coast-turn-${i}`,.8);
  report.pass = true;
} finally {
  writeFileSync(`${out}/trace.json`,JSON.stringify(report,null,2));
  // Chrome can finish all captures yet stall its close handshake. Bound only
  // teardown, never a capture or a gate, and stop only this launched browser.
  let timer;
  await Promise.race([browser.close(), new Promise(resolve => {
    timer = setTimeout(() => {
      report.teardown = 'owned browser close handshake timed out; disconnected and terminated';
      browser.disconnect(); browser.process()?.kill('SIGTERM'); resolve();
    },5000);
  })]).finally(() => clearTimeout(timer));
  writeFileSync(`${out}/trace.json`,JSON.stringify(report,null,2));
}
