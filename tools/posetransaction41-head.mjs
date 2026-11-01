import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const origin = process.env.ORIGIN, out = resolve(process.argv[2]);
assert.equal(origin, 'http://127.0.0.1:5280');
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, protocolTimeout: 120000,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const watchdog = setTimeout(() => browser.process()?.kill('SIGTERM'), 480000);
watchdog.unref();
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.goto(origin + '/courtyard35/ATTRIBUTION.md');
  const report = await page.evaluate(async () => {
    const THREE = await import('/node_modules/three/build/three.module.js');
    const { Dragon } = await import('/src/dragon/dragon.js');
    const { createCollision } = await import('/src/world/collision.js');
    const results = [];
    for (const enabled of [false, true]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(.08, 100, 100));
      const c = createCollision({ sources: [wall] });
      const d = new Dragon({ lod: 'near', start: new THREE.Vector3(-15, 5, 0), collision: c });
      const f = d.flight;
      d.repose(0);
      c.beginStep(f); c.protectObject(d.group, f);
      c.usePosedBodyEnvelope(f); const seed = c.protectObject(d.group, f);
      if (enabled) c.useAcceptedPoseTransaction(f);
      const exact = object => {
        object.updateWorldMatrix(true, true);
        const box = new THREE.Box3(), v = new THREE.Vector3();
        let triangles = 0;
        object.traverseVisible(o => {
          if (!o.isMesh) return;
          const p = o.geometry.attributes.position;
          triangles += (o.geometry.index?.count ?? p.count) / 3;
          for (let i = 0; i < p.count; i++)
            box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
        });
        return { min: box.min.toArray(), max: box.max.toArray(), triangles };
      };
      const before = exact(d.headGroup), oldRoot = f.position.toArray();
      c.beginStep(f); c.beginPose(d);
      // Independent animated transform, not root translation. Both head
      // endpoint meshes are clear of the actual 80mm physical wall.
      d.headGroup.position.x += 40;
      const candidate = exact(d.headGroup);
      const envelope = c.protectObject(d.group, f), presented = exact(d.headGroup);
      results.push({ enabled, before, candidate, presented, oldRoot, root: f.position.toArray(),
        fullActor: exact(d.group), seedSpheres: seed.spheres, envelope });
    }
    const translationCases = [];
    for (const [name, kind, start, proposed] of [
      ['fast thinwall', 'wall', [-15,5,0], [15,5,0]],
      ['downward', 'floor', [0,8,0], [0,-20,0]],
      ['grazing', 'wall', [-8.2,5,-5], [-8.2,5,5]],
      ['500ms spike', 'wall', [-15,5,0], [20,5,0]],
      ['openroof', 'openroof', [0,5,0], [2,5,0]],
      ['roof underside', 'roof', [0,5,0], [0,20,0]],
    ]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(.08,100,100));
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2));
      const roof = floor.clone(); roof.position.y=12;
      const sources = kind==='wall'?[wall]:kind==='floor'?[floor]:kind==='roof'?[roof]:[floor,roof];
      const c=createCollision({sources});
      const d=new Dragon({lod:'near',start:new THREE.Vector3(...start),collision:c}),f=d.flight;
      d.repose(0);c.beginStep(f);c.protectObject(d.group,f);
      c.usePosedBodyEnvelope(f);c.protectObject(d.group,f);c.useAcceptedPoseTransaction(f);
      c.beginStep(f);f.position.set(...proposed);c.resolve(f,name==='500ms spike'?.5:1/120);
      c.beginPose(d);d.repose(0);
      const envelope=c.protectObject(d.group,f);
      d.group.updateMatrixWorld(true);
      const box=new THREE.Box3(),v=new THREE.Vector3();
      let triangles=0;
      d.group.traverseVisible(o=>{
        if(!o.isMesh)return;
        const p=o.geometry.attributes.position;
        triangles+=(o.geometry.index?.count??p.count)/3;
        for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
      });
      const physical = {min:box.min.toArray(),max:box.max.toArray(),triangles};
      const safe=kind==='wall'?box.max.x<-.04:kind==='floor'?box.min.y>0:
        kind==='roof'?box.max.y<12:box.min.y>0&&box.max.y<12;
      translationCases.push({name,proposed,root:f.position.toArray(),envelope,physical,safe});
    }
    return { cases: results, translationCases,
      scope: 'Actual near Dragon meshes and complete covers, linear independent head-transform and root-motion adversaries; no nonlinear animation or global safety claim.' };
  });
  writeFileSync(resolve(out, 'actual-head.json'), JSON.stringify(report, null, 2) + '\n');
  for (const r of report.cases) {
    assert(r.before.max[0] < -.04 && r.candidate.min[0] > .04);
    assert(r.fullActor.triangles === 79088);
    assert.deepEqual(r.root, r.oldRoot);
    if (r.enabled) {
      assert(r.envelope.poseRejected && r.envelope.accepted && !r.envelope.recovering);
      assert.deepEqual(r.presented, r.before);
    } else {
      assert(r.envelope.solidSweepBlocked && r.presented.min[0] > .04);
    }
  }
  for (const r of report.translationCases) {
    assert(r.safe && r.envelope.accepted && !r.envelope.recovering, r.name);
    assert.equal(r.physical.triangles,79088);
    if(r.name==='grazing'||r.name==='openroof')assert.deepEqual(r.root,r.proposed);
  }
  console.log(JSON.stringify({ passed: true, cases: report.cases.length + report.translationCases.length }));
} finally {
  clearTimeout(watchdog);
  await browser.close();
}
