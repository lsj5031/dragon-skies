import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = data => createHash('sha256').update(data).digest('hex');
const report = { renderer: 'headless SwiftShader; deterministic hooks, not native input/GPU/FPS',
  viewport: [1600,900], modes: {}, captures: [], sources: {} };
for (const p of ['src/main.js','src/world/collision.js','src/world/map.js','src/dragon/dragon.js',
  'src/assettrial/atrium36.js','src/assettrial/courtyard35.js','public/courtyard35/PROVENANCE.json'])
  report.sources[p] = hash(readFileSync(new URL('../' + p, import.meta.url)));
const save = stage => {
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log(new Date().toISOString(), stage);
};
const browser = await launch();
try {
  for (const mode of ['candidate','baseline']) {
    const page = await open(browser, '/src/assettrial/atrium36.html?q=high' + (mode === 'baseline' ? '&courtyard=0' : ''));
    await page.waitForFunction('!!__world.map.group.userData.atrium36Enter', { polling: 100, timeout: 60000 });
    report.modes[mode] = await page.evaluate(() => {
      __pause(true);
      return { state: __world.map.group.userData.atrium36State, coast: __world.map.coast.state.status, coastDetail: __world.map.coast.state,
        collision: __world.collision.triCount };
    });
    assert.equal(report.modes[mode].coast, 'loaded');
    assert.equal(report.modes[mode].state.status, mode === 'baseline' ? 'off' : 'loaded');
    save('loaded-' + mode);
    for (const name of ['whole','face','context',...Array.from({length:7},(_,i)=>'motion-'+i)]) {
      const state = await page.evaluate(name => {
        if (name === 'motion-0') {
          __world.map.group.userData.atrium36Enter();
          __pause(true); __key('shift', true);
        } else if (name.startsWith('motion-')) {
          __pause(false);
          for (let i=0;i<3;i++) __advanceFrame(.1);
          __pause(true);
        }
        const { THREE, camera, renderer, scene } = __three, p = __dragon.state.position;
        camera.fov = 45; camera.updateProjectionMatrix();
        if (name === 'whole' || name.startsWith('motion-')) __cam([p.x+23,p.y+5,p.z+6],p.toArray());
        if (name === 'face') __view('fh3', 4.5, 35);
        if (name === 'context') __cam([-472,p.y+4,400],[-420,p.y+2,400]);
        renderer.render(scene,camera); camera.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(__dragon.instance.group,true), projected = [];
        for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for(const z of [box.min.z,box.max.z])
          projected.push(new THREE.Vector3(x,y,z).project(camera).toArray());
        const g = __world.map.group.getObjectByName('courtyard35-sponza');
        const cameraHits = g ? new THREE.Raycaster(camera.position,p.clone().sub(camera.position).normalize(),0,camera.position.distanceTo(p)).intersectObject(g,true).map(h=>({distance:h.distance,name:h.object.name})) : [];
        return { matched: { time: __setTime(0), position:p.toArray(), quaternion:__dragon.instance.group.quaternion.toArray(),
          controls:{...__dragon.instance.flight.controls},
          camera:[camera.position.toArray(),camera.quaternion.toArray(),camera.fov],
          lights:scene.children.filter(o=>o.isLight).map(l=>[l.type,l.color.getHexString(),l.intensity,l.position.toArray()]) },
          bounds:[box.min.toArray(),box.max.toArray()], size:box.getSize(new THREE.Vector3()).toArray(),projected,cameraHits,
          envelope:__world.collision.lastEnvelope, cost:__stats() };
      }, name);
      const stateSHA256 = hash(JSON.stringify(state.matched));
      if (mode === 'baseline') assert.equal(stateSHA256,report.captures.find(c=>c.mode==='candidate'&&c.name===name).stateSHA256, name+' exact before match');
      if (name==='whole'||name.startsWith('motion-')) {
        assert(state.projected.every(p=>Math.abs(p[0])<.95&&Math.abs(p[1])<.95&&p[2]>-1&&p[2]<1), name+' whole dragon framing');
        assert.equal(state.cameraHits.length,0,name+' camera-to-dragon solid obstruction');
      }
      const path = resolve(out,mode+'-'+name+'.png');
      await page.screenshot({path});
      report.captures.push({mode,name,state,stateSHA256,path,sha256:hash(readFileSync(path))});
      save(mode+'-'+name);
    }
    if (mode === 'candidate') {
      const motion = report.captures.filter(c=>c.mode===mode&&c.name.startsWith('motion-'));
      assert(motion.at(-1).state.matched.position[0]-motion[0].state.matched.position[0]>20,'ordered actual flight displacement');
      report.lifecycle = await page.evaluate(() => {
        const g=__world.map.group.getObjectByName('courtyard35-sponza'), resources=new Set();
        g.traverse(o=>{
          if(o.geometry)resources.add(o.geometry);
          for(const m of [o.material].flat().filter(Boolean)) {
            resources.add(m); for(const v of Object.values(m)) if(v?.isTexture)resources.add(v);
          }
        });
        const counts=new Map([...resources].map(r=>[r,0]));
        for(const r of resources)r.addEventListener('dispose',()=>counts.set(r,counts.get(r)+1));
        g.removeFromParent();g.userData.dispose();
        return {counts:[...counts.values()],status:g.userData.state.status,visible:g.visible,
          collision:__world.collision.triCount,creditRemoved:!document.body.textContent.includes('Scene trial:')};
      });
      assert(report.lifecycle.counts.length>400&&report.lifecycle.counts.every(n=>n===1));
      assert(report.lifecycle.creditRemoved&&!report.lifecycle.visible);
    }
    await page.close();
  }
  assert.equal(report.lifecycle.collision,report.modes.baseline.collision);
  report.status='PASS';save('complete');
} catch(e) {report.status='FAIL';report.error=e.stack;save('failed');throw e;}
finally {await browser.close();}
